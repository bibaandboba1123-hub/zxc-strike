
import * as THREE from 'three';

const MATERIALS = {
  floor:{color:0x777777,roughness:1}, wall:{color:0x777b82,roughness:.95},
  dark:{color:0x343a43,roughness:.9}, crate:{color:0x8a5a2b,roughness:.85},
  metal:{color:0x4d5a66,roughness:.5,metalness:.35}, accent:{color:0x00b8d4,roughness:.4,emissive:0x003844},
  red:{color:0x8f3434,roughness:.8}, green:{color:0x47754d,roughness:.9}
};
function makeBoxes(id){
 const B=[], add=(m,x,z,w,d,h=4,y=0)=>B.push([m,x,y+h/2,z,w,h,d]);
 // boundary
 add('wall',0,-32,66,2,6); add('wall',0,32,66,2,6); add('wall',-32,0,2,64,6); add('wall',32,0,2,64,6);
 if(id==='sandline'){
  add('wall',-20,-20,14,1);add('wall',-27,-15,1,10);add('wall',-13,-17,1,6);add('wall',20,20,14,1);add('wall',27,15,1,10);add('wall',13,17,1,6);
  add('dark',0,-5,10,1,2.2);add('dark',0,5,10,1,2.2);
 } else if(id==='dust'){
  add('wall',-14,-18,1,24);add('wall',14,18,1,24);add('wall',-22,0,18,1);add('wall',22,0,18,1);
  add('crate',0,-15,5,4,2);add('crate',0,15,5,4,2);add('dark',0,0,2,14,2.5);
 } else if(id==='warehouse'){
  for(let x=-20;x<=20;x+=10){add('metal',x,-12,3,8,3);add('metal',x,12,3,8,3);}
  add('wall',-27,0,1,20);add('wall',27,0,1,20);add('crate',0,0,7,5,2.5);
 } else if(id==='overpass'){
  add('wall',-16,-20,1,22);add('wall',16,20,1,22);add('dark',0,-12,20,3,2.5);add('dark',0,12,20,3,2.5);
  add('crate',-8,0,4,4,2);add('crate',8,0,4,4,2);add('metal',0,0,2,2,4);
 } else if(id==='night'){
  add('wall',-18,-18,18,1);add('wall',18,18,18,1);add('wall',-18,18,1,18);add('wall',18,-18,1,18);
  for(const [x,z] of [[-8,-8],[8,-8],[-8,8],[8,8],[0,-22],[0,22]]) add('crate',x,z,3,3,2);
  add('dark',0,0,12,2,2.5);
 }
 // Additional map-specific cover in the expanded footprint.
 if(id==='sandline'){
  for(const [x,z] of [[-18,4],[-12,15],[14,-8],[22,10],[2,-24],[28,-18]]) add('crate',x,z,3.5,3,2.2);
  add('dark',-5,19,8,2,2.4);add('dark',17,-21,7,2,2.4);
 } else if(id==='dust'){
  for(const [x,z] of [[-24,-12],[-8,-24],[9,22],[25,12],[-26,16],[8,-8]]) add('crate',x,z,3.2,3.2,2.1);
  add('wall',-4,10,9,1,2.8);add('wall',12,-5,1,9,2.8);
 } else if(id==='warehouse'){
  for(const [x,z] of [[-24,-4],[-14,22],[8,-22],[24,4],[0,22],[0,-22]]) add('metal',x,z,4,5,3.2);
  add('crate',-8,-2,5,4,2.4);add('crate',8,2,5,4,2.4);
 } else if(id==='overpass'){
  for(const [x,z] of [[-24,-8],[-8,-24],[8,24],[24,8],[-24,20],[24,-20]]) add('crate',x,z,3.5,3.5,2.2);
  add('dark',-12,8,8,2,2.5);add('dark',12,-8,8,2,2.5);
 } else if(id==='night'){
  for(const [x,z] of [[-24,-10],[24,10],[-10,24],[10,-24],[-24,24],[24,-24]]) add('crate',x,z,3.2,3.2,2.2);
  add('wall',0,-14,12,1,2.8);add('wall',0,14,12,1,2.8);
 }
 // common cover crates
 for(const [x,z] of [[-10,-24],[10,-24],[-10,24],[10,24],[-24,0],[24,0],[-5,0],[5,0]]) add('crate',x,z,2.5,2.5,1.8);
 return B.map(([mat,x,y,z,w,h,d])=>[mat,x*2,y,z*2,w*2,h,d*2]);
}
export const MAPS={
 sandline:{name:'Sandline',sky:0xf2c88b,fog:[0xe9c694,25,90],sun:0xfff1d0,sites:[{name:'A',x:-18,z:-18},{name:'B',x:18,z:18}],spawns:[{x:-26,z:26,yaw:Math.PI/4},{x:26,z:-26,yaw:-3*Math.PI/4}]},
 dust:{name:'Dust II',sky:0xb8a17e,fog:[0xb8a17e,28,95],sun:0xffe0ae,sites:[{name:'A',x:-20,z:18},{name:'B',x:20,z:-18}],spawns:[{x:-26,z:0,yaw:Math.PI/2},{x:26,z:0,yaw:-Math.PI/2}]},
 warehouse:{name:'Warehouse',sky:0x59636b,fog:[0x59636b,22,85],sun:0xcbd8e5,sites:[{name:'A',x:-18,z:0},{name:'B',x:18,z:0}],spawns:[{x:-25,z:-25,yaw:Math.PI/4},{x:25,z:25,yaw:-3*Math.PI/4}]},
 overpass:{name:'Overpass',sky:0x77858b,fog:[0x77858b,24,90],sun:0xe0e9ed,sites:[{name:'A',x:0,z:-22},{name:'B',x:0,z:22}],spawns:[{x:-25,z:20,yaw:Math.PI/4},{x:25,z:-20,yaw:-3*Math.PI/4}]},
 night:{name:'Nightfall',sky:0x101a2c,fog:[0x101a2c,16,70],sun:0x879cc8,sites:[{name:'A',x:-20,z:-20},{name:'B',x:20,z:20}],spawns:[{x:-25,z:-25,yaw:Math.PI/4},{x:25,z:25,yaw:-3*Math.PI/4}]},
 quarry:{name:'Quarry',sky:0xb4a18b,fog:[0xb4a18b,24,88],sun:0xffe0b4,sites:[],spawns:[{x:-24,z:20,yaw:Math.PI/4},{x:24,z:-20,yaw:-3*Math.PI/4}]},
 metro:{name:'Metro',sky:0x77818b,fog:[0x77818b,18,75],sun:0xcbd7e4,sites:[],spawns:[{x:-24,z:0,yaw:Math.PI/2},{x:24,z:0,yaw:-Math.PI/2}]},
 refinery:{name:'Refinery',sky:0x65717a,fog:[0x65717a,20,82],sun:0xd7e0e4,sites:[],spawns:[{x:-24,z:-24,yaw:Math.PI/4},{x:24,z:24,yaw:-3*Math.PI/4}]},
 docks:{name:'Docks',sky:0x82919b,fog:[0x82919b,24,90],sun:0xe2e9ed,sites:[],spawns:[{x:-24,z:0,yaw:Math.PI/2},{x:24,z:0,yaw:-Math.PI/2}]},
 district:{name:'District',sky:0xb1a69a,fog:[0xb1a69a,22,86],sun:0xffe7cb,sites:[],spawns:[{x:-24,z:-24,yaw:Math.PI/4},{x:24,z:24,yaw:-3*Math.PI/4}]},
 zb_half:{name:'ZB · Half Site',sky:0x69757e,fog:[0x69757e,22,80],sun:0xdbe5ec,sites:[],spawns:[{x:-26,z:-48,yaw:Math.PI/4},{x:26,z:-12,yaw:-3*Math.PI/4}]}
};
export function buildMap(id,scene,physics,quality={}){
 const raw=MAPS[id]||MAPS.sandline;
 const def={...raw,sites:raw.sites.map(s=>({...s,x:s.x*2,z:s.z*2})),spawns:raw.spawns.map(s=>({...s,x:s.x*2,z:s.z*2}))};
 const group=new THREE.Group(); physics.clear();
 scene.background=new THREE.Color(def.sky); scene.fog=new THREE.Fog(def.fog[0],def.fog[1],quality.viewDistance||def.fog[2]);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:id==='night'?0x202936:0x77736b,roughness:1}));
 ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;group.add(ground);
 const by={}; for(const b of makeBoxes(id))(by[b[0]]||= []).push(b);
 const geo=new THREE.BoxGeometry(1,1,1),mat4=new THREE.Matrix4(),q=new THREE.Quaternion(),s=new THREE.Vector3(),p=new THREE.Vector3();
 for(const key in by){const arr=by[key],mat=new THREE.MeshStandardMaterial(MATERIALS[key]),mesh=new THREE.InstancedMesh(geo,mat,arr.length);
 arr.forEach((b,i)=>{const [,x,y,z,w,h,d]=b;p.set(x,y,z);s.set(w,h,d);mesh.setMatrixAt(i,mat4.compose(p,q,s));physics.addBox(x,y,z,w,h,d);});
 mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);}
 scene.add(new THREE.HemisphereLight(0xffffff,0x55515a,id==='night'?.45:.9));
 const sun=new THREE.DirectionalLight(def.sun,id==='night'?.8:2);sun.position.set(30,45,20);sun.castShadow=(quality.shadows??1024)>0;sun.shadow.mapSize.set(quality.shadows??1024,quality.shadows??1024);sun.shadow.camera.left=sun.shadow.camera.bottom=-45;sun.shadow.camera.right=sun.shadow.camera.top=45;sun.shadow.camera.far=140;group.add(sun);
 // Map-specific landmarks make each arena readable instead of a field of identical cubes.
 const landmarkSets={
  sandline:[[-22,-5,0xc69a62],[22,5,0xc69a62],[0,-22,0xd5ad78],[0,22,0xd5ad78]],
  dust:[[-18,-8,0xc5a477],[18,8,0xc5a477],[-8,20,0xb58c60],[8,-20,0xb58c60]],
  warehouse:[[-22,-20,0x657887],[-22,20,0x657887],[22,-20,0x657887],[22,20,0x657887]],
  overpass:[[-12,-24,0x77848d],[12,-24,0x77848d],[-12,24,0x77848d],[12,24,0x77848d]],
  night:[[-22,0,0x3b5c88],[22,0,0x3b5c88],[0,-22,0x3b5c88],[0,22,0x3b5c88]],
  quarry:[[-22,-20,0x9b7a5b],[22,20,0x9b7a5b],[0,-22,0xb4a080],[0,22,0xb4a080]],
  metro:[[-22,-22,0x586d7b],[22,22,0x586d7b],[-22,22,0x586d7b],[22,-22,0x586d7b]],
  refinery:[[-22,-22,0x627b82],[22,22,0x627b82],[-22,22,0x627b82],[22,-22,0x627b82]],
  docks:[[-22,-22,0x557d91],[22,22,0x557d91],[-22,22,0x557d91],[22,-22,0x557d91]],
  district:[[-22,-22,0x8a7770],[22,22,0x8a7770],[-22,22,0x8a7770],[22,-22,0x8a7770]],
  zb_half:[[-24,-40,0x596d7a],[24,-40,0x596d7a],[0,-16,0x75838c]]
 };
 for(const [rawX,rawZ,color] of (landmarkSets[id]||[])){
  const x=rawX*2,z=rawZ*2;
  const mat=new THREE.MeshStandardMaterial({color,roughness:.75,metalness:id==='warehouse'?.35:.05,emissive:id==='night'?color:0x000000,emissiveIntensity:id==='night'?.12:0});
  const pillar=new THREE.Mesh(new THREE.CylinderGeometry(1.8,2.3,7.2,8),mat);pillar.position.set(x,2.4,z);pillar.castShadow=true;pillar.receiveShadow=true;group.add(pillar);physics.addBox(x,3.6,z,4,7.2,4);
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(2.6,2.6,.32,8),new THREE.MeshStandardMaterial({color:id==='night'?0x43c6d5:0x303b48,metalness:.4,roughness:.45}));cap.position.set(x,7.36,z);group.add(cap);
 }
 scene.add(group);return {def,spawns:def.spawns,dispose(){scene.remove(group);group.traverse(o=>{if(o.material)o.material.dispose?.();if(o.geometry)o.geometry.dispose?.();});}};
}
