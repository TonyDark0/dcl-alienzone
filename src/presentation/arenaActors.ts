import { UI_IMAGES, REACTION_IMAGES, REACTION_ALPHA_IMAGES } from '../config/uiAssets'
import {
  Animator,
  Billboard,
  BillboardMode,
  engine,
  GltfContainer,
  Material,
  MeshRenderer,
  TextAlignMode,
  TextShape,
  Transform,
  VisibilityComponent,
  type Entity
} from '@dcl/sdk/ecs'
import { Color3, Color4, Quaternion, Vector3 } from '@dcl/sdk/math'

import type { MatchPhase, SeatId } from '../game/model/types'
import type { UiSeatNotice, UiSeatPassCue, UiSeatReaction, UiSeatView } from '../ui/state/uiState'
import { ASSET_PATHS } from './assetManifest'
import { blendToAnimation, cancelAnimationBlend } from './animationBlend'
import { astronautVariantsForMatch } from './astronautVariants'
import { ALIEN_CLIPS, ASTRONAUT_CLIP_SECONDS } from './animationClips'
import { getUiState } from '../ui/state/uiState'
import { locomotionFor, chaseSpeedMultiplier } from '../game/rules/chase'
import { projectChasePlayer, smoothChasePose, type ChasePose } from './chaseMotion'
import { AVAILABLE_RUNNING_CLIPS, runningAnimation } from './runningAnimation'
import { suitModel, suitNameColor } from './astronautMaterialEffects'
import { noticeAnimation, NOTICE_ANIMATION_SECONDS } from './noticeAnimation'

import { SUIT_FLOOR_Y } from './suitHeight'
const ARENA_CENTER = Vector3.create(16, SUIT_FLOOR_Y, 16)
const SEAT_RADIUS = 2.0825
const ASTRONAUT_SCALE = Vector3.create(1, 1, 1)
// Durations exported in all eight astronaut variants (seconds).
const PASS_CLIP_SECONDS = ASTRONAUT_CLIP_SECONDS.AST_PASS
const RING_OFFSET_RADIANS = (5 * Math.PI) / 180
const LOCAL_ROTATION_OFFSET = Quaternion.fromEulerDegrees(0, 0, 0)
const NAME_LABEL_HEIGHT = 1.712
const NOTICE_LABEL_HEIGHT = 1.852
const REACTION_ICON_HEIGHT = 2.02
const NAME_LABEL_SCALE = Vector3.create(0.045, 0.045, 0.045)
const REACTION_ICON_SCALE = Vector3.create(0.352, 0.352, 0.352)
const HIDDEN_SCALE = Vector3.create(0, 0, 0)
const NOTICE_LABEL_SCALE = Vector3.create(0.055, 0.055, 0.055)
const REACTION_ANIMATION_SECONDS = 1.5
const POINTS_NOTICE_COLOR = Color4.create(0.67, 1, 0.34, 1)
const COIN_NOTICE_COLOR = Color4.create(1, 0.94, 0.3, 1)
const CARD_NOTICE_COLOR = Color4.create(0.18, 0.9, 1, 1)
const PENALTY_NOTICE_COLOR = Color4.create(1, 0.25, 0.38, 1)
const HOLD_BLEND_SECONDS = 0.3
const PASS_ENTER_BLEND_SECONDS = 0.12
const PASS_EXIT_BLEND_SECONDS = 0.22
const TAKEOVER_ENTER_BLEND_SECONDS = 0
const TAKEOVER_EXIT_BLEND_SECONDS = 0.75

interface SeatActors {
  seatId: SeatId
  astronaut: Entity
  baseModel: string
  nameLabel: Entity
  nameBackground: Entity
  reactionIcon: Entity
  noticeLabel: Entity
  alienTimer: Entity
  wasConcealed: boolean
  displayedPose: ChasePose
  displayedNameColor?: Color4
  displayedName: string
  displayedReaction: string
  displayedReactionPresentationId: number
  reactionElapsedSeconds: number
  currentAstronautClip: string
  displayedPassSequence: number
  passElapsedSeconds: number
  displayedNotice: string
  displayedNoticeSequence: number
  noticeElapsedSeconds: number
  noticeIsCoin: boolean
}

let actors: SeatActors[] = []
let takeoverSeatId: SeatId | null = null

function astronautStates() {
  return [
    { clip: 'AST_IDLE_STANDING', playing: true, loop: true, weight: 1 },
    { clip: 'AST_TAKEOVER', playing: false, speed: 2, loop: true, weight: 0 },
    { clip: 'AST_HOLD_SAFE', playing: false, loop: true, weight: 0 },
    { clip: 'AST_PASS', playing: false, loop: false, weight: 0 },
    ...AVAILABLE_RUNNING_CLIPS.map((clip) => ({ clip, playing: false, loop: true, weight: 0 }))
  ]
}

function seatAnchor(index: number) {
  const angle = (Math.PI * 2 * index) / 8 + RING_OFFSET_RADIANS
  const position = Vector3.create(
    ARENA_CENTER.x + Math.sin(angle) * SEAT_RADIUS,
    ARENA_CENTER.y,
    ARENA_CENTER.z + Math.cos(angle) * SEAT_RADIUS
  )

  return {
    position,
    rotation: Quaternion.multiply(Quaternion.fromLookAt(position, ARENA_CENTER), LOCAL_ROTATION_OFFSET)
  }
}

function addNameBackground(parent: Entity): Entity {
  const background = engine.addEntity()
  Transform.create(background, {
    parent,
    position: Vector3.create(0, 0, 0.035),
    scale: Vector3.create(4.875, 1.175, 1)
  })
  MeshRenderer.setPlane(background)
  Material.setBasicMaterial(background, {
    texture: Material.Texture.Common({ src: UI_IMAGES.nameplate }),
    diffuseColor: Color4.White(),
    alphaTest: 0.02
  })
  return background
}

function nameplateWidth(text: string): number {
  return Math.min(7.75, Math.max(3.125, (1.15 + text.length * 0.34) * 1.25))
}

function reactionTexture(value: string): string {
  if (value === 'HA!') return REACTION_IMAGES['HA!']
  if (value === 'NO!') return REACTION_IMAGES['NO!']
  return REACTION_IMAGES['PASS!']
}

function setReactionMaterial(entity: Entity, src: string, opacity: number): void {
  const reaction = Object.keys(REACTION_IMAGES).find(
    (key) => REACTION_IMAGES[key as keyof typeof REACTION_IMAGES] === src
  )
  const alphaSrc = REACTION_ALPHA_IMAGES[(reaction ?? 'PASS!') as keyof typeof REACTION_ALPHA_IMAGES]
  Material.setBasicMaterial(entity, {
    texture: Material.Texture.Common({ src }),
    alphaTexture: Material.Texture.Common({ src: alphaSrc }),
    diffuseColor: Color4.create(1, 1, 1, opacity),
    alphaTest: 0.02,
    castShadows: false
  })
}

export function getSeatWorldPosition(seatId: SeatId): Vector3 {
  const runner = getUiState().arena?.players[seatId]
  if (runner && runner.invisibleUntil <= getUiState().snapshotServerNow)
    return Vector3.create(runner.x, SUIT_FLOOR_Y, runner.z)
  const actor = actors.find((candidate) => candidate.seatId === seatId)
  const position = actor ? Transform.get(actor.astronaut).position : seatAnchor(seatId).position
  return Vector3.create(position.x, position.y, position.z)
}

export function getRenderedSeatPose(seatId: SeatId): { x: number; z: number; yaw: number } | null {
  const actor = actors.find((candidate) => candidate.seatId === seatId)
  if (!actor) return null
  return { ...actor.displayedPose }
}

export function createArenaActors(root: Entity, matchId: string): void {
  if (actors.length > 0) return
  const astronautVariants = astronautVariantsForMatch(matchId)

  actors = Array.from({ length: 8 }, (_, index) => {
    const seatId = index as SeatId
    const anchor = seatAnchor(index)

    const astronaut = engine.addEntity()
    Transform.create(astronaut, {
      parent: root,
      position: anchor.position,
      rotation: anchor.rotation,
      scale: ASTRONAUT_SCALE
    })
    const baseModel = astronautVariants[index] ?? ASSET_PATHS.astronaut
    GltfContainer.create(astronaut, {
      src: baseModel,
      visibleMeshesCollisionMask: 0,
      invisibleMeshesCollisionMask: 0
    })
    Animator.create(astronaut, { states: astronautStates() })

    const nameLabel = engine.addEntity()
    Transform.create(nameLabel, {
      parent: root,
      position: Vector3.create(anchor.position.x, anchor.position.y + NAME_LABEL_HEIGHT, anchor.position.z),
      scale: NAME_LABEL_SCALE
    })
    Billboard.create(nameLabel, { billboardMode: BillboardMode.BM_ALL })
    const nameBackground = addNameBackground(nameLabel)
    TextShape.create(nameLabel, {
      text: `SEAT ${index + 1}`,
      fontSize: 10,
      textAlign: TextAlignMode.TAM_MIDDLE_CENTER,
      width: 5,
      height: 0.8,
      textColor: Color4.White(),
      outlineColor: Color3.Black(),
      outlineWidth: 0.12
    })

    const reactionIcon = engine.addEntity()
    Transform.create(reactionIcon, {
      parent: root,
      position: Vector3.create(anchor.position.x, anchor.position.y + REACTION_ICON_HEIGHT, anchor.position.z),
      scale: HIDDEN_SCALE
    })
    Billboard.create(reactionIcon, { billboardMode: BillboardMode.BM_ALL })
    MeshRenderer.setPlane(reactionIcon)
    setReactionMaterial(reactionIcon, REACTION_IMAGES['PASS!'], 0)

    const noticeLabel = engine.addEntity()
    Transform.create(noticeLabel, {
      parent: root,
      position: Vector3.create(anchor.position.x, anchor.position.y + NOTICE_LABEL_HEIGHT, anchor.position.z),
      scale: NOTICE_LABEL_SCALE
    })
    Billboard.create(noticeLabel, { billboardMode: BillboardMode.BM_ALL })
    TextShape.create(noticeLabel, {
      text: '',
      fontSize: 20,
      textAlign: TextAlignMode.TAM_MIDDLE_CENTER,
      width: 7,
      height: 1.4,
      textColor: POINTS_NOTICE_COLOR,
      outlineColor: Color3.Black(),
      outlineWidth: 0.14
    })

    const alienTimer = engine.addEntity()
    Transform.create(alienTimer, { parent: root, position: Vector3.create(anchor.position.x, 2.52, anchor.position.z) })
    Billboard.create(alienTimer, { billboardMode: BillboardMode.BM_ALL })
    TextShape.create(alienTimer, {
      text: '',
      fontSize: 2,
      textColor: Color4.White(),
      outlineColor: Color3.Black(),
      outlineWidth: 0.15
    })

    return {
      seatId,
      astronaut,
      baseModel,
      nameLabel,
      nameBackground,
      reactionIcon,
      noticeLabel,
      alienTimer,
      wasConcealed: false,
      displayedPose: {
        x: anchor.position.x,
        z: anchor.position.z,
        yaw: (Math.PI * 2 * index) / 8 + RING_OFFSET_RADIANS + Math.PI
      },
      displayedName: '',
      displayedReaction: '',
      displayedReactionPresentationId: 0,
      reactionElapsedSeconds: REACTION_ANIMATION_SECONDS,
      currentAstronautClip: 'AST_IDLE_STANDING',
      displayedPassSequence: -1,
      passElapsedSeconds: PASS_CLIP_SECONDS,
      displayedNotice: '',
      displayedNoticeSequence: -1,
      noticeElapsedSeconds: NOTICE_ANIMATION_SECONDS,
      noticeIsCoin: false
    }
  })

  takeoverSeatId = null
}

function noticeColor(tone: UiSeatNotice['tone']): Color4 {
  if (tone === 'PENALTY') return PENALTY_NOTICE_COLOR
  if (tone === 'CARD') return CARD_NOTICE_COLOR
  return POINTS_NOTICE_COLOR
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

function animateNotice(actor: SeatActors, deltaSeconds: number, tone: UiSeatNotice['tone']): void {
  actor.noticeElapsedSeconds = Math.min(
    NOTICE_ANIMATION_SECONDS,
    actor.noticeElapsedSeconds + Math.max(0, deltaSeconds)
  )
  const { visibility, scale, rise, height, outline } = noticeAnimation(actor.noticeElapsedSeconds, actor.noticeIsCoin)
  const transform = Transform.getMutable(actor.noticeLabel)
  transform.position.y = height + rise + 0.2
  transform.scale = Vector3.create(
    NOTICE_LABEL_SCALE.x * scale,
    NOTICE_LABEL_SCALE.y * scale,
    NOTICE_LABEL_SCALE.z * scale
  )
  const color = actor.noticeIsCoin ? COIN_NOTICE_COLOR : noticeColor(tone)
  const label = TextShape.getMutable(actor.noticeLabel)
  label.textColor = Color4.create(color.r, color.g, color.b, visibility)
  label.outlineWidth = outline
}

function animateReaction(actor: SeatActors, deltaSeconds: number): void {
  actor.reactionElapsedSeconds = Math.min(
    REACTION_ANIMATION_SECONDS,
    actor.reactionElapsedSeconds + Math.max(0, deltaSeconds)
  )
  const elapsed = actor.reactionElapsedSeconds
  const enter = clamp01(elapsed / 0.18)
  const exit = clamp01((elapsed - 1.05) / (REACTION_ANIMATION_SECONDS - 1.05))
  const visibility = Math.min(enter, 1 - exit)
  const scale = 0.5 + visibility * 0.5
  const rise = clamp01(elapsed / REACTION_ANIMATION_SECONDS) * 0.12
  const transform = Transform.getMutable(actor.reactionIcon)
  transform.position.y = REACTION_ICON_HEIGHT + rise
  transform.scale =
    visibility <= 0
      ? HIDDEN_SCALE
      : Vector3.create(REACTION_ICON_SCALE.x * scale, REACTION_ICON_SCALE.y * scale, REACTION_ICON_SCALE.z * scale)
  Material.getFlatMutable(actor.reactionIcon).diffuseColor = Color4.create(1, 1, 1, visibility)
}

function updateActorLabels(
  deltaSeconds: number,
  seats: readonly UiSeatView[],
  reactions: readonly UiSeatReaction[],
  notices: readonly UiSeatNotice[]
): void {
  for (const actor of actors) {
    const seat = seats.find((candidate) => candidate.id === actor.seatId)
    const nextName = seat?.displayName?.trim() || `SEAT ${actor.seatId + 1}`
    const reaction = reactions.find((candidate) => candidate.seatId === actor.seatId)
    if (nextName !== actor.displayedName) {
      actor.displayedName = nextName
      const label = TextShape.getMutable(actor.nameLabel)
      const visibleLabel = nextName.slice(0, 20)
      label.text = visibleLabel
      const background = Transform.getMutable(actor.nameBackground)
      background.scale = Vector3.create(nameplateWidth(visibleLabel), 1.175, 1)
    }

    if (reaction && reaction.presentationId !== actor.displayedReactionPresentationId) {
      actor.displayedReaction = reaction.value
      actor.displayedReactionPresentationId = reaction.presentationId
      actor.reactionElapsedSeconds = 0
      setReactionMaterial(actor.reactionIcon, reactionTexture(reaction.value), 0)
    }
    animateReaction(actor, deltaSeconds)

    const activeNotices = notices
      .filter((candidate) => candidate.seatId === actor.seatId)
      .sort((a, b) => a.sequence - b.sequence)
    const activeNotice = activeNotices[activeNotices.length - 1]
    if (activeNotice && activeNotice.sequence !== actor.displayedNoticeSequence) {
      actor.displayedNoticeSequence = activeNotice.sequence
      actor.displayedNotice = activeNotice.text
      actor.noticeElapsedSeconds = 0
      actor.noticeIsCoin = activeNotice.source === 'COIN'
      TextShape.getMutable(actor.noticeLabel).text = activeNotice.text
    }
    const noticeTone = activeNotice?.tone ?? 'POINTS'
    animateNotice(actor, deltaSeconds, noticeTone)
    if (!activeNotice && actor.noticeElapsedSeconds >= NOTICE_ANIMATION_SECONDS && actor.displayedNotice !== '') {
      actor.displayedNotice = ''
      TextShape.getMutable(actor.noticeLabel).text = ''
    }
  }
}

export function clearArenaActors(): void {
  for (const actor of actors) {
    cancelAnimationBlend(actor.astronaut)
  }
  for (const alien of alienModels.values()) {
    cancelAnimationBlend(alien.entity)
    engine.removeEntity(alien.entity)
  }
  alienModels.clear()
  actors = []
  takeoverSeatId = null
}

function blendSuit(actor: SeatActors, from: string, to: string, seconds: number) {
  blendToAnimation(actor.astronaut, from, to, seconds)
}

function baselineClip(actor: SeatActors, seats: readonly UiSeatView[]): string {
  return 'AST_IDLE_STANDING'
}

function updateTakeover(victimSeatId: SeatId | null, seats: readonly UiSeatView[]): void {
  if (victimSeatId === takeoverSeatId) return

  if (takeoverSeatId !== null) {
    const previous = actors.find((actor) => actor.seatId === takeoverSeatId)
    if (previous) {
      const nextClip = baselineClip(previous, seats)
      blendSuit(previous, previous.currentAstronautClip, nextClip, TAKEOVER_EXIT_BLEND_SECONDS)
      previous.currentAstronautClip = nextClip
    }
  }

  takeoverSeatId = victimSeatId
  if (victimSeatId === null) return

  const next = actors.find((actor) => actor.seatId === victimSeatId)
  if (!next) return
  blendSuit(next, next.currentAstronautClip, 'AST_TAKEOVER', TAKEOVER_ENTER_BLEND_SECONDS)
  next.currentAstronautClip = 'AST_TAKEOVER'
  next.passElapsedSeconds = PASS_CLIP_SECONDS
}

const alienModels = new Map<string, { entity: Entity; clip: string }>()

// Palm midpoint sampled from the grounded takeover cycle, in suit-local metres.
const attackGrip = [
  [-0.03, 0.54, -0.23],
  [-0.02, 0.48, -0.27],
  [-0.03, 0.47, -0.3],
  [-0.02, 0.45, -0.32],
  [-0.04, 0.46, -0.33],
  [-0.04, 0.44, -0.35],
  [-0.05, 0.48, -0.3],
  [-0.08, 0.54, -0.25],
  [-0.07, 0.55, -0.2],
  [-0.04, 0.53, -0.24],
  [-0.03, 0.54, -0.23]
]
let attackElapsed = 0
function attackGripPosition() {
  const index = (((attackElapsed * 2) / 3.8) % 1) * (attackGrip.length - 1)
  const a = attackGrip[Math.floor(index)],
    b = attackGrip[Math.floor(index) + 1]
  const t = index % 1
  return Vector3.create(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + 0.14)
}
function updateAlienModels(phase: MatchPhase) {
  const state = getUiState()
  for (const id of ['ORIGINAL', 'ECHO']) {
    const held = state.aliens.find((alien) => alien.id === id)
    const attacking = phase === 'TAKEOVER' && id === 'ORIGINAL'
    const seatId = attacking ? state.takeoverVictimSeatId : held?.holderSeatId
    const actor = actors.find((a) => a.seatId === seatId)
    let model = alienModels.get(id)
    if (
      !actor ||
      (!attacking && phase !== 'HOLDING') ||
      VisibilityComponent.getOrNull(actor.astronaut)?.visible === false
    ) {
      if (model) VisibilityComponent.createOrReplace(model.entity, { visible: false })
      continue
    }
    const now = state.snapshotServerNow + Math.max(0, Date.now() - state.snapshotReceivedAtMs) / 1000
    const flight = !attacking && state.arena?.shots?.find((shot) => shot.alienId === id && shot.endsAt > now)
    const clip = attacking
      ? ALIEN_CLIPS.takeover
      : flight
        ? ALIEN_CLIPS.passFlight
        : state.threat === 'CRITICAL'
          ? ALIEN_CLIPS.critical
          : state.threat === 'DANGER'
            ? ALIEN_CLIPS.agitated
            : ALIEN_CLIPS.heldHappy
    if (!model) {
      const entity = engine.addEntity()
      Transform.create(entity, { parent: actor.astronaut })
      GltfContainer.create(entity, {
        src: ASSET_PATHS.alien,
        visibleMeshesCollisionMask: 0,
        invisibleMeshesCollisionMask: 0
      })
      Animator.create(entity, {
        states: Object.values(ALIEN_CLIPS).map((name) => ({
          clip: name,
          playing: name === clip,
          weight: name === clip ? 1 : 0,
          loop: name !== ALIEN_CLIPS.takeover
        }))
      })
      model = { entity, clip }
      alienModels.set(id, model)
    }
    if (VisibilityComponent.getOrNull(model.entity)?.visible !== true)
      VisibilityComponent.createOrReplace(model.entity, { visible: true })
    const tr = Transform.getMutable(model.entity)
    tr.parent = actor.astronaut
    // Midpoint of the two middle-finger bases sampled throughout AST_RUNNING_ALIEN,
    // lowered by the scaled mantle's centre height so the palms cradle its sides.
    tr.position = attacking ? attackGripPosition() : Vector3.create(-0.04, 0.93, 0.36)
    tr.rotation = Quaternion.fromEulerDegrees(0, attacking ? 180 : 0, 0)
    if (flight) {
      const t = clamp01((now - flight.at) / (flight.endsAt - flight.at))
      const dx = flight.toX - flight.x
      const dz = flight.toZ - flight.z
      tr.parent = Transform.get(actor.astronaut).parent
      tr.position = Vector3.create(flight.x + dx * t, SUIT_FLOOR_Y + 0.93 + 1.6 * t * (1 - t), flight.z + dz * t)
      tr.rotation = Quaternion.fromEulerDegrees(0, (Math.atan2(dx, dz) * 180) / Math.PI, 0)
    }
    tr.scale = Vector3.create(1.22, 1.22, 1.22)
    if (model.clip !== clip) {
      blendToAnimation(model.entity, model.clip, clip, 0.12)
      model.clip = clip
    }
  }
}

function updateRunningActors(deltaSeconds: number, phase: MatchPhase, passCues: readonly UiSeatPassCue[]): void {
  const state = getUiState()
  if (!state.arena) return
  const now = state.snapshotServerNow + Math.max(0, Date.now() - state.snapshotReceivedAtMs) / 1000
  for (const actor of actors) {
    const authoritativePlayer = state.arena.players[actor.seatId]
    if (!authoritativePlayer) continue
    const player =
      phase === 'HOLDING'
        ? projectChasePlayer(
            authoritativePlayer,
            state.arena.motion?.find((input) => input.seatId === actor.seatId),
            state.snapshotServerNow,
            Math.max(0, now - state.snapshotServerNow)
          )
        : authoritativePlayer
    const seat = state.seats.find((candidate) => candidate.id === actor.seatId)
    const localPlayer = state.localSeatId === null ? undefined : state.arena.players[state.localSeatId]
    const reveals = (localPlayer?.vaccinatedUntil ?? 0) > state.snapshotServerNow
    const invisible = phase === 'HOLDING' && player.invisibleUntil > now && (!reveals || !!seat?.isLocal)
    const carrier =
      (phase === 'TAKEOVER' && state.takeoverVictimSeatId === actor.seatId) ||
      (phase === 'HOLDING' && state.aliens.some((alien) => alien.holderSeatId === actor.seatId))
    const visible = (!invisible || !!seat?.isLocal) && !player.camouflaged
    const showOutline = carrier && !invisible && !player.camouflaged
    const locallyInvisible = invisible && !!seat?.isLocal
    const frozen = phase === 'HOLDING' && player.frozenUntil > now && (player.vaccinatedUntil ?? 0) <= now
    const model = suitModel(actor.baseModel, frozen, locallyInvisible, showOutline)
    if (GltfContainer.get(actor.astronaut).src !== model) {
      GltfContainer.getMutable(actor.astronaut).src = model
    }
    const color = suitNameColor(seat?.isBot ?? true, frozen, locallyInvisible)
    if (actor.displayedNameColor !== color) {
      TextShape.getMutable(actor.nameLabel).textColor = color
      actor.displayedNameColor = color
    }
    for (const entity of [
      actor.astronaut,
      actor.nameLabel,
      actor.nameBackground,
      actor.reactionIcon,
      actor.noticeLabel,
      actor.alienTimer
    ])
      if (VisibilityComponent.getOrNull(entity)?.visible !== visible)
        VisibilityComponent.createOrReplace(entity, { visible })
    if (!visible) {
      if (player.camouflaged && !invisible) actor.displayedPose = { x: player.x, z: player.z, yaw: player.yaw }
      actor.wasConcealed = true
      continue
    }
    const transform = Transform.getMutable(actor.astronaut)
    actor.displayedPose = smoothChasePose(
      actor.displayedPose,
      player,
      deltaSeconds,
      phase !== 'HOLDING' || actor.wasConcealed
    )
    actor.wasConcealed = false
    transform.position.x = actor.displayedPose.x
    transform.position.z = actor.displayedPose.z
    transform.rotation = Quaternion.fromEulerDegrees(0, (actor.displayedPose.yaw * 180) / Math.PI, 0)
    for (const entity of [actor.nameLabel, actor.reactionIcon, actor.noticeLabel, actor.alienTimer]) {
      const label = Transform.getMutable(entity)
      label.position.x = transform.position.x
      label.position.z = transform.position.z
    }
    const held = state.aliens.find((alien) => alien.holderSeatId === actor.seatId)
    TextShape.getMutable(actor.alienTimer).text = !held
      ? ''
      : state.preciseFuseHidden
        ? '?'
        : `${Math.max(0, Math.ceil(state.fuseRemainingSeconds - (now - state.snapshotServerNow)))}`
    if (phase === 'TAKEOVER' && actor.seatId === state.takeoverVictimSeatId) continue
    const sequence = passCues.reduce(
      (latest, cue) => (cue.seatId === actor.seatId ? Math.max(latest, cue.sequence) : latest),
      actor.displayedPassSequence
    )
    const hasNewPass = sequence > actor.displayedPassSequence
    actor.displayedPassSequence = sequence
    if (phase === 'HOLDING') {
      if (hasNewPass && actor.currentAstronautClip !== 'AST_PASS') {
        blendSuit(actor, actor.currentAstronautClip, 'AST_PASS', PASS_ENTER_BLEND_SECONDS)
        actor.currentAstronautClip = 'AST_PASS'
        actor.passElapsedSeconds = 0
      }
      if (actor.currentAstronautClip === 'AST_PASS') {
        actor.passElapsedSeconds += Math.max(0, deltaSeconds)
        if (actor.passElapsedSeconds < PASS_CLIP_SECONDS - PASS_EXIT_BLEND_SECONDS) continue
      }
    }
    const animation = runningAnimation(
      phase === 'HOLDING' ? locomotionFor(player, !!held, now) : 'IDLE',
      AVAILABLE_RUNNING_CLIPS,
      phase === 'HOLDING' && !!held,
      chaseSpeedMultiplier(player, now)
    )
    if (actor.currentAstronautClip !== animation.clip) {
      blendSuit(
        actor,
        actor.currentAstronautClip,
        animation.clip,
        actor.currentAstronautClip === 'AST_PASS' ? PASS_EXIT_BLEND_SECONDS : 0.18
      )
      actor.currentAstronautClip = animation.clip
    }
    const currentClip = Animator.get(actor.astronaut).states.find((clip) => clip.clip === animation.clip)
    const clip = currentClip?.speed !== animation.speed ? Animator.getClipOrNull(actor.astronaut, animation.clip) : null
    if (clip) {
      clip.speed = animation.speed
    }
  }
}

function updateGameplayAnimations(
  deltaSeconds: number,
  phase: MatchPhase,
  seats: readonly UiSeatView[],
  passCues: readonly UiSeatPassCue[]
): void {
  for (const actor of actors) {
    if (phase === 'TAKEOVER' && actor.seatId === takeoverSeatId) continue

    const latestPass = passCues.filter((cue) => cue.seatId === actor.seatId).sort((a, b) => b.sequence - a.sequence)[0]
    if (latestPass && latestPass.sequence > actor.displayedPassSequence) {
      actor.displayedPassSequence = latestPass.sequence
      blendSuit(actor, actor.currentAstronautClip, 'AST_PASS', PASS_ENTER_BLEND_SECONDS)
      actor.currentAstronautClip = 'AST_PASS'
      actor.passElapsedSeconds = 0
    }

    if (actor.currentAstronautClip === 'AST_PASS') {
      actor.passElapsedSeconds += Math.max(0, deltaSeconds)
      if (actor.passElapsedSeconds < PASS_CLIP_SECONDS - PASS_EXIT_BLEND_SECONDS) continue
      const nextClip = baselineClip(actor, seats)
      blendSuit(actor, 'AST_PASS', nextClip, PASS_EXIT_BLEND_SECONDS)
      actor.currentAstronautClip = nextClip
      continue
    }

    if (phase !== 'HOLDING') continue
    const nextClip = baselineClip(actor, seats)
    if (nextClip === actor.currentAstronautClip) continue
    blendSuit(actor, actor.currentAstronautClip, nextClip, HOLD_BLEND_SECONDS)
    actor.currentAstronautClip = nextClip
  }
}

export function updateArenaActors(
  deltaSeconds: number,
  phase: MatchPhase,
  victimSeatId: SeatId | null,
  seats: readonly UiSeatView[],
  reactions: readonly UiSeatReaction[],
  notices: readonly UiSeatNotice[],
  passCues: readonly UiSeatPassCue[]
): void {
  if (actors.length === 0) return
  updateActorLabels(deltaSeconds, seats, reactions, notices)
  // Load actors during the covered countdown, but show the full intro afterward.
  attackElapsed = phase === 'TAKEOVER' && takeoverSeatId === victimSeatId ? attackElapsed + deltaSeconds : 0
  updateTakeover(phase === 'TAKEOVER' ? victimSeatId : null, seats)
  if (getUiState().arena) {
    updateRunningActors(deltaSeconds, phase, passCues)
    updateAlienModels(phase)
    return
  }
  updateAlienModels(phase)
  updateGameplayAnimations(deltaSeconds, phase, seats, passCues)
}
