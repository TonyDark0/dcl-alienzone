import ReactEcs, { UiEntity } from '@dcl/sdk/react-ecs'
import { Color4 } from '@dcl/sdk/math'
import { UI_COLORS } from '../theme/tokens'
import { CARD_TEXTURES, CARD_SLICES, mixUiColor } from '../theme/sciFiSkins'

export const cardColors = {
  GENERAL: Color4.fromHexString('#65C79DFF'),
  EPIC: Color4.fromHexString('#ED7785FF'),
  RARE: Color4.fromHexString('#78B6F7FF')
}
export function CardSurface({
  tone,
  hover = 0,
  selected = false
}: {
  tone: Color4
  hover?: number
  selected?: boolean
}) {
  return (
    <MatteSurface
      fill={Color4.fromHexString('#10223FFF')}
      edge={mixUiColor(tone, UI_COLORS.white, (selected ? 0.28 : 0) + hover * 0.17)}
    />
  )
}
export function MatteSurface({ fill, edge }: { fill: Color4; edge?: Color4 }) {
  const layer = {
    positionType: 'absolute' as const,
    position: { top: 0, left: 0 },
    width: '100%' as const,
    height: '100%' as const,
    pointerFilter: 'none' as const
  }
  return (
    <UiEntity
      uiTransform={layer}
      uiBackground={{
        texture: { src: CARD_TEXTURES.fill },
        textureMode: 'nine-slices',
        textureSlices: CARD_SLICES,
        color: fill
      }}
    >
      {edge && (
        <UiEntity
          uiTransform={layer}
          uiBackground={{
            texture: { src: CARD_TEXTURES.frame },
            textureMode: 'nine-slices',
            textureSlices: CARD_SLICES,
            color: edge
          }}
        />
      )}
    </UiEntity>
  )
}
export function CardIcon({ icon, size }: { icon: string; size: number }) {
  return (
    <UiEntity
      uiTransform={{ width: size, height: size, flexShrink: 0, pointerFilter: 'none' }}
      uiBackground={{ texture: { src: icon, filterMode: 'bi-linear', wrapMode: 'clamp' }, textureMode: 'stretch' }}
    />
  )
}
