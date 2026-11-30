import { cardCategory, type CardSlotState, type CardType } from '../model/types'

export function nextRandom(seed: number): number {
  return (Math.imul(seed, 1664525) + 1013904223) >>> 0
}

/** Finite public deck: two reactions and two interventions per seat. */
export function dealHands(seats: number, seed: number): CardSlotState[][] {
  let random = seed >>> 0
  const shuffle = <T>(items: T[]): T[] => {
    for (let i = items.length - 1; i > 0; i--) {
      random = nextRandom(random)
      const j = random % (i + 1)
      ;[items[i], items[j]] = [items[j], items[i]]
    }
    return items
  }
  const actions: CardType[] = shuffle(['CHAOS', 'HIDDEN_WATCH', 'FREEZE'])
  const reactions = shuffle(Array.from({ length: seats * 2 }, (_, i): CardType => (i % 2 ? 'SKIP' : 'REVERSE')))
  const interventions = shuffle(Array.from({ length: seats * 2 }, (_, i) => actions[i % actions.length]))
  return Array.from({ length: seats }, (_, seat) =>
    shuffle([...reactions.slice(seat * 2, seat * 2 + 2), ...interventions.slice(seat * 2, seat * 2 + 2)]).map(
      (type, slot) => ({ id: `${seed}-${seat}-${slot}`, type, state: 'AVAILABLE' as const })
    )
  )
}

export const CARD_DETAILS: Record<CardType, { name: string; icon: string; description: string }> = {
  DASH: {
    name: 'DASH',
    icon: 'assets/Images/ui/cards/az_card_dash_v002.png',
    description: 'Move up to 2m forward, stopping at obstacles. Pass within 2s for the second point.'
  },
  ENCORE: {
    name: 'ENCORE',
    icon: 'assets/Images/ui/cards/az_card_encore_v002.png',
    description: 'Repeat the previous card used this round. In first position it is spent without effect or points.'
  },
  DECOY_COIN: {
    name: 'DECOY COIN',
    icon: 'assets/Images/ui/cards/az_card_decoy_coin_v002.png',
    description: 'Drop a false coin for 5s. The first rival to touch it slows by half for 1s and gives you +1.'
  },
  ANCHOR: {
    name: 'ANCHOR',
    icon: 'assets/Images/ui/cards/az_card_anchor_v002.png',
    description: 'Fire a fast cube straight ahead. The first wall stops it. A hit roots a rival for 4s and scores +1.'
  },
  PULSE: {
    name: 'PULSE',
    icon: 'assets/Images/ui/cards/az_card_pulse_v002.png',
    description: 'Within 1m, repel rivals or pull them toward you while carrying an alien. Moving any rival earns +1.'
  },
  SWAP: {
    name: 'SWAP',
    icon: 'assets/Images/ui/cards/az_card_swap_v002.png',
    description: 'Trade places with the farthest astronaut. Both keep their alien, cards and timer.'
  },
  CAMO: {
    name: 'CAMO',
    icon: 'assets/Images/ui/cards/az_card_camo_v002.png',
    description:
      'Stand still to disguise yourself as cargo. Movement, a pass or round end reveals you. Earn +1 if two rivals complete that pass.'
  },
  SHADOW: {
    name: 'SHADOW',
    icon: 'assets/Images/ui/cards/az_card_shadow_v002.png',
    description: 'Create a moving decoy for 5 seconds. A throw at it destroys it and awards its owner +1.'
  },
  SYMBIOSIS: {
    name: 'SYMBIOSIS',
    icon: 'assets/Images/ui/cards/az_card_symbiosis_v002.png',
    description: 'Launch your alien straight ahead up to 5m. A miss consumes the card but keeps the alien.'
  },
  VACUNE: {
    name: 'VACUNE',
    icon: 'assets/Images/ui/cards/az_card_vacune_v002.png',
    description:
      'For this round: resist Freeze and Echo, reveal Invisible and identify Shadow decoys. Not immune to the original alien.'
  },
  TURBO: {
    name: 'TURBO',
    icon: 'assets/Images/ui/cards/az_card_turbo_v002.png',
    description: 'Move and animate at 150% speed for 5 seconds.'
  },
  INVISIBLE: {
    name: 'INVISIBLE',
    icon: 'assets/Images/ui/cards/az_card_invisible_v002.png',
    description: 'Disappear from other players for 10 seconds. You can still be tagged by touch.'
  },
  REVERSE: {
    name: 'REVERSE',
    icon: 'assets/Images/ui/cards/az_card_reverse_v002.png',
    description: 'Activate before arrival. Return the alien and reverse direction.'
  },
  SKIP: {
    name: 'SKIP',
    icon: 'assets/Images/ui/cards/az_card_skip_v002.png',
    description: 'Activate before arrival. Skip the incoming alien and earn +1.'
  },
  CHAOS: {
    name: 'CHAOS',
    icon: 'assets/Images/ui/cards/az_card_chaos_v002.png',
    description: 'Choose a player, then activate. Your next pass redirects to that player.'
  },
  HIDDEN_WATCH: {
    name: 'HIDDEN WATCH',
    icon: 'assets/Images/ui/cards/az_card_hidden_watch_v002.png',
    description: "Hides the selected holder's exact fuse for 6 seconds."
  },
  FREEZE: {
    name: 'FREEZE',
    icon: 'assets/Images/ui/cards/az_card_freeze_v002.png',
    description: 'Adds up to 5 seconds to the shared fuse, capped at 38 seconds.'
  },
  DUPLICATE: {
    name: 'ECHO',
    icon: 'assets/Images/ui/cards/az_card_echo_v002.png',
    description: 'One shared bonus card per round, randomly assigned. Spawn a scoring alien that never attacks.'
  }
}

export function loadedCard(hand: readonly CardSlotState[], category: 'REACTION' | 'INTERVENTION') {
  return hand.find(
    (card) => (card.state === 'ARMED' || card.state === 'ACTIVE') && cardCategory(card.type) === category
  )
}

export function activeReaction(hand: readonly CardSlotState[]) {
  return hand.find((card) => card.state === 'ACTIVE' && cardCategory(card.type) === 'REACTION')
}
