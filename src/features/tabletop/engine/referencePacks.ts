import { buildReferencePokerPack, REFERENCE_POKER_PACK_ID } from '@/features/tabletop/model/referencePoker'
import { tabletopDbService } from '@/services/db/apps/tabletopDb'
import { mediaDbService } from '@/services/db/mediaDb'

const POKER_FELT_ASSET_KEY = 'tabletop-reference-poker-felt-v2'

async function createPokerFeltBlob(): Promise<Blob> {
  const w = 800
  const h = 500
  const canvas = new OffscreenCanvas(w, h)
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#1b5e3a'
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = '#d4af37'
  ctx.lineWidth = 6
  ctx.strokeRect(24, 24, w - 48, h - 48)
  return canvas.convertToBlob({ type: 'image/png' })
}

export async function ensureReferenceGamepacks(): Promise<void> {
  const all = await tabletopDbService.getAllPacks()
  if (all.some(pack => pack.schemaVersion === 2 && pack.id === REFERENCE_POKER_PACK_ID))
    return
  const feltBlob = await createPokerFeltBlob()
  await mediaDbService.saveAsset(POKER_FELT_ASSET_KEY, 'Покерное сукно', 'app', feltBlob)
  await tabletopDbService.savePack(buildReferencePokerPack(POKER_FELT_ASSET_KEY))
}
