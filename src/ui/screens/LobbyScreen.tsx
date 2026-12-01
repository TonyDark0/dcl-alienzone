import { UI_IMAGES } from '../../config/uiAssets'
import { engine, UiCanvasInformation } from '@dcl/sdk/ecs'
import ReactEcs, { Label, UiEntity } from '@dcl/sdk/react-ecs'
import { isMobile } from '@dcl/sdk/platform'

import {
  consumePrepareCards,
  getBootStatus,
  requestLeaderboard,
  requestReady,
  retryGameConnection
} from '../../client/gameClient'
import { CHASE_CARD_TYPES, CHASE_CARD_DETAILS } from '../../game/rules/chaseCards'
import { ActionButton } from '../components/ActionButton'
import { LeaderboardPanel } from '../components/LeaderboardPanel'
import { Panel } from '../components/Panel'
import { getUiState } from '../state/uiState'
import { UI_COLORS, UI_SPACING, UI_TYPE } from '../theme/tokens'
import { createMenuMotion, stepMenuMotion, type MenuMotionState } from '../state/uiMotion'
import { CardSurface, CardIcon, cardColors } from '../components/CardSurface'
import { ProgressPanel, openProgress } from '../components/ProgressPanel'
import { MatchLoadoutEditor } from '../components/MatchLoadoutEditor'
import { PageNavigation } from '../components/PageNavigation'
import { pageWindow } from '../state/pagination'
import { StoryIntro } from '../components/StoryIntro'
import { ObjectiveInstructions } from '../components/ObjectiveInstructions'
import { OBJECTIVE_PAGES } from '../state/tutorial'

type LobbyPage = 'INTRO' | 'HOME' | 'INSTRUCTIONS' | 'LEADERBOARD' | 'LOADOUT' | 'PROGRESS'

let lobbyPage: LobbyPage = 'INTRO'

let splashStart: number | undefined
let storyPage = 0
let lobbyMotion: MenuMotionState | null = null

const SCORE_ROWS = [
  ['Pass the alien', '+1'],
  ['Collect a coin', '+1'],
  ['Use a power', '+1'],
  ['Trigger an Epic success', '+1'],
  ['Avoid both aliens all round', '+1'],
  ['Hit 3 containment targets', '+1']
] as const

const guide: Record<(typeof CHASE_CARD_TYPES)[number], string> = {
  FREEZE: 'Slow the crew for 2 seconds.',
  SKIP: 'Block incoming passes for 3 seconds.',
  INVISIBLE: 'Hide for 10 seconds. You can still catch the alien.',
  HIDDEN_WATCH: 'Hide a holder’s timer for 6 seconds.',
  CHAOS: 'Teleport to a random spot with your alien.',
  DASH: 'Surge up to 2 metres forward.',
  SHADOW: 'Send a decoy to catch a throw.',
  VACUNE: 'Resist Freeze and Echo. See hidden rivals.',
  SYMBIOSIS: 'Fire your alien straight ahead, up to 5 metres.',
  ENCORE: 'Repeat your last card this round. Play it after another card.',
  DECOY_COIN: 'Drop a fake coin that slows a rival.',
  PULSE: 'Push nearby rivals away. Carry the alien to pull them in.',
  ANCHOR: 'Fire a cube to pin a rival for 4 seconds.',
  SWAP: 'Trade places with the farthest astronaut.',
  CAMO: 'Stand still to disguise yourself as cargo.',
  TURBO: 'Double your speed for the round.',
  DUPLICATE: 'Release a second alien that can be passed for points.'
}
const CARD_ROWS = CHASE_CARD_TYPES.map((type) => {
  const card = CHASE_CARD_DETAILS[type]
  return [card.icon, card.name, guide[type], card.rarity] as const
})

function GameLogo({ compact }: { compact: boolean }) {
  return (
    <UiEntity
      uiTransform={{ width: compact ? 430 : 510, height: compact ? 215 : 255, maxWidth: '100%', flexShrink: 0 }}
      uiBackground={{
        texture: {
          src: UI_IMAGES.logo,
          filterMode: 'bi-linear',
          wrapMode: 'clamp'
        },
        textureMode: 'stretch'
      }}
    />
  )
}

function ClosedLobbyPrompt({ compact }: { compact: boolean }) {
  const { completed, total, timedOut, hasSnapshot } = getBootStatus()
  return (
    <Panel
      variant="accent"
      uiTransform={{
        width: compact ? 520 : 620,
        maxWidth: '90%',
        padding: compact ? UI_SPACING.lg : UI_SPACING.xl,
        flexDirection: 'column',
        alignItems: 'center'
      }}
    >
      <GameLogo compact={compact} />
      <Label value={'LOADING ' + completed + '/' + total} fontSize={UI_TYPE.title} color={UI_COLORS.white} />
      <Label
        value={
          timedOut
            ? 'DCL MULTIPLAYER DID NOT RESPOND'
            : hasSnapshot
              ? 'LOADING SCENE ASSETS'
              : 'CONNECTING TO DECENTRALAND MULTIPLAYER'
        }
        fontSize={UI_TYPE.caption}
        color={UI_COLORS.textMuted}
        textAlign="middle-center"
        uiTransform={{ margin: { top: UI_SPACING.md, bottom: UI_SPACING.lg } }}
      />
      {timedOut && <ActionButton label="RETRY" width={compact ? 240 : 320} onPress={retryGameConnection} />}
    </Panel>
  )
}

function LobbyHome({ compact }: { compact: boolean }) {
  return (
    <Panel
      variant="accent"
      uiTransform={{
        width: compact ? 660 : 760,
        height: compact ? 590 : 690,
        maxWidth: '88%',
        maxHeight: '92%',
        padding: compact ? 24 : 32,
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      <GameLogo compact={compact} />
      <UiEntity uiTransform={{ width: '100%', height: 80, flexShrink: 0, justifyContent: 'center' }}>
        <ActionButton
          label="PLAY NEW MATCH"
          width={compact ? 420 : 480}
          interactionId="lobby-play"
          onPress={() => {
            lobbyPage = 'LOADOUT'
          }}
        />
      </UiEntity>
      <UiEntity
        uiTransform={{ width: '94%', height: 84, flexShrink: 0, flexDirection: 'row', justifyContent: 'space-between' }}
      >
        <ActionButton
          label="HOW TO PLAY"
          tone="secondary"
          width="48%"
          interactionId="lobby-instructions"
          sound="menu"
          onPress={() => {
            lobbyPage = 'INSTRUCTIONS'
          }}
        />

        <ActionButton
          label="LEADERBOARD"
          tone="secondary"
          width="48%"
          interactionId="lobby-leaderboard"
          sound="menu"
          onPress={() => {
            requestLeaderboard()
            lobbyPage = 'LEADERBOARD'
          }}
        />
      </UiEntity>
      <UiEntity uiTransform={{ width: '94%', height: 66, justifyContent: 'space-between' }}>
        <ActionButton
          label="PROGRESS"
          width="48%"
          tone="secondary"
          interactionId="lobby-progress"
          onPress={() => {
            openProgress()
            lobbyPage = 'PROGRESS'
          }}
        />
        <ActionButton
          label="STORY"
          width="48%"
          tone="secondary"
          interactionId="lobby-story"
          onPress={() => {
            storyPage = 0
            lobbyPage = 'INTRO'
          }}
        />
      </UiEntity>
    </Panel>
  )
}

type InstructionPage = 'OBJECTIVE' | 'SCORING' | 'CARDS'
let instructionPage: InstructionPage = 'OBJECTIVE'
let instructionSubpage = 0

export function Instructions({ compact: requestedCompact }: { compact: boolean }) {
  const canvas = UiCanvasInformation.getOrNull(engine.RootEntity)
  const width = canvas?.width ?? 1920,
    height = canvas?.height ?? 1080
  const narrow = width / Math.max(1, height) < 1.25
  const compact = requestedCompact || narrow
  const scale = Math.max(0.01, Math.min(width / (isMobile() ? 1600 : 1920), height / (isMobile() ? 720 : 1080)))
  const density = narrow ? Math.max(1, 1 / scale) : 1
  const u = (value: number) => value * density
  const pages = pageWindow(
    instructionPage === 'CARDS'
      ? CARD_ROWS.map((_, index) => index)
      : instructionPage === 'SCORING'
        ? [0]
        : [...OBJECTIVE_PAGES],
    instructionSubpage,
    instructionPage === 'CARDS' ? 2 : 1
  )
  return (
    <Panel
      variant="workshopBase"
      uiTransform={{
        width: narrow ? '96%' : '86%',
        maxWidth: u(1040),
        height: compact ? '94%' : '86%',
        maxHeight: u(820),
        padding: u(compact ? 20 : 32),
        flexDirection: 'column'
      }}
    >
      <UiEntity uiTransform={{ width: '100%', height: u(compact ? 60 : 76), flexShrink: 0, flexDirection: 'column' }}>
        <Label
          value="HOW TO PLAY"
          fontSize={u(compact ? 28 : 38)}
          color={UI_COLORS.white}
          textAlign="middle-center"
          uiTransform={{ width: '100%', height: u(compact ? 36 : 48), flexShrink: 0 }}
        />
      </UiEntity>
      <UiEntity
        uiTransform={{ width: '100%', height: u(52), flexShrink: 0, flexDirection: 'row', margin: { bottom: u(16) } }}
      >
        {(['OBJECTIVE', 'SCORING', 'CARDS'] as const).map((page) => (
          <UiEntity uiTransform={{ width: '33.33%', padding: { left: 4, right: 4 } }}>
            <ActionButton
              label={page}
              tone={instructionPage === page ? 'primary' : 'secondary'}
              fontSize={u(compact ? 16 : 18)}
              width="100%"
              height={u(48)}
              interactionId={`tutorial-tab:${page}`}
              sound="menu"
              onPress={() => {
                instructionPage = page
                instructionSubpage = 0
              }}
            />
          </UiEntity>
        ))}
      </UiEntity>
      <UiEntity uiTransform={{ width: '100%', flexGrow: 1, minHeight: 0, flexDirection: 'column', overflow: 'hidden' }}>
        {instructionPage === 'OBJECTIVE' ? (
          <ObjectiveInstructions
            page={pages.page}
            compact={compact}
            mobile={isMobile()}
            narrow={narrow}
            density={density}
          />
        ) : instructionPage === 'SCORING' ? (
          <UiEntity
            uiTransform={{
              width: '94%',
              alignSelf: 'center',
              flexGrow: 1,
              justifyContent: 'center',
              flexDirection: 'column'
            }}
          >
            {SCORE_ROWS.map(([action, points]) => (
              <UiEntity
                key={action}
                uiTransform={{
                  height: u(compact ? 38 : 50),
                  margin: { bottom: u(4) },
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: { left: u(16), right: u(16) }
                }}
              >
                <CardSurface tone={UI_COLORS.space700} />
                <Label value={action} color={UI_COLORS.white} fontSize={u(15)} />
                <Label value={points} color={UI_COLORS.alien} fontSize={u(18)} />
              </UiEntity>
            ))}
          </UiEntity>
        ) : (
          <UiEntity
            uiTransform={{
              width: '100%',
              flexGrow: 1,
              flexDirection: narrow ? 'column' : 'row',
              justifyContent: 'center',
              alignItems: 'center'
            }}
          >
            {CARD_ROWS.slice(pages.start, pages.start + 2).map(([icon, name, description, tier]) => (
              <UiEntity
                key={name}
                uiTransform={{
                  width: narrow ? '96%' : '46%',
                  height: u(narrow ? 154 : compact ? 212 : 256),
                  margin: u(4),
                  padding: u(12),
                  flexDirection: narrow ? 'row' : 'column',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <CardSurface tone={cardColors[tier]} />
                <CardIcon icon={icon} size={u(compact ? 60 : 78)} />
                <UiEntity
                  uiTransform={{
                    width: narrow ? '73%' : '94%',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexDirection: 'column'
                  }}
                >
                  <Label value={'<b>' + name + '</b>'} color={UI_COLORS.white} fontSize={u(18)} />
                  <Label
                    value={description}
                    textAlign="middle-center"
                    color={UI_COLORS.textMuted}
                    fontSize={u(compact ? 14 : 16)}
                    uiTransform={{ width: '100%', height: u(96) }}
                  />
                </UiEntity>
              </UiEntity>
            ))}
          </UiEntity>
        )}
      </UiEntity>
      <PageNavigation
        id="instructions-pages"
        density={density}
        page={pages.page}
        count={pages.count}
        onPage={(page) => {
          instructionSubpage = page
        }}
      />
      <UiEntity
        uiTransform={{ width: '100%', height: u(76), flexShrink: 0, justifyContent: 'center', alignItems: 'center' }}
      >
        <ActionButton
          label="BACK"
          tone="secondary"
          width={u(compact ? 280 : 340)}
          height={u(58)}
          fontSize={u(20)}
          interactionId="instructions-back"
          sound="menu"
          onPress={() => {
            lobbyPage = 'HOME'
          }}
        />
      </UiEntity>
    </Panel>
  )
}

function Leaderboard({ compact }: { compact: boolean }) {
  const state = getUiState()
  return (
    <Panel
      variant="accent"
      uiTransform={{
        width: compact ? 720 : 820,
        height: compact ? '94%' : '82%',
        maxWidth: '88%',
        maxHeight: 780,
        padding: compact ? UI_SPACING.md : UI_SPACING.xl,
        flexDirection: 'column'
      }}
    >
      <UiEntity uiTransform={{ width: '100%', flexGrow: 1 }}>
        <LeaderboardPanel entries={state.leaderboard} loading={state.leaderboardLoading} compact={compact} expanded />
      </UiEntity>
      <UiEntity
        uiTransform={{ width: '100%', height: compact ? 68 : 84, justifyContent: 'center', alignItems: 'center' }}
      >
        <ActionButton
          label="BACK"
          tone="secondary"
          width={compact ? 300 : 360}
          interactionId="leaderboard-back"
          sound="menu"
          onPress={() => {
            lobbyPage = 'HOME'
          }}
        />
      </UiEntity>
    </Panel>
  )
}

function Countdown({ compact }: { compact: boolean }) {
  const state = getUiState()
  return (
    <Panel
      variant="quiet"
      uiTransform={{
        width: compact ? 320 : 380,
        height: compact ? 110 : 132,
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      <Label value="ENTERING CONTAINMENT ROOM" fontSize={UI_TYPE.caption} color={UI_COLORS.warning} />
      <Label
        value={`${state.lobbyCountdown ?? 3}`}
        fontSize={compact ? 38 : 48}
        color={UI_COLORS.white}
        textAlign="middle-center"
      />
      <Label value="SEALING THE DOORS" fontSize={UI_TYPE.caption} color={UI_COLORS.textMuted} />
    </Panel>
  )
}

export function LobbyScreen() {
  const state = getUiState()
  const visible = state.phase === 'BOOT' || state.phase === 'LOBBY' || state.phase === 'COUNTDOWN'
  if (!visible) {
    lobbyPage = 'HOME'
    lobbyMotion = null
    return <UiEntity uiTransform={{ display: 'none', width: '100%', height: '100%' }} />
  }

  const canvas = UiCanvasInformation.getOrNull(engine.RootEntity)
  const compact = (canvas?.height ?? 720) <= 800 || (canvas?.width ?? 1920) < (canvas?.height ?? 1080)
  const now = Date.now()
  splashStart ??= now
  const showSplash = now - splashStart < 1800
  if (state.phase === 'LOBBY' && consumePrepareCards()) {
    lobbyPage = 'LOADOUT'
    lobbyMotion = null
  }
  if (state.phase !== 'LOBBY') lobbyMotion = null
  else if (!lobbyMotion) lobbyMotion = createMenuMotion(lobbyPage, now)
  const motion = lobbyMotion
    ? stepMenuMotion(lobbyMotion, lobbyPage, now)
    : { key: lobbyPage, opacity: 1, offset: 0, blocking: false }

  return (
    <UiEntity
      uiTransform={{
        positionType: 'absolute',
        position: { top: 0, right: 0, bottom: 0, left: 0 },
        width: '100%',
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
        pointerFilter: 'block',
        zIndex: 80
      }}
      uiBackground={{ color: UI_COLORS.lobbyBackdrop }}
      onMouseDown={() => undefined}
    >
      <UiEntity
        uiTransform={{
          width: '100%',
          height: '100%',
          justifyContent: 'center',
          alignItems: 'center',
          opacity: motion.opacity,
          position: { top: motion.offset }
        }}
      >
        {state.phase === 'BOOT' ? (
          <ClosedLobbyPrompt compact={compact} />
        ) : showSplash ? (
          <GameLogo compact={compact} />
        ) : state.phase === 'COUNTDOWN' ? (
          <Countdown compact={compact} />
        ) : motion.key === 'INTRO' ? (
          <StoryIntro
            page={storyPage}
            onPage={(page) => {
              storyPage = page
            }}
            onDone={() => {
              lobbyPage = 'HOME'
            }}
          />
        ) : motion.key === 'PROGRESS' ? (
          <ProgressPanel
            compact={compact}
            onBack={() => {
              lobbyPage = 'HOME'
            }}
          />
        ) : motion.key === 'LOADOUT' ? (
          <MatchLoadoutEditor
            profile={state.progress?.profile}
            compact={compact || isMobile()}
            viewport={{
              width: canvas?.width ?? 1920,
              height: canvas?.height ?? 1080,
              mobile: isMobile(),
              insetWidth: (canvas?.screenInsetArea?.left ?? 0) + (canvas?.screenInsetArea?.right ?? 0),
              insetHeight: (canvas?.screenInsetArea?.top ?? 0) + (canvas?.screenInsetArea?.bottom ?? 0)
            }}
            onBack={() => {
              lobbyPage = 'HOME'
            }}
            onConfirm={(plan) => {
              requestReady(plan)
            }}
          />
        ) : motion.key === 'INSTRUCTIONS' ? (
          <Instructions compact={compact} />
        ) : motion.key === 'LEADERBOARD' ? (
          <Leaderboard compact={compact} />
        ) : (
          <LobbyHome compact={compact} />
        )}
      </UiEntity>
      {motion.blocking ? (
        <UiEntity
          uiTransform={{
            positionType: 'absolute',
            position: { top: 0, left: 0 },
            width: '100%',
            height: '100%',
            pointerFilter: 'block'
          }}
          onMouseDown={() => undefined}
        />
      ) : null}
    </UiEntity>
  )
}
