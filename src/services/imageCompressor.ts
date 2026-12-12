export interface CompressOptions {
  maxSize: number
  quality?: number
}

export async function compressImage(
  file: Blob,
  options: CompressOptions,
): Promise<Blob> {
  const { maxSize, quality = 0.82 } = options

  if (file.type === 'image/gif' || (file.type === 'image/webp' && file.size < 150_000)) {
    return file
  }

  const bitmap = await createImageBitmap(file)
  let { width, height } = bitmap

  if (width > maxSize || height > maxSize) {
    if (width > height) {
      height = Math.round((height * maxSize) / width)
      width = maxSize
    }
    else {
      width = Math.round((width * maxSize) / height)
      height = maxSize
    }
  }

  const canvas = new OffscreenCanvas(width, height)
  const ctx = canvas.getContext('2d')
  if (!ctx)
    throw new Error('Canvas 2D context unavailable')

  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()

  return canvas.convertToBlob({
    type: 'image/webp',
    quality,
  })
}

export function compressAvatar(file: Blob) {
  return compressImage(file, { maxSize: 256, quality: 0.8 })
}

export function compressChatImage(file: Blob) {
  return compressImage(file, { maxSize: 1280, quality: 0.82 })
}
