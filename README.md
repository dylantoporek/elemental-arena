# Elemental Arena

A browser prototype of a third-person fighting game that mixes hand-to-hand combat with elemental magic (fire, water, air, lightning, earth).

Open `index.html` through any web server (for example GitHub Pages) and play with a keyboard or a PS5 controller.

## Modes

- **Fight**: one-on-one against an AI rival, or against another player online.
- **Multi-enemy**: survive waves of grunts. Co-op online.
- **Race**: a timed lap with hurdles, wall-runs and sentries. Co-op online.
- **Boss fight**: you and two AI allies against a giant in a forest with climbable trees. Co-op online.

## Playing together

In the menu, under **Play together**, one player presses **Create a room** and shares the 4-letter code; the other types it and presses **Join**. The host picks the mode and both games start it.

The two browsers connect directly (WebRTC, through [PeerJS](https://peerjs.com/)). The free public PeerJS server only introduces them. Some strict work or school networks block direct connections.

## Third-party files

- `js/three.min.js`, `js/GLTFLoader.js`, `js/SkeletonUtils.js`: [three.js](https://threejs.org/) r149, MIT licence.
- `js/peerjs.min.js`: [PeerJS](https://peerjs.com/) 1.5.4, MIT licence.
- `assets/fighter.glb`: character model by Quaternius, CC0 (see `assets/LICENSE-fighter-CC0.txt`).
