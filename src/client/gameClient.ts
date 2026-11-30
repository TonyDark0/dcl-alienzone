import { BOOT_TIMEOUT_MS, preloadSceneAssets } from './scenePreload'
import { engine } from '@dcl/sdk/ecs'
import { getPlayer } from '@dcl/sdk/src/players'

import type { AlienId, CardCategory } from '../game/model/types'
import type { MatchSnapshot } from '../game/runtime/matchEngine'
import { currentContainmentTarget } from '../game/rules/containment'
import { defaultLoadout, type MatchLoadout } from '../game/rules/loadouts'
import { notifyAudioUserGesture } from '../presentation/audioDirector'
import { room } from '../shared/messages'
import { ServerStatus } from '../shared/schemas'
import { syncMatchStateToUi } from '../ui/adapters/localMatchUiAdapter'
import { getUiState, updateUiState, type UiLeaderboardEntry } from '../ui/state/uiState'

let sequence = 0
let roomReady = false
let nextJoinAt = 0
let bootDeadline = 0
let bootTimedOut = false
let bootSnapshot: MatchSnapshot | undefined
let preloads: ReturnType<typeof preloadSceneAssets>
let lastHeartbeatValue = 0
let lastHeartbeatSeenAt = 0
let lastSnapshotSeenAt = 0
let nextClientHeartbeatAt = 0
let localReactionPresentationId = 0
let serverWasAlive = false
const containmentActions = new Map<string, { challengeId: string; targetIndex: number }>()

const HEARTBEAT_FRESHNESS_MS = 7_000

function actionId(prefix: string): string {
  sequence += 1
  return `${prefix}-${sequence}`
}

function envelope(prefix: string) {
  const state = getUiState()
  return { clientActionId: actionId(prefix), matchId: state.matchId, round: state.round }
}

function parseLeaderboard(payload: string): UiLeaderboardEntry[] {
  const parsed = JSON.parse(payload) as unknown
  if (!Array.isArray(parsed)) return []
  return parsed
    .filter((entry): entry is Record<string, unknown> => typeof entry === 'object' && entry !== null)
    .filter(
      (entry) =>
        typeof entry.displayName === 'string' && typeof entry.bestHeat === 'number' && typeof entry.wins === 'number'
    )
    .map((entry) => ({
      displayName: String(entry.displayName).slice(0, 24),
      bestHeat: Number(entry.bestHeat),
      wins: Number(entry.wins)
    }))
    .slice(0, 10)
}

function tryFinishBoot(now: number) {
  if (getUiState().phase !== 'BOOT') return
  if (now >= bootDeadline && !bootTimedOut) {
    bootTimedOut = true
    const pending = preloads.pending()
    if (pending.length > 0) console.error('[BOOT] Asset deadline reached. Pending:', pending.join(', '))
    if (!bootSnapshot) {
      console.error('[BOOT] Server snapshot unavailable at deadline', {
        roomReady: room.isReady(),
        heartbeatReceived: lastHeartbeatSeenAt > 0
      })
    }
  }
  if (!bootSnapshot || (!bootTimedOut && preloads.pendingCount() > 0)) return

  const snapshot = bootSnapshot
  bootSnapshot = undefined
  try {
    syncMatchStateToUi(snapshot)
  } catch (error) {
    console.error('[BOOT] Could not apply server snapshot', error)
  }
}

export function getBootStatus() {
  return {
    completed: preloads ? preloads.total - preloads.pendingCount() : 0,
    total: preloads?.total ?? 0,
    timedOut: bootTimedOut,
    hasSnapshot: !!bootSnapshot
  }
}

export function retryGameConnection() {
  bootDeadline = Date.now() + BOOT_TIMEOUT_MS
  bootTimedOut = false
  nextJoinAt = 0
}

function reconnect() {
  if (getUiState().phase !== 'BOOT' || bootSnapshot) retryGameConnection()
  bootSnapshot = undefined
  updateUiState({
    phase: 'BOOT',
    announcement: 'RECONNECTING TO DCL MULTIPLAYER',
    passPending: false,
    lastActionError: null
  })
}

export function setupGameClient() {
  preloads = preloadSceneAssets()
  retryGameConnection()
  updateUiState({ phase: 'BOOT', announcement: 'WAKING CONTAINMENT SERVER', leaderboardLoading: true })

  room.onMessage('progressSnapshot', (data) => {
    try {
      const progress = JSON.parse(data.payload)
      if (progress?.profile && Array.isArray(progress.weekly)) updateUiState({ progress })
    } catch {}
  })
  room.onMessage('matchSnapshot', (data) => {
    try {
      const snapshot = JSON.parse(data.payload) as MatchSnapshot
      if (
        !snapshot ||
        !Array.isArray(snapshot.seats) ||
        !Array.isArray(snapshot.aliens) ||
        !Array.isArray(snapshot.events) ||
        !Array.isArray(snapshot.localHand) ||
        !Number.isFinite(snapshot.now) ||
        !Number.isFinite(snapshot.revision)
      ) {
        throw new Error('Invalid snapshot fields')
      }
      const now = Date.now()
      if (getUiState().phase !== 'BOOT') {
        syncMatchStateToUi(snapshot)
        lastSnapshotSeenAt = now
        return
      }
      lastSnapshotSeenAt = now
      if (
        !bootSnapshot ||
        snapshot.matchId !== bootSnapshot.matchId ||
        (snapshot.now >= bootSnapshot.now && snapshot.revision >= bootSnapshot.revision)
      ) {
        bootSnapshot = snapshot
      }
      tryFinishBoot(now)
    } catch (error) {
      console.error('[NETWORK] Invalid server snapshot', error)
    }
  })
  room.onMessage('actionResult', (data) => {
    const containmentAction = containmentActions.get(data.clientActionId)
    if (containmentAction) {
      containmentActions.delete(data.clientActionId)
      const state = getUiState()
      if (
        state.containment?.id === containmentAction.challengeId &&
        state.containmentTapFeedback?.targetIndex === containmentAction.targetIndex
      ) {
        const previous = state.containmentTapFeedback
        if (previous.status === 'PENDING')
          updateUiState({
            containmentTapFeedback: {
              ...previous,
              status: data.accepted ? 'HIT' : 'MISS',
              atMs: Date.now()
            }
          })
      }
      if (
        !data.accepted &&
        state.containment?.id === containmentAction.challengeId &&
        state.containmentPendingTarget === containmentAction.targetIndex
      )
        updateUiState({ containmentPendingTarget: null })
      return
    }
    if (!data.accepted && data.clientActionId.startsWith('return-lobby-')) prepareAfterResult = false
    const pass = data.clientActionId.startsWith('pass-')
    if (data.accepted) updateUiState({ lastActionError: null, ...(pass ? { passPending: false } : {}) })
    else
      updateUiState({
        lastActionError: data.reason,
        announcement: data.reason,
        ...(pass ? { passPending: false } : {})
      })
  })
  room.onMessage('leaderboardSnapshot', (data) => {
    try {
      updateUiState({ leaderboard: parseLeaderboard(data.payload), leaderboardLoading: false })
    } catch {
      updateUiState({ leaderboard: [], leaderboardLoading: false })
    }
  })
  room.onReady((ready) => {
    roomReady = ready
    if (!ready) {
      lastHeartbeatSeenAt = 0
      lastSnapshotSeenAt = 0
      serverWasAlive = false
      reconnect()
    }
  })

  engine.addSystem(() => {
    const now = Date.now()
    // SDK onReady only reports changes, so a listener attached after sync can miss the ready event.
    roomReady = room.isReady()
    for (const [, status] of engine.getEntitiesWith(ServerStatus)) {
      if (status.heartbeatAt !== lastHeartbeatValue) {
        lastHeartbeatValue = status.heartbeatAt
        lastHeartbeatSeenAt = now
      }
      break
    }
    const lastServerMessageAt = Math.max(lastHeartbeatSeenAt, lastSnapshotSeenAt)
    const serverAlive = lastServerMessageAt > 0 && now - lastServerMessageAt <= HEARTBEAT_FRESHNESS_MS
    if (!serverAlive && serverWasAlive) reconnect()
    serverWasAlive = serverAlive

    tryFinishBoot(now)
    if (!roomReady) return
    // The room is already synchronized. Request a snapshot even if our custom heartbeat has not arrived yet.
    if (getUiState().phase === 'BOOT' && !bootSnapshot && now >= nextJoinAt) {
      const firstRequest = nextJoinAt === 0
      nextJoinAt = now + 2_000
      const player = getPlayer()
      void room.send('requestJoin', { displayName: player?.name ?? 'PLAYER' })
      if (firstRequest) void room.send('requestLeaderboard', { requestId: actionId('leaderboard') })
    }
    if (serverAlive && now >= nextClientHeartbeatAt) {
      nextClientHeartbeatAt = now + 5_000
      void room.send('clientHeartbeat', { requestId: actionId('heartbeat') })
    }
  })
}

export function requestReady(loadout: MatchLoadout = defaultLoadout()) {
  notifyAudioUserGesture()
  void room.send('requestReady', { ...envelope('ready'), loadout })
}

export function requestRematch() {
  notifyAudioUserGesture()
  void room.send('requestRematch', envelope('rematch'))
}

let prepareAfterResult = false
export function requestPrepareCards() {
  prepareAfterResult = true
  requestReturnToLobby()
}
export function consumePrepareCards() {
  const requested = prepareAfterResult
  prepareAfterResult = false
  return requested
}
export function requestReturnToLobby() {
  notifyAudioUserGesture()
  void room.send('requestReturnToLobby', envelope('return-lobby'))
}

export function requestLeaderboard() {
  void room.send('requestLeaderboard', { requestId: actionId('leaderboard') })
}

export function requestPass() {
  notifyAudioUserGesture()
  const state = getUiState()
  const alien = state.heldAlien
  if (!alien || !state.canLocalPass || state.passPending) return
  updateUiState({ passPending: true })
  void room.send('requestPass', { ...envelope('pass'), alienId: alien.id, turn: alien.turn })
}

export function requestMove(forward: number, aimYaw: number, sequence: number) {
  const state = getUiState()
  if (!roomReady || !serverWasAlive || !state.arena || state.localSeatId === null || state.phase !== 'HOLDING') return
  void room.send('moveIntent', { matchId: state.matchId, round: state.round, sequence, forward, aimYaw })
}

export function requestDeckOrder(cardIds: string[]) {
  notifyAudioUserGesture()
  void room.send('orderDeck', { ...envelope('deck-order'), cardIds })
}
export function requestCardTarget(cardId: string, targetSeatId: number) {
  notifyAudioUserGesture()
  void room.send('chooseCardTarget', { ...envelope('card-target'), cardId, targetSeatId })
}
export function requestCurrentCard() {
  const state = getUiState()
  const card = state.cards.find((candidate) => candidate.state === 'ARMED')
  if (state.phase !== 'HOLDING' || !card) return
  const now = state.snapshotServerNow + Math.max(0, Date.now() - state.snapshotReceivedAtMs) / 1000
  if (now < state.cardReadyAt) return
  requestActivateCard(card.id)
}

export function requestContainmentTap(challengeId: string, targetIndex: number) {
  const state = getUiState()
  const challenge = state.containment
  const now = state.snapshotServerNow + Math.max(0, Date.now() - state.snapshotReceivedAtMs) / 1000
  if (
    !roomReady ||
    state.phase !== 'TAKEOVER' ||
    !challenge ||
    challenge.id !== challengeId ||
    state.localSeatId !== challenge.victimSeatId ||
    currentContainmentTarget(challenge, now) !== targetIndex ||
    challenge.hits[targetIndex] ||
    state.containmentPendingTarget === targetIndex
  )
    return
  notifyAudioUserGesture()
  const action = envelope('containment')
  if (containmentActions.size >= 32) containmentActions.clear()
  containmentActions.set(action.clientActionId, { challengeId, targetIndex })
  updateUiState({
    containmentPendingTarget: targetIndex,
    containmentTapFeedback: { challengeId, targetIndex, status: 'PENDING', atMs: Date.now() }
  })
  void room.send('containmentTap', { ...action, challengeId, targetIndex })
}

export function requestEquipCard(cardId: string | null, category: CardCategory, targetSeatId?: number) {
  notifyAudioUserGesture()
  void room.send('equipCard', { ...envelope('equip'), cardId: cardId ?? '', category, targetSeatId })
}

export function requestActivateCard(cardId: string, alienId: AlienId = 'ORIGINAL') {
  notifyAudioUserGesture()
  void room.send('activateCard', { ...envelope('activate'), cardId, alienId })
}

export function sendReaction(value: string) {
  notifyAudioUserGesture()
  const state = getUiState()
  if (state.localSeatId !== null) {
    localReactionPresentationId += 1
    const optimisticReaction = {
      seatId: state.localSeatId,
      value,
      until: 0,
      presentationId: localReactionPresentationId,
      optimisticUntilMs: Date.now() + 1_500
    }
    updateUiState({
      seatReactions: [
        ...state.seatReactions.filter((reaction) => reaction.seatId !== state.localSeatId),
        optimisticReaction
      ]
    })
  }
  void room.send('reaction', { value })
}
