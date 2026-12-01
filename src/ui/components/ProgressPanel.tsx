import ReactEcs, { UiEntity, Label } from '@dcl/sdk/react-ecs'
import { engine, UiCanvasInformation } from '@dcl/sdk/ecs'
import { isMobile } from '@dcl/sdk/platform'
import { loadoutLayout } from '../theme/loadoutLayout'
import { getUiState } from '../state/uiState'
import { UNLOCK_ORDER, milestone, utcDay } from '../../game/rules/progression'
import { CHASE_CARD_DETAILS } from '../../game/rules/chaseCards'
import { DECK_CARD_TYPES, type DeckCardType } from '../../game/rules/loadouts'
import { CardIcon, CardSurface } from './CardSurface'
import { PageNavigation } from './PageNavigation'
import { ActionButton } from './ActionButton'
import { Panel } from './Panel'
import { UI_COLORS as C } from '../theme/tokens'

const track: DeckCardType[] = [...DECK_CARD_TYPES.slice(0, 4), ...UNLOCK_ORDER]
let selected: DeckCardType | undefined
export function openProgress() {
  selected = undefined
}
export function ProgressPanel({ compact, onBack }: { compact: boolean; onBack: () => void }) {
  const canvas = UiCanvasInformation.getOrNull(engine.RootEntity)
  const mobile = isMobile()
  const { density } = loadoutLayout(canvas?.width ?? 1920, canvas?.height ?? 1080, mobile, compact)
  const u = (n: number) => Math.round(n * density)
  const cardHeight = u(compact ? 118 : 168)
  const cardWidth = Math.round(cardHeight * 0.78)
  const p = getUiState().progress?.profile
  const next = p && UNLOCK_ORDER.find((c) => !p.unlockedCards.includes(c))
  const focus = selected ?? next ?? track[0],
    index = track.indexOf(focus),
    page = Math.floor(index / 3)
  const day = utcDay(Date.now())
  const epic = UNLOCK_ORDER.find((c) => c === focus)
  const owned = p?.unlockedCards.includes(focus)
  const conditions = p && epic ? milestone(p, epic) : []
  return (
    <Panel
      variant="workshopBase"
      uiTransform={{
        width: '94%',
        maxWidth: u(960),
        maxHeight: '94%',
        padding: u(compact ? 14 : 26),
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      <Label value="<b>PROGRESS</b>" fontSize={u(compact ? 27 : 34)} color={C.white} />
      {!p ? (
        <Label value="Loading collection…" color={C.textMuted} />
      ) : (
        <UiEntity
          uiTransform={{
            width: '100%',
            margin: { top: u(12), bottom: u(18) },
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <Label
            value={
              p.lifetimePoints +
              ' lifetime points · ' +
              p.unlockedCards.length +
              '/15 cards · ' +
              p.visitCount +
              (p.visitCount === 1 ? ' day aboard' : ' days aboard')
            }
            fontSize={u(compact ? 14 : 20)}
            color={C.white}
          />
          <Label
            value="Visits · last 7 days (UTC)"
            color={C.textMuted}
            fontSize={u(13)}
            uiTransform={{ margin: { top: u(12), bottom: u(5) } }}
          />
          <UiEntity
            uiTransform={{
              width: '92%',
              maxWidth: u(560),
              height: u(34),
              flexShrink: 0,
              margin: { bottom: u(mobile ? 22 : 16) },
              justifyContent: 'space-between'
            }}
          >
            {Array.from({ length: 7 }, (_, i) => {
              const d = day - 6 + i,
                active = p.recentDays.includes(d),
                date = new Date(d * 86400000)
              return (
                <UiEntity
                  key={'visit-' + d}
                  uiTransform={{ width: '13%', height: '100%', alignItems: 'center', justifyContent: 'center' }}
                >
                  <CardSurface tone={active ? C.alien : C.space700} />
                  <Label
                    value={i === 6 ? 'Today' : date.getUTCMonth() + 1 + '/' + date.getUTCDate()}
                    color={active ? C.alien : C.textMuted}
                    fontSize={u(compact ? 12 : 16)}
                  />
                </UiEntity>
              )
            })}
          </UiEntity>
          <UiEntity
            uiTransform={{
              width: '94%',
              maxWidth: cardWidth * 3 + u(64),
              height: cardHeight,
              flexShrink: 0,
              margin: { bottom: u(14) },
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <UiEntity
              uiTransform={{ positionType: 'absolute', position: { left: '15%', top: '50%' }, width: '70%', height: 3 }}
              uiBackground={{ color: C.cyanMuted }}
            />
            {track.slice(page * 3, page * 3 + 3).map((card) => {
              const has = p.unlockedCards.includes(card),
                details = CHASE_CARD_DETAILS[card]
              return (
                <UiEntity
                  key={card}
                  uiTransform={{
                    width: cardWidth,
                    maxWidth: '30%',
                    height: '100%',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    pointerFilter: 'block'
                  }}
                  onMouseDown={() => {
                    selected = card
                  }}
                >
                  <CardSurface tone={focus === card ? C.warning : has ? C.alien : C.space700} />
                  <Label
                    value={has ? 'OWNED' : next === card ? 'UP NEXT' : 'LOCKED'}
                    fontSize={u(12)}
                    color={has ? C.alien : next === card ? C.warning : C.textMuted}
                  />
                  <UiEntity uiTransform={{ opacity: has || next === card ? 1 : 0.48 }}>
                    <CardIcon icon={details.icon} size={u(compact ? 45 : 76)} />
                  </UiEntity>
                  <Label value={'<b>' + details.name + '</b>'} color={C.white} fontSize={u(compact ? 12 : 17)} />
                </UiEntity>
              )
            })}
          </UiEntity>
          <UiEntity uiTransform={{ width: '94%', maxWidth: u(560), margin: { bottom: u(12) } }}>
            <PageNavigation
              id="progress-track"
              density={density}
              page={page}
              count={5}
              onPage={(n) => {
                selected = track[n * 3]
              }}
            />
          </UiEntity>
          <Label
            value={
              owned
                ? CHASE_CARD_DETAILS[focus].name + ' · Unlocked'
                : next === focus
                  ? 'Next unlock · ' + CHASE_CARD_DETAILS[focus].name
                  : 'Unlock ' + (index - 3) + ' of 11 · ' + CHASE_CARD_DETAILS[focus].name
            }
            color={C.warning}
            fontSize={u(compact ? 16 : 21)}
          />
          {!owned && next !== focus && (
            <Label value="Unlock earlier Epics first" fontSize={u(13)} color={C.textMuted} />
          )}
          {owned ? (
            <Label fontSize={u(15)} value="Available in Prepare Your Cards" color={C.textMuted} />
          ) : (
            conditions.map((m, i) => (
              <UiEntity
                key={m.label}
                uiTransform={{
                  width: '84%',
                  maxWidth: u(470),
                  margin: { top: u(8) },
                  flexDirection: 'column',
                  alignItems: 'center'
                }}
              >
                <Label
                  value={(i ? 'or  ' : '') + Math.min(m.value, m.target) + ' / ' + m.target + ' ' + m.label}
                  fontSize={u(compact ? 13 : 18)}
                  color={C.white}
                />
                <UiEntity uiTransform={{ width: '100%', height: 7 }} uiBackground={{ color: C.space700 }}>
                  <UiEntity
                    uiTransform={{
                      width: (100 * Math.min(1, m.value / m.target) + '%') as `${number}%`,
                      height: '100%'
                    }}
                    uiBackground={{ color: C.alien }}
                  />
                </UiEntity>
              </UiEntity>
            ))
          )}
        </UiEntity>
      )}
      <ActionButton
        label="BACK"
        interactionId="progress-back"
        width="42%"
        height={u(44)}
        fontSize={u(16)}
        tone="secondary"
        onPress={onBack}
      />
    </Panel>
  )
}
