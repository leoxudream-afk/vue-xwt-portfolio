// 把数据里的 /images/xxx.png 映射到优化后的 WebP 两档。
// WebP 由 `node scripts/optimize-images.mjs` 生成到 public/images-opt。
// 若某张图尚未生成 WebP（例如后台刚上传的新图），返回空串让组件回退原图。

const cache = new Map()

function webpBase(path) {
  if (typeof path !== 'string') return ''
  // /images/xxx.png 与 /icons/xxx.png 都已生成 WebP 到 /images-opt/
  const match = path.match(/^\/(?:images|icons)\/(.+)\.(png|jpe?g)$/i)
  return match ? `/images-opt/${match[1]}` : ''
}

function entryFor(path) {
  if (cache.has(path)) return cache.get(path)
  const base = webpBase(path)
  const entry = {
    src: base ? `${base}-800.webp` : path,
    srcset: base
      ? `${base}-800.webp 800w, ${base}-1000.webp 1000w, ${base}-1600.webp 1600w`
      : '',
  }
  cache.set(path, entry)
  return entry
}

export function imgSrc(path) {
  return path ? entryFor(path).src : ''
}

export function imgSrcSet(path) {
  return path ? entryFor(path).srcset : ''
}
