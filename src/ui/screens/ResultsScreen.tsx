import { rankMatchSeats } from '../../game/rules/matchRanking'
import { goalLabel } from '../../game/rules/progression'
import { engine, UiCanvasInformation } from '@dcl/sdk/ecs'
import { isMobile } from '@dcl/sdk/platform'
import ReactEcs, { Label, UiEntity } from '@dcl/sdk/react-ecs'

import { ActionButton } from '../components/ActionButton'
import { requestPrepareCards, requestRematch, requestReturnToLobby } from '../../client/gameClient'
import { Panel } from '../components/Panel'
import { getUiState } from '../state/uiState'
import { UI_COLORS, UI_SPACING, UI_TYPE } from '../theme/tokens'
import { easeOutUi, entranceMotion } from '../state/uiMotion'
import { SciFiSurface } from '../components/SciFiSurface'

import { CardSurface, CardIcon } from '../components/CardSurface'
import { CHASE_CARD_DETAILS } from '../../game/rules/chaseCards'
let revealedMatch = ''
let revealStarted = 0
export function ResultsScreen() {
  const state = getUiState()
  const canvas = UiCanvasInformation.getOrNull(engine.RootEntity)
  const compact = (canvas?.height ?? 720) <= 800 || (canvas?.width ?? 1920) < (canvas?.height ?? 1080)
  const mobile = isMobile()
  const ranking = rankMatchSeats(state.seats)
  const localResult = ranking.find((entry) => entry.seat.isLocal)
  const rankedSeats = ranking.slice(0, 4)
  if (localResult && !rankedSeats.includes(localResult)) rankedSeats[3] = localResult
  const visible = state.phase === 'MATCH_RESULT'
  const reward =
    visible && state.progress?.profile.lastMatch === state.matchId ? state.progress.profile.lastUnlock : undefined
  if (reward && revealedMatch !== state.matchId) {
    revealedMatch = state.matchId
    revealStarted = Date.now()
  }
  const elapsed = Date.now() - revealStarted
  const revealDuration = 3700
  const reveal = reward && elapsed < revealDuration
  const appear = easeOutUi(elapsed / 550)
  const fade = Math.min(1, appear, (revealDuration - elapsed) / 420)
  const motion = entranceMotion('results-screen', visible)

  return (
    <UiEntity
      uiTransform={{
        display: visible ? 'flex' : 'none',
        positionType: 'absolute',
        position: { top: 0, right: 0, bottom: 0, left: 0 },
        width: '100%',
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
        pointerFilter: 'block',
        zIndex: 90
      }}
      onMouseDown={() => undefined}
    >
      <Panel
        variant="accent"
        uiTransform={{
          width: compact ? '72%' : '64%',
          maxWidth: 720,
          height: compact ? '88%' : '72%',
          maxHeight: 620,
          opacity: motion.opacity * (reveal ? 1 - (mobile ? 0.22 : 0.42) * fade : 1),
          position: { top: motion.offset },
          padding: compact ? UI_SPACING.lg : UI_SPACING.xl,
          flexDirection: 'column'
        }}
      >
        <UiEntity
          uiTransform={{
            width: '100%',
            height: compact ? 76 : 104,
            flexDirection: 'column',
            flexShrink: 0,
            alignItems: 'center'
          }}
        >
          <Label
            value="MATCH COMPLETE"
            fontSize={UI_TYPE.caption}
            color={UI_COLORS.cyan}
            textAlign="middle-center"
            uiTransform={{
              width: '100%',
              height: compact ? 18 : 22,
              margin: { top: compact ? 2 : UI_SPACING.xs, bottom: compact ? 8 : UI_SPACING.sm }
            }}
          />
          <Label
            value="<b>RANKING</b>"
            fontSize={compact ? UI_TYPE.title : UI_TYPE.display}
            color={UI_COLORS.white}
            textAlign="middle-center"
            textWrap="nowrap"
            uiTransform={{ width: '100%', height: compact ? 38 : 54 }}
          />
        </UiEntity>

        <UiEntity
          uiTransform={{
            width: '100%',
            flexDirection: 'column',
            flexGrow: 1,
            margin: { top: compact ? UI_SPACING.sm : UI_SPACING.lg }
          }}
        >
          {rankedSeats.map(({ seat, rank }, index) => (
            <UiEntity
              key={`result-seat-${seat.id}`}
              uiTransform={{
                width: '100%',
                height: compact ? 54 : 64,
                padding: { left: UI_SPACING.md, right: UI_SPACING.md },
                margin: { bottom: UI_SPACING.sm },
                flexDirection: 'row',
                alignItems: 'center'
              }}
            >
              <SciFiSurface tone={index === 0 ? UI_COLORS.warning : UI_COLORS.space700} />
              <Label
                value={`${rank}`.padStart(2, '0')}
                fontSize={UI_TYPE.title}
                color={index === 0 ? UI_COLORS.warning : UI_COLORS.textMuted}
              />
              <Label
                value={seat.name}
                fontSize={UI_TYPE.strong}
                color={UI_COLORS.white}
                uiTransform={{ margin: { left: UI_SPACING.lg } }}
              />
              <UiEntity uiTransform={{ flexGrow: 1 }} />
              <Label value={`${seat.heat}`} fontSize={UI_TYPE.strong} color={UI_COLORS.cyan} />
            </UiEntity>
          ))}
        </UiEntity>

        <UiEntity
          uiTransform={{
            width: '100%',
            flexDirection: 'row',
            justifyContent: 'center',
            alignItems: 'center',
            flexShrink: 0,
            margin: { top: UI_SPACING.lg }
          }}
        >
          <ActionButton
            label={
              state.progress?.profile.lastUnlock && state.progress.profile.lastMatch === state.matchId
                ? 'PREPARE CARDS'
                : 'MAIN MENU'
            }
            tone="secondary"
            width="47%"
            interactionId="results-main-menu"
            sound="menu"
            onPress={
              state.progress?.profile.lastUnlock && state.progress.profile.lastMatch === state.matchId
                ? requestPrepareCards
                : requestReturnToLobby
            }
          />
          <UiEntity uiTransform={{ width: '3%', flexShrink: 0 }} />
          <ActionButton label="REMATCH" width="47%" interactionId="results-rematch" onPress={requestRematch} />
        </UiEntity>
        {state.progress?.profile.lastMatch === state.matchId && (
          <Label
            value={[
              `+${localResult?.seat.heat ?? 0} pts · ${state.progress.profile.lifetimePoints} total`,
              state.progress.profile.lastUnlock
                ? 'Unlocked ' + state.progress.profile.lastUnlock.replace(/_/g, ' ')
                : goalLabel(state.progress.profile),
              state.progress.rank ? 'Weekly #' + state.progress.rank : ''
            ]
              .filter(Boolean)
              .join(' · ')}
            color={UI_COLORS.alien}
            fontSize={UI_TYPE.caption}
            uiTransform={{ width: '100%', height: 32 }}
          />
        )}
        {state.lastActionError ? (
          <Label
            value={state.lastActionError}
            fontSize={UI_TYPE.caption}
            color={UI_COLORS.danger}
            textAlign="middle-center"
            uiTransform={{ width: '100%', height: 18, margin: { top: UI_SPACING.sm } }}
          />
        ) : null}
      </Panel>
      {reveal && reward && (
        <UiEntity
          uiTransform={{
            positionType: 'absolute',
            position: { top: 0, left: 0 },
            width: '100%',
            height: '100%',
            alignItems: 'center',
            justifyContent: 'center',
            pointerFilter: 'block',
            zIndex: 5,
            opacity: fade
          }}
          uiBackground={mobile ? undefined : { color: UI_COLORS.scrim }}
          onMouseDown={() => undefined}
        >
          <UiEntity
            uiTransform={{
              width: compact ? 280 : 328,
              maxWidth: '80%',
              height: compact ? 300 : 352,
              position: { top: Math.round(62 * (1 - appear)) },
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'column',
              padding: 18
            }}
          >
            <CardSurface tone={UI_COLORS.warning} selected />
            <Label value="CARD UNLOCKED" color={UI_COLORS.warning} fontSize={18} />
            <UiEntity uiTransform={{ height: compact ? 150 : 178, alignItems: 'center', justifyContent: 'center' }}>
              <CardIcon
                icon={CHASE_CARD_DETAILS[reward].icon}
                size={(compact ? 125 : 150) * (0.57 + 0.43 * appear + 0.14 * Math.sin(Math.PI * appear))}
              />
            </UiEntity>
            <Label value={'<b>' + CHASE_CARD_DETAILS[reward].name + '</b>'} color={UI_COLORS.white} fontSize={25} />
            <ActionButton
              label="CONTINUE"
              tone="secondary"
              width="80%"
              height={42}
              interactionId="reward-continue"
              onPress={() => {
                revealStarted = Date.now() - revealDuration + 280
              }}
            />
          </UiEntity>
        </UiEntity>
      )}
    </UiEntity>
  )
}
