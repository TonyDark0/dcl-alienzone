interface Score {
  heat: number
  takeovers: number
  successfulPasses: number
}

export function compareMatchScores(a: Score, b: Score): number {
  return b.heat - a.heat || a.takeovers - b.takeovers || b.successfulPasses - a.successfulPasses
}

export function rankMatchSeats<T extends Score & { id: number }>(seats: readonly T[]) {
  const sorted = [...seats].sort((a, b) => compareMatchScores(a, b) || a.id - b.id)
  let rank = 1
  return sorted.map((seat, index) => {
    if (index > 0 && compareMatchScores(sorted[index - 1], seat) !== 0) rank = index + 1
    return { seat, rank }
  })
}
