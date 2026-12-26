// 批量把 public/images 与 public/icons 下的位图转成 WebP，按长边输出 800 / 1600 两档。
// 每张图在 q54~q82 之间自适应挑选最小体积且 PSNR 相对 q82 下降不超过 3 dB 的档位，
// 在肉眼几乎无差异的前提下尽量压缩。
// 用法：node scripts/optimize-images.mjs
// 依赖：npm i -D sharp
import sharp from 'sharp'
import { readdir, mkdir, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
const SOURCES = [path.join(ROOT, 'public/images'), path.join(ROOT, 'public/icons')]
const OUT = path.join(ROOT, 'public/images-opt')
const WIDTHS = [800, 1000, 1600]
const QUALITIES = [54, 58, 62, 66, 70, 74, 78] // 82 作为清晰度基准
const MAX_PSNR_DROP = 3.0
const MIN_PSNR = 28

function psnr(a, b) {
  let sum = 0
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i]
    sum += d * d
  }
  const mse = sum / a.length
  return mse === 0 ? Infinity : 10 * Math.log10(255 * 255 / mse)
}

async function encodeWebp(buffer, quality) {
  return sharp(buffer).webp({ quality, effort: 5, smartSubsample: true }).toBuffer()
}

async function bestWebp(resized, reference) {
  const baseline = await encodeWebp(resized, 82)
  const { data: baseRaw } = await sharp(baseline).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const threshold = Math.max(MIN_PSNR, psnr(reference, baseRaw) - MAX_PSNR_DROP)

  let best = { buffer: baseline, quality: 82 }
  for (const quality of QUALITIES) {
    const buffer = await encodeWebp(resized, quality)
    if (buffer.length >= best.buffer.length) continue
    const { data } = await sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    if (psnr(reference, data) >= threshold) {
      best = { buffer, quality }
    }
  }
  return best
}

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
      const resized = await sharp(input).resize({ width, withoutEnlargement: true }).toBuffer()
      const { data: reference } = await sharp(resized).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
      const { buffer } = await bestWebp(resized, reference)
      const output = path.join(OUT, `${base}-${width}.webp`)
      await writeFile(output, buffer)
      saved += info.size - buffer.length
      count++
    }
    originals++
    process.stdout.write('.')
  }
}

console.log(`\n完成：${originals} 张原图 → ${count} 个自适应 WebP，累计节省约 ${(saved / 1024 / 1024).toFixed(1)} MB`)
