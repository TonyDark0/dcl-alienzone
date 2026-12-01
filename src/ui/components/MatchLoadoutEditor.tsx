import { createProgressionProfile, UNLOCK_ORDER, type ProgressionProfile } from '../../game/rules/progression'
import { getUiState } from '../state/uiState'
import ReactEcs, { Label, UiEntity } from '@dcl/sdk/react-ecs'
import { CHASE_CARD_DETAILS, type ChaseCardType } from '../../game/rules/chaseCards'
import {
  DECK_CARD_TYPES,
  isDeckCard,
  validateLoadout,
  type DeckCardType,
  type MatchLoadout
} from '../../game/rules/loadouts'
import { playUiSound } from '../../presentation/audioDirector'
import {
  createLoadoutDraft,
  epicPlacement,
  moveLoadoutCard,
  replaceLoadoutCard,
  selectLoadoutSlot
} from '../state/loadoutDraft'
import { getControlMotion, pressControl, setControlHovered } from '../state/interactionState'
import { loadoutLayout } from '../theme/loadoutLayout'
import { UI_COLORS } from '../theme/tokens'
import { ActionButton } from './ActionButton'
import { CardTile } from './CardTile'
import { cardColors, CardIcon, CardSurface } from './CardSurface'
import { Panel } from './Panel'
import { PageNavigation } from './PageNavigation'
import { pageWindow } from '../state/pagination'

let draft = createLoadoutDraft()
let catalogTier: 'ALL' | 'GENERAL' | 'EPIC' = 'ALL'
let catalogPage = 0
let editorPane: 'DECKS' | 'CARDS' | 'DETAILS' = 'DECKS'
let previewType: ChaseCardType = 'FREEZE'
const library: readonly ChaseCardType[] = [...DECK_CARD_TYPES.slice(0, 4), 'TURBO', ...UNLOCK_ORDER, 'DUPLICATE']
const basicProfile = createProgressionProfile()
const tierColor = (type: ChaseCardType) => cardColors[CHASE_CARD_DETAILS[type].rarity]

function LoadoutSlot({
  type,
  width,
  selected,
  height,
  interactionId,
  onPress
}: {
  type: DeckCardType
  width: number
  selected: boolean
  height: number
  interactionId: string
  onPress: () => void
}) {
  const detail = CHASE_CARD_DETAILS[type]
  const motion = getControlMotion(interactionId, false)
  return (
    <UiEntity
      uiTransform={{
        width,
        minWidth: 0,
        height,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        flexDirection: 'column',
        pointerFilter: 'block'
      }}
      onMouseDown={() => {
        pressControl(interactionId)
        playUiSound('press')
        onPress()
      }}
      onMouseEnter={() => {
        setControlHovered(interactionId, true)
        playUiSound('highlight')
      }}
      onMouseLeave={() => setControlHovered(interactionId, false)}
    >
      <CardSurface tone={selected ? UI_COLORS.warning : tierColor(type)} selected={selected} hover={motion.hover} />
      <CardIcon icon={detail.icon} size={width * 0.8} />
    </UiEntity>
  )
}

export function MatchLoadoutEditor({
  compact,
  profile = basicProfile,
  viewport = { width: 1920, height: 1080, mobile: false },
  onBack,
  onConfirm
}: {
  compact: boolean
  profile?: ProgressionProfile
  viewport?: { width: number; height: number; mobile: boolean; insetWidth?: number; insetHeight?: number }
  onBack: () => void
  onConfirm: (plan: MatchLoadout) => void
}) {
  const layout = loadoutLayout(
    viewport.width,
    viewport.height,
    viewport.mobile,
    compact,
    viewport.insetWidth,
    viewport.insetHeight
  )
  const u = (value: number) => value * layout.density
  const selectedType = draft.plan[draft.round][draft.slot]
  const preview = CHASE_CARD_DETAILS[previewType]
  const equipable = isDeckCard(previewType)
  const locked = isDeckCard(previewType) && !profile.unlockedCards.includes(previewType)

  const placed = isDeckCard(previewType) ? epicPlacement(draft, previewType) : null
  const current = previewType === selectedType
  const columns = catalogTier === 'ALL' ? layout.catalogColumns : Math.min(2, layout.catalogColumns)
  const catalog = pageWindow(
    library.filter((type) => catalogTier === 'ALL' || CHASE_CARD_DETAILS[type].rarity === catalogTier),
    catalogPage,
    columns * layout.catalogRows
  )
  const paneDisplay = (pane: typeof editorPane) =>
    layout.stacked && editorPane !== pane ? ('none' as const) : ('flex' as const)
  const asCard = (type: ChaseCardType) => ({
    ...CHASE_CARD_DETAILS[type],
    id: `catalog-${type}`,
    type,
    category: 'INTERVENTION' as const,
    tier: CHASE_CARD_DETAILS[type].rarity,
    state: 'AVAILABLE' as const
  })
  const restriction = !equipable
    ? 'Board pickup only'
    : locked
      ? 'Locked · See Progress'
      : previewType === 'ENCORE'
        ? draft.slot
          ? 'Copies ' + CHASE_CARD_DETAILS[draft.plan[draft.round][draft.slot - 1]].name
          : 'First slot: no previous card'
        : placed
          ? `USED IN R${placed.round + 1} · CARD ${placed.slot + 1}. Replace that slot first.`
          : preview.rarity === 'EPIC'
            ? 'EPIC · One slot in the entire match. Unused cards expire.'
            : 'GENERAL · Repeatable across your three round decks.'
  return (
    <Panel
      variant="workshopBase"
      uiTransform={{
        width: layout.panelWidth,
        height: layout.panelHeight,
        padding: layout.padding,
        flexDirection: 'column'
      }}
    >
      <UiEntity uiTransform={{ width: '100%', height: u(84), flexShrink: 0, flexDirection: 'column' }}>
        <Label
          value="<b>PREPARE YOUR CARDS</b>"
          textAlign="middle-center"
          fontSize={u(compact ? 26 : 34)}
          color={UI_COLORS.white}
          uiTransform={{ width: '100%', height: u(44) }}
        />
        <Label
          value={
            layout.stacked
              ? 'CHOOSE SLOT → PREVIEW CARD → EQUIP'
              : '01  CHOOSE A SLOT     →     02  PREVIEW A CARD     →     03  EQUIP & ORDER'
          }
          fontSize={u(compact ? 12 : 14)}
          textAlign="middle-center"
          color={UI_COLORS.textMuted}
          uiTransform={{ width: '100%', height: u(36) }}
        />
      </UiEntity>
      <UiEntity
        uiTransform={{
          width: '100%',
          height: layout.bodyHeight,
          flexShrink: 0,
          flexDirection: layout.stacked ? 'column' : 'row',
          overflow: 'hidden'
        }}
      >
        {layout.stacked ? (
          <UiEntity
            uiTransform={{
              width: '100%',
              height: u(50),
              flexShrink: 0,
              flexDirection: 'row',
              justifyContent: 'space-between'
            }}
          >
            {(['DECKS', 'CARDS', 'DETAILS'] as const).map((pane) => (
              <ActionButton
                matte
                label={pane === 'DECKS' ? 'YOUR ROUNDS' : pane === 'CARDS' ? 'CARD LIBRARY' : 'CARD DETAIL'}
                tone="secondary"
                accent={editorPane === pane ? UI_COLORS.cyan : UI_COLORS.space700}
                width="32%"
                height={u(44)}
                fontSize={u(14)}
                interactionId={`loadout-pane:${pane}`}
                onPress={() => {
                  editorPane = pane
                }}
              />
            ))}
          </UiEntity>
        ) : null}
        <UiEntity
          uiTransform={{
            width: layout.deckWidth,
            height: layout.paneHeight,
            display: paneDisplay('DECKS'),
            flexShrink: 0,
            flexDirection: 'column',
            overflow: 'hidden',
            margin: layout.stacked ? 0 : { right: u(16) }
          }}
        >
          {draft.plan.map((row, round) => (
            <Panel
              variant="workshop"
              uiTransform={{
                width: '100%',
                padding: u(6),
                margin: { bottom: u(8) },
                flexShrink: 0,
                flexDirection: 'column'
              }}
            >
              <UiEntity
                uiTransform={{
                  width: '100%',
                  height: u(22),
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  flexShrink: 0
                }}
              >
                <Label
                  value={`ROUND ${round + 1}`}
                  fontSize={u(17)}
                  color={UI_COLORS.white}
                  textAlign="middle-left"
                  uiTransform={{ width: '40%', height: '100%' }}
                />
              </UiEntity>
              <UiEntity
                uiTransform={{ width: '100%', flexDirection: 'row', justifyContent: 'space-around', flexShrink: 0 }}
              >
                {row.map((type, slot) => (
                  <LoadoutSlot
                    width={layout.slotWidth}
                    type={type}
                    selected={round === draft.round && slot === draft.slot}
                    height={layout.slotHeight}
                    interactionId={`loadout-slot:${round}:${slot}`}
                    onPress={() => {
                      draft = selectLoadoutSlot(draft, round, slot)
                      previewType = type
                      catalogPage = 0
                      if (layout.stacked) editorPane = 'CARDS'
                    }}
                  />
                ))}
              </UiEntity>
            </Panel>
          ))}
          <Label
            value="Reorder:"
            fontSize={u(12)}
            color={UI_COLORS.cyan}
            uiTransform={{ width: '100%', height: u(20), flexShrink: 0 }}
          />
          <UiEntity
            uiTransform={{
              width: '100%',
              height: u(48),
              flexDirection: 'row',
              justifyContent: 'space-between',
              flexShrink: 0
            }}
          >
            {([-1, 1] as const).map((direction) => (
              <ActionButton
                matte
                label={direction === -1 ? '← EARLIER' : 'LATER →'}
                width="48%"
                height={u(44)}
                fontSize={u(14)}
                tone="secondary"
                accent={UI_COLORS.cardTab}
                disabled={draft.slot + direction < 0 || draft.slot + direction > 2}
                interactionId={`loadout-move:${direction}`}
                onPress={() => {
                  draft = moveLoadoutCard(draft, direction)
                  previewType = draft.plan[draft.round][draft.slot]
                }}
              />
            ))}
          </UiEntity>
        </UiEntity>
        <Panel
          variant="workshop"
          uiTransform={{
            width: layout.catalogWidth,
            height: layout.paneHeight,
            display: paneDisplay('CARDS'),
            flexShrink: 0,
            padding: u(12),
            margin: layout.stacked ? 0 : { right: u(16) },
            flexDirection: 'column'
          }}
        >
          <Label
            value="CARD LIBRARY"
            fontSize={u(19)}
            color={UI_COLORS.white}
            textAlign="middle-center"
            uiTransform={{ width: '100%', height: u(28), flexShrink: 0 }}
          />
          <UiEntity
            uiTransform={{
              width: '100%',
              height: u(48),
              flexShrink: 0,
              flexDirection: 'row',
              justifyContent: 'space-between'
            }}
          >
            {(['ALL', 'GENERAL', 'EPIC'] as const).map((tier) => (
              <ActionButton
                matte
                label={tier}
                tone="secondary"
                accent={catalogTier === tier ? UI_COLORS.cardTabActive : UI_COLORS.cardTab}
                width="32%"
                height={u(40)}
                fontSize={u(12)}
                interactionId={`loadout-tier:${tier}`}
                onPress={() => {
                  catalogTier = tier
                  catalogPage = 0
                }}
              />
            ))}
          </UiEntity>
          <UiEntity
            uiTransform={{
              width: '100%',
              flexGrow: 1,
              minHeight: 0,
              flexDirection: 'column',
              justifyContent: 'center',
              overflow: 'hidden'
            }}
          >
            {Array.from({ length: Math.ceil(catalog.items.length / columns) }, (_, row) => (
              <UiEntity
                uiTransform={{
                  width: '100%',
                  height: layout.cardHeight + u(12),
                  flexShrink: 0,
                  flexDirection: 'row',
                  justifyContent: 'center'
                }}
              >
                {catalog.items.slice(row * columns, row * columns + columns).map((type) => {
                  return (
                    <UiEntity
                      key={`catalog-card-${type}`}
                      uiTransform={{
                        width: layout.cardWidth + u(12),
                        height: layout.cardHeight,
                        padding: { left: u(6), right: u(6) },
                        flexShrink: 0
                      }}
                    >
                      <CardTile
                        density={layout.density}
                        locked={isDeckCard(type) && !profile.unlockedCards.includes(type)}
                        portrait
                        width={layout.cardWidth}
                        height={layout.cardHeight}
                        compact={compact}
                        card={asCard(type)}
                        selected={previewType === type}
                        interactionId={`loadout-preview:${type}`}
                        onPress={() => {
                          previewType = type
                          if (layout.stacked) editorPane = 'DETAILS'
                        }}
                      />
                    </UiEntity>
                  )
                })}
              </UiEntity>
            ))}
          </UiEntity>
          <PageNavigation
            id="loadout-catalog"
            density={layout.density}
            page={catalog.page}
            count={catalog.count}
            onPage={(page) => {
              catalogPage = page
            }}
          />
        </Panel>
        <Panel
          variant="workshop"
          uiTransform={{
            width: layout.detailWidth,
            height: layout.paneHeight,
            display: paneDisplay('DETAILS'),
            flexShrink: 0,
            justifyContent: 'center',
            padding: { top: u(15), bottom: u(15), left: u(24), right: u(24) },
            alignItems: 'center',
            flexDirection: 'column'
          }}
        >
          <Label
            value={`<b>${preview.name}</b>`}
            fontSize={u(compact ? 22 : 26)}
            color={UI_COLORS.white}
            uiTransform={{ width: '100%', height: u(40), flexShrink: 0 }}
          />
          <CardIcon icon={preview.icon} size={u(compact ? 76 : 124)} />
          <Label
            value={preview.description}
            fontSize={u(compact ? 16 : 18)}
            color={UI_COLORS.white}
            textAlign="middle-center"
            uiTransform={{ width: '90%', height: u(compact ? 104 : 132), flexShrink: 0 }}
          />
          <Label
            value={restriction}
            fontSize={u(12)}
            color={placed ? UI_COLORS.danger : tierColor(previewType)}
            textAlign="middle-center"
            uiTransform={{ width: '90%', height: u(compact ? 66 : 74), flexShrink: 0 }}
          />
          {equipable && (
            <ActionButton
              matte
              label={locked ? 'LOCKED' : placed ? 'ALREADY USED' : current ? 'EQUIPPED' : 'EQUIP CARD'}
              tone="secondary"
              accent={UI_COLORS.cardTab}
              width="100%"
              height={u(52)}
              fontSize={u(16)}
              disabled={locked || !!placed || current}
              interactionId="loadout-equip"
              onPress={() => {
                // Revalidate the current slot, never trust a stale preview/disabled control.
                if (!isDeckCard(previewType) || !profile.unlockedCards.includes(previewType)) return
                draft = replaceLoadoutCard(draft, previewType)
                if (layout.stacked && draft.plan[draft.round][draft.slot] === previewType) editorPane = 'DECKS'
              }}
            />
          )}
        </Panel>
      </UiEntity>
      <Label
        value={getUiState().lastActionError || draft.message || ''}
        color={UI_COLORS.textMuted}
        fontSize={u(13)}
        uiTransform={{ width: '100%', height: u(30), flexShrink: 0 }}
      />
      <UiEntity
        uiTransform={{
          width: '100%',
          height: u(58),
          flexShrink: 0,
          flexDirection: 'row',
          justifyContent: 'space-between'
        }}
      >
        <ActionButton
          matte
          label="BACK"
          accent={UI_COLORS.cardTab}
          tone="secondary"
          width="24%"
          height={u(54)}
          fontSize={u(17)}
          onPress={onBack}
          interactionId="loadout-back"
        />
        <ActionButton
          matte
          label="READY · FIND MATCH"
          width="36%"
          height={u(54)}
          fontSize={u(18)}
          interactionId="loadout-confirm"
          onPress={() => {
            if (!validateLoadout(draft.plan, profile.unlockedCards)) {
              draft = { ...draft, message: 'Use three owned cards per round. Equip each Epic once.' }
              return
            }
            onConfirm(draft.plan.map((row) => [...row]) as MatchLoadout)
          }}
        />
      </UiEntity>
    </Panel>
  )
}
