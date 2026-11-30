import { STORY_IMAGES } from '../../config/uiAssets'
import ReactEcs, { Label, UiEntity } from '@dcl/sdk/react-ecs'
import { engine, UiCanvasInformation } from '@dcl/sdk/ecs'
import { isMobile } from '@dcl/sdk/platform'
import { ActionButton } from './ActionButton'
import { Panel } from './Panel'
import { UI_COLORS } from '../theme/tokens'

const scenes = [
  [
    'breach',
    'Something got out',
    'The specimen pod is empty. A Riftling is loose aboard the ship, and it wants a host.'
  ],
  [
    'pass',
    'Get it off your suit',
    'Close in on another astronaut and throw the alien to them before it takes control. Each successful pass earns a point.'
  ],
  [
    'cards',
    'Pack three cards per round',
    'Choose their order before launch. Tap your ready card to slow the crew, dodge a pass or disappear.'
  ],
  [
    'resist',
    'Fight for control',
    'If the alien attacks you, tap the targets. Hit three of five for a bonus point. The highest score after three rounds wins.'
  ]
] as const

export function StoryIntro({
  page,
  onPage,
  onDone
}: {
  page: number
  onPage: (page: number) => void
  onDone: () => void
}) {
  const [image, title, caption] = scenes[page]
  const canvas = UiCanvasInformation.getOrNull(engine.RootEntity)
  const w = canvas?.width || 1920,
    h = canvas?.height || 1080
  const scale = Math.min(w / (isMobile() ? 1600 : 1920), h / (isMobile() ? 720 : 1080))
  const unit = Math.max(1, 0.85 / scale)
  const width = Math.min((w / scale) * 0.92, 1000 * unit)
  const pad = 18 * unit
  const inner = width - 2 * pad
  const artWidth = Math.min(inner, (Math.max(100, (h / scale) * 0.92 - 2 * pad - 214 * unit) * 16) / 9)
  return (
    <Panel variant="accent" uiTransform={{ width, padding: pad, flexDirection: 'column', alignItems: 'center' }}>
      <UiEntity
        uiTransform={{ width: artWidth, height: (artWidth * 9) / 16 }}
        uiBackground={{
          texture: { src: STORY_IMAGES[image], filterMode: 'bi-linear', wrapMode: 'clamp' },
          textureMode: 'stretch'
        }}
      />
      <Label
        value={`${page + 1} / ${scenes.length}     <b>${title}</b>`}
        color={UI_COLORS.white}
        fontSize={24 * unit}
        textAlign="middle-center"
        uiTransform={{ width: '100%', height: 50 * unit }}
      />
      <Label
        value={caption}
        color={UI_COLORS.white}
        fontSize={18 * unit}
        textAlign="middle-center"
        uiTransform={{ width: '96%', height: 86 * unit }}
      />
      <UiEntity
        uiTransform={{
          width: '100%',
          height: 58 * unit,
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        <ActionButton
          label="BACK"
          tone="secondary"
          width="29%"
          height={46 * unit}
          fontSize={17 * unit}
          disabled={page === 0}
          onPress={() => onPage(Math.max(0, page - 1))}
        />
        <ActionButton
          label="SKIP"
          tone="secondary"
          width="29%"
          height={46 * unit}
          fontSize={17 * unit}
          onPress={onDone}
        />
        <ActionButton
          label={page === scenes.length - 1 ? 'MENU' : 'NEXT'}
          width="36%"
          height={46 * unit}
          fontSize={17 * unit}
          onPress={() => (page === scenes.length - 1 ? onDone() : onPage(page + 1))}
        />
      </UiEntity>
    </Panel>
  )
}
