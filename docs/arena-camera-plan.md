# OneBoss arena and camera

This plan updates the arena size and camera assumptions in oneboss-code-plan.md. Review one block at a time. Blocks 01–07 cover the lobby and fight lifecycle. Block 08 introduced the approved hero art and movement animations.

## Block 08A — Expand the arena

Use the approved sealed arena at its native 896 × 448 pixels. Keep the 400 × 225 game view and 32 × 32 hero frames. The room will be 2.24 times as wide and almost twice as tall as the view.

- Draw the room at world position (0, 0). Define the floor boundaries from the art, with clearance for the players' feet and the side pillars.
- Update spawn points, projectile limits, the boss hitbox and the slam origin in world coordinates. Center the boss at x = 448. Keep the prototype fight playable from the starting positions.
- Update the two-player shot test to aim at the new boss position. Start with a fixed view of the spawn area for this review.

Verify that a shot can cross the old 400-pixel boundary, hit the boss and reduce HP on both clients. Check that the new floor limits keep the heroes inside the walls.

## Block 08B — Follow the local player

- Set the Phaser camera bounds to the full room. Follow the local player's sprite once the server identifies it. Keep the camera inside the walls and round its position to whole pixels.
- Pin the HP, ping, countdown and result displays to the screen. Keep characters, projectiles, the boss and ground warnings in world coordinates.
- Check the existing cursor-to-world conversion after scrolling. Keep camera movement local to each player.

Verify that two players can walk to opposite sides of the room and see different views of the same fight. At each corner, check that the camera stops at the wall, the HUD stays fixed and a shot travels toward the cursor.

## Block 08C — Make dodging readable

- Show the direction of the boss when it is outside the view. Warn players about incoming attacks that start offscreen and can reach them.
- Use the current slam and pellet fan to test how far players must move. Adjust reach, spread and warning time so standing still is risky and a player can reach safety on foot.
- Check the fight near the wall, in the center and at the far end. Keep the warning and damage area aligned on both clients.

Verify that players can dodge a threatened lane even when the fist is offscreen. Check that the party can find the boss again after spreading out.

## Remaining blocks

Resume Block 09 with cursor-facing weapons. Keep Blocks 10–26 in their existing order. Reuse the arena bounds for dashes, melee reach and healing zones. Test the later boss attacks and combinations from multiple camera positions.