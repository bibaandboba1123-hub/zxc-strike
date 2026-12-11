# ZXC STRIKE

Browser FPS prototype built with Three.js. Run locally:

```bash
npm run dev
```

Open `http://localhost:5173`.

## Included
- First-person movement, mouse look, jumping and sprint/walk.
- Hitscan weapons: Glock-18, AK-47, AWP; ammo, reserve ammo and reload.
- Five maps: Sandline, Dust II, Warehouse, Overpass, Nightfall.
- Local AI opponents, health, hit feedback, kills/deaths and respawns.
- Deathmatch and a simple bomb-plant/defuse practice mode.
- Round timer, score, XP and 18-rank progression.
- Menu map/mode selection. During a match: `M` cycles maps, `B` toggles modes.

## Controls
WASD move · Mouse look · Left mouse fire · Right mouse aim/zoom · Space jump · Shift walk · R reload · 1/2/3 weapon · E bomb action · Esc menu.

## Online
`src/integrations/OnlineAdapter.js` is only an integration boundary. Photon and PlayFab are **not connected** and the current build is offline single-player. To enable online play, add the appropriate official SDKs, configure Photon App ID and PlayFab Title ID, then implement room synchronization, authoritative damage, matchmaking, account login and persistence. Never publish server secrets in browser code.

## Notes
- The bots are local practice AI, not network players.
- The bomb mode is a prototype objective loop, not a competitive CS ruleset.
- Rank XP is stored in memory and resets on page refresh.

## AI and gameplay fixes
- Friendly bots now navigate toward visible opponents instead of remaining stationary.
- Enemy bots select targets, check line of sight against map collision boxes, and fire on a cooldown.
- Player and bot spawn positions are selected from team-side spawn points and checked against map geometry.
- First-person Glock, AK-style rifle, and sniper rifle have separate stylized silhouettes.

Note: the weapon shapes are original low-poly game models, not exact reproductions of the TikTok reference. Supply a screenshot of the weapon in the video for a closer visual match.


## Combat update
- Glock-18 and AWP now fire once per click; AK-47 remains fully automatic.
- Right mouse button smoothly changes the field of view; AWP uses a stronger zoom.
- Weapon recoil affects camera aim and first-person weapon kick, then recovers smoothly.
- Enemy bots prioritize the human player and continue advancing until they can engage.
- Friendly bots pursue opposing bots and strafe at close range.
- Spawn selection searches nearby clear positions instead of immediately falling back to a blocked point.
- HP is moved into a more readable lower-left panel.
