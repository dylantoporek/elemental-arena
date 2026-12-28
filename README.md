# Elemental Arena

A browser prototype of a third-person fighting game that mixes hand-to-hand combat with elemental magic (fire, water, air, lightning, earth).

Open `index.html` through any web server (for example GitHub Pages) and play with a keyboard or a PS5 controller.

A duel starts with **150 HP**, **100 stamina** and **40 magic** per fighter. Stamina and magic both cap at 100.

## Watch a duel

Choose **Elemental** or **Sparring**, select **Watch CPU vs CPU**, then pick Easy, Normal or Hard for both fighters. Elemental allows melee and spells, including live clashes. Sparring is hand to hand. Both fighters make their own decisions each match. Press **P**, **Esc** or **Options** to pause or leave. After a knockout, choose **Watch again** for a fresh match with the same settings. Returning to the menu defaults to **Play vs CPU**.

## Air transitions and status effects

During a light, tap jump to leave the ground once the strike connects. For example, press Square twice, tap Cross during the second hit, then press Square again to start an aerial string. Use J, J, Space, J on the keyboard. Jumping alone never throws the next hit. A block or miss takes normal recovery, and a parry, slip, stun or bind stops the transition.

Health follows fighters by default. **Feel tuning → Display → Floating health bars** switches back to corner meters. Stamina and magic stay fixed. The status key in the controls explains each icon, and spell cards list the effects. Survivor enemies and the Colossus keep their own overhead gauges.

| Effect | On contact |
| --- | --- |
| Burning | Smoke and 5 damage per second. Every tier 2 or 3 spell containing fire burns, even on guard. A new burn refreshes the timer without adding a second damage tick. Wet terrain puts it out. |
| Frozen | Ice grows over the limbs. Movement slows 25% and stamina regeneration halves. |
| Paralyzed | Electric arcs signal 20% slower movement and half magic regeneration. |
| Winded | Air reduces stamina regeneration by 30%. |
| Weighted | Earth slows movement by 15%. |
| Soaked | Water enhances compatible lightning attacks. |
| Bound | Traps prevent movement, jumping and dodging. |

New movement and recovery penalties last 1.8 seconds at tier 2 and 2.4 seconds at tier 3. A guard reduces these durations and burn time to 60%. A successful vanish avoids the hit. Only the strongest new penalty applies to each stat. Existing spell-specific binds, stun, terrain, and soak durations still apply.

## Modes

Choose **Elemental** or **Sparring**, then select **Easy**, **Normal** or **Hard** to start immediately. Use **Back to modes**, Escape or Circle to go back. Practice, Survival and Boss fight start directly. Battle Royale keeps its bot difficulty in the lobby. Online duels skip the AI prompt.

- **Sparring** starts a close-range duel. Your rival uses hand-to-hand strikes. You can still cast spells.
- **Elemental** gives the rival access to magic as well.
- **Practice** starts at striking distance. Press V to cycle through Still, Block, Return jab and Close cast. R resets the exchange. Health recovers between exchanges. Your magic starts full and casting spells or walls costs you no magic here. Stamina, casting times and cooldowns still apply.
- **Battle Royale** is a 16-fighter free-for-all. Play solo or invite up to 15 friends. Empty slots use the Elemental duel AI on Easy, Normal or Hard.
- **Survival** pits you against waves of grunts. Co-op online.
- **Boss fight** pits you and two AI allies against the 750 HP Colossus in a forest with climbable trees. Co-op is available online.

The Colossus shifts with direct hits. On open ground the front of Tidal Wave pushes it about 0.8 m, or 1 m when charged. A weakened wave has half the push. The crash can give it a second, smaller push if it is still in range. The whole party shares a burst limit of 1.2 m that recovers at 0.6 m per second. After finishing a slam the Colossus briefly **braces**. A blocked wave deals reduced damage and leaves it in place.

## Fighter models

The demo starts with the original fighters. Turn on **Nation outfits** under **Feel tuning** to load the three alternate looks. The setting is saved locally and only affects your display.

In duels and Practice the Cedar Ring Guard faces the Sunstone Plaza Fighter. In a solo boss fight, Ren wears Sunstone and Sora wears the Basalt Pass Guard uniform.

In two-player rooms the host always wears Cedar and the guest always wears Sunstone, on both screens. Both boss companions then wear Basalt, with a gold sash for Ren and a blue sash for Sora. In Battle Royale the three looks repeat by human seat. Bots, grunts and the Colossus keep their existing models.

The looks share the existing combat rig and hitboxes. The base fighter remains visible while the models load or if a download fails.

## Battle Royale and climbing

Choose **Battle Royale** and set the AI difficulty. Choose **Play solo** or **Create room**. Friends open **Battle Royale**, enter the six-character code and select **Join room**. The host starts the match when the human count looks right. Once the round begins, new players cannot join. A bot takes over any vacated guest slot.

The forest, desert and basalt heights surround a central crossroads. Use the minimap to follow brief red ripples from recent hits. Solid cover breaks lock-on. Climb to extend your sightline, then lock on to aim basic shots downhill. After 45 seconds the gold circle starts shrinking. Leaving it costs health. The last survivor wins.

In **Boss fight** and **Battle Royale**, keep running into a trunk or wall to climb. This costs 22 magic per second. Hold forward to climb onto the top, release to drop or jump to kick away. Hold C or L2 on the ground to recharge.

When eliminated, use Q/E or flick the right stick to follow another fighter. In a room, press pause twice to leave. The host runs the simulation and needs to keep the tab active. Leaving as host closes the room.

## Movement in combat

With lock-on active, your fighter squares up within 2.8 m and stays facing the target as you circle or back away. The stance releases past 3.3 m to avoid flickering at the boundary. You still move at normal unguarded speed and can jump freely. Only R1 (K on keyboard) blocks or parries.

Run in from outside or dodge with Circle (Shift) and keep moving to sprint through close range. You can change directions without losing the run. Ease off the stick (below 62% after the dead zone) or release movement to square up again. A neutral close slip stays in place.

Every mode uses the same 6.7 m/s top sprint speed, 2.67 m jump, dodge timing and stamina costs. Use magic climbing to reach high branches in Boss Fight and Battle Royale.

Tap **Circle / B** or **Shift** with no movement input to slip in place at close range, even against an idle opponent. Farther out, the same input steps back. Hold a direction to travel that way, including back to retreat at close range. A well-timed slip adapts to the incoming strike. Only evading a swing opens the dodge counter. When you slip a fighter’s melee hit in place, their queued string ends. They must wait 450 ms of game time from the missed hit to start another light or heavy attack. They can still block or time a parry against your counter. Tap Square during the slip to answer as soon as you recover. A close step now accelerates through the middle and brakes into a controlled stop. A slip, step or dash costs 11 stamina. Neutral slips protect against melee for 190 ms by default, directional steps for 170 ms. Both protect against spells for 260 ms. At range, the longer dash uses a running pose. In duels and group fights, the fighter tucks the legs under the hips during a dodge. The reduced motion setting on your device disables dash and strike trails, afterimages and camera speed effects.

Press light or heavy during a dodge to queue a single strike. The latest press wins and the strike starts when movement recovery and combat rules allow it. Keep holding heavy to charge from the wind-up. Guarding, pausing or being stunned clears the pending attack.

## Spell bars

Every match uses four spell bars with five slots each. Saved assignments stay in this browser. The demo makes all 55 spells available.

In combat, the gold D-pad direction above the lower-left key shows your active bar. Each row pairs a controller button or keyboard number with its spell name and MP cost. Guarding shows the corresponding walls. A red cost means you need more magic.

Open **Edit loadout** from the menu or pause screen. Pick a direction, select one of five slots and choose a spell. Search by name or filter by element and tier. The paired values show unguarded and guarded damage. Choose **Save loadout** to apply the changes. Cancel discards the edits.

With a controller in the editor, switch bars with L1 / R1, move with the D-pad or left stick, press ✕ to enter the spell list and ✕ again to equip. Square clears a slot, Circle cancels and Options saves.

| In combat | Controller | Keyboard |
| --- | --- | --- |
| Switch bars | D-pad ↑ → ↓ ← | Arrow keys |
| Cast slots 1–5 | Hold R2 and tap □, △, ○, ✕ or L1 | Press 1–5 |
| Raise a wall | Hold R1 and R2 and tap a slot | Hold K and press 1–5 |
| Push in a spell clash | Tap □ repeatedly | Tap L repeatedly |

R2 alone does nothing. Each slot starts one cast per press, using the usual mana cost and windup. With R2 released, Square punches, Triangle uses the heavy attack, Circle dodges and Cross jumps. Use WASD to move on keyboard. A wall uses the first element shown in the spell details.

Try **Practice** for unlimited mana. On the starter ↓ bar, R2 + △ casts Geyser. Switch to ↑ and tap ✕ while still holding R2 to follow with Lightning after Geyser releases.

## Spells and timed defense

Each spell has a recipe. Pick the finished spell in **Edit loadout** to cast it from a single slot.

| Recipe | Spells | Magic | Example |
| --- | ---: | ---: | --- |
| Single | 5 | 20 | Air |
| Matching pair | 5 | 35 | Air Bullets |
| Mixed pair | 10 | 40 | Fire + Water → Geyser |
| Three matching | 5 | 50 | Earth Dragon |
| Two matching, one different | 20 | 60 | Fire + Fire + Water → Boiler Burst |
| Three different | 10 | 60 | Fire + Air + Water → Whiteout |

For traveling triples, the first element on the card determines clashes and wall matchups. Two Fire plus Water burns and leaves steam. Two Water plus Fire shoves and soaks. A dragon winds up for 730 ms and a mixed triple for 640 ms at the default settings. Traveling shots commit their aim for the last 240 ms.

**Ground binds** use a two-handed downward press. Winter Prison, Drowning Mire, Lodestone, Clay Coffin, Kiln Seal, Static Frost, Permafrost and Storm Cage mark the target’s position at release, up to 12 m away. With lock off the mark lands 9 m straight ahead. The warning circle stays put for 450 ms and pulses once. Its radius is 2 m. These spells bypass projectile walls and cannot clash in flight.

Jump, dodge or leave the circle before it fills. A held guard reduces damage by 40% but the bind still catches you, even on secondary hits. The trap adds no outward push. A timed guard can still trigger a vanish. The nearest grounded enemy caught on the marked surface takes full damage and bind duration. Other enemies caught take half of each. A marked patch can still leave terrain effects even if nobody is caught.

**Tap K or R1 / RB as a spell lands** while grounded. Aim with WASD or the left stick. A successful parry moves you up to 4 m and protects against spells for 240 ms. Without input it tries a side step. A blocked route shortens or redirects the move. In tight quarters the evasion still works in place. The spell vanish window defaults to 120 ms, with a half-second cooldown. Holding guard normally reduces direct spell damage by 40%. Later pulses and lingering hazards can still connect.

Use the spell book filters to compare damage. The two numbers on each card are unguarded and guarded damage against one fighter. A full volley assumes every hit lands. Thunderhead includes its own rain bonus. Terrain, burns and elemental interactions can change the final health loss. Try Geyser into Lightning, or trap an opponent with Winter Prison. A bind stops running, jumping and dodging while leaving guard and attacks available after hit stun.

## Magic charge

Hold **L2 / LT** or **C** for 150 ms while grounded to plant your feet and recover magic and stamina at twice the normal rate. A full magic refill takes 12.5 seconds instead of 25. Stamina also starts recovering twice as soon after a move. Release to move, attack, guard or dodge again. A hit interrupts the charge. If you keep holding, it resumes when you recover.

## Elemental interactions

- Fire Tornado consumes Fire, Air and individual Air Bullets. Each contact boosts subsequent direct ticks by 15%, up to 45%. Tidal Wave cancels the tornado in a single slowing steam cloud.
- A moving Tidal Wave takes one charge from Lightning, a Lightning wall, Discharge, Thunderhead or Chain Lightning. Either side can supply it. A charged crash deals eight extra damage. A wave that extinguishes Meteor deals half damage on remaining hits.
- Ordinary Fire gains one Flare against an Air Bullets volley. The other bullets are consumed without multiplying damage, size or speed again. Sandstorm clears shots in its cone after both fighters release their casts. Meteor keeps traveling with 60% of its damage.
- Meteor explodes once on a physical hit or Discharge interception. An Earth wall takes 14 damage and shields its far side from the blast and its fire. Water walls disappear with the Meteor in steam. Air walls fan it through. Fire and Lightning walls trigger a normal explosion. A canceled or expired Meteor leaves no fire.
- Basic Fire and Water affect a 0.8 m patch. Glacier, Magma Wave and Quicksand share the regular ice, fire and mud rules. An active pit conducts at half shock damage. Fire dries it early, Water extends its life to at most 4.6 seconds, Earth hardens it and Glacier freezes it.
- Casters take a quarter of their own floor fire damage, half their own electrical floor damage and half the slowdown from their own mud. Ice and steam affect everyone equally. The Colossus takes half terrain damage and has a two-second cooldown between ground shocks.

## Melee strikes

Tap Square or J once per hit. The first press selects the opening family. Height takes priority over distance. The three strings in each family rotate independently for each fighter. Each hit still needs a press, and you can redirect later attacks or stop at any time.

| Start | First opening | Second opening | Third opening |
| --- | --- | --- | --- |
| Close, up to 1.33 m | Snap jab → body hook → high kick | Step-in elbow → crescent kick → spinning backfist | Driving knee → lunging cross → spiral uppercut |
| Medium, up to 2.13 m | Sliding kick → spring knee → cartwheel heel | Front thrust kick → knife hand → turning back kick | Rising palm → spinning backfist → crescent kick |
| Long, beyond 2.13 m | Flying kick → spinning backfist → twin palm | Flying elbow → body hook → cartwheel heel | Diving heel → step-in elbow → turning back kick |
| At least 0.4 m above | Diving heel → falling elbow → twin stomp | Plunging fist → spring knee → double hammer | Knife hand → crescent kick → turning back kick |
| At least 0.4 m below | Skyward fist → rising instep → backflip kick | Spring knee → rising elbow → spiral uppercut | Rising palm → crescent kick → high kick |

After a finisher knocks the opponent away, press light again to pursue that fighter. The starting family stays with the pursuit through distance changes, launches and landings. The continuation cycles through A, B, C, then B, C, A, then C, A, B. Repeating the same approach gives nine different pairings. Each six-hit combination uses six different techniques. A parry or slip counter leads into the close family.

| Opening family | Continuation A | Continuation B | Continuation C |
| --- | --- | --- | --- |
| Close | Flying kick → knife hand → turning back kick | Flying elbow → rising instep → double hammer | Sliding kick → skyward fist → cartwheel heel |
| Medium | Flying elbow → body hook → high kick | Rib counter → step-in elbow → spiral uppercut | Flying kick → falling elbow → twin palm |
| Long | Spring knee → knife hand → backflip kick | Sliding kick → rising palm → double hammer | Lunging cross → driving knee → crescent kick |
| From above | Flying elbow → body hook → flying kick | Driving knee → spinning backfist → twin palm | Sliding kick → rising palm → front thrust kick |
| From below | Flying kick → rib counter → cartwheel heel | Flying elbow → lunging cross → turning back kick | Diving heel → spinning backfist → double hammer |

Every light string deals 5 + 8 + 10 damage and costs 4 + 5 + 7 stamina before refunds. A heavy costs 9. Clean hits refund 30% of the attack cost. A timed link returns another 2 stamina. A feint costs 3 extra, and having your attack parried costs 8 extra.

At default speed, the first light connects in 111 ms. The second and third take 174 ms and 209 ms from the start of each strike. A tapped heavy takes 230 ms. Holding Triangle or U still charges for up to 450 ms. The timings include the swing and exclude the brief pause on contact.

**Press Y during a fight** or use **Feel tuning → Combat → Weighted impacts** to compare the two presentations. The browser saves your choice. Weighted is on by default. It adds follow-through, bracing and recoil poses, layered sounds, directional camera movement, and dust, skids and pressure waves. Body blows fold the torso over the impact. The arms trail the motion and a burst behind the fighter shows the direction of the strike. Reduced motion suppresses the added camera movement and field effects.

| Contact | Original | Weighted |
| --- | ---: | ---: |
| Three clean lights | 34 / 44 / 69 ms | 52 / 70 / 115 ms |
| Tapped heavy | 54 ms | 100 ms |
| Charged heavy | 76 ms | 140 ms |
| Melee parry | 84 ms | 110 ms |

These are pauses at default tuning in the normal duel. The **Melee parry and slip** slider sets the timing for both defenses. The default is 190 ms before contact. Both players follow the host’s pause preset in two-player rooms. Battle Royale keeps the arena clock running. Guard movement and trap rules apply to both presets.

In the default animation set, a successful ordinary block redirects a straight punch with the forearm, rolls the shoulders with a hook, tucks an elbow against a body shot, or braces with both arms for a heavy. The brace follows the existing pushback. These animations grant no evasion or counter window. Low sweeps, spells, guard breaks and timed parries keep their own reactions.

**Holding guard** costs no stamina on its own. A blocked melee hit spends 1.65 times the base damage and delays regeneration for 0.65 s. The three lights cost 8.25, 13.2 and 16.5 stamina and move a stationary blocker about 10, 17 and 30 cm on level ground. A tapped heavy moves them about 40 cm. Charging can break guard as before. A parry avoids the slide.

**Attacking spells** cost the blocker no stamina. At full strength, a typical single hit moves a stationary blocker about 2–4 cm at tier one, 6–12 cm at tier two or 17–28 cm at tier three. Volleys use smaller pushes per hit. Holding guard against Tidal Wave stops the carry. Its crash still hits anyone in range. A trap or pull adds no outward shove. Glacier freezes through guard for 1.15 s, Quicksand and Fire Tornado still pull inward, and lingering damage never adds a slide.

**Attacking from above.** Jump close to your opponent and tap Square or J near the top. Each hit or block sends you back into the air. Tap again for the falling elbow and once more to push off with both feet. A held guard still prevents damage and takes the normal stamina cost. A block gives the attacker the full recovery before the next strike. A miss or parry stops the rebound.

**Attacking from below.** Catch a descending fighter with the skyward fist. A clean hit launches the opponent and carries you up after them. Tap again to kick them higher, then finish with a backflip kick. You can guard, parry or air-dash once the stun wears off. Three launches are the limit before landing. The Colossus stays grounded. A high jump can still clear the opening fist.

A successful melee parry sends a white shockwave outward. The guard braces against the incoming strike until the window closes or the fighters move apart. Stepping away releases the pose and leaves the remaining counter time available. It fades as the counter window runs down and clears if you counter or get interrupted. A spell vanish keeps its gold flash. Press **Square / J** while the wave is visible. The hit can land later. Reduced motion keeps the timing ring visible.

A dodge leaves a teal afterimage. Paired teal arcs mark an evaded attack. In solo play and online duels, slipping a melee hit in place slows both fighters to 12% speed for 210 ms. The action eases back to full speed over the next 210 ms. Empty slips, directional dodges, spell evades and online group fights keep normal speed. Reduced motion skips the afterimages, glints and arcs.

Press Square or J to counter after a successful defense. Each follow-up needs a fresh input. Both finishers send the opponent into a grounded breakfall.

- **Parry** gives 530 ms of game time to start **rising palm → spinning backfist → twin palm**. You can press while still holding guard. An ordinary block gives no counter.
- **Slip or close evade** gives 430 ms to start **rib counter → step-in elbow → low sweep**. You can press during the step.

A melee parry staggers the attacker for 600 ms. During that stagger, a fresh R1 or K press timed within 190 ms of the return strike can parry it. A grounded fighter can vanish through a spell with a tap in the last 120 ms. Holding guard early, dodging or punching cannot cancel the stagger. This extra defense only applies after a parry.

If you queue a follow-up just after a clean hit, the fighter starts turning into the next strike during recovery. A miss or block gives you the normal recovery. To see the difference in Practice, try one jab, then a jab followed by a second tap as the first lands.

A raised guard meets the incoming hand, elbow, knee or foot. A parry turns the attacking arm aside as the defender redirects it. Try holding guard against a knee, then timing a parry against a jab. For a close evade, tap dodge without a direction to time the slip or lean with the incoming strike. Holding a direction still takes a traveling step.

The locked duel camera stays behind your fighter with a slight shoulder offset so you can see incoming spells. Closing to melee range or entering an elemental clash keeps the same perspective. It pans and pulls back to keep both fighters in view during sudden retreats, jumps and knockouts. Try stepping backward just after a high kick lands. Free camera still follows your manual aim. Light hits have a shorter pause than finishers. Use **Feel tuning → Impact pause** to adjust the length of the pause.

Open **Feel tuning → Play the C + E fallback** or load `?combat=ce` for the previous jab, wide cross, lead uppercut and heavy rear uppercut. Switching reloads the game. Use the link again to return to close combat. Online matches and Battle Royale always use the new set.

While locked on, press forward or leave the stick neutral to attack the selected opponent. A small sideways bias while moving forward stays on target. For a strike queued during a dodge or recovery, forward aim resolves when the swing starts. A deliberate sideways or backward input on the left stick or WASD keeps the direction from the button press and can switch targets in a crowd.

A grounded long opener reaches up to 4.53 m with up to 75 ms of extra startup. The step is vulnerable. Retreating, sidestepping or attacking earlier can beat it. Extra reach comes from footwork. The contact distances and hit frames stay the same.

### Heavy attacks

Tap or hold Triangle or U for a heavy. Every heavy reaches up to **5.60 m** horizontally, including the final strike. The starting distance and height select the animation. You can still dive in empty space and miss from too far away.

| Initial gap | Ground | Diving | Rising |
| --- | --- | --- | --- |
| Close | Driving knee / twin palm | Falling elbow / knife hand | Rising elbow / rising palm |
| Medium | Turning back kick / lunging cross | Double hammer / twin stomp | Spiral uppercut / skyward fist |
| Long | Flying elbow / flying kick | Diving heel / plunging fist | Rising instep / spring knee |

Holding delays the strike and increases knockback. At the white mark (320 ms), a clean hit deals 35% more damage and a blocked hit breaks guard. At 450 ms the fighter automatically rushes forward. The direction locks on release so a well-timed step can still evade the attack.

Press Square or J on any clean heavy hit to begin a new light string. The fighter skips an opening string if it contains the heavy you just used. In open space a tap leaves about 1.20 m, a half charge 1.93 m and a full charge 2.67 m between fighters. A wall can shorten the slide. The Colossus resists displacement. The defender can guard, parry or dodge before the light connects.

Tap **Square / J** once per move. After a miss or block, a queued tap continues the same string at the end of the swing. You can also tap during the next 420 ms. This applies to every light string, including continuations and both counters. Missing grants no extra reach, hit pressure or timing bonus. A successful stationary slip or parry cancels the queued follow-up. The defender can block, parry or dodge between hits. After a clean hit, a counterpunch has to wait until the sequence breaks. If the attacker hesitates for more than 200 ms after recovery at normal speed, the defender can attack again.

A blocked first or second light still lets you press for the next light, with full recovery and no rhythm bonus. Holding guard absorbs the string while stamina lasts. A timely parry can reverse it and a dodge can escape. Dropping guard to punch cannot interrupt a continued string. At normal speed, the defender can attack again if you wait more than 160 ms after recovering from a blocked hit.

A clean third strike pushes the fighters about 2.9 m apart. At the edge of the court the attacker recoils to make room. Press Square or J again to step back into range and start the next string. The step follows the original opponent’s knockback and gives them time to block, parry or dodge. Changing targets uses normal opener range. The fighter must still reach the opponent to deal damage.

## Training in the autumn court

1. Choose Practice. Press J to jab, then press J again as the timing bar enters green. A successful link displays “In rhythm”, restores two stamina and shortens recovery.
2. Hold left and tap Square or Triangle to practise a side strike. Release the stick and attack again to return to the locked partner.
3. Press V once and hold U against the blocking partner. A charged strike breaks guard. Press K early in your own wind-up to feint.
4. Press V again. Raise K just before the jab connects to parry, or step with Shift and a direction. For a slip counter, let go of movement and tap Circle or Shift as the punch starts. The Jab warning comes early. Press Square or J as the punch misses.
5. Press V once more for **Close cast**. When the partner signals Earth, step sideways with Shift and A or D. Ordinary locked shots commit to a direction in the last 180 ms of the cast. For a backstep, hold S and tap Shift as the cue changes to “Step!” You can keep K held. On a controller, use Circle / B with the left stick. A close step protects you from spells for 260 ms. Each new projectile or pulse after that window can hit you.
6. In Sparring, use W and S for distance and A and D to circle. Tab releases the lock. Use 1–5 to cast. M toggles combat sound. P pauses.

Open **Feel tuning** below the game to adjust guard and attack footwork, step speed, the rhythm window, parry window, impact pause, attack speed and camera. The gold bar shows stamina and the blue bar shows magic.

## Performance

The game adjusts 3D resolution and shadow detail automatically. It lowers detail after sustained slow frames and restores it gradually when there is spare time. The HUD stays at the display resolution up to 2×. Menus, lobbies, pause and results screens redraw their backgrounds at up to 30 FPS. Active matches draw on every browser frame.

At low frame rates the game divides elapsed time into steps of at most 50 ms, with up to 150 ms of catch-up after a stall. Inputs are sampled once per browser frame. Intentional pauses on impact and knockout slow motion still apply.

## Run locally

From the repository root, run `python3 -m http.server 8000` and open [localhost](http://localhost:8000/). The game has no build step. Serving the source over HTTP lets the browser load the rig.

## Combat checks

The optional browser test uses Node.js and Playwright with Chromium. Run these commands from the repository root.

```sh
npm install --no-save --no-package-lock playwright
npx playwright install chromium
node tests/combat.cjs
node tests/combat.cjs --ce
node tests/duel.cjs
node tests/conditions.cjs
node tests/performance.cjs
node tests/loadouts.cjs
node tests/menu.cjs
node tests/nations.cjs
node tests/impact.cjs
```

Set `CHROMIUM_PATH` to use an existing Chromium binary. The test exercises the actual game script with a simulated clock. It covers strikes, defense, links, spacing, held poses, directional attacks, simulated gamepad controls, close-range spell evasion, casting, sparring and other mode startup. It also samples elbow and knee angles, foot movement and ground clearance through each light chain and charged heavy at 30, 60 and 120 Hz. Separate checks cover contact poses during the impact pause. Controller hardware and online match latency need separate playtests.

The performance checks simulate slow and fast displays in Chromium. They verify the game clock, input polling, menu cadence, resolution changes and matching fighter poses. To measure actual FPS, use the target device.

The nation checks use two browser pages and a local room relay to compare both views, check independent companion rigs and verify assignments after mode switches, disconnects and bot takeover.

Run `node tests/elements.cjs` for the optional 3,066-scenario sweep. Use `node tests/elements.cjs results.json` to keep a local log. The sweep uses seeded practice matches at 60 Hz with automatic healing and impact pauses disabled. It exercises the 20 single and double spells, side swaps, range and timing variations, walls, ground layers and follow-ups. Assertions cover finite state, mirrored damage tolerance, special contacts and duplicate detonations. The scenarios measure controlled conditions. They do not grade the balance of every result.

Run `node tests/spells.cjs` for every recipe, guard values, directional evasion, multi-hit caps, setup effects, 135 projectile-versus-wall matchups, 378 projectile clashes, casting poses and group damage. All eight ground binds are tested at 30, 60 and 120 Hz for warning time, jumping, early and late dodges, running clear and taking a single hit. An optional output path records each spell’s direct damage and total health loss in a fixed practice scenario, first unguarded and then guarded.

Run `node tests/royale.cjs` to check the terrain, AI, ring, results, rematches and room behavior. The default test uses a local transport across browser pages. On a networked machine, `WEBRTC=1 node tests/royale.cjs` uses the bundled PeerJS client with test signaling and local ICE candidates. Test public matchmaking separately.

## Playing together

For two-player modes, open **Play together**. One player presses **Create a room** and shares the four-letter code. The other types it and presses **Join**. The host picks the mode and both games start it.

Each guest connects directly to the host (WebRTC, through [PeerJS](https://peerjs.com/)). The free public PeerJS server only introduces them. Some strict work or school networks block direct connections.

## Third-party files

- `js/three.min.js`, `js/GLTFLoader.js`, `js/SkeletonUtils.js`: [three.js](https://threejs.org/) r149, MIT licence.
- `js/peerjs.min.js`: [PeerJS](https://peerjs.com/) 1.5.4, MIT licence.
- Quaternius’s [Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html) (CC0) provides the base punch clips. The C + E fallback adapts the jab, cross and lead uppercut from the [Motifect Combat Motion Pack](https://motifect.itch.io/motifect-combat-motion-pack) and the rear uppercut from [Cosindra’s Free Combat Animations](https://cosindra.itch.io/free-combat-animations-ue5-manny). Both packs permit use in games. The game contains retimed joint targets for this fighter. Get the original animation files directly from their creators.
- `assets/fighter.glb`: character model by Quaternius, CC0 (see `assets/LICENSE-fighter-CC0.txt`).
- `assets/cedar.glb`, `assets/sunstone.glb` and `assets/basalt.glb` adapt that base with custom models and extra joints for clothing and hair.
