# Animation Contract

## Astronauts

The arena uses eight suit GLBs, eight carrier variants and three material-effect GLBs. All 19 exports have the same six clips.

| Clip              | Arena use                                                                                         |
| ----------------- | ------------------------------------------------------------------------------------------------- |
| AST_IDLE_STANDING | Standing idle for entry and ordinary stops.                                                       |
| AST_RUNNING       | In-place running loop.                                                                            |
| AST_RUNNING_ALIEN | In-place running loop with both hands on the alien. A stationary carrier holds its current phase. |
| AST_HOLD_SAFE     | Registered authored holding pose. Preserve it in variant exports.                                 |
| AST_PASS          | A 0.4-second one-shot from the accepted pass cue.                                                 |
| AST_TAKEOVER      | Attack reaction, played at 2× during the cinematic.                                               |

AST_IDLE_SEATED and AST_SIT_DOWN belong to the archived seated prototype. They are absent from all current suit GLBs. Chairs stay outside the active arena.

Freeze and Turbo change the rate of the selected running loop. Carrier outlines, freezing and local invisibility swap skinned GLBs with the same rig and clip names. Appearance swaps must preserve the active pose and animation timing.

## Riftling

The active model is az_chr_alien_riftling_v002.glb. The arena selects ALN_HELD_HAPPY, ALN_PASS_FLIGHT, ALN_AGITATED, ALN_CRITICAL and ALN_TAKEOVER. The model also exports ALN_IDLE_CUTE, ALN_HATCH_EXIT and ALN_ATTACH, which the runtime registers, plus the unused aliases ALN_JUMP_PASS and ALN_TAKEOVER_ATTACK. The thrown Riftling is a GLB driven by the pass path.

## Export and Explorer checks

- Use skeletal, in-place animation and the same rig, rest pose, scale and UVs across suit variants.
- Export one suit per GLB. Match exported animation names exactly.
- Check running, momentary stops, passing, takeover and effect swaps in Explorer. Confirm the outline follows the pose and the feet clear the floor.
- Preserve the shared atlas in the suit GLBs. The standalone atlas is retained for validation.
