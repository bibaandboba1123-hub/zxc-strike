// Browser-side placeholders only. Never commit private server secrets here.
export const BACKEND_CONFIG = Object.freeze({
  playfab: {
    enabled: false,
    titleId: 'YOUR_PLAYFAB_TITLE_ID'
  },
  photon: {
    enabled: false,
    appId: 'YOUR_PHOTON_APP_ID',
    region: 'eu',
    sdk: 'Photon Realtime JavaScript SDK',
    note: 'PUN 2 is Unity-only and cannot be loaded directly by this browser Three.js build.'
  }
});

export function getBackendStatus() {
  return {
    playfab: BACKEND_CONFIG.playfab.enabled && BACKEND_CONFIG.playfab.titleId !== 'YOUR_PLAYFAB_TITLE_ID',
    photon: BACKEND_CONFIG.photon.enabled && BACKEND_CONFIG.photon.appId !== 'YOUR_PHOTON_APP_ID',
    multiplayerReady: false
  };
}
