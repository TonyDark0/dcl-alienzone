import {
  AvatarModifierArea,
  AvatarModifierType,
  engine,
  Entity,
  InputModifier,
  MeshRenderer,
  Material,
  TouchScreenControls,
  Transform
} from '@dcl/sdk/ecs'
import { Vector3, Color4 } from '@dcl/sdk/math'

import type { MatchPhase } from '../game/model/types'
import { clearArenaActors, createArenaActors, updateArenaActors } from '../presentation/arenaActors'
import { getUiState } from '../ui/state/uiState'
import { clearArenaCoins, updateArenaCoins } from '../presentation/arenaCoins'
import { clearArenaPowers, updateArenaPowers } from '../presentation/arenaPowers'
import { setOrbitCameraActive } from './orbitCamera'

const ARENA_PHASES: MatchPhase[] = [
  'COUNTDOWN',
  'ROUND_START',
  'DECK_SETUP',
  'HOLDING',
  'RESOLVING_CHAIN',
  'TAKEOVER',
  'ROUND_RESULT'
]

let arenaRoot: Entity | null = null
let currentMode: 'LOBBY' | 'MATCH' | null = null

function createAvatarHideArea() {
  const area = engine.addEntity()
  const size = Vector3.create(48, 30, 32)
  Transform.create(area, { position: Vector3.create(24, 15, 16), scale: size })
  AvatarModifierArea.create(area, {
    area: size,
    modifiers: [AvatarModifierType.AMT_HIDE_AVATARS, AvatarModifierType.AMT_DISABLE_PASSPORTS],
    excludeIds: []
  })
}

export function setupSceneLifecycle() {
  InputModifier.createOrReplace(engine.PlayerEntity, {
    mode: InputModifier.Mode.Standard({
      disableAll: false,
      disableWalk: true,
      disableJog: true,
      disableRun: true,
      disableJump: true,
      disableEmote: true,
      disableDoubleJump: true,
      disableGliding: true
    })
  })
  TouchScreenControls.hideAll()
  TouchScreenControls.showJoystick()
  TouchScreenControls.hideCrosshair()
  // A black enclosure around the original room masks the native sky and ground.
  for (const [x, y, z, w, h, d] of [
    [24, 0.012, 16, 47.98, 0.02, 31.98],
    [24, 28, 16, 47.98, 0.02, 31.98],
    [0.016, 14, 16, 0.02, 28, 31.98],
    [47.984, 14, 16, 0.02, 28, 31.98],
    [24, 14, 0.016, 47.98, 28, 0.02],
    [24, 14, 31.984, 47.98, 28, 0.02]
  ]) {
    const surface = engine.addEntity()
    Transform.create(surface, { position: Vector3.create(x, y, z), scale: Vector3.create(w, h, d) })
    MeshRenderer.setBox(surface)
    Material.setBasicMaterial(surface, { diffuseColor: Color4.create(0, 0, 0, 1) })
  }
  createAvatarHideArea()
}

export function updateSceneLifecycle(phase: MatchPhase, deltaSeconds: number) {
  const matchActive = ARENA_PHASES.includes(phase)
  // Engage the gameplay camera behind the opaque three-second countdown so
  // the room is revealed from its final pose with no visible camera move.
  setOrbitCameraActive(phase === 'COUNTDOWN' || matchActive)
  const nextMode = matchActive ? 'MATCH' : 'LOBBY'
  if (nextMode === currentMode) {
    if (matchActive) {
      const state = getUiState()
      updateArenaCoins(arenaRoot!, phase, state.arena?.coins ?? [], deltaSeconds)
      updateArenaPowers(arenaRoot!, deltaSeconds)
      updateArenaActors(
        deltaSeconds,
        phase,
        state.takeoverVictimSeatId,
        state.seats,
        state.seatReactions,
        state.seatNotices,
        state.seatPassCues
      )
    }
    return
  }
  currentMode = nextMode

  if (matchActive) {
    if (arenaRoot === null) {
      arenaRoot = engine.addEntity()
      Transform.create(arenaRoot, { position: Vector3.Zero() })
      createArenaActors(arenaRoot, getUiState().matchId)
    }
    const state = getUiState()
    updateArenaCoins(arenaRoot, phase, state.arena?.coins ?? [], deltaSeconds)
    updateArenaPowers(arenaRoot, deltaSeconds)
    updateArenaActors(
      deltaSeconds,
      phase,
      state.takeoverVictimSeatId,
      state.seats,
      state.seatReactions,
      state.seatNotices,
      state.seatPassCues
    )
    return
  }

  if (arenaRoot !== null) {
    clearArenaCoins()
    clearArenaPowers()
    clearArenaActors()
    engine.removeEntityWithChildren(arenaRoot)
    arenaRoot = null
  }
}
