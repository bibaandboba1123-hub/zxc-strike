import { Game } from './game/Game.js';
const canvas=document.getElementById('game'),menu=document.getElementById('menu'),hud=document.getElementById('hud');
const game=new Game(canvas),settingsPanel=document.getElementById('settingsPanel');
const settingEls={sens:document.getElementById('sensSetting'),fov:document.getElementById('fovSetting'),minimap:document.getElementById('minimapSetting'),quality:document.getElementById('qualitySetting')};
const defaults={sens:1,fov:75,minimap:true,quality:1};let saved={...defaults};
try{saved={...defaults,...JSON.parse(localStorage.getItem('zxcStrikeSettings')||'{}')};}catch{}
function applySettings(){
 game.controls.sensitivity=Number(saved.sens)||1;game.baseFov=Number(saved.fov)||75;game.camera.fov=game.baseFov;game.camera.updateProjectionMatrix();
 const map=document.getElementById('minimap');if(map)map.style.display=saved.minimap?'':'none';
 game.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,Number(saved.quality)||1));game.resize();
 settingEls.sens.value=saved.sens;settingEls.fov.value=saved.fov;settingEls.minimap.checked=!!saved.minimap;settingEls.quality.value=String(saved.quality);
 document.getElementById('sensValue').textContent=Number(saved.sens).toFixed(2)+'×';document.getElementById('fovValue').textContent=saved.fov+'°';
 try{localStorage.setItem('zxcStrikeSettings',JSON.stringify(saved));}catch{}
}
function openSettings(){settingsPanel.classList.remove('hidden');}function closeSettings(){settingsPanel.classList.add('hidden');}
document.getElementById('settingsBtn').addEventListener('click',openSettings);document.getElementById('closeSettings').addEventListener('click',closeSettings);
settingsPanel.addEventListener('click',e=>{if(e.target===settingsPanel)closeSettings();});
settingEls.sens.addEventListener('input',e=>{saved.sens=Number(e.target.value);applySettings();});settingEls.fov.addEventListener('input',e=>{saved.fov=Number(e.target.value);applySettings();});
settingEls.minimap.addEventListener('change',e=>{saved.minimap=e.target.checked;applySettings();});settingEls.quality.addEventListener('change',e=>{saved.quality=Number(e.target.value);applySettings();});
document.getElementById('resetSettings').addEventListener('click',()=>{saved={...defaults};applySettings();});applySettings();
const loadout={weapon:document.getElementById('loadoutWeapon'),skin:document.getElementById('weaponSkin'),hand:document.getElementById('handSide'),glove:document.getElementById('gloveColor')};
function applyLoadout(){game.weaponSkin=loadout.skin.value;game.handSide=loadout.hand.value;game.gloveColor=loadout.glove.value;game.switchWeapon(Number(loadout.weapon.value));const names=['GLOCK-18','AK-47','AWM','M4A1-S'];const preview=document.getElementById('previewWeaponName');if(preview)preview.textContent=names[Number(loadout.weapon.value)]||'AK-47';const rifle=document.querySelector('.preview-rifle');if(rifle)rifle.style.setProperty('--preview-skin',loadout.skin.value);const gun=document.querySelector('.preview-rifle');if(gun)gun.style.background=loadout.skin.value;}
[loadout.skin,loadout.hand,loadout.glove,loadout.weapon].forEach(el=>el.addEventListener('change',applyLoadout));applyLoadout();
function start(){closeSettings();applyLoadout();game.mode=document.getElementById('modeSelect').value;game.playerTeam=document.getElementById('teamSelect').value;game.loadMap(document.getElementById('mapSelect').value);menu.classList.add('hidden');hud.classList.remove('hidden');game.start();}

const modeSelect=document.getElementById('modeSelect');
const modeBrief={
 '1v1':{code:'MODE / DUEL',name:'1v1 · DUEL',text:'Короткий матч один на один. Минимальный состав и отдельная настройка дуэли.',meta:'FORMAT',value:'1 PLAYER + 1 BOT'},
 deathmatch:{code:'MODE / FREE PLAY',name:'DEATHMATCH',text:'Свободный матч без раундовой структуры. Выбор карты и стороны остаётся общим.',meta:'FORMAT',value:'FREE MATCH'},
 bomb:{code:'MODE / ROUND OBJECTIVE',name:'BOMB / DEFUSE',text:'Отдельный раундовый режим с командами, таймером раунда и площадками A/B. Его параметры не должны наследоваться от Deathmatch или 1v1.',meta:'OBJECTIVES',value:'ROUND · SITES A / B'}
};
function updateModeBrief(){
 const cfg=modeBrief[modeSelect.value]||modeBrief.deathmatch;
 document.getElementById('modeBriefCode').textContent=cfg.code;
 document.getElementById('modeBriefName').textContent=cfg.name;
 document.getElementById('modeBriefText').textContent=cfg.text;
 document.getElementById('modeBriefMeta').innerHTML='<span>'+cfg.meta+'</span><b>'+cfg.value+'</b>';
 document.getElementById('playBtn').querySelector('span').textContent=modeSelect.value==='bomb'?'START ROUND':'DEPLOY';
}
modeSelect.addEventListener('change',updateModeBrief);
updateModeBrief();

document.getElementById('playBtn').addEventListener('click',start);
// Main menu navigation: independent pages, no accidental match start.
const navButtons=[...document.querySelectorAll('[data-menu-tab]')],menuPages=[...document.querySelectorAll('[data-menu-page]')];
function showMenuPage(name){navButtons.forEach(b=>b.classList.toggle('active',b.dataset.menuTab===name));menuPages.forEach(p=>p.classList.toggle('active',p.dataset.menuPage===name));}
navButtons.forEach(b=>b.addEventListener('click',()=>{if(b.dataset.menuTab==='settings'){showMenuPage('settings');return;}showMenuPage(b.dataset.menuTab);}));

game.controls.onUnlock=()=>{if(game.shopOpen||!game.running)return;game.running=false;game.paused=true;document.getElementById('pausePanel').classList.remove('hidden');};game.loop();
