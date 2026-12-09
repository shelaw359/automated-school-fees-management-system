import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'

const BLUE = '#1E40AF'

// The EduFees book-and-coin mark, drawn on a 40 by 40 grid.
const mark = `
  <path d="M9 14 C13 12.5 17 13 20 15 V29.5 C17 27.7 13 27.3 9 28.5 Z" fill="#FFFFFF" />
  <path d="M31 14 C27 12.5 23 13 20 15 V29.5 C23 27.7 27 27.3 31 28.5 Z" fill="#DBEAFE" />
  <circle cx="29" cy="11" r="5" fill="#14B8A6" stroke="${BLUE}" stroke-width="2" />`

/** A square icon. "scale" shrinks the mark toward the centre to leave a safe margin. */
function icon({ rounded, scale }) {
  const offset = (40 - 40 * scale) / 2
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">
  <rect width="40" height="40" ${rounded ? 'rx="9"' : ''} fill="${BLUE}" />
  <g transform="translate(${offset} ${offset}) scale(${scale})">${mark}</g>
</svg>`
}

const targets = [
  { file: 'icon-192.png', size: 192, svg: icon({ rounded: true, scale: 1 }) },
  { file: 'icon-512.png', size: 512, svg: icon({ rounded: true, scale: 1 }) },
  // "Maskable": Android may crop it to a circle or a rounded square, so the mark stays well inside.
  { file: 'maskable-512.png', size: 512, svg: icon({ rounded: false, scale: 0.62 }) },
  // iPhones round the corners themselves, so this one is a plain square.
  { file: 'apple-touch-icon.png', size: 180, svg: icon({ rounded: false, scale: 0.8 }) },
]

await mkdir('public/icons', { recursive: true })
for (const { file, size, svg } of targets) {
  await sharp(Buffer.from(svg), { density: (72 * size) / 40 })
    .resize(size, size)
    .png()
    .toFile(`public/icons/${file}`)
  console.log(`Created public/icons/${file}`)
}