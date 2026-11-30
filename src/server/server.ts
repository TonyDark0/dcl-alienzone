import { DEFAULT_ARENA } from '../config/arenaContent'
import {
  saveVisit,
  loadProfile,
  loadWeek,
  loadPendingReceipts,
  loadAllTimeResults,
  writeReceipts,
  PUBLIC_RANKING_SEASON,
  type ResultReceipt
} from './resultHistory'
import { createProgressionProfile, utcWeek, utcDay, type ProgressionProfile } from '../game/rules/progression'
import { engine } from '@dcl/sdk/ecs'
import { syncEntity } from '@dcl/sdk/network'
import { AUTH_SERVER_PEER_ID } from '@dcl/sdk/network/message-bus-sync'

import type { AlienId, CardCategory, SeatId } from '../game/model/types'
import { type ActionResult, type MatchSnapshot } from '../game/runtime/matchEngine'
import { ChaseMatchEngine } from '../game/runtime/chaseMatchEngine'
import { DECK_CARD_TYPES, defaultLoadout, validateLoadout, type MatchLoadout } from '../game/rules/loadouts'
import { room } from '../shared/messages'
import { ServerStatus } from '../shared/schemas'
import { ActionGate, type ActionEnvelope } from './actionGate'
import { isSeatWinner } from './leaderboard'
import { type LeaderboardEntry } from './persistence'

const HEARTBEAT_MS = 2_000
const SNAPSHOT_MS = 100
const CLIENT_GRACE_MS = 15_000

let game: ChaseMatchEngine
let matchNumber = 0
const botStartedAtScore = new Map<SeatId, number>()
const botPoints = new Map<SeatId, number>()
function resumePlayer(playerId: string, displayName: string) {
  const seatId = game.join(playerId, displayName)
  if (seatId !== null) {
    const before = botStartedAtScore.get(seatId)
    if (before !== undefined) {
      botPoints.set(seatId, (botPoints.get(seatId) ?? 0) + game.state.seats[seatId].heat - before)
      botStartedAtScore.delete(seatId)
    }
  }
  return seatId
}

let lastTickAt = 0
let nextHeartbeatAt = 0
let nextSnapshotAt = 0
let leaderboard: LeaderboardEntry[] = []
let capturedMatchId = ''
const pendingResults = new Map<string, ResultReceipt[]>()
let saveInFlight = false
let retrySaveAt = 0

const clients = new Map<string, { displayName: string; seenAt: number; playing: boolean; loadout?: MatchLoadout }>()
const actionGate = new ActionGate()
const personalResults = new Map<string, MatchSnapshot>()

const profiles = new Map<string, ProgressionProfile>()
let weekly: Awaited<ReturnType<typeof loadWeek>> = []
let weekNumber = -1
let refreshing = false
let refreshWeekAfter = 0

function sendProgress(id: string) {
  const profile = profiles.get(id)
  if (!profile) return
  const index = weekly.findIndex((e) => e.id === id)
  void room.send(
    'progressSnapshot',
    {
      payload: JSON.stringify({
        profile,
        week: weekNumber,
        rank: index < 0 ? 0 : index + 1,
        weekly: weekly.slice(0, 100).map(({ name, score }) => ({ name, score }))
      })
    },
    { to: [id] }
  )
}
const visitDays = new Map<string, number>()
const savingVisits = new Set<string>()
async function updateVisit(id: string) {
  const day = utcDay(Date.now())
  if ((visitDays.get(id) === day && profiles.has(id)) || savingVisits.has(id)) return
  savingVisits.add(id)
  try {
    if (await saveVisit(id, day)) visitDays.set(id, day)
    await refreshProfile(id)
  } finally {
    savingVisits.delete(id)
  }
}
const profileReads = new Map<string, number>()
async function refreshProfile(id: string) {
  const version = (profileReads.get(id) ?? 0) + 1
  profileReads.set(id, version)
  const p = await loadProfile(id)
  const previous = profiles.get(id)
  if (previous && (p.completedMatches < previous.completedMatches || p.visitCount < previous.visitCount)) return
  if (profileReads.get(id) !== version) return
  profiles.set(id, p)
  sendProgress(id)
}
function normalizeName(value: string): string {
  return value.trim().slice(0, 24) || 'PLAYER'
}

function createGame() {
  const seed = (Date.now() + ++matchNumber * 104729) >>> 0
  game = new ChaseMatchEngine(
    seed,
    `alienzone-${Date.now()}-${matchNumber}-${Math.random().toString(36).slice(2)}`,
    DECK_CARD_TYPES
  )
  actionGate.clear()
  botStartedAtScore.clear()
  botPoints.clear()
  for (const client of clients.values()) client.playing = false
}

function advanceToNow() {
  const now = Date.now()
  game.advance(Math.max(0, now - lastTickAt) / 1000)
  lastTickAt = now
}

function sendSnapshot(to: string[] = [...clients.keys()]) {
  for (const playerId of to) {
    const playing = clients.get(playerId)?.playing
    const archived = personalResults.get(playerId)
    const seat = playing ? game.state.seats.find((candidate) => candidate.playerId === playerId) : undefined
    const snapshot = archived ?? game.snapshot(seat?.id ?? null)
    if (!archived && !playing) {
      snapshot.phase = 'LOBBY'
      snapshot.arena = undefined
      snapshot.aliens = []
      snapshot.events = []
    } else if (!archived) snapshot.events = snapshot.events.slice(-16)
    void room.send('matchSnapshot', { payload: JSON.stringify(snapshot) }, { to: [playerId] })
  }
}

function sendLeaderboard(to: string[] = [...clients.keys()]) {
  if (to.length > 0) void room.send('leaderboardSnapshot', { payload: JSON.stringify(leaderboard) }, { to })
}

function sendActionResult(playerId: string, clientActionId: string, result: ActionResult) {
  void room.send(
    'actionResult',
    { clientActionId, accepted: result.accepted, reason: result.reason },
    { to: [playerId] }
  )
}

function runPlayerAction(from: string | undefined, envelope: ActionEnvelope, apply: (seatId: SeatId) => ActionResult) {
  if (!from) return
  advanceToNow()
  const playerId = from.toLowerCase()
  const client = clients.get(playerId)
  if (client) client.seenAt = Date.now()
  const seat = game.state.seats.find((candidate) => candidate.playerId === playerId && !candidate.isBot)
  const result = actionGate.run(playerId, envelope, game.state.matchId, game.state.round, seat?.id ?? null, apply)
  sendActionResult(playerId, envelope.clientActionId, result)
  sendSnapshot([playerId])
}

function captureMatchResult() {
  if (game.state.phase !== 'MATCH_RESULT' || capturedMatchId === game.state.matchId) return
  capturedMatchId = game.state.matchId
  const at = Date.now()
  for (const seat of game.state.seats) {
    if (!seat.playerId || !clients.get(seat.playerId)?.playing) continue
    const result = game.snapshot(seat.id)
    result.events = result.events.slice(-16)
    personalResults.set(seat.playerId, result)
  }
  const finishers = game.state.seats.filter(
    (seat) =>
      seat.playerId &&
      !seat.isBot &&
      game.humanParticipated(seat.id) &&
      at - (clients.get(seat.playerId)?.seenAt ?? 0) <= CLIENT_GRACE_MS
  )
  if (finishers.length === 0) return
  const competitiveCount = finishers.filter((seat) => !botPoints.has(seat.id)).length
  pendingResults.set(
    capturedMatchId,
    finishers.map((seat) => ({
      id: capturedMatchId,
      at,
      playerId: seat.playerId!,
      displayName: seat.displayName,
      heat: Math.max(0, seat.heat - (botPoints.get(seat.id) ?? 0)),
      won: !botPoints.has(seat.id) && isSeatWinner(game.state.seats, seat.id),
      uses: game.humanCardUses(seat.id),
      humans: botPoints.has(seat.id) ? 0 : competitiveCount,
      rulesVersion: game.state.rulesVersion,
      arenaId: DEFAULT_ARENA.id,
      rankingSeason: PUBLIC_RANKING_SEASON
    }))
  )
}

function persistMatchResult() {
  captureMatchResult()
  if (saveInFlight || Date.now() < retrySaveAt) return
  const next = pendingResults.entries().next()
  if (next.done) return
  const [id, rows] = next.value
  saveInFlight = true
  void writeReceipts(rows)
    .then(() => {
      pendingResults.delete(id)
      refreshWeekAfter = 0
      for (const row of rows) {
        void refreshProfile(row.playerId).catch(() => console.error('[SERVER] Progress refresh failed'))
      }
    })
    .catch(() => {
      retrySaveAt = Date.now() + 2_000
      console.error('[SERVER] Match save pending; retry scheduled')
    })
    .finally(() => {
      saveInFlight = false
    })
}

async function refreshLeaderboards() {
  const week = utcWeek(utcDay(Date.now()))
  const [newWeek, results] = await Promise.all([
    loadWeek(week, PUBLIC_RANKING_SEASON),
    loadAllTimeResults(PUBLIC_RANKING_SEASON)
  ])
  const entries = new Map<string, LeaderboardEntry>()
  results.sort((a, b) => a.at - b.at || a.id.localeCompare(b.id))
  for (const row of results) {
    const previous = entries.get(row.playerId)
    entries.set(row.playerId, {
      playerId: row.playerId,
      displayName: row.displayName,
      bestHeat: Math.max(previous?.bestHeat ?? 0, row.heat),
      wins: (previous?.wins ?? 0) + Number(row.won)
    })
  }
  leaderboard = [...entries.values()]
    .sort((a, b) => b.bestHeat - a.bestHeat || b.wins - a.wins || a.displayName.localeCompare(b.displayName))
    .slice(0, 100)
  weekly = newWeek
  weekNumber = week
  sendLeaderboard()
  for (const id of clients.keys()) sendProgress(id)
}

export async function setupServer() {
  createGame()
  lastTickAt = Date.now()
  void loadPendingReceipts()
    .then((batches) => {
      for (const rows of batches)
        if (rows.length && !pendingResults.has(rows[0].id)) pendingResults.set(rows[0].id, rows)
    })
    .catch(() => console.error('[SERVER] Pending result recovery failed'))

  const statusEntity = engine.addEntity()
  ServerStatus.create(statusEntity, { heartbeatAt: lastTickAt, revision: 2 })
  ServerStatus.validateBeforeChange((value) => value.senderAddress.toLowerCase() === AUTH_SERVER_PEER_ID.toLowerCase())
  syncEntity(statusEntity, [ServerStatus.componentId], 1)

  room.onMessage('requestJoin', (data, context) => {
    if (!context) return
    advanceToNow()
    const playerId = context.from.toLowerCase()
    const displayName = normalizeName(data.displayName)
    const playing = clients.get(playerId)?.playing ?? false
    clients.set(playerId, { displayName, seenAt: Date.now(), playing, loadout: clients.get(playerId)?.loadout })
    if (playing) {
      const seatId = resumePlayer(playerId, displayName)
      if (seatId !== null) game.resetMovementInput(seatId)
    }
    sendSnapshot([playerId])
    sendLeaderboard([playerId])
    void updateVisit(playerId).catch(() => console.error('Player progress unavailable'))
  })

  room.onMessage('clientHeartbeat', (_data, context) => {
    if (!context) return
    const playerId = context.from.toLowerCase()
    const client = clients.get(playerId)
    if (!client) return
    client.seenAt = Date.now()
    void updateVisit(playerId).catch(() => {})
    if (client.playing) resumePlayer(playerId, client.displayName)
  })

  function enterNextMatch(playerId: string, plan: MatchLoadout): ActionResult {
    if (game.state.phase === 'MATCH_RESULT') {
      captureMatchResult()
      createGame()
    }
    if (!['LOBBY', 'COUNTDOWN'].includes(game.state.phase)) {
      return { accepted: false, reason: 'A match is in progress. Try again after it ends.' }
    }
    const client = clients.get(playerId)
    if (!client) return { accepted: false, reason: 'Reconnect before joining a match.' }
    if (client.playing && game.state.seats.some((seat) => seat.playerId === playerId))
      return { accepted: true, reason: '' }
    const seat = game.join(playerId, client.displayName)
    if (seat === null) return { accepted: false, reason: 'This match is full.' }
    const configured = game.configureLoadout(seat, plan)
    if (!configured.accepted) return configured
    client.loadout = plan.map((round) => [...round]) as MatchLoadout
    client.playing = true
    personalResults.delete(playerId)
    return game.state.phase === 'LOBBY' ? game.ready() : { accepted: true, reason: '' }
  }

  room.onMessage('requestReady', (data, context) => {
    if (!context) return
    advanceToNow()
    const id = context.from.toLowerCase()
    const plan = data.loadout ?? defaultLoadout()
    const profile = profiles.get(id) ?? createProgressionProfile()
    const result =
      personalResults.has(id) || data.matchId !== game.state.matchId
        ? { accepted: false, reason: 'The room changed. Try again.' }
        : validateLoadout(plan, profile.unlockedCards)
          ? enterNextMatch(id, plan)
          : { accepted: false, reason: 'Choose unlocked cards only. Each Epic can appear once per match.' }
    sendActionResult(id, data.clientActionId, result)
    sendSnapshot([id])
  })

  function leaveResults(id: string, data: ActionEnvelope, rematch: boolean) {
    advanceToNow()
    captureMatchResult()
    const client = clients.get(id)
    const resultScreen = personalResults.get(id)
    let result: ActionResult
    if (!client || !resultScreen || data.matchId !== resultScreen.matchId || data.round !== resultScreen.round) {
      result = { accepted: false, reason: 'These results are no longer active.' }
    } else if (rematch) {
      result = enterNextMatch(id, client.loadout ?? defaultLoadout())
    } else {
      client.playing = false
      personalResults.delete(id)
      result = { accepted: true, reason: '' }
    }
    sendActionResult(id, data.clientActionId, result)
    sendSnapshot([id])
  }

  room.onMessage('requestRematch', (data, context) => {
    if (context) leaveResults(context.from.toLowerCase(), data, true)
  })
  room.onMessage('requestReturnToLobby', (data, context) => {
    if (context) leaveResults(context.from.toLowerCase(), data, false)
  })

  room.onMessage('requestPass', (data, context) => {
    runPlayerAction(context?.from, data, (seatId) => game.pass(seatId, data.alienId as AlienId, data.turn))
  })

  room.onMessage('moveIntent', (data, context) => {
    if (!context) return
    advanceToNow()
    const playerId = context.from.toLowerCase()
    const client = clients.get(playerId)
    if (!client?.playing || data.matchId !== game.state.matchId || data.round !== game.state.round) return
    const seat = game.state.seats.find((candidate) => candidate.playerId === playerId && !candidate.isBot)
    if (!seat) return
    // Accept direction only, never a client position, distance, contact or score.
    game.aimInput(seat.id, data.forward, data.aimYaw, data.sequence)
    client.seenAt = Date.now()
  })

  room.onMessage('containmentTap', (data, context) => {
    runPlayerAction(context?.from, data, (seatId) => game.containmentTap(seatId, data.challengeId, data.targetIndex))
  })

  room.onMessage('orderDeck', (data, context) => {
    runPlayerAction(context?.from, data, (seatId) => game.orderDeck(seatId, data.cardIds))
  })
  room.onMessage('chooseCardTarget', (data, context) => {
    runPlayerAction(context?.from, data, (seatId) => game.chooseCardTarget(seatId, data.cardId, data.targetSeatId))
  })

  room.onMessage('equipCard', (data, context) => {
    runPlayerAction(context?.from, data, (seatId) => {
      if (data.category !== 'REACTION' && data.category !== 'INTERVENTION') {
        return { accepted: false, reason: 'Invalid card category.' }
      }
      return game.equip(seatId, data.cardId || null, data.category as CardCategory, data.targetSeatId)
    })
  })

  room.onMessage('activateCard', (data, context) => {
    runPlayerAction(context?.from, data, (seatId) => game.activate(seatId, data.cardId, data.alienId as AlienId))
  })

  room.onMessage('reaction', (data, context) => {
    if (!context || !['PASS!', 'NO!', 'HA!'].includes(data.value)) return
    const seat = game.state.seats.find((candidate) => candidate.playerId === context.from.toLowerCase())
    if (!seat) return
    advanceToNow()
    game.react(seat.id, data.value)
    sendSnapshot()
  })

  room.onMessage('requestLeaderboard', (_data, context) => {
    if (context) sendProgress(context.from.toLowerCase())
    if (context) sendLeaderboard([context.from.toLowerCase()])
  })

  engine.addSystem(() => {
    advanceToNow()
    const now = Date.now()
    for (const [playerId, client] of clients) {
      if (now - client.seenAt > CLIENT_GRACE_MS) {
        const seat = game.state.seats.find((candidate) => candidate.playerId === playerId && !candidate.isBot)
        if (seat && ['HOLDING', 'TAKEOVER', 'DECK_SETUP', 'ROUND_START'].includes(game.state.phase))
          botStartedAtScore.set(seat.id, seat.heat)
        game.disconnect(playerId)
      }
      if (now - client.seenAt > 120_000) {
        clients.delete(playerId)
        personalResults.delete(playerId)
        visitDays.delete(playerId)
        profiles.delete(playerId)
        profileReads.delete(playerId)
      }
    }
    if (!refreshing && clients.size && now >= refreshWeekAfter) {
      refreshWeekAfter = now + 60_000
      refreshing = true
      void refreshLeaderboards()
        .catch(() => {})
        .finally(() => {
          refreshing = false
        })
    }
    persistMatchResult()
    if (now >= nextHeartbeatAt) {
      nextHeartbeatAt = now + HEARTBEAT_MS
      ServerStatus.getMutable(statusEntity).heartbeatAt = now
    }
    if (now >= nextSnapshotAt) {
      nextSnapshotAt = now + SNAPSHOT_MS
      sendSnapshot()
    }
  })

  console.log('[SERVER] DCL Alienzone running-tag preview ready: authoritative movement, contact, bots and cards')
}
