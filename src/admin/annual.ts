import type { AnnualGroup, AnnualItem, Work } from './api'

/**
 * 按项目年份把可见项目归纳到年度作品集。
 * - 由项目生成的条目带 workId，删除/隐藏/改年份时自动同步
 * - 手动维护的条目（无 workId）保持不变
 * - 不改动年度分组的 label / note / 排序，由「年度调整」页负责
 */
export function syncAnnualFromWorks(works: Work[], groups: AnnualGroup[]): AnnualGroup[] {
  const visible = works.filter((work) => work.visible !== false)

  const byYear = new Map<string, AnnualItem[]>()
  visible.forEach((work) => {
    const year = String(work.year || '').trim()
    if (!year) return
    const items = byYear.get(year) || []
    items.push({
      type: 'image',
      src: work.img,
      title: work.title,
      desc: work.desc || '',
      workId: work.id,
    })
    byYear.set(year, items)
  })

  // 更新已有分组：保留手工条目，替换自动归纳条目
  const merged = groups.map((group) => ({
    ...group,
    items: [
      ...group.items.filter((item) => item.workId === undefined),
      ...(byYear.get(group.year) || []),
    ],
  }))
  byYear.forEach((_, year) => {
    if (merged.some((group) => group.year === year)) byYear.delete(year)
  })

  // 新增年份分组（追加到末尾，不改动已有分组顺序）
  const added = [...byYear.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([year, items]) => ({ year, label: '', note: '', items }))

  // 移除已无任何内容的分组；保留用户在「年度调整」中设定的顺序
  return [...merged, ...added].filter((group) => group.items.length > 0)
}
