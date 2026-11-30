# Creator Success application readiness

Checked **2026-10-31** against [official Studio Onboarding](https://docs.decentraland.org/creator/studio-onboarding). This is a preparation record, not approval or a funding promise. The GDD now describes the implemented v6.2 running game rather than the archived seated prototype. Recheck the live guide and application before submitting.

## Evidence and remaining work

| Requirement / review concern                                                          | Current evidence                                                                                                          | Remaining action                                                                                               |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Game repository with `/design`                                                        | SDK7 source, assets, lockfile, tests, CI and this folder.                                                                 | Verify public remote and a clean clone after publication.                                                      |
| GDD at `/design/gdd.md`                                                               | [GDD](gdd.md) follows the official template's sections 0–9.                                                               | Owner confirms contact, IP declaration, deployment target and open design answers.                             |
| A working core interaction                                                            | Local passing, cards, bots, scores and results implemented; owner has run desktop previews.                               | Reproduce in the deployed World. Automated tests do not substitute for playtesting.                            |
| Test scene in the applicant's own World and README visit link                         | Public World verified at [Alienzone](https://decentraland.org/jump?realm=alienzone.dcl.eth).                              | Verify the current release is active and complete a visit in Explorer.                                         |
| Play at least three Featured games for ten minutes each and at least 90 minutes total | Owner observations exist for three games; exact play durations and current Featured qualification are not fully recorded. | Confirm qualification and record actual dates/durations; do not invent missing time.                           |
| Return to at least two of those same games on another day                             | No confirmed second-day evidence in the project record.                                                                   | Make and record the two real return visits.                                                                    |
| Clear immediate goal and useful first action                                          | Three round blocks, WASD/joystick movement, explicit THROW, one ready card and optional English tutorial.                 | Observe cold-player preparation, throws and scoring explanations; deck preparation and intro timing are risks. |
| Meaningful social interaction                                                         | Pursuit/evasion, tactical cards, Shadow deception, shared attacks and results.                                            | Validate with real humans; bots alone do not establish social value.                                           |
| Progression and later return                                                          | Saved human records and rivalry hypothesis; no daily progression implemented.                                             | Explain/test a concrete later-return motivation. Any new mechanism requires scope approval.                    |
| Mobile readiness                                                                      | Touch-first UI and fixed-heading player-tracked drone camera.                                                             | Name device/client, test the full scene, measure frame times and verify all core inputs.                       |
| Applicant eligibility / contact                                                       | GitHub owner supplied by the creator.                                                                                     | Owner confirms age eligibility, Discord/email and any other form declarations.                                 |
| IP / Content Policy                                                                   | License files and [provenance notes](../THIRD_PARTY_NOTICES.md) are present.                                              | Confirm naming/content rights and any user-supplied media permissions.                                         |
| Reviewer repository access                                                            | Public repository is requested.                                                                                           | Check the current form's reviewer-access instructions; no collaborator invitations are sent automatically.     |

## V0 proposal

Validate the existing mobile-first social game through questions rather than a feature count: do new players understand throws and three round decks, do human opponents change decisions, and is there an actual reason for a later return? The prototype runs three-round chases with coins, prepared cards, board powers, containment, records and rematch. The approved layout is eight parcels (4×2), with a 30×15m open-room movement area centered on the existing room. Divided-map navigation is not implemented. Fresh native human/mobile playtests, deployment/persistence evidence and a concrete return hypothesis remain pending. Scope and delivery timing are proposals until agreed with Creator Success.

Known incomplete production work: final alien/egg/VFX exports, dedicated match music, fresh device performance measurements and production multiplayer/persistence tests. See [scope](../docs/SCOPE.md), [asset contract](../docs/GLB_NAMING_AND_ASSET_PATHS.md) and [GDD risk](gdd.md#9-4-week-plan-v1-scope).

## Funding is not triggered by GitHub publication

The current guide lists **$1,000 for V0**, paid after the **agreed V0 scope is completed and playtestable**. Creating a repository, applying or receiving an acceptance does not by itself establish that the payment milestone has been met. Contract, payment method, invoice/KYC requirements and actual payment date must be confirmed directly with the program; this project does not invent those terms.

The guide currently lists an initial application window through **November 30, 2026**, with weekly review. This is time-sensitive information, not a guaranteed review or acceptance date.

## Submission order

1. Confirm the applicant details, content rights and genuine Featured-game play/return records.
2. Supply the real DCL NAME, authorize publishing, and validate the core loop in that World.
3. Replace the README's undeployed status with the verified visit URL; name the mobile test device and limitations.
4. Review the GDD's progression/return gap honestly; do not add features solely to fill a template.
5. Submit through the form linked from the official guide, following its current repository-access instructions.

No application, wallet transaction, World deployment or grant claim is submitted by preparing these documents.

## Review routes

- [Creator Success](https://docs.decentraland.org/creator/earn-in-decentraland/studio-onboarding) reviews the project repository, the [GDD](gdd.md) and the deployed World. The application collects the scene and repository links and the applicant's Featured game observations.
- [Creator Fund](https://docs.decentraland.org/creator/earn-in-decentraland/program-rules) uses the **Earn** tab in Creator Hub and requires the owner wallet to opt in. The fund measures real player engagement separately from Alienzone's in-game leaderboard.
