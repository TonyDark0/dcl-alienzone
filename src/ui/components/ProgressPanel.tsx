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
  const tight = compact || mobile
  const insetWidth = (canvas?.screenInsetArea?.left ?? 0) + (canvas?.screenInsetArea?.right ?? 0)
  const insetHeight = (canvas?.screenInsetArea?.top ?? 0) + (canvas?.screenInsetArea?.bottom ?? 0)
  const { density, panelHeight } = loadoutLayout(
    canvas?.width ?? 1920,
    canvas?.height ?? 1080,
    mobile,
    tight,
    insetWidth,
    insetHeight
  )
  const scale = Math.min(density, panelHeight / (tight ? 610 : 680))
  const u = (n: number) => Math.round(n * scale)
  const labelRow = (height: number) => ({ width: '100%' as const, height: u(height), flexShrink: 0 })
  const cardHeight = u(tight ? 118 : 168)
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
        flexShrink: 0,
        padding: u(tight ? 18 : 26),
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      <Label
        value="<b>PROGRESS</b>"
        fontSize={u(tight ? 27 : 34)}
        color={C.white}
        textAlign="middle-center"
        uiTransform={labelRow(44)}
      />
      {!p ? (
        <Label value="Loading collection…" color={C.textMuted} />
      ) : (
        <UiEntity
          uiTransform={{
            width: '100%',
            margin: { top: u(8), bottom: u(16) },
            flexShrink: 0,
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
            fontSize={u(tight ? 14 : 20)}
            color={C.white}
            textAlign="middle-center"
            uiTransform={labelRow(30)}
          />
          <Label
            value="Visits · last 7 days (UTC)"
            color={C.textMuted}
            fontSize={u(13)}
            textAlign="middle-center"
            uiTransform={labelRow(24)}
          />
          <UiEntity
            uiTransform={{
              width: '92%',
              maxWidth: u(560),
              height: u(34),
              flexShrink: 0,
              margin: { bottom: u(22) },
              flexDirection: 'row',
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
                  uiTransform={{ width: '13%', height: u(34), alignItems: 'center', justifyContent: 'center' }}
                >
                  <CardSurface tone={active ? C.alien : C.space700} />
                  <Label
                    value={i === 6 ? 'Today' : date.getUTCMonth() + 1 + '/' + date.getUTCDate()}
                    color={active ? C.alien : C.textMuted}
                    fontSize={u(tight ? 12 : 16)}
                    textAlign="middle-center"
                    uiTransform={labelRow(26)}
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
              flexDirection: 'row',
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
                    height: cardHeight,
                    flexShrink: 0,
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
                    textAlign="middle-center"
                    uiTransform={labelRow(23)}
                  />
                  <UiEntity uiTransform={{ opacity: has || next === card ? 1 : 0.48 }}>
                    <CardIcon icon={details.icon} size={u(tight ? 45 : 76)} />
                  </UiEntity>
                  <Label
                    value={'<b>' + details.name + '</b>'}
                    color={C.white}
                    fontSize={u(tight ? 12 : 17)}
                    textAlign="middle-center"
                    uiTransform={labelRow(tight ? 35 : 40)}
                  />
                </UiEntity>
              )
            })}
          </UiEntity>
          <UiEntity
            uiTransform={{ width: '94%', maxWidth: u(560), height: u(54), flexShrink: 0, margin: { bottom: u(12) } }}
          >
            <PageNavigation
              id="progress-track"
              density={scale}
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
            fontSize={u(tight ? 16 : 21)}
            textAlign="middle-center"
            uiTransform={labelRow(28)}
          />
          {!owned && next !== focus && (
            <Label
              value="Unlock earlier Epics first"
              fontSize={u(13)}
              color={C.textMuted}
              textAlign="middle-center"
              uiTransform={labelRow(22)}
            />
          )}
          {owned ? (
            <Label
              fontSize={u(15)}
              value="Available in Prepare Your Cards"
              color={C.textMuted}
              textAlign="middle-center"
              uiTransform={labelRow(28)}
            />
          ) : (
            conditions.map((m, i) => (
              <UiEntity
                key={m.label}
                uiTransform={{
                  width: '84%',
                  maxWidth: u(470),
                  height: u(44),
                  flexShrink: 0,
                  margin: { top: u(4) },
                  flexDirection: 'column',
                  alignItems: 'center'
                }}
              >
                <Label
                  value={(i ? 'or  ' : '') + Math.min(m.value, m.target) + ' / ' + m.target + ' ' + m.label}
                  fontSize={u(tight ? 13 : 18)}
                  color={C.white}
                  textAlign="middle-center"
                  uiTransform={labelRow(30)}
                />
                <UiEntity uiTransform={{ ...labelRow(5), margin: { top: u(5) } }} uiBackground={{ color: C.space700 }}>
                  <UiEntity
                    uiTransform={{
                      width: (100 * Math.min(1, m.value / m.target) + '%') as `${number}%`,
                      height: u(5)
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
