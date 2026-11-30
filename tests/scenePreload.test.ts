import { readFileSync } from 'node:fs'
import { AssetLoad, LoadingState, assetLoadLoadingStateSystem } from '@dcl/sdk/ecs'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { preloadSceneAssets } from '../src/client/scenePreload'
import { UI_IMAGE_PATHS } from '../src/config/uiAssets'

afterEach(() => vi.restoreAllMocks())

describe('scene preload', () => {
  it('requests every UI image and counts only terminal SDK events once', () => {
    const register = vi.spyOn(assetLoadLoadingStateSystem, 'registerAssetLoadLoadingStateEntity')
    const preload = preloadSceneAssets()
    const [entity, report] = register.mock.calls[0]
    const paths = AssetLoad.get(entity).assets
    expect(new Set(paths).size).toBe(preload.total)
    for (const path of UI_IMAGE_PATHS) {
      expect(paths).toContain(path)
      expect(readFileSync(path).length).toBeGreaterThan(0)
    }
    const failure = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const [first, second, third] = paths
    report({ asset: first, currentState: LoadingState.LOADING, timestamp: 1 })
    expect(preload.pendingCount()).toBe(preload.total)
    report({ asset: first.toLowerCase(), currentState: LoadingState.FINISHED, timestamp: 2 })
    report({ asset: first, currentState: LoadingState.FINISHED, timestamp: 3 })
    report({ asset: second, currentState: LoadingState.NOT_FOUND, timestamp: 3 })
    report({ asset: third, currentState: LoadingState.FINISHED_WITH_ERROR, timestamp: 4 })
    expect(preload.pendingCount()).toBe(preload.total - 3)
    expect(failure.mock.calls).toEqual([
      ['[BOOT]', 'NOT_FOUND', second],
      ['[BOOT]', 'FINISHED_WITH_ERROR', third]
    ])
  })
})
