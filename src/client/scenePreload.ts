import { AssetLoad, LoadingState, assetLoadLoadingStateSystem, engine } from '@dcl/sdk/ecs'

import { AUDIO_CONFIG } from '../config/audioConfig'
import { UI_IMAGE_PATHS } from '../config/uiAssets'
import { ASSET_PATHS, ASTRONAUT_VARIANT_PATHS, POWER_MODELS } from '../presentation/assetManifest'
import { suitModel } from '../presentation/astronautMaterialEffects'

export const BOOT_TIMEOUT_MS = 9_000

const assets = [
  ...UI_IMAGE_PATHS,
  AUDIO_CONFIG.lobbyMusic.assetPath,
  AUDIO_CONFIG.matchMusic.assetPath,
  AUDIO_CONFIG.ui.highlight,
  AUDIO_CONFIG.ui.press,
  AUDIO_CONFIG.ui.menu,
  ASSET_PATHS.environment,
  ASSET_PATHS.alien,
  ASSET_PATHS.coin,
  ...Object.values(POWER_MODELS),
  ...ASTRONAUT_VARIANT_PATHS,
  ...ASTRONAUT_VARIANT_PATHS.map((path) => suitModel(path, false, false, true)),
  suitModel(ASSET_PATHS.astronaut, true, false),
  suitModel(ASSET_PATHS.astronaut, true, false, true),
  suitModel(ASSET_PATHS.astronaut, false, true)
]

export function preloadSceneAssets() {
  const pending = new Map(assets.map((path) => [path.toLowerCase(), path]))
  const total = pending.size
  const entity = engine.addEntity()
  AssetLoad.create(entity, { assets: [...pending.values()] })
  assetLoadLoadingStateSystem.registerAssetLoadLoadingStateEntity(entity, ({ asset, currentState }) => {
    const key = asset.toLowerCase()
    if (currentState === LoadingState.FINISHED) {
      pending.delete(key)
    } else if (
      (currentState === LoadingState.NOT_FOUND || currentState === LoadingState.FINISHED_WITH_ERROR) &&
      pending.delete(key)
    ) {
      console.error('[BOOT]', currentState === LoadingState.NOT_FOUND ? 'NOT_FOUND' : 'FINISHED_WITH_ERROR', asset)
    }
  })
  return { total, pendingCount: () => pending.size, pending: () => [...pending.values()] }
}
