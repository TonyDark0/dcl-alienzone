import { SUIT_FLOOR_Y } from './suitHeight'
import {
  Animator,
  Billboard,
  BillboardMode,
  engine,
  GltfContainer,
  VisibilityComponent,
  Material,
  MeshRenderer,
  TextShape,
  Transform,
  type Entity
} from '@dcl/sdk/ecs'
import { Color3, Color4, Quaternion, Vector3 } from '@dcl/sdk/math'
import { CHASE_CARD_DETAILS } from '../game/rules/chaseCards'
import { shadowOpacity } from '../game/rules/roundPowers'
import { getUiState } from '../ui/state/uiState'
import { astronautVariantsForMatch } from './astronautVariants'
import { smoothChasePose, type ChasePose } from './chaseMotion'

const powers = new Map<string, Entity>()
const shadows = new Map<
  string,
  { entity: Entity; label: Entity; background: Entity; opacity: number; pose: ChasePose }
>()
export function clearArenaPowers() {
  for (const entity of powers.values()) engine.removeEntityWithChildren(entity)
  for (const { entity } of shadows.values()) engine.removeEntityWithChildren(entity)
  powers.clear()
  shadows.clear()
}
/** Presentation of server-owned pickups/decoys only; no local contact or points. */
export function updateArenaPowers(parent: Entity, dt: number) {
  const state = getUiState()
  const now = state.snapshotServerNow + Math.max(0, Date.now() - state.snapshotReceivedAtMs) / 1000
  const arena = state.phase === 'HOLDING' ? state.arena : null
  const models: Array<{
    id: string
    name: string
    x: number
    y: number
    z: number
    size: number
    yaw: number
    label?: string
  }> = []
  for (const p of arena?.powers ?? [])
    models.push({
      id: p.id,
      name: p.type === 'TURBO' ? 'turbo' : 'echo',
      x: p.x,
      y: 0.9 + Math.sin(now * 3) * 0.12,
      z: p.z,
      size: 0.76,
      yaw: Math.sin(now * 1.6) * 28,
      label: CHASE_CARD_DETAILS[p.type].name
    })
  for (const t of arena?.traps ?? [])
    models.push({
      id: t.id,
      name: 'decoy_coin',
      x: t.x,
      y: 0.55 + Math.sin(now * 2.5 + t.x) * 0.05,
      z: t.z,
      size: 0.4,
      yaw: now * 60
    })
  for (const a of arena?.anchors ?? []) {
    const t = Math.max(0, Math.min(1, (now - a.at) / (a.endsAt - a.at)))
    models.push({
      id: a.id,
      name: 'anchor',
      x: a.x + (a.toX - a.x) * t,
      y: 0.9,
      z: a.z + (a.toZ - a.z) * t,
      size: 0.22,
      yaw: now * 360
    })
  }
  for (const p of arena?.players ?? [])
    if (
      p.camouflaged &&
      (p.seatId === state.localSeatId ||
        p.invisibleUntil <= now ||
        (arena?.players[state.localSeatId ?? -1]?.vaccinatedUntil ?? 0) > now)
    )
      models.push({ id: 'camo-' + p.seatId, name: 'camo', x: p.x, y: SUIT_FLOOR_Y, z: p.z, size: 1, yaw: 0 })
  for (const [id, e] of powers)
    if (!models.some((m) => m.id === id)) {
      engine.removeEntityWithChildren(e)
      powers.delete(id)
    }
  for (const m of models) {
    let e = powers.get(m.id)
    if (e === undefined) {
      e = engine.addEntity()
      powers.set(m.id, e)
      Transform.create(e, { parent, scale: Vector3.create(m.size, m.size, m.size) })
      GltfContainer.create(e, {
        src:
          m.name === 'camo'
            ? 'assets/Models/environment/ship-props/prop-04.glb'
            : 'assets/Models/powers/' + m.name + '.glb',
        visibleMeshesCollisionMask: 0,
        invisibleMeshesCollisionMask: 0
      })
      if (m.label) {
        const label = engine.addEntity()
        Transform.create(label, {
          parent: e,
          position: Vector3.create(0, 0.65, 0),
          scale: Vector3.create(0.16, 0.16, 0.16)
        })
        Billboard.create(label, { billboardMode: BillboardMode.BM_ALL })
        TextShape.create(label, {
          text: m.label,
          fontSize: 3,
          textColor: Color4.create(0.75, 0.55, 1, 1),
          outlineColor: Color3.Black(),
          outlineWidth: 0.02
        })
      }
    }
    const tr = Transform.getMutable(e)
    tr.position = Vector3.create(m.x, m.y, m.z)
    tr.rotation = Quaternion.fromEulerDegrees(0, m.yaw, 0)
  }
  const activeShadows = state.phase === 'HOLDING' ? (state.arena?.shadows ?? []) : []
  for (const [id, { entity }] of shadows)
    if (!activeShadows.some((shadow) => shadow.id === id)) {
      engine.removeEntityWithChildren(entity)
      shadows.delete(id)
    }
  const variants = astronautVariantsForMatch(state.matchId)
  const viewer = state.localSeatId === null ? undefined : state.arena?.players[state.localSeatId]
  for (const shadow of activeShadows) {
    let actor = shadows.get(shadow.id)
    if (!actor) {
      const entity = engine.addEntity()
      Transform.create(entity, { parent, position: Vector3.create(shadow.x, SUIT_FLOOR_Y, shadow.z) })
      GltfContainer.create(entity, {
        src: variants[shadow.owner],
        visibleMeshesCollisionMask: 0,
        invisibleMeshesCollisionMask: 0
      })
      Animator.create(entity, { states: [{ clip: 'AST_RUNNING', playing: true, loop: true, speed: 1, weight: 1 }] })
      const label = engine.addEntity()
      Transform.create(label, {
        parent: entity,
        position: Vector3.create(0, 1.712, 0),
        scale: Vector3.create(0.045, 0.045, 0.045)
      })
      Billboard.create(label, { billboardMode: BillboardMode.BM_ALL })
      TextShape.create(label, {
        text: '',
        fontSize: 10,
        textColor: Color4.White(),
        outlineColor: Color3.Black(),
        outlineWidth: 0.12,
        width: 5,
        height: 0.8
      })
      const background = engine.addEntity()
      Transform.create(background, {
        parent: label,
        position: Vector3.create(0, 0, 0.035),
        scale: Vector3.create(4.875, 1.175, 1)
      })
      MeshRenderer.setPlane(background)
      Material.setBasicMaterial(background, {
        texture: Material.Texture.Common({ src: 'assets/Images/ui/az_ui_nameplate_pill_v001.png' }),
        diffuseColor: Color4.White(),
        alphaTest: 0.02
      })
      actor = { entity, label, background, opacity: 1, pose: { x: shadow.x, z: shadow.z, yaw: shadow.yaw } }
      shadows.set(shadow.id, actor)
    }
    const transform = Transform.getMutable(actor.entity)
    actor.pose = smoothChasePose(actor.pose, shadow, dt)
    transform.position = Vector3.create(actor.pose.x, SUIT_FLOOR_Y, actor.pose.z)
    transform.rotation = Quaternion.fromEulerDegrees(0, (actor.pose.yaw * 180) / Math.PI, 0)
    const identified = shadow.owner === state.localSeatId || (viewer?.vaccinatedUntil ?? 0) > state.snapshotServerNow
    TextShape.getMutable(actor.label).text =
      `${state.seats[shadow.owner]?.displayName ?? 'CREW'}${identified ? ' · SHADOW' : ''}`
    Transform.getMutable(actor.background).scale.x = Math.min(
      7.75,
      Math.max(3.125, (1.15 + TextShape.getMutable(actor.label).text.length * 0.34) * 1.25)
    )
    const human = !state.seats[shadow.owner]?.isBot
    TextShape.getMutable(actor.label).textColor = human
      ? Color4.create(0.72, 0.36, 1, actor.opacity)
      : Color4.create(1, 1, 1, actor.opacity)
    const opacity = Math.round(shadowOpacity(now, shadow.endsAt) * 20) / 20
    if (opacity !== actor.opacity) {
      actor.opacity = opacity
      // Blink the decoy during expiry without overriding a skinned renderer's material.
      VisibilityComponent.createOrReplace(actor.entity, { visible: opacity >= 0.5 })
      TextShape.getMutable(actor.label).textColor = human
        ? Color4.create(0.72, 0.36, 1, opacity)
        : Color4.create(1, 1, 1, opacity)
      Material.setBasicMaterial(actor.background, {
        texture: Material.Texture.Common({ src: 'assets/Images/ui/az_ui_nameplate_pill_v001.png' }),
        diffuseColor: Color4.create(1, 1, 1, opacity),
        alphaTest: 0.02
      })
    }
  }
}
