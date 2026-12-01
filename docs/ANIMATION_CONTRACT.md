# Animation Contract

## Astronauts

The arena uses eight suit GLBs, eight carrier variants and three material-effect GLBs. All 19 exports have the same four clips.

| Clip              | Arena use                                                                         |
| ----------------- | --------------------------------------------------------------------------------- |
| AST_IDLE_STANDING | Standing idle for entry and ordinary stops.                                       |
| AST_RUNNING       | In-place running loop.                                                            |
| AST_RUNNING_ALIEN | Carrying loop. A stationary carrier keeps the active carrying pose at zero speed. |
| AST_TAKEOVER      | Grounded attack reaction. Run at 2×, then hold before the cycle repeats.          |

The four legacy seated and low-pose clips (AST_IDLE_SEATED, AST_SIT_DOWN, AST_HOLD_SAFE and AST_PASS) are excluded from all current suit GLBs. Throws use the Riftling flight and the thrower returns to locomotion.

Freeze and Turbo change the rate of the selected running loop. Carrier outlines, freezing and local invisibility swap skinned GLBs with the same rig and clip names. Reapply the current animation state after a replacement GLB loads. Mobile marks the carrier at their feet, so ordinary passes keep the same suit GLB.

## Riftling

The active model is az_chr_alien_riftling_v002.glb. The arena selects ALN_HELD_HAPPY, ALN_PASS_FLIGHT, ALN_AGITATED, ALN_CRITICAL and ALN_TAKEOVER. The model also exports ALN_IDLE_CUTE, ALN_HATCH_EXIT and ALN_ATTACH, which the runtime registers, plus the unused aliases ALN_JUMP_PASS and ALN_TAKEOVER_ATTACK. The thrown Riftling is a GLB driven by the pass path.

## Export and Explorer checks

- Use skeletal, in-place animation and the same rig, rest pose, scale and UVs across suit variants.
- Export one suit per GLB. Match exported animation names exactly.
- Check running, momentary stops, passing, takeover and effect swaps in Explorer. Confirm the outline follows the pose and the feet clear the floor.
- Preserve the shared atlas in the suit GLBs. The standalone atlas is retained for validation.
