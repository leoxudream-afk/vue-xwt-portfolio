// 批量把 public/images 与 public/icons 下的位图转成 WebP，按长边输出 800 / 1600 两档。
// 用法：node scripts/optimize-images.mjs
// 依赖：npm i -D sharp
import sharp from 'sharp'
import { readdir, mkdir, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
const SOURCES = [path.join(ROOT, 'public/images'), path.join(ROOT, 'public/icons')]
const OUT = path.join(ROOT, 'public/images-opt')
const WIDTHS = [800, 1600]
const QUALITY = 82

await mkdir(OUT, { recursive: true })

let saved = 0
let count = 0
let originals = 0

for (const SRC of SOURCES) {
  // 跳过 macOS 的 ._ AppleDouble 元数据文件（扩展名虽为图片，实为二进制元数据）
  const names = (await readdir(SRC)).filter(
    (name) => /\.(png|jpe?g)$/i.test(name) && !name.startsWith('._'),
  )
  for (const name of names) {
    const base = path.parse(name).name
    const input = path.join(SRC, name)
    const info = await stat(input)
    for (const width of WIDTHS) {
      const output = path.join(OUT, `${base}-${width}.webp`)
      const buffer = await sharp(input)
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: QUALITY })
        .toBuffer()
      await writeFile(output, buffer)
      saved += info.size - buffer.length
      count++
    }
    originals++
    process.stdout.write('.')
  }
}

console.log(`\n完成：${originals} 张原图 → ${count} 个 WebP，累计节省约 ${(saved / 1024 / 1024).toFixed(1)} MB`)
