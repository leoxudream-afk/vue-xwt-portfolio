export function beijingDateCodes(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Shanghai',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(now)
  const month = Number(parts.find((item) => item.type === 'month')?.value || 0)
  const day = Number(parts.find((item) => item.type === 'day')?.value || 0)
  const mm = String(month).padStart(2, '0')
  const dd = String(day).padStart(2, '0')
  return new Set([`${month}${day}`, `${mm}${dd}`, `${month}${dd}`, `${mm}${day}`])
}

function pdfName(collection) {
  const id = String(collection?.id || 'default').replace(/[^a-z0-9_-]/gi, '-')
  return `collection-${id}.pdf`
}

function downloadName(collection) {
  return `${String(collection?.titleEn || collection?.title || 'portfolio').replace(/[\\/:*?"<>|]/g, '-').slice(0, 80)}.pdf`
}

export async function downloadCollectionPdf(collection) {
  const path = `/files/${pdfName(collection)}`
  const response = await fetch(path, { method: 'HEAD', cache: 'no-store' })
  if (!response.ok) throw new Error('PDF 尚未生成，请先在后台保存作品集')

  const link = document.createElement('a')
  link.href = path
  link.download = downloadName(collection)
  document.body.appendChild(link)
  link.click()
  link.remove()
}
