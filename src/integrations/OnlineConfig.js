// Онлайн-режим подключается отдельно. Не вставляйте сюда секретные ключи аккаунтов.
export const ONLINE_CONFIG = {
  enabled: false,
  photon: { appId: '', region: 'eu' },
  playFab: { titleId: '' }
};
export function validateOnlineConfig(config=ONLINE_CONFIG){
  if(!config.enabled) return {ready:false,reason:'Online mode is disabled'};
  if(!config.photon.appId || !config.playFab.titleId) return {ready:false,reason:'Photon App ID and PlayFab Title ID are required'};
  return {ready:true};
}
