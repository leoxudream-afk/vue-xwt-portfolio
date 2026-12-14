// 构建后清理：从 dist 删除已被 WebP 取代的原始 PNG/JPEG 大图。
// 前台图片引用经 src/utils/image.js 映射到 images-opt 下的 WebP，
// 因此 dist 不再需要这些原图。本地 public/images 原图保留，后台编辑继续可用。
// 用法：node scripts/clean-dist-images.mjs（在 vite build 之后执行）
import { readdir, rm, stat } from 'node:fs/promises'
import path from 'node:path'

const DIST_IMAGES = path.resolve(import.meta.dirname, '../dist/images')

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
      const info = await stat(full)
      bytes += info.size
      await rm(full)
      removed++
    }
  }
}

await walk(DIST_IMAGES)
console.log(`已清理 dist 原图 ${removed} 张，释放 ${(bytes / 1024 / 1024).toFixed(1)} MB`)
