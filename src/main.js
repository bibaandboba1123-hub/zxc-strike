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
const loadout={weapon:document.getElementById('loadoutWeapon'),skin:document.getElementById('weaponSkin'),hand:document.getElementById('handSide'),glove:document.getElementById('gloveColor'),blueAgent:document.getElementById('blueAgent'),redAgent:document.getElementById('redAgent')};
const profileDefaults={weapon:'1',skin:'#303b49',hand:'right',glove:'#252d36',blueAgent:'sentinel',redAgent:'raider',credits:500,ownedSkins:[],caseCounts:{urban:0,frontier:0},lastDaily:''};
let profile={...profileDefaults};
try{profile={...profileDefaults,...JSON.parse(localStorage.getItem('zxcStrikeProfile')||'{}')};}catch{}
const skinColors={'Crimson Grid':'#a83248','Concrete Fade':'#8b9298','Night Block':'#343b58','Mossline':'#55734c','Dust Circuit':'#b28c60','Arctic Field':'#8bb9c8'};
for(const skin of (profile.ownedSkins||[])){if(skin?.name&&skinColors[skin.name]&&!Array.from(loadout.skin.options).some(o=>o.value===skinColors[skin.name]))loadout.skin.add(new Option(skin.name,skinColors[skin.name]));}
function saveProfile(){try{localStorage.setItem('zxcStrikeProfile',JSON.stringify(profile));}catch{}}
for(const [key,el] of Object.entries(loadout)){if(el)el.value=profile[key]??profileDefaults[key];}
const creditsValue=document.getElementById('creditsValue');
function renderCredits(){if(creditsValue)creditsValue.textContent=String(profile.credits);document.querySelectorAll('.case-open').forEach(btn=>{const cost=btn.dataset.case==='urban'?150:200;btn.disabled=profile.credits<cost;});const daily=document.getElementById('dailyClaim');if(daily){const today=new Date().toISOString().slice(0,10);daily.disabled=profile.lastDaily===today;daily.textContent=daily.disabled?'ЕЖЕДНЕВНАЯ НАГРАДА ПОЛУЧЕНА':'ЗАБРАТЬ ЕЖЕДНЕВНЫЕ 100 CR';}}
function applyLoadout(){profile.weapon=loadout.weapon.value;profile.skin=loadout.skin.value;profile.hand=loadout.hand.value;profile.glove=loadout.glove.value;profile.blueAgent=loadout.blueAgent.value;profile.redAgent=loadout.redAgent.value;saveProfile();game.weaponSkin=loadout.skin.value;game.handSide=loadout.hand.value;game.gloveColor=loadout.glove.value;game.agentByTeam={blue:profile.blueAgent,red:profile.redAgent};game.switchWeapon(Number(loadout.weapon.value));const names=['GLOCK-18','AK-47','AWM','M4A1-S'];const preview=document.getElementById('previewWeaponName');if(preview)preview.textContent=names[Number(loadout.weapon.value)]||'AK-47';const rifle=document.querySelector('.preview-rifle');if(rifle)rifle.style.setProperty('--preview-skin',loadout.skin.value);if(rifle)rifle.style.background=loadout.skin.value;}


Object.values(loadout).forEach(el=>el.addEventListener('change',applyLoadout));applyLoadout();renderCredits();
const caseRewards={urban:[{name:'Crimson Grid',color:'#a83248'},{name:'Concrete Fade',color:'#8b9298'},{name:'Night Block',color:'#343b58'}],frontier:[{name:'Mossline',color:'#55734c'},{name:'Dust Circuit',color:'#b28c60'},{name:'Arctic Field',color:'#8bb9c8'}]};
document.getElementById('dailyClaim').addEventListener('click',()=>{const today=new Date().toISOString().slice(0,10);if(profile.lastDaily===today)return;profile.lastDaily=today;profile.credits+=100;saveProfile();renderCredits();document.getElementById('caseResult').textContent='Ежедневная награда: +100 CR.';});
document.querySelectorAll('.case-open').forEach(btn=>btn.addEventListener('click',()=>{const type=btn.dataset.case,cost=type==='urban'?150:200;if(profile.credits<cost)return;profile.credits-=cost;const list=caseRewards[type],idx=(profile.caseCounts[type]||0)%list.length,reward=list[idx];profile.caseCounts[type]=(profile.caseCounts[type]||0)+1;profile.ownedSkins.push({name:reward.name,case:type});if(!Array.from(loadout.skin.options).some(o=>o.value===reward.color))loadout.skin.add(new Option(reward.name,reward.color));loadout.skin.value=reward.color;applyLoadout();profile.ownedSkins[profile.ownedSkins.length-1].color=reward.color;saveProfile();renderCredits();document.getElementById('caseResult').textContent='Получено: '+reward.name+'. Скин добавлен в Loadout и выбран.';}));
function start(){closeSettings();applyLoadout();game.mode=modeSelect.value;game.playerTeam=document.getElementById('teamSelect').value;game.agentByTeam={blue:profile.blueAgent,red:profile.redAgent};updateMapOptions();const selectedMap=mapSelect.value;game.loadMap(selectedMap);menu.classList.add('hidden');hud.classList.remove('hidden');game.start();}

const modeSelect=document.getElementById('modeSelect');
const modeBrief={
 '1v1':{code:'MODE / DUEL',name:'1v1 · DUEL',text:'Короткий матч один на один. Минимальный состав и отдельная настройка дуэли.',meta:'FORMAT',value:'1 PLAYER + 1 BOT'},
 deathmatch:{code:'MODE / FREE PLAY',name:'DEATHMATCH',text:'Свободный матч без раундовой структуры. Выбор карты и стороны остаётся общим.',meta:'FORMAT',value:'FREE MATCH'},
 allies:{code:'MODE / TEAM PLAY',name:'ALLIES · 2v2',text:'Отдельная командная зона: половина большой карты ZB, две стороны и состав 2 на 2.',meta:'FORMAT',value:'2 PLAYERS VS 2 PLAYERS'},
 npc_arena:{code:'MODE / NPC ARENA',name:'NPC CONTROL ARENA',text:'Два NPC соревнуются за контрольную точку. Маршруты, обход препятствий и очки за удержание зоны.',meta:'FORMAT',value:'2 NPC · CONTROL POINT'},
 bomb:{code:'MODE / ROUND OBJECTIVE',name:'BOMB / DEFUSE',text:'Отдельный раундовый режим с командами, таймером раунда и площадками A/B. Его параметры не должны наследоваться от Deathmatch или 1v1.',meta:'OBJECTIVES',value:'ROUND · SITES A / B'}
};
const mapSelect=document.getElementById('mapSelect');
const dmMaps=['quarry','metro','refinery','docks','district'];
const bdMaps=['sandline','dust','warehouse','overpass','night'];
function updateMapOptions(){
 const mode=modeSelect.value;
 const allowed=mode==='deathmatch'?dmMaps:mode==='bomb'?bdMaps:mode==='allies'?['zb_half']:[...dmMaps,...bdMaps];
 for(const option of mapSelect.options){option.hidden=!allowed.includes(option.value);option.disabled=!allowed.includes(option.value);}
 if(!allowed.includes(mapSelect.value))mapSelect.value=allowed[0];
}
function updateModeBrief(){
 const cfg=modeBrief[modeSelect.value]||modeBrief.deathmatch;
 document.getElementById('modeBriefCode').textContent=cfg.code;
 document.getElementById('modeBriefName').textContent=cfg.name;
 document.getElementById('modeBriefText').textContent=cfg.text;
 document.getElementById('modeBriefMeta').innerHTML='<span>'+cfg.meta+'</span><b>'+cfg.value+'</b>';
 document.getElementById('playBtn').querySelector('span').textContent=modeSelect.value==='bomb'?'START ROUND':'DEPLOY';
 updateMapOptions();
}
modeSelect.addEventListener('change',updateModeBrief);
mapSelect.addEventListener('change',()=>{if(!mapSelect.value)updateMapOptions();});
updateModeBrief();

document.getElementById('playBtn').addEventListener('click',start);
// Main menu navigation: independent pages, no accidental match start.
const navButtons=[...document.querySelectorAll('[data-menu-tab]')],menuPages=[...document.querySelectorAll('[data-menu-page]')];
function showMenuPage(name){navButtons.forEach(b=>b.classList.toggle('active',b.dataset.menuTab===name));menuPages.forEach(p=>p.classList.toggle('active',p.dataset.menuPage===name));}
navButtons.forEach(b=>b.addEventListener('click',()=>{if(b.dataset.menuTab==='settings'){showMenuPage('settings');return;}showMenuPage(b.dataset.menuTab);}));

game.controls.onUnlock=()=>{if(game.shopOpen||game.isSpectating||!game.running)return;game.running=false;game.paused=true;document.getElementById('pausePanel').classList.remove('hidden');};game.loop();
