# ZXC STRIKE 0.4.0 backend integration notes

## Current project type
ZXC STRIKE is a browser game built with Three.js and JavaScript modules.

## PlayFab
The project now has a configuration placeholder at `src/services/BackendConfig.js`.
A real integration still needs:
- a PlayFab Title ID;
- a browser-compatible PlayFab client SDK;
- server-side validation for credits, inventory, purchases and unlocks;
- a secure CloudScript or backend endpoint for any economy mutation.

Do not put developer secrets, secret keys, or server credentials in browser code. The current local credits and cosmetic inventory are stored in the browser and are not secure or shared between devices.

## Photon
Photon PUN 2 is a Unity C# SDK. It cannot be dropped into this browser Three.js project as a JavaScript library.
For this build, use Photon Realtime's JavaScript SDK (or move the client to Unity if PUN 2 is a strict requirement). Before real multiplayer, implement room creation/joining, player identity, movement-state synchronization, reconnect handling, and server-authoritative profile data.

## Current status
No real PlayFab or Photon connection is active in 0.4.0. The config file is a safe placeholder, not a fake connection. Never paste private keys into public GitHub files.
