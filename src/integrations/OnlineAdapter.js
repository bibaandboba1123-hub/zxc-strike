// Safe integration boundary for Photon PUN/Web SDK + PlayFab.
// This project remains fully playable offline until real SDKs and backend configuration are added.
import { ONLINE_CONFIG, validateOnlineConfig } from './OnlineConfig.js';
export class OnlineAdapter {
  constructor(){this.connected=false;this.client=null;this.playerId=null;}
  async connect(){
    const check=validateOnlineConfig();
    if(!check.ready) throw new Error(check.reason);
    throw new Error('Photon/PlayFab SDKs are not bundled. Add the official browser SDKs and implement transport here.');
  }
  async login(){throw new Error('PlayFab login is not configured.');}
  async joinRoom(){throw new Error('Photon room joining is not configured.');}
  disconnect(){this.connected=false;this.client=null;}
}
export { ONLINE_CONFIG };
