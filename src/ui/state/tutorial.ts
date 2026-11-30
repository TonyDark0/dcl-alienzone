const ROOT = 'assets/Images/ui/tutorial/v001'

export const OBJECTIVE_LORE =
  'A baby alien hatched inside the ship. When its timer expires, it attacks the astronaut carrying it.'
export const OBJECTIVE_GOAL = 'Highest score after three rounds wins.'

export const OBJECTIVE_STEPS = [
  {
    title: 'MOVE & EVADE',
    icon: `${ROOT}/az_ui_tutorial_move_v001.png`,
    desktop: 'W A S D',
    touch: 'MOVE JOYSTICK',
    description: 'Dodge the carrier and collect coins.'
  },
  {
    title: 'GET CLOSE & THROW',
    icon: `${ROOT}/az_ui_tutorial_throw_v001.png`,
    desktop: 'SPACE · THROW',
    touch: 'TAP THROW ALIEN',
    description: 'Get within range. Throw when the button lights up.'
  },
  {
    title: 'PREPARE & PLAY CARDS',
    icon: `${ROOT}/az_ui_tutorial_deck_v001.png`,
    desktop: 'F · ACTIVATE',
    touch: 'TAP THE READY CARD',
    description: 'Pack three cards per round. Play them in order.'
  },
  {
    title: 'COLLECT SHARED COINS',
    icon: `${ROOT}/az_ui_tutorial_coins_v001.png`,
    desktop: 'FIRST CONTACT · +1',
    touch: 'FIRST CONTACT · +1',
    description: 'Clear the batch to spawn more coins.'
  },
  {
    title: 'WATCH THE ALIEN',
    icon: `${ROOT}/az_ui_tutorial_danger_v001.png`,
    desktop: 'SHARED TIMER',
    touch: 'SHARED TIMER',
    description: 'Pass before the timer runs out.'
  },
  {
    title: 'CONTAIN THE ATTACK',
    icon: `${ROOT}/az_ui_tutorial_contain_v001.png`,
    desktop: 'CLICK LIT TARGETS',
    touch: 'TAP LIT TARGETS',
    description: 'Hit three of five targets for a bonus point.'
  }
] as const

export const OBJECTIVE_PAGES = [0, 1, 2] as const
