import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { suitModel, suitNameColor } from '../src/presentation/astronautMaterialEffects'
import { ASTRONAUT_VARIANT_PATHS } from '../src/presentation/assetManifest'

describe('astronaut effect presentation', () => {
  it('restores distinct human and bot colors and prioritizes owner invisibility during Freeze', () => {
    expect(suitNameColor(true, false, false)).not.toEqual(suitNameColor(false, false, false))
    expect(suitNameColor(true, true, false)).toEqual(suitNameColor(false, true, false))
    expect(suitNameColor(false, true, true)).toEqual(suitNameColor(false, false, true))
    expect(suitNameColor(false, true, false)).not.toEqual(suitNameColor(false, false, false))
  })
  it('uses exactly the same shared atlas bytes embedded in all eight authored variants', () => {
    const hash = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex')
    const expected = hash(readFileSync('assets/Images/textures/az_tex_gameplay_color_atlas_v001.png'))
    for (const path of ASTRONAUT_VARIANT_PATHS) {
      const bytes = readFileSync(path),
        length = bytes.readUInt32LE(12)
      const glb = JSON.parse(bytes.subarray(20, 20 + length).toString())
      const view = glb.bufferViews[glb.images[0].bufferView]
      const start = 20 + length + 8 + (view.byteOffset ?? 0)
      expect(hash(bytes.subarray(start, start + view.byteLength)), path).toBe(expected)
    }
  })
})

it('uses pre-authored frozen and transparent suits and restores the original path', () => {
  const base = ASTRONAUT_VARIANT_PATHS[5]
  const parse = (path: string) => {
    const bytes = readFileSync(path)
    const end = 20 + bytes.readUInt32LE(12)
    return { json: JSON.parse(bytes.subarray(20, end).toString()), bin: bytes.subarray(end) }
  }
  const authored = parse(base)
  const frozen = parse(suitModel(base, true, false))
  const ghost = parse(suitModel(base, true, true))
  for (const effect of [frozen, ghost]) {
    expect(effect.bin.equals(authored.bin)).toBe(true)
    expect(effect.json.animations).toEqual(authored.json.animations)
  }
  expect(frozen.json.materials[0].emissiveFactor[2]).toBeGreaterThan(0)
  expect(ghost.json.materials[0].alphaMode).toBe('BLEND')
  expect(ghost.json.materials[0].pbrMetallicRoughness.baseColorFactor[3]).toBeLessThan(0.5)
  expect(suitModel(base, false, false)).toBe(base)
})

it('skins the carrier body and yellow silhouette with one animated skeleton', () => {
  for (const base of ASTRONAUT_VARIANT_PATHS) {
    const variants = [suitModel(base, false, false, true), suitModel(base, true, false, true)]
    for (const path of variants) {
      const bytes = readFileSync(path)
      const glb = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString())
      expect(
        glb.nodes.filter((node: { mesh?: number; skin?: number }) => node.mesh !== undefined && node.skin !== undefined)
      ).toHaveLength(1)
      const [body, outline] = glb.meshes[0].primitives
      expect(body.material).toBe(0)
      expect(outline.material).toBe(1)
      expect(outline.attributes.JOINTS_0).toBe(body.attributes.JOINTS_0)
      expect(outline.attributes.WEIGHTS_0).toBe(body.attributes.WEIGHTS_0)
      expect(glb.animations.map((clip: { name: string }) => clip.name)).toEqual(
        expect.arrayContaining(['AST_RUNNING', 'AST_RUNNING_ALIEN', 'AST_HOLD_SAFE', 'AST_PASS', 'AST_TAKEOVER'])
      )
    }
  }
})
