import { Color4 } from '@dcl/sdk/math'

const ice = Color4.create(0.43, 0.92, 1, 1)
const ghost = Color4.create(0.8, 0.82, 1, 0.75)
const human = Color4.create(0.72, 0.36, 1, 1)
const bot = Color4.White()

export function suitNameColor(isBot: boolean, frozen: boolean, locallyInvisible: boolean) {
  if (locallyInvisible) return ghost
  if (frozen) return ice
  return isBot ? bot : human
}
const effectFolder = 'assets/Models/characters/astronaut/variants/effects'

/** Swap skinned assets without mutating Explorer's renderer materials. */
export function suitModel(baseModel: string, frozen: boolean, locallyInvisible: boolean, carrier = false) {
  if (locallyInvisible) return effectFolder + '/astronaut_invisible.glb'
  if (frozen) return effectFolder + (carrier ? '/astronaut_freeze_carrier.glb' : '/astronaut_freeze.glb')
  return carrier ? baseModel.replace('/variants/', '/variants/carrier/') : baseModel
}
