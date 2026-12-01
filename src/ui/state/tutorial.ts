import { TUTORIAL_ICONS } from '../../config/uiAssets'

export const OBJECTIVE_LORE =
  'A baby alien hatched inside the ship. When its timer expires, it attacks the astronaut carrying it.'
export const OBJECTIVE_GOAL = 'Highest score after three rounds wins.'

export const OBJECTIVE_STEPS = [
  {
    title: 'MOVE & EVADE',
    icon: TUTORIAL_ICONS.move,
    desktop: 'W A S D',
    touch: 'MOVE JOYSTICK',
    description: 'Dodge the carrier and collect coins.'
  },
  {
    title: 'GET CLOSE & THROW',
    icon: TUTORIAL_ICONS.throw,
    desktop: 'SPACE · THROW',
    touch: 'RIGHT-SIDE THROW BUTTON',
    description: 'Get within range. Throw when the button lights up.'
  },
  {
    title: 'PREPARE & PLAY CARDS',
    icon: TUTORIAL_ICONS.deck,
    desktop: 'F · ACTIVATE',
    touch: 'RIGHT-SIDE CARD BUTTON',
    description: 'Pack three cards per round. Play them in order.'
  },
  {
    title: 'COLLECT SHARED COINS',
    icon: TUTORIAL_ICONS.coins,
    desktop: 'FIRST CONTACT · +1',
    touch: 'FIRST CONTACT · +1',
    description: 'Clear the batch to spawn more coins.'
  },
  {
    title: 'WATCH THE ALIEN',
    icon: TUTORIAL_ICONS.danger,
    desktop: 'SHARED TIMER',
    touch: 'SHARED TIMER',
    description: 'Pass before the timer runs out.'
  },
  {
    title: 'CONTAIN THE ATTACK',
    icon: TUTORIAL_ICONS.contain,
    desktop: 'CLICK LIT TARGETS',
    touch: 'TAP LIT TARGETS',
    description: 'Hit three of five targets for a bonus point.'
  }
] as const

export const OBJECTIVE_PAGES = [0, 1, 2] as const
