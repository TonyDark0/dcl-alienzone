import { shipTriangles } from '../game/rules/shipColliderData'

export const DEFAULT_ARENA = {
  id: 'containment-ship',
  model: 'assets/Models/environment/az_env_spaceship_containment_room_v001.glb',
  bounds: { minX: 0.6, maxX: 31.4, minZ: 7.62, maxZ: 24.38 },
  colliders: shipTriangles
} as const
