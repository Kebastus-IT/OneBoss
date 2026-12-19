# OneBoss | From approved sprites to a playable fight

Keep this file at `docs/oneboss-code-plan.md` on the OneBoss game branch. It is the implementation handoff for the approved 400 Ã— 225 arena. The larger design lives in IDEA.md. Use one coding block per review.

**Current checkpoint** â€” Artwork supplied. Latest verified code block: none. Next: Block 1, display the room and one archer on the existing website. The repository layout below is based on the supplied tree. At the start of the first session, inspect the actual branch, both package manifests, client entry, server entry and asset paths. Record any differences here.

## Game and website

Use the existing React/Vite client and a Phaser scene. React owns the Play entry and the element that hosts the canvas. Phaser owns drawing, pointer coordinates and keyboard input while playing. Start one game instance when the view opens and destroy it when the view closes. Use TypeScript for new game modules if supported by the branch. The existing App.jsx and server entry can stay in their current languages.

Use a fixed 400 Ã— 225 world with the entire arena visible. At the target 3Ã— display it occupies 1200 Ã— 675 CSS pixels. Fit proportionally in smaller containers. Positions, speeds, hitboxes and aim calculations all use world coordinates. Use nearest-neighbor sampling for pixel art. The foot point anchors the archer, so turning does not move the player. Use a small ground hitbox and constrain it to the visible floor below the wall.

For online play, use a local Node/Colyseus room and then deploy that same room. The game developer owns assets, rendering, input and the gameplay rules on the server. The proposed partner role covers site navigation, hosting the room, join/leave, lobby and deployment. Agree on that split together before Block 4. The game developer can run the real room locally if the website backend is still in progress.

## Asset imports

Names and PNG dimensions below are from the supplied exports. Display sizes are starting values in world pixels. Prefer original-resolution exports if convenient. Keep a single runtime version of each texture.

| Export | How to use it |
| --- | --- |
| `oneboss_room_art_v1_sheet.png` Â· 1200 Ã— 675 | One complete background image. Draw at 400 Ã— 225 with its top-left at (0, 0). Native 400 Ã— 225 is optional. |
| `oneboss_art_floor_v1.png` Â· 16 Ã— 16 | Reusable tile if the room layout changes. The supplied room already includes the floor. |
| `oneboss_archer_{up,down,left,right}_test_sheet.png` Â· 96 Ã— 96 each | Four separate textures, each showing one facing. Start at 32 Ã— 32 in-world. Compare foot alignment while swapping all four at the same position. |
| `oneboss_masonry_face_v2.png` Â· 104 Ã— 64 | Static wall face. Try native size at the center of the upper wall and check against the room. |
| `oneboss_masonry_fist_v2.png` Â· 58 Ã— 58 | Idle hand. Match its visible knuckles and wrist to the first attack pose when placing it. |
| `oneboss_fist_attack_v2_attack.png` Â· 512 Ã— 128 | The preview shows eight poses across one strip. Start by slicing eight 64 Ã— 128 cells left to right, including the transparent padding. Scrub the frames over the room, mark the first ground-contact frame, and record hold times. Preserve the drawn vertical travel when setting the sprite origin. |
| `oneboss_arrow_v1_sheet.png` Â· 15 Ã— 48 | One arrow pointing up. Try 5 Ã— 16 in-world. Rotate from its upward orientation and verify the tip points toward the cursor in all four quadrants. |
| `oneboss_enemy_pulse_test_pulse.gif` | Two-frame pulse is the intended animation. Export two equal-size transparent PNG frames or one horizontal PNG strip from PixelSmith before the pulse block. Record the actual frame size and timing when available. Keep the center and collision radius fixed throughout the pulse. |

Use the textures as exported for Block 1. If adding native files later, change the imports and render them at the same world sizes. Use a bright, subtle halo under the local archer with enemy shots drawn above it. Aim uses the exact pointer angle even though the body has four static poses.

## Planned file tree

Create a file in the block that first uses it. Existing files are shown where the game connects to the website. The drawing folders contain the supplied exports listed above.

```text
OneBoss/
â”œâ”€â”€ docs/
â”‚   â””â”€â”€ oneboss-code-plan.md           checkpoint and next-session prompt
â”œâ”€â”€ client/
â”‚   â”œâ”€â”€ package.json                  add Phaser when Block 1 needs it
â”‚   â””â”€â”€ src/
â”‚       â”œâ”€â”€ App.jsx                   existing site entry; mount the game view
â”‚       â””â”€â”€ game/
â”‚           â”œâ”€â”€ GameView.jsx          React mount, canvas container and cleanup
â”‚           â”œâ”€â”€ createGame.ts         Phaser startup, world size and scaling
â”‚           â”œâ”€â”€ ArenaScene.ts         load, place and update the visible sprites
â”‚           â”œâ”€â”€ input.ts              WASD, pointer aim and fire intent
â”‚           â”œâ”€â”€ matchClient.ts        connect, send input, receive match state
â”‚           â””â”€â”€ assets/
â”‚               â”œâ”€â”€ arena/            room image and spare floor tile
â”‚               â”œâ”€â”€ archer/           four facing PNGs
â”‚               â”œâ”€â”€ boss/             face, idle fist and hand attack strip
â”‚               â””â”€â”€ projectiles/      arrow and pulse frames
â””â”€â”€ server/
    â”œâ”€â”€ package.json                  room dependencies at Block 4
    â””â”€â”€ src/
        â”œâ”€â”€ index.js                 existing server startup; register room
        â””â”€â”€ game/
            â”œâ”€â”€ ArenaRoom.*           players, lifecycle, input and simulation clock
            â””â”€â”€ combat.*              movement, attack timing, bullets, hits and HP
```

Choose the two server extensions after checking its module and build setup. Use its existing JavaScript convention if it has no TypeScript runner. Use the npm lockfile in each package. In Block 1, only the client entry, client manifest/lockfile as needed, GameView, createGame, ArenaScene, room image and one archer pose need to change. Group asset keys in ArenaScene until there is a concrete need for a separate module.

## Coding blocks

| Block | Runnable change | Acceptance check and learning task |
| --- | --- | --- |
| **1 Â· First render** | From the existing site, open GameView and draw the room and one static archer. | Resize, leave and reopen. The whole room fits without stretching and exactly one canvas appears. Move the archer 16 world pixels by changing its spawn coordinate and explain the distance at 3Ã—. |
| **2 Â· Move and face** | Read WASD and mouse aim. Move by speed Ã— elapsed time, normalize diagonal input, bound the foot hitbox, and pick the facing on the dominant aim axis. Draw the local halo. | Hold W+D, slide along the edge and aim behind you. Move straight and diagonally for the same duration. Explain why speed stays equal and why walking left can show the up pose. |
| **3 Â· Preview the boss** | Place face and idle fist. Use a temporary test key to replay only the fist attack and return to idle. | Advance through each frame. Check one wind-up, one contact and a clean return. Identify the impact frame and change the wind-up duration. |
| **4 Â· Two browsers share movement** | Add the smallest real room with stable player IDs. Send movement and aim intent. Move the Block 2 movement rules to the server; clients render its positions. Use the same controls and floor bounds. | Create/join locally from two browser windows. Both see each player move and turn; only the local archer gets its halo. Leave in one window and its sprite disappears in the other. Trace one keypress through both ends. |
| **5 Â· Fire one arrow** | On fire input, the server enforces a cooldown, spawns an arrow and advances it along the actual aim direction. Start with a stationary boss hitbox. | Shoot diagonally, miss once, then hit. Each client sees one arrow, one HP deduction on a hit and cleanup on hit or exit. Change the cooldown and predict the result. |
| **6 Â· Dodge one slam** | Server schedules a warning, impact and recovery. Clients animate the fist from that timing. At impact the server spawns one small projectile fan from the marked spot. Each client loops the two pulse frames locally. | Stand in one shot, then dodge it on retry. Both clients agree on impact time within network delay, bullet paths and HP. Slowing the visual pulse alone has no effect on bullet speed or damage. |
| **7 Â· Finish and retry** | Add party defeat, boss defeat, and a fresh run. Clear old projectiles, timers, HP and attack state. | Win once, lose once, retry twice. Confirm each run begins with the same HP and exactly one attack schedule. Explain which state belongs to one run. |

**Partner handoff at Block 4.** Agree on one room ID and one player ID per connection. Client input consists of movement direction, aim direction and a fire request. The server identifies the sender, applies speed and cooldown limits, and owns positions, shots, HP and outcome. Clients receive current state plus enough information to place and time attacks. Point the client at a configurable game-service address. First test from two local windows, then repeat from different networks before investing in additional characters.

**Demo after Block 7.** Add the lobby and pre-match character choice, then the swordsman's close-range hit and one agreed healing mechanic for the druid. Test a complete run with three players, then six. Use player IDs independent of class. Confirm duplicate-class policy, start conditions and disconnect behavior with the team. Verify that all six can identify their own archer or other character while the fist lands. Leave additional abilities and boss phases for a later playtest.

## Working with AI on the branch

1. Name the current block, the files it needs and the one thing the user should see when it works.
2. Implement that block and run the checks available on the branch. Give the exact run command from the relevant package manifest.
3. Walk through the code in execution order. The user runs the acceptance check and makes the small change from the table.
4. Record the result here. If something failed, leave the current block open. Begin the next block after the user understands this one.

**Checkpoint to keep on the branch**

```text
Branch / last understood commit:
Last working block and observed result:
Run command and directory:
What I changed myself:
Open issue or agreed decision:
Next block:
```

**Paste into the first coding session**

> Read docs/oneboss-code-plan.md and inspect my current OneBoss branch, client/package.json, client/src/App.jsx and the actual asset files. Implement Block 1 only. Use the existing site entry, Phaser, the approved room and one archer pose. Use a 400 Ã— 225 world with a responsive display up to 1200 Ã— 675. First tell me the files and the acceptance check. After implementing, give me the exact run command, explain the path from React mount to Phaser drawing the archer, and let me change its spawn point. Wait for my test before moving to Block 2.

## Block 1 setup notes

- Actual branch at start: `main`, commit `37e547e` (Vite and Express templates); working tree clean.
- The plan was outside the repository and is copied into `docs/`. The artwork is now in `assetsORsprites/`; Block 1 copies the room and down-facing archer from `assetsORsprites/testing1/X3` into the client.
- Client uses Vite/React with JavaScript entry points; Vite supports the new TypeScript game modules. Server is an ES-module Express starter with no TypeScript runner.
- PowerShell may require `npm.cmd` instead of `npm` because script execution is disabled.
- Block 1 is awaiting the user's visual acceptance check and spawn-coordinate exercise. Next block: 2, after review.


## Block 1 review

- The user confirmed the game no longer jumps on load and the scrollbar is gone, and reviewed the new code.
- Run from `client`: `npm.cmd run dev`. The 16-world-pixel spawn-coordinate exercise has not yet been reported; next is Block 2 after review.
- A TypeScript project configuration includes Vite's asset declarations for editor support.

## Block 2 in progress

- Added WASD movement at 80 world pixels per second, normalized diagonals, a bounded foot point, pointer-facing poses, and a local halo.
- Run from `client`: `npm.cmd run dev`. Awaiting the user's movement, edge-sliding and facing acceptance check before Block 3.

## Block 3 preview

- The boss uses its native-size face and fist assets; the attack strip is sliced into eight 64 × 128 cells, including transparent padding. The visible first fist begins 24 pixels below the strip origin.
- Temporary controls: Space replays the attack, [ and ] step between frames, and I returns to idle. Hold times in `BossPreview.ts` are provisional; the first ground-contact frame still needs visual confirmation.
- Awaiting the user's frame-by-frame and alignment check before advancing.

## Block 4 local multiplayer

- `arena` is the shared room type; each connection has its own Colyseus session ID. The server validates movement and aim, owns position and facing, and broadcasts player snapshots.
- Start `npm.cmd run dev` in `server`, then `npm.cmd run dev` in `client`. Open the client in two windows. `VITE_GAME_SERVER_URL` can override the default same-host port 3000 endpoint.
- The user reported that the local two-window game works and stays well synchronized. The boss preview remains a local-only test; its attack is not synchronized. Partner agreement on the production split remains open.


## Block 5 fire preview

- Left click sends an exact aim direction. The server applies a 350 ms cooldown, moves arrows at 220 world pixels per second, checks the stationary boss face hitbox and deducts 10 HP per hit; snapshots synchronize arrows and HP.
- Two-client automated check passed for a hit, cooldown, miss and cleanup. Awaiting the user's diagonal-shot, visual alignment and two-window checks. The boss has no defeat state yet.

## Block 6 shared slam

- The server schedules a slam every 5 seconds, starting 2.5 seconds into the room. Frame 5 of 8 (index 4) is the provisional impact at 680 ms; five pulses spawn at (260, 126). Players begin with 100 HP; each pulse deals 20 damage.
- Extracted two transparent 24 × 24 PNG frames from the supplied GIF; its recorded timing is 250 ms per frame. The client draws them at 8 × 8 world pixels and animates them locally; collision and speed remain server-owned.
- A two-client automated test observed warning, projectiles, consistent damage and a successful dodge. Awaiting the user's visual and timing check before Block 7. The old local preview keys are replaced by the shared attack.

## Block 7 finish and retry

- The server declares victory when the boss reaches 0 HP, or defeat when every connected player reaches 0 HP. If both happen in the same simulation tick, victory takes priority. Downed players cannot move or fire.
- Any connected player can request a retry. A run ID prevents duplicate requests from resetting the next run; the room restores HP, positions, cooldowns and a single fresh attack schedule, and clears projectiles.
- Two-client automated check passed for victory, simultaneous retry, defeat and a second reset. Awaiting the user's full visual playtest and review; no hosting or partner integration has been verified.

## Leave cleanup

- Phaser game destruction emits a scene `destroy` event rather than the `shutdown` event used by scene stops. The scene now closes its room on either event, once; a connection that finishes after closure also leaves immediately.
- Eight repeated SDK join/leave cycles retained the same room and removed the departing player each time. Browser Play/Leave verification remains for the user because browser automation was unavailable in this session.

## Individual return to the shared run

- After a result, Retry starts a fresh shared run only for its requester. Other connected players remain inactive until they press Play, then join that same ongoing run at full starting HP. Inactive players cannot move, fire, take damage or prevent party defeat.
- Two-client automated test verified that a waiting player stays inactive, cannot move or fire, and can join without resetting the current run or boss HP. Awaiting browser playtest.
