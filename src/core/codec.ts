import type { Bytes, UserIdentity } from './crypto'
// src/core/codec.ts
import { CryptoEngine } from './crypto'

export const PROTOCOL_VERSION = 1
export const HEADER_SIZE = 131
export const ZERO_CHANNEL_ID = new Uint8Array(16)

export const PacketType = {
  MSG: 1, // Текстовое сообщение чата
  ROOM_EVENT: 2, // События комнаты / группы
  SYNC_REQ: 3, // Запрос истории
  SYNC_CLAIM: 4, // Ответ пира-донора
  APP_DATA: 5, // Эфемерные события комнаты (рисовалка, плеер, настолки)
  PEER_STATE: 6, // Статус участника (микрофон, ник, аватар, шаринг экрана)
  CHAT_IMAGE: 7, // Эфемерная картинка в чат
  WATCH_PARTY: 8, // Состояние совместного просмотра
  TABLETOP: 9, // Состояние настолки
  CALL_SIGNAL: 10, // Входящий вызов, принятие, отбой в ЛС (ring / accept / hangup)
  SYNC_DATA: 11, // Состояние настолки
  MEMBER_REMOVE: 12, // Удалением участника
  ASSET_REQ: 13, // Запрос недостающей кастомной аватарки или обложки по ключу
  ASSET_DATA: 14, // Ответ с бинарными байтами ассета
  FILE_CHUNK_REQ: 15, // Запрос диапазона байт файла [fileId, offset, length]
  FILE_CHUNK_DATA: 16, // Ответ с куском файла [fileId, offset, rawBytes]
  FILE_STOP: 17, // Раздающий закрыл раздачу файла [fileId]
  CHAT_IMAGE_REQ: 18, // Запрос картинки из локального кэша по messageId
  TABLETOP_NET: 19, // Авторитетные команды и снимок состояния настолки
} as const

export type PacketTypeValue = (typeof PacketType)[keyof typeof PacketType] | number

// Теги полей внутри зашифрованной нагрузки (uint8 — до 255 тегов)
export const TlvTag = {
  TEXT: 0x01, // UTF-8 строка текста или JSON-метаданных
  REPLY_TO: 0x02, // 16 байт PacketID ответа
  NICKNAME: 0x03, // UTF-8 никнейм
  RAW_BYTES: 0x04, // Сырой бинарный буфер (например, байты картинки)
  MIME_TYPE: 0x05, // UTF-8 строка MIME-типа (image/webp и т.д.)
} as const

export interface DecodedPacket {
  version: number
  type: PacketTypeValue
  packetId: Bytes // 16 байт UUIDv7
  authorPubKey: Bytes // 32 байта Ed25519
  channelId: Bytes // 16 байт UUIDv7
  fields: Map<number, Bytes> // Распакованные TLV-поля
}

export class PacketCodec {
  private static textEncoder = new TextEncoder()
  private static textDecoder = new TextDecoder()

  /**
   * 1. Генерация UUIDv7 в сырых 16 байтах (RFC 9562)
   * Первые 6 байт — Unix timestamp в мс (Big-Endian), далее версия 7 и 74 бита случайности.
   */
  static generateUuidV7(timestampMs = Date.now()): Bytes {
    const bytes = new Uint8Array(16)
    crypto.getRandomValues(bytes)

    // Записываем 48-битный timestamp в первые 6 байт (Big-Endian)
    const ts = BigInt(timestampMs)
    bytes[0] = Number((ts >> 40n) & 0xFFn)
    bytes[1] = Number((ts >> 32n) & 0xFFn)
    bytes[2] = Number((ts >> 24n) & 0xFFn)
    bytes[3] = Number((ts >> 16n) & 0xFFn)
    bytes[4] = Number((ts >> 8n) & 0xFFn)
    bytes[5] = Number(ts & 0xFFn)

    // Устанавливаем биты версии (0111xxxx = 0x70) в 6-й байт
    bytes[6] = ((bytes[6] ?? 0) & 0x0F) | 0x70
    // Устанавливаем биты варианта RFC (10xxxxxx = 0x80) в 8-й байт
    bytes[8] = ((bytes[8] ?? 0) & 0x3F) | 0x80

    return bytes
  }

  /**
   * Извлечение времени создания (ms) из сырого UUIDv7
   */
  static extractTimestamp(uuidV7: Bytes): number {
    if (uuidV7.length < 6)
      return 0
    const b0 = BigInt(uuidV7[0] ?? 0)
    const b1 = BigInt(uuidV7[1] ?? 0)
    const b2 = BigInt(uuidV7[2] ?? 0)
    const b3 = BigInt(uuidV7[3] ?? 0)
    const b4 = BigInt(uuidV7[4] ?? 0)
    const b5 = BigInt(uuidV7[5] ?? 0)

    const ts = (b0 << 40n) | (b1 << 32n) | (b2 << 24n) | (b3 << 16n) | (b4 << 8n) | b5
    return Number(ts)
  }

  /**
   * 2. Упаковка полей в TLV-буфер: [Tag: u8][Length: u16][Value: N байт]
   */
  static encodeTlv(fields: Map<number, Bytes>): Bytes {
    let totalSize = 0
    for (const value of fields.values()) {
      totalSize += 1 + 4 + value.length
    }

    const buffer = new Uint8Array(totalSize)
    const view = new DataView(buffer.buffer)
    let offset = 0

    for (const [tag, value] of fields.entries()) {
      view.setUint8(offset, tag)
      offset += 1
      view.setUint32(offset, value.length, false) // Big-Endian (4 байта)
      offset += 4
      buffer.set(value, offset)
      offset += value.length
    }

    return buffer
  }

  /**
   * Распаковка TLV-буфера. Неизвестные теги сохраняются в Map или игнорируются логикой выше.
   */
  static decodeTlv(buffer: Bytes): Map<number, Bytes> {
    const fields = new Map<number, Bytes>()
    const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength)
    let offset = 0

    while (offset + 5 <= buffer.length) {
      const tag = view.getUint8(offset)
      offset += 1
      const length = view.getUint32(offset, false) // Big-Endian (4 байта)
      offset += 4

      if (offset + length > buffer.length) {
        throw new Error('Malformed TLV payload: unexpected end of buffer')
      }

      const value = buffer.slice(offset, offset + length)
      fields.set(tag, value)
      offset += length
    }

    return fields
  }

  /**
   * 3. Полная сборка пакета: TLV -> AES-GCM шифрование -> Заголовок 131 байт -> Ed25519 подпись
   */
  static async pack(params: {
    type: PacketTypeValue
    identity: UserIdentity
    groupKey: CryptoKey
    fields: Map<number, Bytes>
    channelId?: Bytes
    packetId?: Bytes
  }): Promise<Bytes> {
    const packetId = params.packetId ?? this.generateUuidV7()
    const channelId = params.channelId ?? ZERO_CHANNEL_ID

    if (packetId.length !== 16 || channelId.length !== 16 || params.identity.publicKeyRaw.length !== 32) {
      throw new Error('Invalid header field byte length')
    }

    // 1. Упаковываем и шифруем полезную нагрузку
    const plainTlv = this.encodeTlv(params.fields)
    const encryptedPayload = await CryptoEngine.encryptPayload(params.groupKey, plainTlv)

    // 2. Собираем открытую часть заголовка без подписи (67 байт) + зашифрованный payload
    const signedDataLength = 67 + encryptedPayload.length
    const dataToSign = new Uint8Array(signedDataLength)
    const view = new DataView(dataToSign.buffer)

    view.setUint8(0, PROTOCOL_VERSION) // 0: Version (u8)
    view.setUint16(1, params.type, false) // 1..2: PacketType (u16)
    dataToSign.set(packetId, 3) // 3..18: Packet ID (16 байт)
    dataToSign.set(params.identity.publicKeyRaw, 19) // 19..50: Author PubKey (32 байта)
    dataToSign.set(channelId, 51) // 51..66: Channel ID (16 байт)
    dataToSign.set(encryptedPayload, 67) // 67..N: Encrypted Payload

    // 3. Подписываем заголовок + зашифрованные данные
    const signature = await CryptoEngine.sign(params.identity.privateKey, dataToSign)

    // 4. Формируем финальный пакет (131 байт заголовка + payload)
    const finalPacket = new Uint8Array(HEADER_SIZE + encryptedPayload.length)
    finalPacket.set(dataToSign.subarray(0, 67), 0) // Первые 67 байт заголовка
    finalPacket.set(signature, 67) // 67..130: Signature (64 байта)
    finalPacket.set(encryptedPayload, HEADER_SIZE) // 131..N: Encrypted Payload

    return finalPacket
  }

  /**
   * 4. Полный разбор входящего пакета: Проверка подписи -> Расшифровка -> Распаковка TLV
   */
  static async unpack(rawPacket: Bytes, groupKey: CryptoKey): Promise<DecodedPacket> {
    if (rawPacket.length < HEADER_SIZE + 28) {
      throw new Error('Packet is too short')
    }

    const view = new DataView(rawPacket.buffer, rawPacket.byteOffset, rawPacket.byteLength)
    const version = view.getUint8(0)
    const type = view.getUint16(1, false)

    const packetId = rawPacket.slice(3, 19)
    const authorPubKeyRaw = rawPacket.slice(19, 51)
    const channelId = rawPacket.slice(51, 67)
    const signature = rawPacket.slice(67, 131)
    const encryptedPayload = rawPacket.slice(HEADER_SIZE)

    // 1. Восстанавливаем буфер, который подписывался (первые 67 байт + encryptedPayload)
    const signedData = new Uint8Array(67 + encryptedPayload.length)
    signedData.set(rawPacket.subarray(0, 67), 0)
    signedData.set(encryptedPayload, 67)

    // 2. Проверяем криптоподпись автора ДО расшифровки
    const authorKey = await CryptoEngine.importPublicKey(authorPubKeyRaw)
    const isValid = await CryptoEngine.verify(authorKey, signature, signedData)
    if (!isValid) {
      throw new Error('Invalid packet signature')
    }

    // 3. Расшифровываем нагрузку ключом группы
    const plainTlv = await CryptoEngine.decryptPayload(groupKey, encryptedPayload)
    const fields = this.decodeTlv(plainTlv)

    return {
      version,
      type,
      packetId,
      authorPubKey: authorPubKeyRaw,
      channelId,
      fields,
    }
  }

  // --- Вспомогательные хелперы для работы со строками и HEX ---

  static encodeText(text: string): Bytes {
    return this.textEncoder.encode(text)
  }

  static decodeText(bytes: Bytes | undefined): string {
    if (!bytes)
      return ''
    return this.textDecoder.decode(bytes)
  }

  static toHex(bytes: Uint8Array): string {
    let hex = ''
    for (const byte of bytes) {
      hex += byte.toString(16).padStart(2, '0')
    }
    return hex
  }
}
