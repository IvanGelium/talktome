// trim.mjs
import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

async function main() {
  const outDir = 'out'
  await fs.mkdir(outDir, { recursive: true })

  const files = await fs.readdir('.')
  const webps = files.filter(f => f.toLowerCase().endsWith('.webp'))
  for (const file of webps) {
    const outPath = path.join(outDir, file)
    await sharp(file)
      .trim()
      .toFile(outPath)
    console.warn(`✓ ${file} -> ${outPath}`)
  }
}
main()
