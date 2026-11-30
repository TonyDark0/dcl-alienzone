import { DEFAULT_ARENA } from '../../config/arenaContent'

// The server queries the projections of the same authored surfaces as Explorer.
const cells = new Map<string, (readonly number[])[]>()
for (const triangle of DEFAULT_ARENA.colliders) {
  const [ax, az, bx, bz, cx, cz] = triangle
  for (let x = Math.floor(Math.min(ax, bx, cx) / 4); x <= Math.floor(Math.max(ax, bx, cx) / 4); x++) {
    for (let z = Math.floor(Math.min(az, bz, cz) / 4); z <= Math.floor(Math.max(az, bz, cz) / 4); z++) {
      const key = x + ',' + z
      const cell = cells.get(key)
      if (cell) cell.push(triangle)
      else cells.set(key, [triangle])
    }
  }
}
function overlaps(x: number, z: number, radius: number, triangle: readonly number[]) {
  let inside = true
  for (let i = 0; i < 6; i += 2) {
    const j = (i + 2) % 6,
      dx = triangle[j] - triangle[i],
      dz = triangle[j + 1] - triangle[i + 1]
    const px = x - triangle[i],
      pz = z - triangle[i + 1]
    if (dx * pz - dz * px < 0) inside = false
    const t = Math.max(0, Math.min(1, (px * dx + pz * dz) / (dx * dx + dz * dz)))
    if ((px - t * dx) ** 2 + (pz - t * dz) ** 2 < radius * radius) return true
  }
  return inside
}
export function clearOfProps(x: number, z: number, radius = 0.36) {
  for (let i = Math.floor((x - radius) / 4); i <= Math.floor((x + radius) / 4); i++)
    for (let j = Math.floor((z - radius) / 4); j <= Math.floor((z + radius) / 4); j++)
      if (cells.get(i + ',' + j)?.some((triangle) => overlaps(x, z, radius, triangle))) return false
  return true
}
