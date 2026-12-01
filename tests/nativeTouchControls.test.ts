import { expect, it, vi } from 'vitest'
import { engine, InputAction, TouchScreenControls } from '@dcl/sdk/ecs'
import type { MatchPhase } from '../src/game/model/types'

vi.mock('@dcl/sdk/platform', () => ({ isMobile: () => true }))
vi.mock('../src/client/orbitCamera', () => ({ setOrbitCameraActive: vi.fn() }))
vi.mock('../src/presentation/arenaActors', () => ({
  clearArenaActors: vi.fn(),
  createArenaActors: vi.fn(),
  updateArenaActors: vi.fn()
}))
vi.mock('../src/presentation/arenaCoins', () => ({ clearArenaCoins: vi.fn(), updateArenaCoins: vi.fn() }))
vi.mock('../src/presentation/arenaPowers', () => ({ clearArenaPowers: vi.fn(), updateArenaPowers: vi.fn() }))
vi.mock('../src/ui/state/uiState', () => ({
  getUiState: () => ({ localSeatId: 0, takeoverVictimSeatId: 1, matchId: 'test' })
}))

import { setupSceneLifecycle, updateSceneLifecycle } from '../src/client/sceneLifecycle'

it('shows only the native joystick, pass and card actions during a live mobile round', () => {
  setupSceneLifecycle()
  const visibleActions = () => TouchScreenControls.get(engine.RootEntity).touchInputs.filter((action) => !action.hide)
  const update = (phase: MatchPhase) => updateSceneLifecycle(phase, 1 / 60)
  expect(visibleActions()).toHaveLength(0)
  expect(TouchScreenControls.get(engine.RootEntity).hideJoystick).toBe(true)
  update('HOLDING')
  const controls = TouchScreenControls.get(engine.RootEntity)
  expect(controls.hideJoystick).toBe(false)
  expect(controls.mainAction).toBe(InputAction.IA_PRIMARY)
  expect(visibleActions().map((entry) => entry.inputAction)).toEqual([InputAction.IA_PRIMARY, InputAction.IA_SECONDARY])
  expect(visibleActions().every((entry) => entry.icon)).toBe(true)
  for (const phase of ['TAKEOVER', 'MATCH_RESULT', 'LOBBY'] as const) {
    update(phase)
    expect(visibleActions()).toHaveLength(0)
    expect(TouchScreenControls.get(engine.RootEntity).hideJoystick).toBe(true)
  }
})
