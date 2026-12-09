/** 是否开启了「减少动态效果」系统偏好 */
export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** 尊重减少动效偏好的平滑滚动 */
export function smoothScroll(element: Element | Window, options: ScrollToOptions): void {
  const behavior = prefersReducedMotion() ? 'auto' : (options.behavior ?? 'smooth')
  if (element === window) window.scrollTo({ ...options, behavior })
  else (element as Element).scrollTo({ ...options, behavior })
}
