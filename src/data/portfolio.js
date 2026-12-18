import data from './portfolio.json'

export const galleryWorks = data.galleryWorks
export const visibleWorks = galleryWorks.filter((work) => work.visible !== false)

const hiddenWorkSignatures = new Set(
  galleryWorks
    .filter((work) => work.visible === false)
    .flatMap((work) => [work.img, work.title].filter(Boolean)),
)

export function isAnnualItemVisible(item) {
  if (item.workId !== undefined) {
    return galleryWorks.some((work) => work.id === item.workId && work.visible !== false)
  }
  return !hiddenWorkSignatures.has(item.src) && !hiddenWorkSignatures.has(item.title)
}

export const annualShowcase = data.annualShowcase
  .map((group) => ({
    ...group,
    items: (group.items || []).filter(isAnnualItemVisible),
  }))
  .filter((group) => group.items.length > 0)

export const workCategories = data.workCategories
export const careerList = data.careerList
export const stats = data.stats
export const tags = data.tags
export const personalWorks = data.personalWorks
export const strengths = data.strengths
export const contactInfo = data.contactInfo
export const siteAssets = data.siteAssets
export const portfolioCollections = data.portfolioCollections
