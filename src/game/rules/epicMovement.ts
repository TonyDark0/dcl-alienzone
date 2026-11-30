import { CHASE_CONFIG, type ChasePlayer } from './chase'
import { clearOfProps } from './shipGeometry'
type Point = { x: number; z: number }
export function openPoint(x: number, z: number, radius: number) {
  return (
    x >= CHASE_CONFIG.minX &&
    x <= CHASE_CONFIG.maxX &&
    z >= CHASE_CONFIG.minZ &&
    z <= CHASE_CONFIG.maxZ &&
    clearOfProps(x, z, radius)
  )
}
export function displace(p: ChasePlayer, yaw: number, meters: number) {
  const steps = Math.ceil(meters / 0.08)
  let moved = false
  for (let i = 0; i < steps; i++) {
    const x = p.x + (Math.sin(yaw) * meters) / steps,
      z = p.z + (Math.cos(yaw) * meters) / steps
    if (!openPoint(x, z, 0.36)) break
    p.x = x
    p.z = z
    moved = true
  }
  if (moved) {
    p.camouflaged = false
    p.teleportRevision = (p.teleportRevision ?? 0) + 1
  }
  return moved
}
export function traceShot(source: ChasePlayer, maxDistance: number) {
  let end: Point = { x: source.x, z: source.z }
  const steps = Math.ceil(maxDistance / 0.08)
  for (let i = 1; i <= steps; i++) {
    const distance = (i * maxDistance) / steps
    const x = source.x + Math.sin(source.yaw) * distance,
      z = source.z + Math.cos(source.yaw) * distance
    if (!openPoint(x, z, 0.1)) break
    end = { x, z }
  }
  return end
}
