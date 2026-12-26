// 构建后清理：从 dist 删除已被 WebP 取代的原始 PNG/JPEG 大图。
// 前台图片引用经 src/utils/image.js 映射到 images-opt 下的 WebP，
// 只有 800/1000/1600 三档 WebP 都存在时才删除原图；否则保留原图供组件 @error 兜底。
// 用法：node scripts/clean-dist-images.mjs（在 vite build 之后执行）
import { readdir, rm, stat } from 'node:fs/promises'
import path from 'node:path'

const DIST_IMAGES = path.resolve(import.meta.dirname, '../dist/images')
const DIST_OPTIMIZED = path.resolve(import.meta.dirname, '../dist/images-opt')

const optimized = new Set()
try {
  for (const name of await readdir(DIST_OPTIMIZED)) optimized.add(name)
} catch {
  // 没有优化目录时保留全部原图
}

function hasWebpVariants(file) {
  const base = path.parse(file).name
  return [800, 1000, 1600].every((width) => optimized.has(`${base}-${width}.webp`))
}

let removed = 0
let bytes = 0

async function walk(dir) {
  let entries
  try {
    entries = await readdir(dir, { withFileTypes: true })
  } catch {
    return
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      await walk(full)
    } else if (entry.name.startsWith('._')) {
      // macOS AppleDouble 元数据文件，非真实资源
      await rm(full)
      removed++
    } else if (/\.(png|jpe?g)$/i.test(entry.name)) {
      if (!hasWebpVariants(full)) continue
      const info = await stat(full)
      bytes += info.size
      await rm(full)
      removed++
    }
  }
}

await walk(DIST_IMAGES)
console.log(`已清理 dist 原图 ${removed} 张，释放 ${(bytes / 1024 / 1024).toFixed(1)} MB`)
