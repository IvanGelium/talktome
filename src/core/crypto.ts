// src/core/crypto.ts

export interface UserIdentity {
  publicKey: CryptoKey
  privateKey: CryptoKey
  publicKeyRaw: Uint8Array // 32 байта — идет в заголовок пакета и служит ID юзера
}

export class CryptoEngine {
  /**
   * 1. Генерация нового личного паспорта пользователя (Ed25519)
   * extractable: true позволяет сохранить ключи в IndexedDB и экспортировать в файл-бэкап
   */
  static async generateIdentity(): Promise<UserIdentity> {
    const keyPair = await crypto.subtle.generateKey(
      { name: 'Ed25519' },
      true,
      ['sign', 'verify'],
    )

    const rawPub = await crypto.subtle.exportKey('raw', keyPair.publicKey)

    return {
      publicKey: keyPair.publicKey,
      privateKey: keyPair.privateKey,
      publicKeyRaw: new Uint8Array(rawPub),
    }
  }

  /**
   * Импорт публичного ключа собеседника из 32 сырых байт (из заголовка входящего пакета)
   */
  static async importPublicKey(rawBytes: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
    return crypto.subtle.importKey(
      'raw',
      rawBytes,
      { name: 'Ed25519' },
      true,
      ['verify'],
    )
  }

  /**
   * Подпись массива байтов приватным ключом автора -> возвращает 64 байта подписи
   */
  static async sign(privateKey: CryptoKey, data: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
    const signature = await crypto.subtle.sign(
      { name: 'Ed25519' },
      privateKey,
      data,
    )
    return new Uint8Array(signature)
  }

  /**
   * Проверка подписи входящего пакета по публичному ключу автора
   */
  static async verify(
    publicKey: CryptoKey,
    signature: Uint8Array<ArrayBuffer>,
    data: Uint8Array<ArrayBuffer>,
  ): Promise<boolean> {
    return crypto.subtle.verify(
      { name: 'Ed25519' },
      publicKey,
      signature,
      data,
    )
  }

  /**
   * 2. Генерация секретного ключа для новой группы (AES-256-GCM)
   */
  static async generateGroupKey(): Promise<{ key: CryptoKey, rawBase64Url: string }> {
    const key = await crypto.subtle.generateKey(
      { name: 'AES-GCM', length: 256 },
      true,
      ['encrypt', 'decrypt'],
    )

    const raw = new Uint8Array<ArrayBuffer>(await crypto.subtle.exportKey('raw', key))
    return {
      key,
      rawBase64Url: this.toBase64Url(raw), // Удобно вставлять сразу в инвайт-ссылку #id:key
    }
  }

  /**
   * Импорт ключа группы из строки инвайт-ссылки
   */
  static async importGroupKey(base64Url: string): Promise<CryptoKey> {
    const raw = this.fromBase64Url(base64Url)
    return crypto.subtle.importKey(
      'raw',
      raw,
      { name: 'AES-GCM', length: 256 },
      true,
      ['encrypt', 'decrypt'],
    )
  }

  /**
   * Шифрование полезной нагрузки (TLV-байтов) ключом группы.
   * Возвращает единый массив: [12 байт случайный IV] + [Зашифрованные данные + 16 байт GCM тег]
   */
  static async encryptPayload(groupKey: CryptoKey, plainBytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> {
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const encryptedBuffer = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      groupKey,
      plainBytes,
    )

    const encryptedBytes = new Uint8Array<ArrayBuffer>(encryptedBuffer)
    const result = new Uint8Array(iv.length + encryptedBytes.length)
    result.set(iv, 0)
    result.set(encryptedBytes, iv.length)

    return result
  }

  /**
   * Расшифровка полезной нагрузки.
   * Если ключ не подходит или данные битые — выбросит ошибку (DOMException).
   */
  static async decryptPayload(groupKey: CryptoKey, cipherWithIv: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> {
    if (cipherWithIv.length < 28) { // 12 байт IV + минимум 16 байт GCM-тега
      throw new Error('Encrypted payload is too short')
    }

    const iv = cipherWithIv.subarray(0, 12)
    const ciphertext = cipherWithIv.subarray(12)

    const decryptedBuffer = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      groupKey,
      ciphertext,
    )

    return new Uint8Array<ArrayBuffer>(decryptedBuffer)
  }

  /**
   * 3. Хэширование ID группы (SHA-256) для безопасного анонса в публичном сигналинге
   */
  static async hashTopic(groupId: string): Promise<string> {
    const encoded = new TextEncoder().encode(groupId)
    const hashBuffer = await crypto.subtle.digest('SHA-256', encoded)
    return this.toBase64Url(new Uint8Array(hashBuffer))
  }

  // --- Утилиты для безопасной кодировки байтов в URL (без +, / и =) ---

  static toBase64Url(bytes: Uint8Array<ArrayBuffer>): string {
    let binary = ''
    for (const byte of bytes) {
      binary += String.fromCharCode(byte)
    }
    return btoa(binary)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '')
  }

  static fromBase64Url(str: string): Uint8Array<ArrayBuffer> {
    const base64 = str.replace(/-/g, '+').replace(/_/g, '/')
    const binary = atob(base64)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i)
    }
    return bytes
  }
}
