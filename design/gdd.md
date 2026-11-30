# DCL Alienzone — Game Design Document

![Alienzone launch art](../images/alienzone-launch.jpg)

**An alien is loose aboard your ship. Pass it before it takes control.**

|             |                                                                                                |
| ----------- | ---------------------------------------------------------------------------------------------- |
| Game        | DCL Alienzone                                                                                  |
| Creator     | Tony Darko ([TonyDark0](https://github.com/TonyDark0))                                         |
| Contact     | [TonyDark0 on GitHub](https://github.com/TonyDark0)                                            |
| Play it     | [Alienzone World](https://decentraland.org/jump?realm=alienzone.dcl.eth) (`alienzone.dcl.eth`) |
| Repository  | [github.com/TonyDark0/dcl-alienzone](https://github.com/TonyDark0/dcl-alienzone)               |
| Platforms   | Decentraland Explorer, desktop and mobile                                                      |
| Players     | 1–8 per match; bots fill empty seats                                                           |
| Application | Creator Success, V0                                                                            |

---

## 0. TL;DR

**Pitch.** Alienzone is a running-tag party game. One baby alien is loose on a spaceship and a shared 28-second fuse is ticking. Whoever holds the alien when it runs out gets attacked. You survive by running, throwing the alien at a crewmate, collecting coins and playing the cards you prepared before the match.

**Who it's for.** Casual, competitive party-game players, alone or with friends, on desktop or phone.

**What exists today.** A public, playable review build with three-round matches designed for 2–4 minute sessions, server-authoritative movement, proximity throws, 17 cards across three rarity tiers, shared coins, a takeover/containment minigame, results, rematch, bots that follow the same rules as humans, saved records, a card-unlock progression and a weekly ranking.

**What V0 should answer.**

1. Do new players understand the chase and the throw without being coached?
2. Do other humans (not bots) change how people play and make them rematch?
3. Does the unlock chain plus the weekly ranking bring people back on another day?

**Honest unknown.** Immediate rematches are easy to believe. Next-day return is the open question, and the plan in section 9 is built around it.

---

## 1. Player Promise

> Outrun the crew, pass the alien before its fuse runs out, and use your cards and the coins on the floor to finish three rounds with the most points.

**Familiar comparison.** Hot potato, but everyone is running. Nobody sits in a circle waiting for their turn: while someone else holds the alien you are dodging, grabbing coins, lining up a card or setting up your next pursuit.

**Why this game.** The threat is easy to read: a visible carrier and a shared deadline. Nobody is eliminated. The first two attacks are contained and everybody keeps playing until the third attack ends the match, so friends are never sidelined.

**Design pillars**

1. **Shared danger, readable ownership.** Players can normally identify the carrier and read the shared fuse. Cards can conceal either cue.
2. **Decisions when you don't hold it.** Positioning, coins and card timing matter most while someone else is in danger.
3. **Short matches, instant rematch.** A full match runs about two minutes of live play.
4. **Same rules for everyone.** Humans and bots use the same movement, scoring and card rules, enforced by the server.

---

## 2. First Minutes & How to Play

| Phase      | What the player sees                                                                                                                                                                                          |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Arrival    | The illustrated prologue can be skipped or replayed from **Story**. The home menu also offers **Play New Match**, **How to Play**, **Leaderboard**, and **Progress**. Browsing the menu does not take a seat. |
| Prepare    | Three round blocks, each with three card slots. The deck comes pre-filled (Freeze / Skip / Invisible), so a new player can press **READY · FIND MATCH** immediately or customize and reorder cards first.     |
| Entry      | The first ready player starts a three-second join window. Empty seats become bots when it closes. The camera reveals your astronaut before the first fuse starts.                                             |
| Round      | A random starter gets the alien. Run, collect coins, play cards. Carrying it? Get within 1.5 m of someone and throw. The 28-second fuse **never resets** on a throw.                                          |
| Takeover   | When the fuse ends, everyone sees a five-second close-up of the holder being attacked. Only the victim taps five timed targets; three hits earn a bonus point.                                                |
| Next round | The first two attacks are contained. Coins, effects and unused cards reset; the next planned deck and twelve new coins appear. Positions carry over.                                                          |
| Results    | The third attack ends the match. Rank by points, then fewer attacks, then more successful transfers. Records are saved; **Rematch** or **Main Menu**.                                                         |

![The Riftling escapes aboard the ship](../assets/Images/ui/story/breach.jpg)

**Controls**

| Action             | Desktop | Touch                  |
| ------------------ | ------- | ---------------------- |
| Move               | WASD    | Joystick               |
| Throw the alien    | Space   | **THROW ALIEN** button |
| Use the ready card | F       | Tap the card           |
| Reorder cards      | Pointer | Tap **ORDER DECK**     |

Touching someone never passes the alien. The throw button only lights up when you hold an arrived alien and the server sees a valid target in range. A one-second grace after arrival prevents instant re-throws, and the player who just threw to you cannot get it back for 2.5 seconds.

**Teaching the game.** A three-page illustrated **How to Play** (move and throw, cards and coins, survival and containment) is available from the menu, along with a four-page illustrated opening story. Both are skippable.

---

## 3. Core Loop

| Step                | Input → feedback → change                                                                       | Why repeat                                          |
| ------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| Read & position     | See carriers, the shared timer, coins and rivals → choose to flee, chase or collect             | Humans and seeded pickups change routes every match |
| Prepare & intervene | Reorder or play the head card → icon, name and caster announced → immediate effect on the chase | Cards are finite, so timing is the decision         |
| Chase & throw       | Get in range, throw → alien changes hands, +1 to the thrower                                    | Escape danger or start a new pursuit                |
| Collect             | Touch a shared coin or board power → it disappears for everyone, +1                             | First contact wins; chasing a coin can expose you   |
| Contain & regroup   | Watch the attack, victim taps targets → bonus point, next round or results                      | Everyone stays involved                             |

### Scoring

| Event                                      | Points                      |
| ------------------------------------------ | --------------------------- |
| Successful throw (original or Echo alien)  | +1 to the thrower           |
| First server-confirmed contact with a coin | +1                          |
| Accepted card or board-power activation    | +1, once                    |
| Whole round without receiving either alien | +1 at takeover              |
| Victim hits 3+ of 5 containment targets    | +1, once                    |
| Epic bonus (see table below)               | +1 conditional second point |

Merely holding the alien, reordering cards and rejected actions award nothing. Coins are match points only, not currency. Each round starts with twelve shared coins, and collecting the last one spawns another twelve.

### Cards

Three ordered decks of three cards, one per round, are chosen before the match. General cards can repeat. Each Epic type can occupy only one of the nine slots. Only the head of the queue activates, with a shared 1.2-second cooldown. Reordering never pauses play.

| Tier              | Card         | Effect                                                                                                                                            |
| ----------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| General           | Freeze       | Slow other astronauts to 50% for 2 s                                                                                                              |
| General           | Skip         | Immune to incoming aliens for 3 s                                                                                                                 |
| General           | Invisible    | Hidden for 10 s (you see a ghost of yourself)                                                                                                     |
| General           | Hidden Watch | Hide a holder's exact timer for 6 s                                                                                                               |
| Epic              | Chaos        | Teleport to a random valid spot, keeping any alien you carry. A pass within 3 s counts as a Chaos success and earns the normal transfer point     |
| Epic              | Shadow       | Roaming decoy for 5 s. Bonus if a rival throws at it                                                                                              |
| Epic              | Symbiosis    | Fire the alien up to 5 m. A solid obstacle or an ineligible first body stops the shot. A valid transfer earns the normal pass point               |
| Epic              | Vacune       | Resist Freeze and Echo for the round, see invisible players and decoys. Bonus on the first qualifying Freeze or Echo activation by another player |
| Epic              | Dash         | Move up to 2 m forward. A throw within 2 s scores normally                                                                                        |
| Epic              | Encore       | Repeat your last successfully played card this round. Playing Encore first spends it for zero points                                              |
| Epic              | Decoy Coin   | A false coin for 5 s that slows the first rival who touches it                                                                                    |
| Epic              | Pulse        | Push nearby rivals away (or pull them in if you carry an alien)                                                                                   |
| Epic              | Anchor       | Fire a cube that immobilizes the first rival hit for 4 s                                                                                          |
| Epic              | Swap         | Swap positions with the farthest astronaut                                                                                                        |
| Epic              | Camo         | Disguise yourself as cargo while standing still. Bonus if two other astronauts complete a transfer                                                |
| Rare (board only) | Turbo        | One per round. 2x speed until takeover or a cancelling Freeze                                                                                     |
| Rare (board only) | Echo         | One per match. Spawns a second transferable alien that never attacks                                                                              |

Full interactions and edge cases: [Game Rules](../docs/GAME_RULES.md), [Round Powers and Loadouts](../docs/ROUND_POWERS_AND_LOADOUTS.md), [Cards Reference](../docs/CARDS_REFERENCE.md).

---

## 4. Why Players Come Back

### The next-day sentence

_"I finished my first match and saw that my next card unlock was one match away. I came back to get it, and to climb this week's ranking against the people I played with."_

This is a hypothesis. V0 exists to test it.

### What is built

- **Card collection.** Everyone starts with the four General cards. Finishing an active match can unlock **one Epic**, in a fixed order, so there is always a visible next goal. The **Progress** screen shows the next unlock and which requirements you've already met.
- **Fast first steps.** The first unlocks arrive almost immediately: Chaos after one finished match, Dash after 10 lifetime points or two matches, Shadow after activating two cards in one match or three matches. The last of the eleven Epics, Camo, needs 350 lifetime points or a high-activity match. Requirements accumulate across days. To qualify, move at least one metre, complete a pass, or play a card.
- **Weekly ranking.** The week resets Monday 00:00 UTC. A qualifying match has at least two human finishers who kept their seats; your weekly score is your five best qualifying results. An all-time board tracks best match and wins.
- **Rematch with a new plan.** A rematch reuses your decks, and the main menu lets you rebuild them for a specific opponent's tactics.

Details: [Card collection and weekly ranking](../docs/PROGRESSION.md).

![Cards: choose and order your plays](../assets/Images/ui/story/cards.jpg)

### What is not proven

| Moment               | Built                                      | To verify in V0                                               |
| -------------------- | ------------------------------------------ | ------------------------------------------------------------- |
| End of first session | Records, unlock progress, rematch          | Do players rematch without prompting?                         |
| First week           | Unlock chain, weekly board, familiar names | Do they return, and for which reason?                         |
| Week 3+              | Long unlock tail (up to 350 points)        | Is rivalry plus collection enough, or is another hook needed? |

**Known risk.** The weekly board only counts matches with two or more simultaneous humans. In a low-traffic World it can stay empty. The plan in section 9 uses scheduled group sessions to measure this directly instead of assuming it.

No wearable rewards, shop or currency are implied. Eligibility records are saved per result for possible future decisions; no distribution is built.

---

## 5. Social by Design

| Lens                   | Design                                                                                                                                                              |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Repeatable social loop | A chases B → B dodges, hides or drops a decoy → the throw lands or fails → a new chase begins and the results invite a rematch                                      |
| Strangers to a group   | Up to eight players share one ship with visible names and suit colors. Native Decentraland voice chat is enabled; quick reactions are available during matches      |
| Quiet hours            | One human plus seven bots works as practice. Bots use the same speed, effects, range checks and scoring as humans                                                   |
| Disappearance test     | Bots keep the mechanics alive. What disappears without humans is bluffing, rivalry and shared reactions, which is exactly what V0 tests                             |
| Drop in / out          | Friends can join during the three-second countdown. A late friend waits for the next match. If someone disconnects, a bot can take over until they reconnect        |
| Memorable moments      | A pursuer commits to a Shadow decoy while the real player escapes. Chaos teleports you away from one carrier and drops you beside another                           |
| Bring a friend         | Challenge a known player and adjust your next deck to their habits. The weekly ranking only counts matches with at least two humans, which rewards playing together |

---

## 6. Mobile-First

| Verb           | Touch                                                             | Desktop                       |
| -------------- | ----------------------------------------------------------------- | ----------------------------- |
| Move           | Native joystick                                                   | WASD (screen-relative)        |
| Throw          | **THROW ALIEN** button, enabled only with a valid target          | Space                         |
| Prepare cards  | Tap a slot, preview, **EQUIP CARD**, reorder with Earlier / Later | Same pointer flow             |
| Play / reorder | Tap the ready card or **ORDER DECK**                              | F to play, pointer to reorder |
| Contain        | Tap the five lit targets                                          | Click                         |
| Regroup        | Tap Rematch / Main Menu / reactions                               | Same                          |

No hover or cursor aim is required anywhere. A fixed-heading, player-centered camera keeps the view stable and readable on a phone. Layouts switch panes on narrow screens instead of shrinking columns.

**Performance targets.** 30 fps on a named mobile device and client, 60 fps on recommended desktop hardware. V0 records device, OS, client, load time, frame pacing, input latency and memory over full matches and repeated rematches (week 4).

**Technical limits.** Eight parcels (4×2, 64×32 m). Movement takes place in the authored ship. Players and bots respect the same prop collisions. Bots steer locally around obstacles. The scene uses Decentraland's authoritative multiplayer server; there is no external backend.

---

## 7. World, Look & Story

**Story.** A baby alien, the Riftling, has hatched aboard the ship. The crew has to survive three rounds of its attacks while competing for the top score.

![Two astronauts pass the Riftling](../assets/Images/ui/story/pass.jpg)

**Look.** Eight colored low-poly astronauts share one spaceship containment room. Authored run and carry animations, a rigged Riftling, illustrated story panels and a sci-fi UI with notched frames and card art share one palette. Camera moments (suit reveal, pursuit close-ups, the attack cinematic) make every consequence visible to the whole table.

**Audio.** The scene includes music and sound effects.

---

## 8. Audience & Comparables

**Audience.** Casual competitive players who like short, movement-based pursuit with light tactics, alone for practice or in a group for counterplay. Not a deep RPG, a parkour campaign, a token economy or a pay-to-win game.

**First group.** A small invited group in scheduled sessions (see section 9). No Discover placement, organic acquisition or event attendance is assumed.

**Reference points.** Observations from games I played in the Featured list, and what each taught me:

| Game                      | What I noticed                                                                                                         | What it means for Alienzone                                                                                |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Shroom Zom                | Strong atmosphere and a clever musical puzzle, but unclear reset feedback and no obvious reason to return the next day | A clever mechanic doesn't create a return reason by itself, so Alienzone shows the next unlock in Progress |
| Old McTiger's Farm        | Onboarding and the purpose of points were unclear; inventory and shop felt unavailable; art styles were inconsistent   | Every menu must lead somewhere. Unlock requirements are shown, and one asset palette is used throughout    |
| Antrom RPG / Dice Masters | Skippable lore, daily systems and crafting gave return reasons, but dense menus and overlapping UI added effort        | Keep the intro skippable and the menus readable                                                            |
| Classic tag / hot potato  | A visible threat and a deadline explain themselves, but elimination leaves friends waiting                             | Nobody is eliminated; non-holders always have something to do                                              |

These are my own play observations, not competitor analytics. The application is where I will report verified visit dates, durations and return visits.

---

## 9. 4-Week Plan (V0)

V0 is a validation cycle on the existing game, organized around the three questions in section 0. Scope and dates are proposed and open to agreement with Creator Success. Each week ends with a fix pass on whatever the sessions revealed, before the next set of questions.

| Week              | Question                                                                       | Test                                                                                                                        | Evidence recorded                                                                                              |
| ----------------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| 1 — Comprehension | Can new players prepare, move, throw and explain scoring without coaching?     | Observe a small group of cold players, one first match each, no help unless asked                                           | Prompts needed, time to first valid throw, rejected-throw confusion, each player's own explanation of scoring  |
| 2 — Social loop   | Do humans change decisions and rematch voluntarily?                            | Scheduled 2–8 human sessions, compared with a solo-plus-bots baseline. Include Echo, Chaos, a disconnect and a late arrival | Actual chases, counterplay, deck changes between matches, voluntary rematches, how the group coordinates entry |
| 3 — Return        | Does the unlock chain and weekly board bring people back?                      | Invite week-1 and week-2 players back with no reward promised                                                               | Who returns unprompted, what they came for, Progress and ranking use, number of qualifying weekly matches      |
| 4 — Delivery      | Is the same experience readable and responsive on a real phone and on desktop? | Full matches and repeated rematches on a named mobile device, plus a server restart and persistence check                   | Device and client, frame pacing, load time, input latency, failures and known limits                           |

**Proposed playtest indicators**

- Most cold players make a valid throw in their first round and can say how points work without help.
- Human sessions produce at least one voluntary rematch.
- At least some invited players return on another day without being reminded.

**Scoring question to watch.** Coins and card activations each give +1, so players could ignore the alien and farm. I will measure the share of points from coins and activations versus throws. If it dominates, I'll propose one score adjustment and test it, rather than adding content.

**Not in V0 scope.** Wearable rewards, shop or currency, portals, a divided map, more cards, external matchmaking or paid advantages.

**Top risk and fallback.** The game may deliver good same-session rematches without a real next-day goal, or the weekly board may be too empty to motivate anyone. If that shows up in weeks 2–3, I'll agree one small social or progression experiment with Creator Success instead of adding more content.

**V0 deliverables.** A short findings report with the evidence above, the fixes made after each week's sessions, and an updated GDD with the decision on what to build next.
