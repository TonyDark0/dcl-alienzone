import { expect, it, vi } from 'vitest'
import { createProgressionProfile, UNLOCK_ORDER } from '../src/game/rules/progression'
import { CHASE_CARD_DETAILS } from '../src/game/rules/chaseCards'
import { updateUiState } from '../src/ui/state/uiState'
import { ProgressPanel } from '../src/ui/components/ProgressPanel'
import { MatchHud } from '../src/ui/screens/MatchHud'
import { OrderedDeck } from '../src/ui/components/OrderedDeck'

vi.mock('@dcl/sdk/platform', () => ({ isMobile: () => true }))
vi.mock('@dcl/sdk/ecs', () => ({
  engine: { RootEntity: 0 },
  UiCanvasInformation: {
    getOrNull: () => ({ width: 1600, height: 739, screenInsetArea: { left: 108, right: 108, top: 32, bottom: 46 } })
  }
}))
vi.mock('@dcl/sdk/react-ecs', () => ({
  default: {
    createElement: (type: unknown, props: Record<string, unknown> | null, ...children: unknown[]) => ({
      type,
      props: props ?? {},
      children: children.flat(Infinity).filter(Boolean)
    })
  },
  UiEntity: 'UiEntity',
  Label: 'Label'
}))
vi.mock('../src/presentation/audioDirector', () => ({ playUiSound: vi.fn() }))
vi.mock('../src/client/gameClient', () => ({
  requestPass: vi.fn(),
  sendReaction: vi.fn(),
  requestCurrentCard: vi.fn(),
  requestDeckOrder: vi.fn()
}))

type LayoutNode = { props: Record<string, any>; children: LayoutNode[] }
const visibleNodes = (node: LayoutNode): LayoutNode[] =>
  node.props.uiTransform?.display === 'none' ? [] : [node, ...node.children.flatMap(visibleNodes)]

it('keeps both Progress requirements in independently sized rows beneath the card track on iPhone landscape', () => {
  const profile = createProgressionProfile()
  profile.unlockedCards.push(...UNLOCK_ORDER.slice(0, UNLOCK_ORDER.indexOf('SYMBIOSIS')))
  profile.lifetimePoints = 61
  profile.bestUses.SKIP = 2
  updateUiState({ progress: { profile, week: 0, rank: 0, weekly: [] } })
  const nodes = visibleNodes(ProgressPanel({ compact: true, onBack: vi.fn() }) as unknown as LayoutNode)
  const calendar = nodes.find(({ props }) => props.uiTransform?.width === '92%')!
  expect(calendar.props.uiTransform.margin.bottom).toBeGreaterThanOrEqual(18)
  for (const suffix of ['Skip plays in one match', 'total points']) {
    const row = nodes.find(({ children }) =>
      children.some(({ props }) => typeof props.value === 'string' && props.value.endsWith(suffix))
    )!
    const [label, bar] = row.children
    expect(label.props.uiTransform.flexShrink).toBe(0)
    expect(bar.props.uiTransform.margin.top).toBeGreaterThan(0)
    expect(row.props.uiTransform.height).toBeGreaterThan(
      label.props.uiTransform.height + bar.props.uiTransform.height + bar.props.uiTransform.margin.top
    )
  }
})

it('shows the centered throw with the same readiness gate and a visible equipped card on mobile', () => {
  updateUiState({
    phase: 'HOLDING',
    arena: { players: [], throwTargetSeatId: 1 } as never,
    isLocalHolder: true,
    canLocalPass: false,
    passPending: false,
    cards: [{ ...CHASE_CARD_DETAILS.SKIP, type: 'SKIP', id: 'skip', state: 'ARMED' }],
    cardReadyAt: 0
  })
  const throwButton = () =>
    visibleNodes(MatchHud() as unknown as LayoutNode).find(({ props }) => props.interactionId === 'match-throw')!
  expect(throwButton().props.disabled).toBe(true)
  updateUiState({ canLocalPass: true })
  expect(throwButton().props).toMatchObject({ label: 'THROW ALIEN', disabled: false })
  const deck = visibleNodes(OrderedDeck({ compact: true, nativeActions: true }) as unknown as LayoutNode)
  expect(deck.find(({ props }) => props.interactionId === 'current-card')?.props).toMatchObject({
    card: { name: 'SKIP', icon: CHASE_CARD_DETAILS.SKIP.icon },
    stateLabel: 'READY',
    passive: true
  })
})
