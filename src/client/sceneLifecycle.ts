import {
  AvatarModifierArea,
  AvatarModifierType,
  engine,
  Entity,
  InputAction,
  InputModifier,
  LightSource,
  MeshRenderer,
  Material,
  TouchScreenControls,
  Transform
} from '@dcl/sdk/ecs'
import { Vector3, Color3, Color4 } from '@dcl/sdk/math'
import { isMobile } from '@dcl/sdk/platform'
import { TUTORIAL_ICONS } from '../config/uiAssets'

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

const gamepadActions = [
  InputAction.IA_POINTER,
  InputAction.IA_PRIMARY,
  InputAction.IA_SECONDARY,
  InputAction.IA_JUMP,
  InputAction.IA_ACTION_3,
  InputAction.IA_ACTION_4,
  InputAction.IA_ACTION_5,
  InputAction.IA_ACTION_6
]
let touchControlsVisible = false
let mobileFill: Entity | null = null

function setTouchControls(visible: boolean) {
  const touchInputs = gamepadActions.map((inputAction) => {
    const icon =
      inputAction === InputAction.IA_PRIMARY
        ? TUTORIAL_ICONS.throw
        : inputAction === InputAction.IA_SECONDARY
          ? TUTORIAL_ICONS.deck
          : undefined
    return { inputAction, hide: !visible || !icon, icon: icon ? Material.Texture.Common({ src: icon }) : undefined }
  })
  TouchScreenControls.createOrReplace(engine.RootEntity, {
    touchInputs,
    hideJoystick: !visible,
    hideCrosshair: true,
    mainAction: InputAction.IA_PRIMARY
  })
  touchControlsVisible = visible
}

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
  setTouchControls(false)
  // Mask the native sky and ground outside the ship.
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
    Material.setBasicMaterial(surface, {
      diffuseColor: isMobile() ? Color4.create(0.025, 0.05, 0.09, 1) : Color4.Black()
    })
  }
  createAvatarHideArea()
}

export function updateSceneLifecycle(phase: MatchPhase, deltaSeconds: number) {
  const state = getUiState()
  const mobile = isMobile()
  const touchVisible = mobile && phase === 'HOLDING' && state.localSeatId !== null
  if (touchVisible !== touchControlsVisible) setTouchControls(touchVisible)
  const matchActive = ARENA_PHASES.includes(phase)
  if (mobile && matchActive) {
    if (mobileFill === null) {
      mobileFill = engine.addEntity()
      Transform.create(mobileFill, { position: Vector3.create(16, 4.5, 16) })
      LightSource.create(mobileFill, {
        type: LightSource.Type.Point({}),
        color: Color3.create(0.86, 0.92, 1),
        intensity: 2_500,
        range: 14,
        shadow: false
      })
    }
    const focusSeat = phase === 'TAKEOVER' ? state.takeoverVictimSeatId : state.localSeatId
    const focus = focusSeat === null ? undefined : state.arena?.players[focusSeat]
    if (focus) {
      const at = Transform.get(mobileFill).position
      if (Math.hypot(focus.x - at.x, focus.z - at.z) >= 0.65) {
        Transform.getMutable(mobileFill).position = Vector3.create(focus.x, 4.5, focus.z)
      }
    }
  } else if (mobileFill !== null) {
    engine.removeEntity(mobileFill)
    mobileFill = null
  }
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
        state.seatNotices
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
      state.seatNotices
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
