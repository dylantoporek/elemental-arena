# Elemental Arena

A browser prototype of a third-person fighting game that mixes hand-to-hand combat with elemental magic (fire, water, air, lightning, earth).

Open `index.html` through any web server (for example GitHub Pages) and play with a keyboard or a PS5 controller.

## Modes

- **Sparring** starts a close-range duel. Your rival uses hand-to-hand strikes. You can still cast spells.
- **Elemental** gives the rival access to magic as well.
- **Practice** starts at striking distance. Press V to cycle through Still, Block and Return jab. R resets the exchange. Health recovers between exchanges.
- **Survival** pits you against waves of grunts. Co-op online.
- **Race**: a timed lap with hurdles, wall-runs and sentries. Co-op online.
- **Boss fight**: you and two AI allies against a giant in a forest with climbable trees. Co-op online.

## Training in the autumn court

1. Pick Practice and press Enter. Press J to jab, then press J again as the timing bar enters green. A successful link displays “In rhythm”, restores four stamina and shortens recovery.
2. Tap Q to switch your lead foot or E to turn side-on. The lower left shows which strikes J and U will throw. In a locked duel, a horizontal or vertical flick of the right stick makes the same changes.
3. Press V once and hold U against the blocking partner. A charged strike breaks guard. Press K early in your own wind-up to feint.
4. Press V again. Raise K just before the jab connects to parry, or step with Shift and a direction. Shift alone steps back.
5. In Sparring, use W and S for distance and A and D to circle. Tab releases the lock. Use 1–5 then L to cast. M toggles combat sound. P pauses.

Open **Feel tuning** below the game to adjust the rhythm window, parry window, impact pause, attack speed and camera. The gold bar shows stamina and the blue bar shows magic.

## Run locally

From the repository root, run `python3 -m http.server 8000` and open [localhost](http://localhost:8000/). The game has no build step. Serving the source over HTTP lets the browser load the rig.

## Combat checks

The optional browser test uses Node.js and Playwright with Chromium. Run these commands from the repository root.

```sh
npm install --no-save --no-package-lock playwright
npx playwright install chromium
node tests/combat.cjs
```

Set `CHROMIUM_PATH` to use an existing Chromium binary. The test exercises the actual game script with a simulated clock. It covers strikes, defense, links, spacing, held poses, casting, sparring and other mode startup. Controller hardware and online match latency need separate playtests.

## Playing together

In the menu, under **Play together**, one player presses **Create a room** and shares the 4-letter code; the other types it and presses **Join**. The host picks the mode and both games start it.

The two browsers connect directly (WebRTC, through [PeerJS](https://peerjs.com/)). The free public PeerJS server only introduces them. Some strict work or school networks block direct connections.

## Third-party files

- `js/three.min.js`, `js/GLTFLoader.js`, `js/SkeletonUtils.js`: [three.js](https://threejs.org/) r149, MIT licence.
- `js/peerjs.min.js`: [PeerJS](https://peerjs.com/) 1.5.4, MIT licence.
- `assets/fighter.glb`: character model by Quaternius, CC0 (see `assets/LICENSE-fighter-CC0.txt`).
