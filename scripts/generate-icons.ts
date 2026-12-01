/**
 * Renders the PNG app icons from public/icons/icon.svg, the single source.
 * The SVG is full-bleed with the flag inside the maskable safe zone, so it serves as the
 * maskable and Apple icons as-is; the regular icons get rounded corners.
 *
 * Run with `pnpm generate:icons`.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const dir = path.resolve(import.meta.dirname, '../public/icons')
const source = await readFile(path.join(dir, 'icon.svg'))

const roundedMask = (size: number) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${size * 0.22}"/></svg>`,
  )

const render = (size: number) => sharp(source, { density: (72 * size) / 512 }).resize(size, size)

const rounded = async (size: number, file: string) =>
  render(size)
    .composite([{ input: roundedMask(size), blend: 'dest-in' }])
    .png()
    .toFile(path.join(dir, file))

const square = async (size: number, file: string) => render(size).png().toFile(path.join(dir, file))

await Promise.all([
  rounded(192, 'icon-192.png'),
  rounded(512, 'icon-512.png'),
  square(512, 'icon-maskable-512.png'),
  square(180, 'apple-touch-icon.png'),
])

console.log(`Icons written to ${dir}`)
