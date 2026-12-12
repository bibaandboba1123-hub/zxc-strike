
import * as THREE from 'three';
import { Physics } from './Physics.js';
import { Player } from './Player.js';
import { buildMap, MAPS } from './Maps.js';
import { InputManager } from '../controls/InputManager.js';
import { DesktopControls } from '../controls/DesktopControls.js';

const WEAPONS=[
 {name:'Glock-18',damage:24,rate:.22,mag:20,reserve:80,reload:1.5,spread:.018,auto:false},
 {name:'AK-47',damage:34,rate:.105,mag:30,reserve:90,reload:2.0,spread:.012,auto:true},
 {name:'AWP',damage:100,rate:1.25,mag:5,reserve:25,reload:2.5,spread:.002,auto:false},
 {name:'M4A1-S',damage:31,rate:.095,mag:20,reserve:80,reload:1.9,spread:.01,auto:true}
];
const RANKS=['Silver I','Silver II','Silver III','Silver IV','Silver Elite','Silver Elite Master','Gold Nova I','Gold Nova II','Gold Nova III','Gold Nova Master','Master Guardian I','Master Guardian II','Master Guardian Elite','Distinguished Master Guardian','Legendary Eagle','Legendary Eagle Master','Supreme Master First Class','The Global Elite'];
export class Game {
 constructor(canvas){
  this.canvas=canvas;this.running=false;this.renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
  this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  this.scene=new THREE.Scene();this.baseFov=75;this.camera=new THREE.PerspectiveCamera(this.baseFov,1,.05,200);this.camera.rotation.order='YXZ';this.scene.add(this.camera);
  this.physics=new Physics();this.player=new Player();this.input=new InputManager();this.controls=new DesktopControls(canvas,this.input);
  this.clock=new THREE.Clock();this.mapId='sandline';this.map=buildMap(this.mapId,this.scene,this.physics,{shadows:1024});this.player.spawn(this._safeSpawn(this.map.spawns[0]));
  this.botGroup=new THREE.Group();this.scene.add(this.botGroup);this.bots=[];this.siteGroup=new THREE.Group();this.scene.add(this.siteGroup);this._buildSites();this.score=[0,0];this.kills=0;this.deaths=0;this.xp=0;this.rank=0;
  this.round=1;this.roundTime=100;this.buyTime=10;this.phase='buy';this.mode='deathmatch';this.roundEndTimer=0;this.isSpectating=false;this.spectatorIndex=0;this.remotePlayers=[];this.siteGroup.visible=false;this.playerTeam='blue';this.agentByTeam={blue:'sentinel',red:'raider'};this.bombPlanted=false;this.bombPlantTeam=null;this.bombPosition=null;this.bombTimer=0;this.fireCooldown=0;this.reloading=0;this.weaponIndex=1;this.weaponSkin='#303b49';this.gloveColor='#252d36';this.handSide='right';this.suppressorOn=true;this.recoilPitch=0;this.recoilYaw=0;this.weaponKick=0;this.targetFov=75;
  this.ammo=WEAPONS.map(w=>({mag:w.mag,reserve:w.reserve}));this.message='';this.messageTime=0;this._buildUI();this._bind();this._createViewWeapon();this.spawnBots(this.mode==='1v1'?1:(this.mode==='bomb'?3:5));this.resize();window.addEventListener('resize',()=>this.resize());
 }
 _buildUI(){
  const el=(id,html)=>{let n=document.getElementById(id);if(!n){n=document.createElement('div');n.id=id;document.body.append(n);}n.innerHTML=html;return n;};
  el('extraHud',`<div id="topHud"><span id="scoreInfo">0 CT : T 0</span><span id="timer">1:40</span></div><div id="spectatorPanel" class="hidden"><div class="spectator-heading">SPECTATING</div><div id="spectatorTarget">WAITING FOR NEXT ROUND</div><div class="spectator-controls"><button id="spectatorPrev" type="button">‹ PREV</button><button id="spectatorNext" type="button">NEXT ›</button></div><div class="spectator-foot">[ / ] SWITCH PLAYER</div></div><div id="weaponHud"><span id="weaponName">AK-47</span><br><b id="ammo">30 / 90</b></div><div id="centerMsg"></div><div id="bottomHud"><span id="armor">ARMOR 0</span><span id="rankInfo">SILVER I · 0 XP</span><span id="kills">K 0 / D 0</span></div><div id="bombHint">E — PLANT / DEFUSE</div>`);
  el('shopPanel',`<section class="shop-card"><div class="eyebrow">BUY MENU · B</div><h2>МАГАЗИН ОРУЖИЯ</h2><div class="shop-grid"><button data-buy="0">GLOCK-18 <small>БЕСПЛАТНО</small></button><button data-buy="1">AK-47 <small>$2700</small></button><button data-buy="2">AWM <small>$4750</small></button><button data-buy="3">M4A1-S <small>$3100</small></button></div><p>Выбор доступен в начале раунда. Нажмите B или Esc, чтобы закрыть.</p></section>`);
  el('pausePanel',`<section class="pause-card"><div class="eyebrow">MATCH PAUSED</div><h2>ПАУЗА</h2><button id="resumeBtn">ПРОДОЛЖИТЬ</button><button id="leaveBtn" class="secondary-btn">В ГЛАВНОЕ МЕНЮ</button></section>`);
  document.getElementById('extraHud').classList.add('hidden');document.getElementById('shopPanel').classList.add('hidden');document.getElementById('pausePanel').classList.add('hidden');
  document.querySelectorAll('[data-buy]').forEach(btn=>btn.addEventListener('click',()=>{const i=Number(btn.dataset.buy);this.switchWeapon(i);this.closeShop();}));
  document.getElementById('resumeBtn').addEventListener('click',()=>this.resume());
  document.getElementById('spectatorPrev').addEventListener('click',()=>this.setSpectatorTarget(-1));
  document.getElementById('spectatorNext').addEventListener('click',()=>this.setSpectatorTarget(1));
  document.getElementById('leaveBtn').addEventListener('click',()=>{this.paused=false;document.getElementById('pausePanel').classList.add('hidden');document.getElementById('hud').classList.add('hidden');document.getElementById('extraHud')?.classList.add('hidden');document.getElementById('menu').classList.remove('hidden');});
  this.hpEl=document.getElementById('hpVal');
 }
 _bind(){
  this.controls.onUnlock=()=>{if(this.shopOpen||this.isSpectating)return;if(this.running){this.running=false;this.paused=true;document.getElementById('pausePanel').classList.remove('hidden');}};
  document.addEventListener('mousedown',e=>{
   if(!this.running)return;
   if(this.isSpectating)return;
   if(e.button===0){this.input.fire=true;this.input.firePressed=true;}
   if(e.button===2){e.preventDefault();if(this.weaponIndex===3){this.suppressorOn=!this.suppressorOn;this._createViewWeapon();this.notify(this.suppressorOn?'SUPPRESSOR ATTACHED':'SUPPRESSOR REMOVED');}else this.input.aim=true;}
  });
  document.addEventListener('mouseup',e=>{
   if(e.button===0)this.input.fire=false;
   if(e.button===2)this.input.aim=false;
  });
  this.canvas.addEventListener('contextmenu',e=>e.preventDefault());
  document.addEventListener('keydown',e=>{
   if(!this.running)return;
   if(this.isSpectating){if(e.code==='BracketLeft')this.setSpectatorTarget(-1);if(e.code==='BracketRight')this.setSpectatorTarget(1);return;}
   if(e.code==='KeyR')this.reload();
   if(e.code==='Digit1')this.switchWeapon(0);if(e.code==='Digit2')this.switchWeapon(1);if(e.code==='Digit3')this.switchWeapon(2);if(e.code==='Digit4')this.switchWeapon(3);
   if(e.code==='KeyE')this.objectiveAction();
   if(e.code==='KeyM'){this.playerTeam=this.playerTeam==='blue'?'red':'blue';this.player.spawn(this._playerSpawn());this.notify('TEAM: '+this.playerTeam.toUpperCase());this.spawnBots(this.mode==='1v1'?1:(this.mode==='bomb'?3:5));}
   if(e.code==='KeyB')this.toggleShop();
  });
 }
 _resetAmmo(){this.ammo=WEAPONS.map(w=>({mag:w.mag,reserve:w.reserve}));this.reloading=0;this.fireCooldown=0;this.input.fire=false;this.input.firePressed=false;}
 start(){this._resetAmmo();this.score=[0,0];this.kills=0;this.deaths=0;this.xp=0;this.rank=0;this.round=1;this.roundTime=100;this.buyTime=10;this.roundEndTimer=0;this.isSpectating=false;if(this.viewWeapon)this.viewWeapon.visible=true;document.getElementById('spectatorPanel')?.classList.add('hidden');document.getElementById('extraHud')?.classList.remove('hidden');this.running=true;this.phase=this.mode==='bomb'?'buy':'live';this.paused=false;document.getElementById('pausePanel')?.classList.add('hidden');document.getElementById('shopPanel')?.classList.add('hidden');this.input.aim=false;this.input.fire=false;this.input.firePressed=false;this.player.health=100;this.player.spawn(this._playerSpawn());this.spawnBots(this.mode==='1v1'?1:(this.mode==='bomb'?3:5));this._hud();this.controls.lock();}
 resume(){this.paused=false;document.getElementById('pausePanel').classList.add('hidden');this.running=true;this.controls.lock();}
 toggleShop(){if(this.mode==='bomb'&&this.phase!=='buy'){this.notify('SHOP CLOSED DURING LIVE ROUND');return;}if(this.shopOpen){this.closeShop();return;}this.shopOpen=true;this.running=false;document.getElementById('shopPanel').classList.remove('hidden');if(document.pointerLockElement)document.exitPointerLock();}
 closeShop(){document.getElementById('shopPanel')?.classList.add('hidden');if(this.shopOpen){this.shopOpen=false;this.running=true;this.controls.lock();}}
 _playerSpawn(){return this._safeSpawn(this.map.spawns[this.playerTeam==='blue'?0:1]||this.map.spawns[0]);}
 _safeSpawn(base){
  const candidates=[[0,0],[0,3],[3,0],[-3,0],[0,-3],[4,4],[-4,4],[4,-4],[-4,-4],[0,6],[6,0],[-6,0],[0,-6]];
  for(const [dx,dz] of candidates){const x=base.x+dx,z=base.z+dz;if(Math.abs(x)<59&&Math.abs(z)<59&&!this.physics.collidesAt(x,0,z,.42,1.8))return {...base,x,z};}
  // Grid fallback: never knowingly return a point inside a wall or crate.
  for(let radius=2;radius<=18;radius+=2){
   for(let a=0;a<Math.PI*2;a+=Math.PI/8){
    const x=base.x+Math.cos(a)*radius,z=base.z+Math.sin(a)*radius;
    if(Math.abs(x)<61&&Math.abs(z)<61&&!this.physics.collidesAt(x,0,z,.42,1.8))return {...base,x,z};
   }
  }
  return {...base,x:base.x,z:base.z};
}
 resize(){const w=innerWidth,h=innerHeight;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
 spawnBots(count){
  if(this.mode==='npc_arena')count=2;else if(this.mode==='1v1')count=1;else if(this.mode==='bomb'||this.mode==='allies')count=3;
  this.bots.forEach(b=>{this.botGroup.remove(b.mesh);b.mesh.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});});this.bots=[];
  const ally=this.playerTeam,enemy=ally==='blue'?'red':'blue';
  for(let i=0;i<count;i++){
   const team=this.mode==='npc_arena'?(i===0?'blue':'red'):this.mode==='1v1'?enemy:((this.mode==='bomb'||this.mode==='allies')?(i===0?ally:enemy):(i<2?ally:enemy));
   const color=team==='blue'?0x2878d0:0xc83e4b;
   const mesh=this._createAvatar(team,color,i%3,this.agentByTeam?.[team]);this.botGroup.add(mesh);
   const base=this.map.spawns[team==='blue'?0:1]||this.map.spawns[0];
   const offsets=team===ally?[[3,2],[-3,2],[5,-2],[-5,-2]]:[[0,0],[3,3],[-3,3],[5,-3],[-5,-3]];
   const [ox,oz]=offsets[i%offsets.length];
   let pos=this._safeSpawn({...base,x:base.x+ox,z:base.z+oz});
   mesh.position.set(pos.x,0,pos.z);
   this.bots.push({mesh,hp:100,alive:true,team,think:Math.random(),shoot:.5+Math.random(),speed:team===ally?3.1:2.8,body:{pos:{x:pos.x,y:0,z:pos.z},radius:.38,height:1.8},stuck:0,route:this._createBotRoute(team,i),routeIndex:i%4,path:[],pathTimer:0,arenaScoreTimer:0});
  }
 }
 _botSegmentClear(from,to){
  const dx=to.x-from.x,dz=to.z-from.z,dist=Math.hypot(dx,dz),samples=Math.max(1,Math.ceil(dist/.35));
  for(let i=1;i<=samples;i++){const t=i/samples;if(this.physics.collidesAt(from.x+dx*t,0,from.z+dz*t,.4,1.8))return false;}
  return true;
 }
 _nearestBotPoint(target,maxRadius=18){
  if(!this.physics.collidesAt(target.x,0,target.z,.4,1.8))return {x:target.x,z:target.z};
  for(let radius=1;radius<=maxRadius;radius+=1){
   for(let i=0;i<24;i++){
    const angle=i*Math.PI/12,x=target.x+Math.cos(angle)*radius,z=target.z+Math.sin(angle)*radius;
    if(Math.abs(x)>60||Math.abs(z)>60)continue;
    if(!this.physics.collidesAt(x,0,z,.4,1.8))return {x,z};
   }
  }
  return null;
 }
 _moveBotToward(bot,target,dt){
  const from=bot.body.pos,dx=target.x-from.x,dz=target.z-from.z,d=Math.hypot(dx,dz);
  if(d<.12)return false;
  const step=Math.min(bot.speed*dt,d),base=Math.atan2(dz,dx);
  const angles=[0,.35,-.35,.7,-.7,1.05,-1.05,1.57,-1.57,2.1,-2.1,Math.PI];
  let best=null,bestScore=Infinity;
  for(const offset of angles){
   const angle=base+offset,nx=from.x+Math.cos(angle)*step,nz=from.z+Math.sin(angle)*step;
   if(!this._botSegmentClear(from,{x:nx,z:nz}))continue;
   let crowdPenalty=0;
   for(const other of this.bots){
    if(other===bot||!other.alive)continue;
    const separation=Math.hypot(nx-other.body.pos.x,nz-other.body.pos.z);
    if(separation<1.25)crowdPenalty+=(1.25-separation)*2.2;
   }
   const remaining=Math.hypot(target.x-nx,target.z-nz);
   const score=remaining+Math.abs(offset)*.42+crowdPenalty;
   if(score<bestScore){bestScore=score;best={x:nx,z:nz};}
  }
  if(!best){bot.stuck=(bot.stuck||0)+dt;return false;}
  from.x=best.x;from.z=best.z;bot.mesh.position.set(best.x,0,best.z);
  return true;
 }
 _findBotPath(start,target){
  const step=2,key=(x,z)=>`${Math.round(x/step)},${Math.round(z/step)}`;
  const point=k=>{const [x,z]=k.split(',').map(Number);return {x:x*step,z:z*step};};
  const nearest=(origin)=>{
   const direct={x:Math.round(origin.x/step)*step,z:Math.round(origin.z/step)*step};
   if(Math.abs(direct.x)<=60&&Math.abs(direct.z)<=60&&!this.physics.collidesAt(direct.x,0,direct.z,.4,1.8))return direct;
   for(let radius=1;radius<=16;radius++){
    for(let i=0;i<24;i++){
     const angle=i*Math.PI/12,x=Math.round((origin.x+Math.cos(angle)*radius)/step)*step,z=Math.round((origin.z+Math.sin(angle)*radius)/step)*step;
     if(Math.abs(x)<=60&&Math.abs(z)<=60&&!this.physics.collidesAt(x,0,z,.4,1.8))return {x,z};
    }
   }
   return null;
  };
  const a=nearest(start),goal=nearest(target);if(!a||!goal)return [];
  const sk=key(a.x,a.z),gk=key(goal.x,goal.z);
  if(sk===gk)return [];
  const open=[sk],came=new Map(),cost=new Map([[sk,0]]),closed=new Set();
  const dirs=[[step,0],[-step,0],[0,step],[0,-step],[step,step],[step,-step],[-step,step],[-step,-step]];
  let found=false,iterations=0;
  while(open.length&&iterations++<2600){
   open.sort((u,v)=>{const pu=point(u),pv=point(v);return cost.get(u)+Math.hypot(goal.x-pu.x,goal.z-pu.z)-(cost.get(v)+Math.hypot(goal.x-pv.x,goal.z-pv.z));});
   const cur=open.shift();if(cur===gk){found=true;break;}if(closed.has(cur))continue;closed.add(cur);
   const cp=point(cur);
   for(const [dx,dz] of dirs){
    const nx=cp.x+dx,nz=cp.z+dz,nk=key(nx,nz);
    if(Math.abs(nx)>60||Math.abs(nz)>60||closed.has(nk)||this.physics.collidesAt(nx,0,nz,.4,1.8))continue;
    if(dx!==0&&dz!==0&&(this.physics.collidesAt(cp.x+dx,0,cp.z,.4,1.8)||this.physics.collidesAt(cp.x,0,cp.z+dz,.4,1.8)))continue;
    const next={x:nx,z:nz};if(!this._botSegmentClear(cp,next))continue;
    const nextCost=cost.get(cur)+Math.hypot(dx,dz);
    if(nextCost<(cost.get(nk)??Infinity)){cost.set(nk,nextCost);came.set(nk,cur);if(!open.includes(nk))open.push(nk);}
   }
  }
  if(!found)return [];
  const path=[];let cursor=gk;
  while(cursor!==sk&&came.has(cursor)){path.unshift(point(cursor));cursor=came.get(cursor);}
  return path;
 }
 _createBotRoute(team,index){
  if(this.mode==='allies'){
   const lane=((index%3)-1)*5,side=team==='blue'?-1:1;
   return [{x:lane,z:-52},{x:side*18+lane,z:-42},{x:side*24+lane,z:-25},{x:lane,z:-12},{x:-side*18+lane,z:-8}];
  }
  const spawns=this.map.spawns||[];
  const own=spawns[team==='blue'?0:1]||spawns[0]||{x:0,z:0};
  const sites=this.map.def.sites||[];
  const lane=((index%3)-1)*2.4;
  const clamp=(v)=>THREE.MathUtils.clamp(v,-55,55);
  const point=(x,z)=>({x:clamp(x),z:clamp(z)});
  const a=sites[0]||{x:-12,z:-12},b=sites[1]||{x:12,z:12};
  const mid={x:(a.x+b.x)*.5,z:(a.z+b.z)*.5};
  return [
   point(own.x+lane,own.z+6),
   point(own.x+7+lane,own.z+2),
   point(a.x+lane,a.z+5),
   point(mid.x-lane,mid.z+lane),
   point(b.x-lane,b.z-5),
   point(own.x-6+lane,own.z-3)
  ];
 }
 _hasLineOfSight(from,to){const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z,dist=Math.hypot(dx,dy,dz);if(!dist)return true;return this.physics.raycast(from.x,from.y,from.z,dx/dist,dy/dist,dz/dist,dist+.05)>=dist-.08;}

 _createAvatar(team,color,variant=0,agentId=''){
  // Два различимых вымышленных набора экипировки; только визуальная модель.
  const g=new THREE.Group();
  const paletteMap={sentinel:[0x344d63,0x70c6e8,0x1b2935],vanguard:[0x52604a,0xc0b879,0x29352b],raider:[0x634348,0xe17b70,0x32252b],phantom:[0x4c4c5c,0xa6a6c8,0x242633]};
  const palette=paletteMap[agentId]||paletteMap[team==='blue'?'sentinel':'raider'];
  const uniform=new THREE.MeshStandardMaterial({color:palette[0],roughness:.72});
  const dark=new THREE.MeshStandardMaterial({color:0x202630,roughness:.82});
  const skin=new THREE.MeshStandardMaterial({color:0xc99b78,roughness:.8});
  const visor=new THREE.MeshStandardMaterial({color:palette[1],metalness:.35,roughness:.25,emissive:team==='blue'?0x092b45:0x3d090d});
  const part=(geo,mat,x,y,z,rx=0,ry=0,rz=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;};
  const capsule=(r,len,mat,x,y,z,rx=0,rz=0)=>part(new THREE.CapsuleGeometry(r,len,4,8),mat,x,y,z,rx,0,rz);
  // Legs and boots.
  capsule(.115,.48,dark,-.16,.39,0,0,-.025);
  capsule(.115,.48,dark,.16,.39,0,0,.025);
  part(new THREE.BoxGeometry(.25,.13,.38),dark,-.16,.09,-.055);
  part(new THREE.BoxGeometry(.25,.13,.38),dark,.16,.09,-.055);
  // Torso, tactical vest and shoulders.
  capsule(.27,.55,uniform,0,1.02,0);
  part(new THREE.BoxGeometry(.48,.48,.16),dark,0,1.04,-.205);
  part(new THREE.BoxGeometry(.18,.16,.19),visor,0,1.05,-.3);
  part(new THREE.BoxGeometry(.58,.18,.3),uniform,0,1.31,0);
  // Arms angled slightly forward.
  capsule(.105,.48,uniform,-.37,1.02,-.015,0,-.28);
  capsule(.105,.48,uniform,.37,1.02,-.015,0,.28);
  part(new THREE.SphereGeometry(.105,12,10),skin,-.43,.75,-.12);
  part(new THREE.SphereGeometry(.105,12,10),skin,.43,.75,-.12);
  // Head, helmet and face shield.
  part(new THREE.SphereGeometry(.19,16,12),skin,0,1.57,-.005);
  part(new THREE.SphereGeometry(.215,16,10),new THREE.MeshStandardMaterial({color:palette[2],roughness:.8}),0,1.69,.015);
  part(new THREE.BoxGeometry(.27,.085,.12),visor,0,1.61,-.16);
  // Compact rifle held across the front of the character.
  const gun=new THREE.Group();
  const gunMetal=new THREE.MeshStandardMaterial({color:0x343c46,metalness:.55,roughness:.38});
  const gunAccent=new THREE.MeshStandardMaterial({color:team==='blue'?0x54b9ed:0xe35a62,metalness:.25,roughness:.4});
  const receiver=new THREE.Mesh(new THREE.BoxGeometry(.12,.13,.62),gunMetal);receiver.castShadow=true;gun.add(receiver);
  const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.38,8),gunMetal);barrel.rotation.x=Math.PI/2;barrel.position.z=-.46;gun.add(barrel);
  const stock=new THREE.Mesh(new THREE.BoxGeometry(.1,.12,.2),dark);stock.position.z=.37;gun.add(stock);
  const sight=new THREE.Mesh(new THREE.BoxGeometry(.055,.045,.08),gunAccent);sight.position.y=.09;gun.add(sight);
  gun.position.set(.12,.83,-.34);gun.rotation.x=-.08;g.add(gun);
  if(variant===1||agentId==='vanguard'||agentId==='phantom'){const pack=part(new THREE.BoxGeometry(agentId==='phantom'?.38:.32,.38,.2),dark,0,1.05,.22);pack.castShadow=true;}
  if(variant===2||agentId==='sentinel'){part(new THREE.BoxGeometry(.42,.08,.08),visor,0,1.34,.02);}
  if(agentId==='raider'){part(new THREE.BoxGeometry(.38,.12,.24),uniform,0,1.42,.12);}
  g.userData.team=team;
  return g;
 }

 _buildSites(){
  this.siteGroup.clear();
  this.siteGroup.visible=this.mode==='bomb';
  if(this.mode!=='bomb')return;
  const sites=(this.map?.def?.sites||[{name:'A',x:-36,z:-36},{name:'B',x:36,z:36}]).map((s,i)=>({...s,color:i===0?0xe3a63c:0x43c6d5}));
  for(const site of sites){
   const mat=new THREE.MeshBasicMaterial({color:site.color,transparent:true,opacity:.2,side:THREE.DoubleSide});
   const disc=new THREE.Mesh(new THREE.CircleGeometry(4.2,32),mat);disc.rotation.x=-Math.PI/2;disc.position.set(site.x,.035,site.z);this.siteGroup.add(disc);
   const ring=new THREE.Mesh(new THREE.RingGeometry(3.8,4.05,32),new THREE.MeshBasicMaterial({color:site.color,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(site.x,.05,site.z);this.siteGroup.add(ring);
   const c=document.createElement('canvas');c.width=128;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#ffffff';ctx.font='bold 86px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(site.name,64,66);
   const tex=new THREE.CanvasTexture(c),sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false}));sprite.position.set(site.x,3.2,site.z);sprite.scale.set(2.1,2.1,1);this.siteGroup.add(sprite);
  }
 }
 switchWeapon(i){this.weaponIndex=i;this._createViewWeapon();this._hud();}
 _createViewWeapon(){
  if(this.viewWeapon){this.camera.remove(this.viewWeapon);this.viewWeapon.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});}
  const g=new THREE.Group();
  const finish=new THREE.MeshStandardMaterial({color:this.weaponSkin||'#303b49',roughness:.42,metalness:.48});
  const dark=new THREE.MeshStandardMaterial({color:0x171c21,roughness:.82,metalness:.12});
  const steel=new THREE.MeshStandardMaterial({color:0x87939a,roughness:.28,metalness:.82});
  const blackSteel=new THREE.MeshStandardMaterial({color:0x343d44,roughness:.34,metalness:.72});
  const accent=new THREE.MeshStandardMaterial({color:this.playerTeam==='blue'?0x42b6db:0xd64b55,roughness:.35,metalness:.3});
  const glove=new THREE.MeshStandardMaterial({color:this.gloveColor||'#252d36',roughness:.88});
  const box=(mat,x,y,z,w,h,d,bevel=false)=>{const geo=bevel?new THREE.BoxGeometry(w,h,d):new THREE.BoxGeometry(w,h,d);const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;};
  const cyl=(mat,x,y,z,r,len,axis='z',radial=12)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,radial),mat);if(axis==='z')m.rotation.x=Math.PI/2;else if(axis==='x')m.rotation.z=Math.PI/2;m.position.set(x,y,z);m.castShadow=true;g.add(m);return m;};
  const tube=(mat,pts,r)=>{const curve=new THREE.CatmullRomCurve3(pts.map(v=>new THREE.Vector3(...v)));const m=new THREE.Mesh(new THREE.TubeGeometry(curve,24,r,8,false),mat);g.add(m);return m;};
  const sight=(z)=>{box(dark,0,.105,z,.12,.035,.075);box(steel,0,.13,z,.055,.018,.026);};
  // Detailed, distinct first-person silhouettes. Receiver, controls, sights and furniture use separate materials.
  if(this.weaponIndex===0){ // Glock-style compact pistol
   box(finish,0,.005,-.035,.145,.145,.34);box(blackSteel,0,.055,-.16,.132,.065,.29);box(dark,0,-.155,.055,.125,.27,.15);
   box(steel,0,.092,-.15,.045,.012,.19);box(dark,0,.103,-.055,.028,.018,.045);box(dark,0,.105,-.25,.03,.025,.035);
   cyl(blackSteel,0,.005,-.285,.027,.17);box(dark,0,-.015,.16,.12,.12,.10);
   // trigger guard and trigger
   const guard=new THREE.Mesh(new THREE.TorusGeometry(.065,.009,6,18,Math.PI),dark);guard.rotation.z=Math.PI;guard.position.set(0,-.085,.025);g.add(guard);box(steel,0,-.07,-.005,.012,.065,.018);
   box(finish,.078,.012,-.05,.018,.035,.17);box(steel,-.078,.012,-.05,.012,.025,.13);
  }else if(this.weaponIndex===1){ // AK-pattern rifle with angled curved magazine
   box(finish,0,.015,-.03,.18,.15,.48);box(blackSteel,0,.045,-.345,.09,.075,.48);cyl(blackSteel,0,.025,-.67,.027,.48);
   box(dark,0,-.145,.275,.14,.22,.24);box(dark,0,-.025,.52,.13,.12,.29);
   // gas tube, top cover and long rail
   box(steel,0,.115,-.33,.055,.025,.47);box(dark,0,.125,-.36,.12,.025,.38);box(steel,0,.105,-.58,.035,.035,.07);
   box(finish,0,.105,-.13,.15,.07,.20);box(accent,0,.105,-.12,.075,.018,.12);
   // Curved magazine with ribbed lower section
   tube(dark,[[0,-.08,.005],[0,-.19,.015],[0,-.29,.055],[0,-.34,.14]],.052);
   for(let i=0;i<3;i++)box(blackSteel,0,-.19-i*.035,.035+i*.018,.105,.009,.012);
   // front post and rear notch
   box(dark,0,.17,-.64,.035,.09,.035);box(steel,0,.215,-.64,.014,.012,.018);sight(-.08);
   // charging handle and selector
   cyl(steel,.105,.035,-.02,.018,.07,'x',8);box(blackSteel,.105,-.015,.035,.025,.07,.09);
   // handguard vents
   for(let i=0;i<4;i++)box(dark,.094,.015,-.23-i*.065,.008,.055,.025);
  }else if(this.weaponIndex===2){ // AWM-style precision rifle
   box(finish,0,.015,.02,.17,.15,.66);box(blackSteel,0,.05,-.46,.085,.07,.74);cyl(blackSteel,0,.025,-.91,.024,.45);
   box(dark,0,-.14,.39,.14,.25,.25);box(dark,0,-.025,.66,.13,.13,.28);box(finish,0,-.12,-.10,.12,.22,.18);
   // large optic, rings and adjustment turrets
   cyl(dark,0,.205,-.28,.075,.39);cyl(steel,0,.205,-.49,.09,.075);cyl(steel,0,.205,-.075,.09,.075);
   cyl(dark,0,.285,-.28,.025,.10,'y');cyl(dark,.085,.205,-.28,.025,.10,'x');
   box(steel,0,.105,-.35,.06,.025,.42);box(accent,0,.105,-.08,.065,.02,.11);
   // bolt handle and bipod details
   cyl(steel,.10,.045,-.02,.018,.13,'x',8);cyl(dark,.16,.045,-.02,.027,.055,'x',8);
   for(const x of [-.065,.065]){const leg=new THREE.Mesh(new THREE.CylinderGeometry(.009,.014,.30,7),dark);leg.position.set(x,-.20,-.69);leg.rotation.x=-.18;g.add(leg);}
   box(dark,0,.14,-.78,.07,.08,.05);
  }else{ // M4A1-S carbine with modular rail and detachable suppressor
   box(finish,0,.015,-.015,.18,.15,.43);box(blackSteel,0,.045,-.32,.10,.075,.50);box(finish,0,.095,-.34,.14,.09,.42);
   box(dark,0,-.14,.27,.13,.24,.22);box(dark,0,-.025,.51,.13,.12,.27);box(finish,0,-.13,-.03,.11,.22,.14);
   box(steel,0,.14,-.31,.055,.022,.46);box(dark,0,.165,-.31,.10,.018,.40);
   for(let i=0;i<5;i++)box(blackSteel,.076,.035,-.15-i*.065,.012,.045,.026);
   box(accent,0,.11,-.08,.065,.018,.11);sight(-.05);box(dark,0,.16,-.57,.04,.08,.045);
   cyl(blackSteel,0,.025,-.65,.025,.28);if(this.suppressorOn){cyl(finish,0,.025,-.91,.048,.34);cyl(steel,0,.025,-1.085,.05,.028);}
   // charging handle, ejection port and mag release
   box(steel,.095,.035,-.08,.018,.055,.12);box(dark,-.102,.005,-.01,.018,.045,.07);
   box(dark,0,-.26,-.015,.105,.26,.12);
  }
  // Sleeves, palms and individual gloved fingers make the weapon read as held, not floating.
  const arm=new THREE.Mesh(new THREE.CylinderGeometry(.105,.135,.48,10),glove);arm.rotation.x=Math.PI/2-.18;arm.position.set(-.12,-.22,.31);g.add(arm);
  const palm=box(glove,-.105,-.19,-.005,.19,.115,.19);
  for(let i=0;i<4;i++)box(glove,-.17+i*.043,-.235,-.095,.034,.055,.105);
  const thumb=box(glove,-.015,-.17,-.015,.055,.07,.13);thumb.rotation.z=-.55;
  // Side switch mirrors the entire held weapon and hands together.
  const side=this.handSide==='left'?-1:1;g.position.set(.34*side,-.31,-.62);g.rotation.y=-.055*side;g.rotation.x=-.025;g.scale.x=side;this.camera.add(g);this.viewWeapon=g;
 }
 reload(){const w=WEAPONS[this.weaponIndex],a=this.ammo[this.weaponIndex];if(this.reloading>0||a.mag===w.mag||a.reserve<=0)return;this.reloading=w.reload;this.input.fire=false;this.notify('RELOADING');}
 _finishReload(){const w=WEAPONS[this.weaponIndex],a=this.ammo[this.weaponIndex],n=Math.min(w.mag-a.mag,a.reserve);a.mag+=n;a.reserve-=n;this.reloading=0;}
 shoot(){
  const w=WEAPONS[this.weaponIndex],a=this.ammo[this.weaponIndex];if(this.fireCooldown>0||this.reloading>0)return;
  if(a.mag<=0){this.reload();return;}a.mag--;this.fireCooldown=w.rate;
  const recoil=[{pitch:.012,yaw:.008},{pitch:.024,yaw:.012},{pitch:.095,yaw:.004},{pitch:.022,yaw:.01}][this.weaponIndex];
  this.recoilPitch=Math.min(this.recoilPitch+recoil.pitch,this.weaponIndex===2?.22:.16);
  this.recoilYaw+=(Math.random()-.5)*recoil.yaw*2;this.weaponKick=Math.min(this.weaponKick+.055,.14);
  const dir=new THREE.Vector3(0,0,-1).applyEuler(this.camera.rotation);
  const movePenalty=Math.hypot(this.player.vel.x,this.player.vel.z)>.8?1.8:1;
  const aimFactor=this.input.aim?.62:1;
  const spread=w.spread*movePenalty*aimFactor;
  dir.x+=(Math.random()-.5)*spread;dir.y+=(Math.random()-.5)*spread;dir.z+=(Math.random()-.5)*spread;dir.normalize();
  const origin=this.camera.position.clone(),wall=this.physics.raycast(origin.x,origin.y,origin.z,dir.x,dir.y,dir.z,100);
  let hit=null,best=wall;
  for(const b of this.bots){if(!b.alive||b.team===this.playerTeam)continue;const to=b.mesh.position.clone().add(new THREE.Vector3(0,1.0,0)).sub(origin);const t=to.dot(dir);if(t<0||t>best)continue;const closest=origin.clone().addScaledVector(dir,t);if(closest.distanceTo(b.mesh.position.clone().add(new THREE.Vector3(0,1.0,0)))<.52){best=t;hit=b;}}
  const traceDistance=hit?best:(Number.isFinite(wall)?Math.min(wall,45):45);this._showShotTrace(origin,dir,traceDistance,!!hit);
  if(hit){hit.hp-=w.damage;if(hit.hp<=0){hit.alive=false;hit.mesh.visible=false;this.kills++;if(this.mode!=='bomb')this.score[hit.team==='blue'?0:1]++;this.xp+=100;this.notify('ELIMINATION +100 XP');if(this.mode!=='bomb')setTimeout(()=>this.respawnBot(hit),1800);}else this.notify('HIT');}
  this._hud();
 }
 _showShotTrace(origin,dir,distance,didHit){
  const start=origin.clone().addScaledVector(dir,.42),end=origin.clone().addScaledVector(dir,Math.max(.6,distance));
  const geometry=new THREE.BufferGeometry().setFromPoints([start,end]);
  const material=new THREE.LineBasicMaterial({color:didHit?0xffd36a:0x8deaff,transparent:true,opacity:.92,depthTest:false});
  const line=new THREE.Line(geometry,material);line.renderOrder=20;this.scene.add(line);
  if(didHit){const cross=document.getElementById('crosshair');if(cross){cross.classList.add('hit');setTimeout(()=>cross.classList.remove('hit'),110);}}
  setTimeout(()=>{this.scene.remove(line);geometry.dispose();material.dispose();},95);
 }
 respawnBot(b){if(!this.running)return;const s=this.map.spawns[b.team==='blue'?0:1]||this.map.spawns[0],pos=this._safeSpawn(s),x=pos.x,z=pos.z;b.body.pos.x=x;b.body.pos.z=z;b.mesh.position.set(x,0,z);b.hp=100;b.alive=true;b.mesh.visible=true;}
 objectiveAction(){
  if(this.mode!=='bomb'){this.notify('BOMB MODE IS NOT ACTIVE');return;}
  if(this.phase!=='live'&&!(this.phase==='planted'&&this.bombPlanted)){this.notify('WAIT FOR THE ROUND TO START');return;}
  const p=this.player.pos,site=(this.map.def.sites||[]).find(s=>Math.hypot(p.x-s.x,p.z-s.z)<3.6);
  if(!site){this.notify('MOVE TO SITE A OR B');return;}
  const spawnPoints=this.map.spawns||[];if(spawnPoints.some(sp=>Math.hypot(p.x-sp.x,p.z-sp.z)<9)){this.notify('PLANTING IS DISABLED NEAR SPAWNS');return;}
  if(!this.bombPlanted){if(this.playerTeam!=='red'){this.notify('ONLY RED UNIT CAN PLANT');return;}this.bombPlanted=true;this.bombPlantTeam='red';this.bombPosition={x:p.x,z:p.z};this.bombTimer=35;this.phase='planted';this.notify('BOMB PLANTED AT '+site.name);}
  else {if(this.playerTeam===this.bombPlantTeam){this.notify('ATTACKERS CANNOT DEFUSE');return;}if(this.player.health<=0){this.notify('YOU ARE ELIMINATED');return;}if(!this.bombPosition||Math.hypot(p.x-this.bombPosition.x,p.z-this.bombPosition.z)>3.6){this.notify('MOVE CLOSER TO THE PLANTED BOMB');return;}this.bombPlanted=false;this.bombPlantTeam=null;this.bombPosition=null;this.finishRound('blue','BOMB DEFUSED · CT WIN');}
 }
 cycleMap(){const ids=Object.keys(MAPS),i=(ids.indexOf(this.mapId)+1)%ids.length;this.loadMap(ids[i]);}
 loadMap(id){this.map.dispose();this.mapId=id;this.map=buildMap(id,this.scene,this.physics,{shadows:1024});this._buildSites();this.player.spawn(this._playerSpawn());this.spawnBots(this.mode==='1v1'?1:(this.mode==='bomb'?3:5));this.notify('MAP: '+MAPS[id].name);}
 notify(t){this.message=t;this.messageTime=1.5;}
 nextRound(){this._resetAmmo();this.round++;this.roundTime=100;this.buyTime=10;this.phase='buy';this.roundEndTimer=0;this.isSpectating=false;document.getElementById('spectatorPanel')?.classList.add('hidden');this.bombPlanted=false;this.bombPlantTeam=null;this.bombPosition=null;this.player.health=100;this.player.spawn(this._playerSpawn());this.bots.forEach(b=>{const sp=this.map.spawns[b.team==='blue'?0:1]||this.map.spawns[0],pos=this._safeSpawn(sp);b.body.pos.x=pos.x;b.body.pos.z=pos.z;b.mesh.position.set(pos.x,0,pos.z);b.hp=100;b.alive=true;b.mesh.visible=true;b.path=[];});}
 update(dt){
  const look=this.input.consumeLook();if(!this.isSpectating)this.player.update(dt,this.input,this.physics,look);
  this.camera.position.set(this.player.pos.x,this.player.pos.y+this.player.eye,this.player.pos.z);this.camera.rotation.set(this.player.pitch-this.recoilPitch,this.player.yaw+this.recoilYaw,0);
  this.fireCooldown=Math.max(0,this.fireCooldown-dt);if(this.reloading>0){this.reloading-=dt;if(this.reloading<=0)this._finishReload();}
  const w=WEAPONS[this.weaponIndex];
  if(!this.isSpectating){if(w.auto&&this.input.fire)this.shoot();
  else if(!w.auto&&this.input.firePressed){this.shoot();this.input.firePressed=false;}}
  // Smooth aim zoom and recoil recovery.
  this.targetFov=this.input.aim?(this.weaponIndex===2?24:52):this.baseFov;
  this.camera.fov=THREE.MathUtils.damp(this.camera.fov,this.targetFov,14,dt);
  this.camera.updateProjectionMatrix();
  this.recoilPitch=THREE.MathUtils.damp(this.recoilPitch,0,8,dt);
  this.recoilYaw=THREE.MathUtils.damp(this.recoilYaw,0,7,dt);
  this.weaponKick=THREE.MathUtils.damp(this.weaponKick,0,16,dt);
  if(this.viewWeapon){this.viewWeapon.position.z=(this.input.aim&&this.weaponIndex!==3?-.48:-.62)+this.weaponKick;this.viewWeapon.position.x=(this.input.aim&&this.weaponIndex!==3?.18:.34)*(this.handSide==='left'?-1:1);}
  this.camera.rotation.set(this.player.pitch-this.recoilPitch,this.player.yaw+this.recoilYaw,0);
  if(this.mode==='npc_arena')this._updateNpcArena(dt);
  else this.bots.forEach(b=>{
   if(!b.alive)return;
   const enemies=this.bots.filter(o=>o.alive&&o.team!==b.team);
   let target=null,targetDist=Infinity;
   // Enemy bots deliberately prioritize the human player when in practical combat range.
   if(b.team!==this.playerTeam){
    const pd=Math.hypot(this.player.pos.x-b.body.pos.x,this.player.pos.z-b.body.pos.z);
    target={x:this.player.pos.x,y:this.player.pos.y+1.05,z:this.player.pos.z,player:true};targetDist=pd;
   }
   if(!target){
    for(const o of enemies){const d=Math.hypot(o.body.pos.x-b.body.pos.x,o.body.pos.z-b.body.pos.z);if(d<targetDist){targetDist=d;target={x:o.body.pos.x,y:1.05,z:o.body.pos.z,bot:o};}}
   }
   if(!target)return;
   const eye={x:b.body.pos.x,y:1.35,z:b.body.pos.z};
   const visible=this._hasLineOfSight(eye,target);
   // Teammates actively close distance; enemies keep advancing until they can engage.
   const route=b.route||[];
   if(route.length){
    let waypoint=route[b.routeIndex%route.length];
    let distance=Math.hypot(waypoint.x-b.body.pos.x,waypoint.z-b.body.pos.z);
    if(distance<1.35){
     b.routeIndex=(b.routeIndex+1)%route.length;
     b.path=[];b.pathTimer=0;
     waypoint=route[b.routeIndex];
     distance=Math.hypot(waypoint.x-b.body.pos.x,waypoint.z-b.body.pos.z);
    }
    if(b.stuck>1.4){
     b.routeIndex=(b.routeIndex+1)%route.length;
     b.path=[];b.pathTimer=0;b.stuck=0;
     waypoint=route[b.routeIndex];
    }
    b.pathTimer-=dt;
    if(b.pathTimer<=0||!b.path?.length){
     b.path=this._findBotPath(b.body.pos,waypoint);
     b.pathTimer=.55+Math.random()*.25;
    }
    const next=b.path?.[0]||waypoint;
    if(Math.hypot(next.x-b.body.pos.x,next.z-b.body.pos.z)<1.05)b.path.shift();
    this._moveBotToward(b,b.path?.[0]||waypoint,dt);
   }
   b.mesh.lookAt(target.x,0,target.z);b.mesh.rotation.y+=Math.PI;
   b.shoot-=dt;
   if(targetDist<30&&visible&&b.shoot<=0){
    b.shoot=(b.team===this.playerTeam?1.25:.85)+Math.random()*.35;
    const accuracy=Math.max(.45,.9-targetDist*.012);
    if(Math.random()<accuracy){
     if(target.player){if(!this.isSpectating){this.player.health-=8;if(this.player.health<=0)this.playerDied();}}
     else if(target.bot){target.bot.hp-=12;if(target.bot.hp<=0){target.bot.alive=false;target.bot.mesh.visible=false;if(this.mode!=='bomb')setTimeout(()=>this.respawnBot(target.bot),2200);}}
    }
   }
  });
  if(this.mode==='bomb'&&(this.phase==='live'||this.phase==='planted')){const blueAlive=this.bots.some(b=>b.alive&&b.team==='blue')||(this.playerTeam==='blue'&&this.player.health>0);const redAlive=this.bots.some(b=>b.alive&&b.team==='red')||(this.playerTeam==='red'&&this.player.health>0);if(!blueAlive)this.finishRound('red','T TEAM REMAINS');else if(!redAlive)this.finishRound('blue','CT TEAM REMAINS');}
  if(this.mode==='bomb'&&this.phase==='buy'){this.buyTime-=dt;if(this.buyTime<=0){this.phase='live';this.notify('ROUND START');this.closeShop();}}
  if(this.mode==='bomb'&&this.phase==='planted'){this.bombTimer-=dt;if(this.bombTimer<=0)this.finishRound('red','BOMB EXPLODED');}
  else if(this.mode==='bomb'&&this.phase==='live'){this.roundTime-=dt;if(this.roundTime<=0)this.finishRound('blue','TIME EXPIRED');}
  if(this.mode==='bomb'&&this.phase==='roundEnd'){this.roundEndTimer-=dt;if(this.roundEndTimer<=0)this.nextRound();}
  if(this.isSpectating)this._updateSpectatorCamera(dt);
  if(this.messageTime>0)this.messageTime-=dt;
  this._hud();this._drawMinimap();
 }
 _updateNpcArena(dt){
  const zone={x:0,z:0};
  const active=this.bots.filter(bot=>bot.alive);
  for(const bot of active){
   const lane=bot.team==='blue'?-2.8:2.8;
   const rawTarget={x:zone.x+lane,z:zone.z+(bot.team==='blue'?-1.4:1.4)};
   const target=this._nearestBotPoint(rawTarget,20);
   if(target){
    const before={x:bot.body.pos.x,z:bot.body.pos.z};
    bot.pathTimer=(bot.pathTimer||0)-dt;
    const distanceToTarget=Math.hypot(target.x-before.x,target.z-before.z);
    if(distanceToTarget>1.1&&(bot.pathTimer<=0||!bot.path?.length)){
     bot.path=this._findBotPath(before,target);
     bot.pathTimer=.35;
    }
    if(bot.path?.length){
     while(bot.path.length&&Math.hypot(bot.path[0].x-before.x,bot.path[0].z-before.z)<.85)bot.path.shift();
     if(bot.path.length)this._moveBotToward(bot,bot.path[0],dt);
    }
    const moved=Math.hypot(bot.body.pos.x-before.x,bot.body.pos.z-before.z);
    if(moved<.012)bot.stuck=(bot.stuck||0)+dt;
    else bot.stuck=0;
    if(bot.stuck>1.0){
     bot.path=[];bot.pathTimer=0;bot.stuck=0;
     bot.routeIndex=(bot.routeIndex||0)+1;
    }
   }
   bot.mesh.lookAt(zone.x,0,zone.z);bot.mesh.rotation.y+=Math.PI;
  }
  const blue=active.find(bot=>bot.team==='blue'),red=active.find(bot=>bot.team==='red');
  if(!blue||!red)return;
  const blueDist=Math.hypot(blue.body.pos.x-zone.x,blue.body.pos.z-zone.z);
  const redDist=Math.hypot(red.body.pos.x-zone.x,red.body.pos.z-zone.z);
  const gap=Math.abs(blueDist-redDist);
  const leader=gap>.65?(blueDist<redDist?blue:red):null;
  if(!leader){this.arenaCaptureTimer=0;this.arenaContested=true;return;}
  this.arenaContested=false;
  this.arenaCaptureTimer=(this.arenaCaptureTimer||0)+dt;
  if(this.arenaCaptureTimer>=7){
   this.arenaCaptureTimer=0;
   this.score[leader.team==='blue'?0:1]++;
   this.notify((leader.team==='blue'?'BLUE':'RED')+' CONTROL POINT +1');
  }
 }

 finishRound(winner,message){
  if(this.phase==='roundEnd')return;
  this.score[winner==='blue'?0:1]++;this.phase='roundEnd';this.roundEndTimer=4;this.input.fire=false;this.input.firePressed=false;this.notify(message+' · NEXT ROUND IN 4');
 }
 _spectatorTargets(){
  const bots=this.bots.filter(b=>b.alive&&b.mesh.visible).map((b,i)=>({mesh:b.mesh,name:'BOT '+(i+1),team:b.team}));
  const players=(this.remotePlayers||[]).filter(p=>p&&p.mesh&&p.alive!==false).map(p=>({mesh:p.mesh,name:p.name||'PLAYER',team:p.team||'blue'}));
  return [...bots,...players];
 }
 setSpectatorTarget(delta){
  const targets=this._spectatorTargets();
  if(!targets.length){this.spectatorIndex=0;this._updateSpectatorLabel();return;}
  this.spectatorIndex=(this.spectatorIndex+delta+targets.length)%targets.length;
  this._updateSpectatorLabel();
 }
 _updateSpectatorLabel(){
  const targets=this._spectatorTargets(),target=targets[this.spectatorIndex];
  const label=document.getElementById('spectatorTarget');
  if(label)label.textContent=target?target.name+' · '+target.team.toUpperCase():'WAITING FOR NEXT ROUND';
 }
 _updateSpectatorCamera(dt){
  const targets=this._spectatorTargets();
  if(!targets.length){this._updateSpectatorLabel();return;}
  this.spectatorIndex=((this.spectatorIndex%targets.length)+targets.length)%targets.length;
  const target=targets[this.spectatorIndex],mesh=target.mesh;
  this._updateSpectatorLabel();
  if(this.viewWeapon)this.viewWeapon.visible=false;
  const yaw=mesh.rotation.y;
  const eyePosition=new THREE.Vector3(mesh.position.x,mesh.position.y+1.53,mesh.position.z);
  this.camera.position.lerp(eyePosition,Math.min(1,dt*18));
  this.camera.rotation.set(0,yaw,0);
 }
 playerDied(){
  if(this.isSpectating)return;
  this.deaths++;this.player.health=0;
  if(this.mode==='bomb'){
   this.isSpectating=true;this.spectatorIndex=0;document.getElementById('spectatorPanel')?.classList.remove('hidden');
   if(document.pointerLockElement)document.exitPointerLock();
   this.input.fire=false;this.input.firePressed=false;this.input.aim=false;
   this.notify('ELIMINATED · SPECTATING UNTIL NEXT ROUND');this._updateSpectatorLabel();
  }else{this.score[this.playerTeam==='blue'?1:0]++;this.player.spawn(this._playerSpawn());this.player.health=100;this.notify('YOU WERE ELIMINATED');}
 }
 _hud(){
  if(!this.hpEl)return;this.hpEl.textContent=Math.max(0,Math.round(this.player.health));
  const a=this.ammo[this.weaponIndex],w=WEAPONS[this.weaponIndex];
  document.getElementById('ammo').textContent=`${a.mag} / ${a.reserve}${this.reloading>0?' · RELOADING':''}`;
  document.getElementById('weaponName').textContent=w.name;
  document.getElementById('scoreInfo').textContent=`${this.score[0]} CT : T ${this.score[1]}`;
  const timer=document.getElementById('timer');if(timer){const showTimer=this.mode==='bomb';timer.style.display=showTimer?'':'none';const t=this.bombPlanted?this.bombTimer:(this.phase==='buy'?this.buyTime:this.roundTime);timer.textContent=this.phase==='roundEnd'?'NEXT ROUND':`${Math.max(0,Math.floor(t/60))}:${String(Math.max(0,Math.floor(t%60))).padStart(2,'0')}`;}
  const spectator=document.getElementById('spectatorPanel');if(spectator)spectator.classList.toggle('hidden',!this.isSpectating);
  const weaponHud=document.getElementById('weaponHud');if(weaponHud)weaponHud.style.display=this.isSpectating?'none':'';
  const bombHint=document.getElementById('bombHint');if(bombHint)bombHint.style.display=this.mode==='bomb'&&!this.isSpectating?'block':'none';
  document.getElementById('rankInfo').textContent=`${RANKS[Math.min(RANKS.length-1,Math.floor(this.xp/500))]} · ${this.xp} XP`;
  document.getElementById('kills').textContent=`K ${this.kills} / D ${this.deaths}`;
  document.getElementById('centerMsg').textContent=this.messageTime>0?this.message:'';

 }
 _drawMinimap(){
  const c=document.getElementById('minimap');if(!c)return;
  const ctx=c.getContext('2d'),w=c.width,h=c.height;
  const worldSize=136,scale=Math.min(w,h)/worldSize;
  ctx.clearRect(0,0,w,h);
  ctx.fillStyle='rgba(7,12,20,.94)';ctx.fillRect(0,0,w,h);
  ctx.save();ctx.translate(w/2,h/2);ctx.scale(scale,-scale);
  ctx.fillStyle='#59636d';
  for(const b of this.physics.boxes)ctx.fillRect(b.minX,b.minZ,b.maxX-b.minX,b.maxZ-b.minZ);
  if(this.mode==='bomb'){
   for(const site of (this.map.def.sites||[])){
    const {name,x,z}=site,color=name==='A'?'#e3a63c':'#43c6d5';
    ctx.beginPath();ctx.arc(x,z,4.2,0,Math.PI*2);ctx.fillStyle=color+'55';ctx.fill();
    ctx.strokeStyle=color;ctx.lineWidth=.45;ctx.stroke();
    ctx.save();ctx.scale(1,-1);ctx.fillStyle='#fff';ctx.font='bold 4px Arial';ctx.textAlign='center';ctx.fillText(name,x,-z);ctx.restore();
   }
  }
  for(const b of this.bots){
   if(!b.alive)continue;
   ctx.beginPath();ctx.arc(b.body.pos.x,b.body.pos.z,1.25,0,Math.PI*2);
   ctx.fillStyle=b.team===this.playerTeam?'#55c8ff':'#ff626e';ctx.fill();
   ctx.lineWidth=.45;ctx.strokeStyle='#07101a';ctx.stroke();
  }
  const p=this.player.pos;
  ctx.save();ctx.translate(p.x,p.z);ctx.rotate(-this.player.yaw);
  ctx.beginPath();ctx.moveTo(0,-2.8);ctx.lineTo(-1.7,1.9);ctx.lineTo(1.7,1.9);ctx.closePath();
  ctx.fillStyle=this.playerTeam==='blue'?'#75d9ff':'#ff858c';ctx.fill();
  ctx.lineWidth=.65;ctx.strokeStyle='#ffffff';ctx.stroke();
  ctx.restore();ctx.restore();
 }
 loop=()=>{requestAnimationFrame(this.loop);const dt=Math.min(this.clock.getDelta(),.05);if(this.running)this.update(dt);this.renderer.render(this.scene,this.camera);};
}
