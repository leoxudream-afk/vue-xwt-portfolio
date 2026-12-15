const WEEKDAY_CODES = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 }

export function getAccessCodes(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Shanghai',
    weekday: 'short',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(now)
  const weekday = WEEKDAY_CODES[parts.find((item) => item.type === 'weekday')?.value] ?? 1
  const month = Number(parts.find((item) => item.type === 'month')?.value || 0)
  const day = Number(parts.find((item) => item.type === 'day')?.value || 0)
  const weekdayCode = String(weekday).padStart(2, '0')
  const monthDay = `${String(month).padStart(2, '0')}${String(day).padStart(2, '0')}`
  const code = weekday % 2 === 1
    ? `${weekdayCode}${monthDay}`
    : `${monthDay}${weekdayCode}`
  return new Set([code])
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
