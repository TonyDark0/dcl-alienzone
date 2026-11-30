export const CARD_ICONS = {
  DASH: 'assets/Images/ui/cards/az_card_dash_v002.png',
  ENCORE: 'assets/Images/ui/cards/az_card_encore_v002.png',
  DECOY_COIN: 'assets/Images/ui/cards/az_card_decoy_coin_v002.png',
  ANCHOR: 'assets/Images/ui/cards/az_card_anchor_v002.png',
  PULSE: 'assets/Images/ui/cards/az_card_pulse_v002.png',
  SWAP: 'assets/Images/ui/cards/az_card_swap_v002.png',
  CAMO: 'assets/Images/ui/cards/az_card_camo_v002.png',
  SHADOW: 'assets/Images/ui/cards/az_card_shadow_v002.png',
  SYMBIOSIS: 'assets/Images/ui/cards/az_card_symbiosis_v002.png',
  VACUNE: 'assets/Images/ui/cards/az_card_vacune_v002.png',
  TURBO: 'assets/Images/ui/cards/az_card_turbo_v002.png',
  INVISIBLE: 'assets/Images/ui/cards/az_card_invisible_v002.png',
  REVERSE: 'assets/Images/ui/cards/az_card_reverse_v002.png',
  SKIP: 'assets/Images/ui/cards/az_card_skip_v002.png',
  CHAOS: 'assets/Images/ui/cards/az_card_chaos_v002.png',
  HIDDEN_WATCH: 'assets/Images/ui/cards/az_card_hidden_watch_v002.png',
  FREEZE: 'assets/Images/ui/cards/az_card_freeze_v002.png',
  DUPLICATE: 'assets/Images/ui/cards/az_card_echo_v002.png'
} as const

export const TUTORIAL_ICONS = {
  move: 'assets/Images/ui/tutorial/v001/az_ui_tutorial_move_v001.png',
  throw: 'assets/Images/ui/tutorial/v001/az_ui_tutorial_throw_v001.png',
  deck: 'assets/Images/ui/tutorial/v001/az_ui_tutorial_deck_v001.png',
  coins: 'assets/Images/ui/tutorial/v001/az_ui_tutorial_coins_v001.png',
  danger: 'assets/Images/ui/tutorial/v001/az_ui_tutorial_danger_v001.png',
  contain: 'assets/Images/ui/tutorial/v001/az_ui_tutorial_contain_v001.png'
} as const

export const STORY_IMAGES = {
  breach: 'assets/Images/ui/story/breach.jpg',
  pass: 'assets/Images/ui/story/pass.jpg',
  cards: 'assets/Images/ui/story/cards.jpg',
  resist: 'assets/Images/ui/story/resist.jpg'
} as const

export const REACTION_IMAGES = {
  'PASS!': 'assets/Images/ui/reactions/az_ui_reaction_alien_v001.png',
  'HA!': 'assets/Images/ui/reactions/az_ui_reaction_laugh_v001.png',
  'NO!': 'assets/Images/ui/reactions/az_ui_reaction_sad_v001.png'
} as const

export const REACTION_ALPHA_IMAGES = {
  'PASS!': 'assets/Images/ui/reactions/az_ui_reaction_alien_alpha_v001.png',
  'HA!': 'assets/Images/ui/reactions/az_ui_reaction_laugh_alpha_v001.png',
  'NO!': 'assets/Images/ui/reactions/az_ui_reaction_sad_alpha_v001.png'
} as const

export const SCI_FI_TEXTURES = {
  fill: 'assets/Images/ui/arcade/fill.png',
  primary: 'assets/Images/ui/arcade/primary.png',
  frame: 'assets/Images/ui/arcade/frame.png',
  muted: 'assets/Images/ui/arcade/muted.png'
} as const

export const CARD_TEXTURES = {
  fill: 'assets/Images/ui/arcade/card_fill.png',
  frame: 'assets/Images/ui/arcade/card_frame.png',
  pedestal: 'assets/Images/ui/arcade/pedestal.png'
} as const

export const UI_IMAGES = {
  logo: 'assets/Images/ui/branding/az_logo_alienzone_riftling_v003.png',
  nameplate: 'assets/Images/ui/az_ui_nameplate_pill_v001.png',
  results: 'images/alienzone-launch.jpg'
} as const

export const UI_IMAGE_PATHS = [
  ...new Set([
    ...Object.values(CARD_ICONS),
    ...Object.values(TUTORIAL_ICONS),
    ...Object.values(STORY_IMAGES),
    ...Object.values(REACTION_IMAGES),
    ...Object.values(REACTION_ALPHA_IMAGES),
    ...Object.values(SCI_FI_TEXTURES),
    ...Object.values(CARD_TEXTURES),
    ...Object.values(UI_IMAGES)
  ])
]
