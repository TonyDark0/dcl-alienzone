# Rules for agents and contributors

Before changing gameplay or assets, read in this order:

1. `docs/SCOPE.md`
2. `docs/PROJECT_BRIEF.md`
3. `docs/DECISIONS.md`
4. The contract related to the requested change.

## Skill usage

- Start with `.agents/skills/sdk-scenes/SKILL.md`.
- Then open only the official Decentraland skill relevant to the task: UI, multiplayer, optimization, animation, deployment, and so on.
- Static initial assets and entities belong in `assets/scene/main.composite`; do not duplicate them in TypeScript.
- Do not edit `main.composite` while Creator Hub is open.

## Binding constraints

- Keep the approved eight-parcel 4×2 layout (64×32m), with the owner-revised 30×15m movement area centered at (16,16). Further parcel changes require confirmation.
- Do not download, replace or generate external assets without approval.
- The Decentraland `auth-server` multiplayer server is approved. Do not replace it with external infrastructure.
- VAT is outside the MVP. Use GLB skeletal clips and `Animator`.
- Do not deploy, publish a remote repository or submit transactions without an explicit request.
- Never invent the World DCL NAME. Request the exact name before the first deployment.
- The approved game includes four General cards, eleven unlockable Epic cards, two arena pickups and weekly/all-time rankings. Changes to those systems must stay within the requested scope. New currencies, NFTs and features outside that scope require owner approval.
- Round coins are approved score pickups only: 12 per batch, +1 once per coin, replenish only when the batch is empty, no wallet/shop currency.

## Repository map

- `src/game/rules` and `src/game/runtime` contain deterministic rules and the match engine.
- `src/server` owns authoritative gameplay and persistence.
- `src/client` owns input and the network client.
- `src/presentation` owns camera, audio and actors.
- `src/ui` owns screens and widgets. Shared image paths live in `src/config/uiAssets.ts`.
- `assets/scene/main.composite` contains the Creator Hub scene. Contracts and gameplay reference live in `docs/`.
- Project contact is Tony Darko (Discord `.tonydarko`, email `tonydarko.ventas@gmail.com`).

## Minimum quality gate

Run before handing off code changes:

```bash
npm run ci
```

Every new rule must be deterministic and should be tested as a pure function when possible. Keep presentation, rules and networking separate.

## AI-assisted operation

- Follow `docs/AI_AGENT_WORKFLOW.md` for research, art, SDK7, QA and agent use.
- Work in small, verifiable deliverables.
- Parallel agents are reserved for independent research, mapping and QA. They must not edit the same files concurrently.
- AI may propose or audit assets, but final integration requires license, performance and Explorer review.
