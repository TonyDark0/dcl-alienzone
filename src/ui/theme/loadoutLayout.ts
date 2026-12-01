/** Use the same virtual reference as the main renderer; do not apply the scale twice. */
export function loadoutLayout(
  width: number,
  height: number,
  mobile: boolean,
  compact: boolean,
  insetWidth = 0,
  insetHeight = 0
) {
  const scale = Math.max(0.01, Math.min(width / (mobile ? 1600 : 1920), height / (mobile ? 720 : 1080)))
  const safeWidth = Math.max(1, width - insetWidth)
  const safeHeight = Math.max(1, height - insetHeight)
  const narrow = safeWidth / safeHeight < 1.25
  // Narrow panels use their available physical width and compensate this renderer's
  // known virtual scale, not a guessed global mobile multiplier.
  const density = narrow ? Math.max(1, 1 / scale) : 1
  const panelWidth = Math.min(narrow ? Number.POSITIVE_INFINITY : 1540, Math.floor((safeWidth / scale) * 0.96))
  const panelHeight = Math.min(narrow ? 1000 * density : 940, Math.floor((safeHeight / scale) * 0.94))
  const padding = (compact ? 16 : 24) * density
  const innerWidth = panelWidth - padding * 2
  const stacked = narrow || innerWidth < 1280
  const deckWidth = stacked ? innerWidth : Math.floor((innerWidth - 32) * 0.265)
  const catalogWidth = stacked ? innerWidth : Math.floor((innerWidth - 32) * 0.47)
  const detailWidth = stacked ? innerWidth : innerWidth - deckWidth - catalogWidth - 32
  // Header 84 + footer 88. All three panes have explicit, independently budgeted heights.
  const bodyHeight = panelHeight - padding * 2 - 172 * density
  const paneHeight = bodyHeight - (stacked ? 50 * density : 0)
  const catalogColumns = Math.max(1, Math.min(5, Math.floor((catalogWidth - 24 * density) / (124 * density))))
  // Reserve the pager even at five columns: the full catalog spans two pages.
  const catalogChrome = 180 * density
  const twoRowWidth = Math.floor(((paneHeight - catalogChrome) / 2 - 12 * density) / 1.42)
  const cardWidth = Math.max(
    36 * density,
    Math.min(
      (compact ? 156 : 180) * density,
      catalogColumns === 5 ? twoRowWidth : Infinity,
      Math.floor((catalogWidth - (24 + 12 * catalogColumns) * density) / catalogColumns)
    )
  )
  const cardHeight = Math.round(cardWidth * 1.42)
  const catalogRows = Math.max(1, Math.min(2, Math.floor((paneHeight - catalogChrome) / (cardHeight + 12 * density))))
  const slotHeight = Math.floor((paneHeight - 68 * density) / 3 - 42 * density)
  const slotWidth = Math.min(Math.floor((deckWidth - 24 * density) / 3), Math.floor(slotHeight * 0.82))
  return {
    panelWidth,
    density,
    panelHeight,
    padding,
    stacked,
    bodyHeight,
    paneHeight,
    catalogRows,
    catalogColumns,
    cardWidth,
    cardHeight,
    deckWidth,
    catalogWidth,
    detailWidth,
    slotHeight,
    slotWidth
  }
}
