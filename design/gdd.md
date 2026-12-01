# DCL Alien Zone

|                           |                                                                                                                                                                                                                                                                                                                             |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public experience title   | DCL Alien Zone. The game concept, project code and original game assets are my work. Three Decentraland UI sounds are included under Apache 2.0. The submission is subject to Decentraland’s [Content Policy](https://decentraland.org/content/). See [license](../LICENSE) and [asset notices](../THIRD_PARTY_NOTICES.md). |
| Deployment target         | [alienzone.dcl.eth](https://decentraland.org/jump?realm=alienzone.dcl.eth)                                                                                                                                                                                                                                                  |
| Studio / team name        | Individual (Tony Darko)                                                                                                                                                                                                                                                                                                     |
| Date                      | November 30, 2026                                                                                                                                                                                                                                                                                                           |
| Contact (Discord + email) | .tonydarko · [tonydarko.ventas@gmail.com](mailto:tonydarko.ventas@gmail.com)                                                                                                                                                                                                                                                |

**Name screening (November 30, 2026).** The title DCL Alien Zone is unregistered by the creator. The web and storefront search found similarly named titles and no exact-title match with the same pass-the-alien gameplay. [Alien Zone Plus](https://play.google.com/store/apps/details?id=com.alienzoneplus) surfaced because of the similar name. It is a stage-based action RPG shooter with a different visual design and combat loop. DCL Alien Zone uses a low-poly ship, a shared fuse, player-to-player throws and round decks.

![Blue and pink astronauts passing the Riftling](../images/alienzone-launch.jpg)

## 0. TL;DR

|                          |                                                                                                                  |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| Player promise           | You’re crew on a sealed ship. Pass the alien before it attacks and outscore your friends in three rounds.        |
| Primary player           | Party-game players who arrive alone or with a friend for a quick competitive chase.                              |
| Current status           | [Playable core loop in a public World](https://decentraland.org/jump?realm=alienzone.dcl.eth)                    |
| Requested round          | V0                                                                                                               |
| Live at end of the round | Players can learn the chase, enter together, play three rounds and see what they can unlock on their next visit. |

## 1. Player Promise

> You’re crew on a sealed ship. Pass the alien before it attacks and outscore your friends in three rounds.

I wanted a game where friends keep playing after making a mistake. The alien attacks someone at the end of each round, so the same crew gets two more chances to change the outcome.

## 2. First Minutes & How to Play

| Time                      | Player experience                                                                                                                       |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| 0–5 seconds after control | You see the breach story and can skip it to choose **Play New Match**.                                                                  |
| 5–10 seconds              | Your deck is already filled. Select **Ready · Find Match** to enter a three-second join window.                                         |
| 10–60 seconds             | You see your astronaut from above. Grab a coin or get close enough to throw the alien. The fuse keeps ticking as it changes hands.      |
| 1–3 minutes               | You watch the first takeover. If you are the target, hit three of five prompts for a point. You return to play with a fresh round deck. |
| 3–10 minutes              | You see the results and can rematch or change your deck for the crew you just played.                                                   |
| Natural stopping point    | Your match record persists. Open **Progress** to see your next Epic and what earns it.                                                  |

**Player-facing How to Play**

- Run and pass the alien before takeover.
- Collect coins and play cards to score.
- Dodge crewmates trying to throw at you.

## 3. Core Loop

| #   | Step      | Input → feedback → result                                                               | Why repeat?                                       |
| --- | --------- | --------------------------------------------------------------------------------------- | ------------------------------------------------- |
| 1   | Prepare   | Order your round decks. The next card is visible in the HUD.                            | Build around the crew’s habits.                   |
| 2   | Chase     | Read the carrier and fuse, then move toward a target or collect a coin.                 | Shared pickups and human routes change the chase. |
| 3   | Throw     | Get close and throw. A valid pass changes the carrier and scores a point.               | Escape the attack or send a rival into danger.    |
| 4   | Intervene | Activate the front card and read its effect.                                            | Timing can open a route or break pursuit.         |
| 5   | Regroup   | The fuse ends. The victim taps targets and the crew moves to the next round or results. | A second chance is seconds away.                  |

|                                             |                                                                                                                                   |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| One complete loop takes                     | A 28-second fuse and a five-second takeover make one round. The first coin or successful throw pays off earlier.                  |
| Decision, challenge, or expression          | Freeze slows pursuers, Dash changes reach and Camo disguises a stationary astronaut. [Card reference](../docs/CARDS_REFERENCE.md) |
| Shortest satisfying visit / typical session | One match is designed for about two minutes after entry. Typical session length remains unmeasured.                               |
| Why repetition 10 remains appealing         | Rival routes and new pickup positions create different throws, and the next deck changes the response.                            |

**Pillars**

1. Shared fuse and readable carrier.
2. Decisions for every astronaut, including the one without the alien.
3. Every player returns for the next round.

## 4. Why Players Come Back

### 4.1 The next-day (D1) sentence

A player who unlocked Chaos in their first session returns the next day after Progress shows the next goal: unlock Dash with 10 lifetime points or two completed matches.

### 4.2 The progression chain

| Moment               | What persists?                                      | What becomes possible next?                              | How can another player tell?                         |
| -------------------- | --------------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------- |
| End of first session | Points, qualifying matches and an early Epic unlock | Try a new play in the next deck                          | The power appears in the chase.                      |
| End of first week    | More of the 11 Epics and a weekly score             | Build a deck around a familiar rival’s tactics           | Rivals see the card in play and the weekly standing. |
| Week 3+              | Later Epic milestones and all-time results          | Try new combinations and compete in a fresh weekly field | Returning players recognize names and tactics.       |

On a first-week return, you recognize the player who caught you near the cargo. You equip Dash, wait until the carrier closes in, then change lanes and get away. After the match you see how that result changed your weekly standing.

### 4.3 Two return hooks

| Hook           | Concrete trigger                                                                                                       | Reminder channel                                     | If no reminder arrives                                |
| -------------- | ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------- |
| Collection     | Progress shows the next Epic and its requirement. Early milestones use finished matches, points or activations.        | In-game Progress and unlock reveal.                  | The same goal is there when you return.               |
| Weekly ranking | A match with two eligible human finishers can count toward your five best scores. The week resets Monday at 00:00 UTC. | In-game leaderboard. Discord for scheduled sessions. | Check the board in the World or return with a friend. |

[Progression and ranking details](../docs/PROGRESSION.md)

## 5. Social by Design

| Question                        | Design                                                                                                                                                                                                            |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Social threshold and count      | Two humans make a rivalry. One to eight humans can play, and bots fill open seats.                                                                                                                                |
| Voluntary interaction           | Choose to chase a crewmate. They can dodge or play a card, changing who receives the alien and who scores.                                                                                                        |
| How a solo player meets someone | In V0, invite solo players to a scheduled World session, call the shared start in Decentraland chat and enter together. During quiet hours the current World fills with bots. Organic overlap remains unverified. |
| Late entry and disconnection    | A friend who misses the three-second window waits for the next match. A bot can cover a disconnected seat. V0 will test a clearer shared queue and late-join message.                                             |
| Continuity                      | Names on the weekly board give players rivals to look for. Rematches let both people adapt their tactics.                                                                                                         |
| Visible moment                  | A throw aimed at a decoy lets the real crewmate escape while the thrower still has the alien.                                                                                                                     |

## 6. Mobile-First

| Action                        | Touch                                                                              | Desktop                             |
| ----------------------------- | ---------------------------------------------------------------------------------- | ----------------------------------- |
| Move                          | Native joystick on the left                                                        | WASD                                |
| Throw                         | Native throw button on the right                                                   | Space                               |
| Select, reorder and use cards | Tap a slot to prepare or reorder. Use the native card button on the right in play. | Pointer or F for the ready card     |
| Collect and contain           | Walk over pickups and tap takeover targets                                         | Walk over pickups and click targets |
| Rematch                       | Tap Rematch                                                                        | Click Rematch                       |

**UI plan.** Keep the fuse above the chase, the throw control within thumb reach and card details short. Test that controls clear native Explorer overlays.

**Performance target.** Check 60 fps in desktop Explorer and 30 fps on a Google Pixel 7 with eight active astronaut entities, including during takeover and overlapping card effects. Device availability and results remain pending.

**Desktop dependencies.** The core loop has touch controls. Test without keyboard shortcuts, mouse hover or voice. Use chat, reactions and the shared start to cover coordination where supported. [Mobile and desktop feature tracker](https://github.com/decentraland/godot-explorer/issues/2402)

## 7. World, Look & Story

An alien escapes containment aboard the crew’s ship. The crew keeps passing it while attempting to contain each takeover.

The lime Riftling and the carrier’s yellow outline show where the danger is. Opaque visors, cyan floor lines and low-poly props keep routes readable from overhead.

The ship, props and custom astronauts share a low-poly art direction and a palette atlas. The custom crew gives the World a consistent visual identity. Scaling and repositioning UV islands on the atlas creates color variants. Rearranging the ship modules and moving props creates new routes and layouts from the same asset kit.

![The containment breach in the illustrated opening](../assets/Images/ui/story/breach.jpg)

## 8. Audience & Comparables

**Primary player.** Party-game players who arrive alone or with a friend for a quick competitive chase.

**How the first group arrives.** Invite a small group through Discord and share one World link and a start time so at least two people enter together.

**Deliberately not for.** Players looking for a long campaign or gear grind.

|                        | Comparable A — Shroom Zom (Decentraland)                                                                                                                              | Comparable B — Hot Potato (traditional party game)                                                                                                               |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| What works             | The low-poly environment feels at home in Decentraland. I returned the next day to solve the musical clue, and the leaderboard made points and times easy to compare. | Passing a shared object before time runs out creates immediate pressure. Everyone can follow the objective.                                                      |
| What does not fit      | The musical clue unlocked an animation, and I wanted that discovery to affect play. The core activity began to feel repetitive.                                       | Running and passing alone gives players few decisions once they learn the basic loop.                                                                            |
| What we do differently | Keep scoring and progress visible. Let card effects shape the decisions players make each round.                                                                      | The Riftling gives the pass a role in the story. Short matches on a compact ship stay varied through routes, card timing and counterplay. Bots fill empty seats. |

## 9. 4 Week Plan (V0)

| Week | What is playable or done                                                                                                                                                                                  |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | Refine the HUD, deck and Progress screens for small displays. Check first-action clarity, touch targets and spacing around native Explorer controls.                                                      |
| 2    | Improve astronaut movement and alien interactions. Refine the held pose, hand alignment, throw and catch animations, and takeover timing. Validate them in a coordinated group match.                     |
| 3    | Refine card activation feedback. Make the caster, target and effect easy to recognize through animation, visual cues and readable timing. Test simultaneous effects with eight active astronauts.         |
| 4    | Test the complete loop in desktop and mobile Explorer, including rejoining, rematch and progression. Check the revised UI and animations under load, then release the agreed V0 slice and measure return. |

**What keeps the experience changing after launch**

- Card orders and pickup routes change chases on the same map.
- Rearrange ship modules and remap UVs on the shared atlas to build later layouts and visual variants.
- General cards and Collection unlocks remain available when the weekly board resets.
- If people repeatedly miss their friends’ matches, improve entry and regrouping before adding content.

**Deferred.** Additional maps, optional avatar designs and wearable drops. A second map is the first content candidate after the chase and return loop are validated.

**Top risk + fallback.** The weekly board can look inactive during quiet hours. Run timed group tests while solo matches stay playable and advance the Collection.
