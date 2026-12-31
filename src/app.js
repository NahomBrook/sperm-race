import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js';

const COURSE = 1000;
const LEVELS = {
  easy: { name:'Easy', rival:[6.25,6.55,6.8], accel:24, drag:3.1, aggression:.35, mistake:.22, atp:28 },
  intermediate: { name:'Intermediate', rival:[6.65,6.95,7.2], accel:22, drag:3.45, aggression:.7, mistake:.09, atp:34 },
  hard: { name:'Hard', rival:[7.0,7.3,7.55], accel:21, drag:3.7, aggression:1.05, mistake:.025, atp:42 }
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
const smooth=(x,a,b)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const centerX=s=>4*Math.sin(s/70)+5*smooth(s,520,620)*Math.sin((s-520)/28);
const centerY=s=>2.5*Math.sin(s/95);
function section(s){
  const k=[[0,5.5,5],[200,4.5,4.5],[290,9,5],[480,16,6],[580,4,4],[740,4,4],[840,7.5,7.5],[1100,8,8]];
  let i=0; while(i<k.length-2&&s>k[i+1][0])i++;
  const a=k[i],b=k[i+1],t=smooth(s,a[0],b[0]);
  return {w:a[1]+(b[1]-a[1])*t,h:a[2]+(b[2]-a[2])*t};
}
function bounds(s){const q=section(s); return {rx:q.w*.72,ry:q.h*.72};}
function sectionName(s){return s<220?'CERVIX':s<560?'UTERUS':s<770?'FALLOPIAN TUBE':'AMPULLA';}

const ui={
  menu:document.querySelector('#menu'),
  position:document.querySelector('#position'), speed:document.querySelector('#speed'), distance:document.querySelector('#distance'),
  section:document.querySelector('#section'), event:document.querySelector('#event'), difficulty:document.querySelector('#difficulty'),
  comic:document.querySelector('#comic'), portrait:document.querySelector('#comicPortrait'), speaker:document.querySelector('#comicSpeaker'), bubble:document.querySelector('#comicBubble'),
  result:document.querySelector('#result'), resultTitle:document.querySelector('#resultTitle'), resultText:document.querySelector('#resultText'),
  playAgain:document.querySelector('#playAgain'), back:document.querySelector('#back'), fps:document.querySelector('#fps')
};

let game=null;

class AudioDirector{
  constructor(){this.ctx=null;this.master=null;this.started=false;this.timer=0;}
  start(){
    if(!this.ctx){this.ctx=new AudioContext();this.master=this.ctx.createGain();this.master.gain.value=.12;this.master.connect(this.ctx.destination);}
    this.ctx.resume();
    if(this.started)return; this.started=true;
    let n=0; this.timer=setInterval(()=>{const notes=[110,130.8,146.8,164.8,196,220]; this.tone(notes[n++%notes.length],.42,'triangle',.025);},650);
  }
  tone(freq,duration,type='sine',gain=.04){if(!this.ctx)return;const o=this.ctx.createOscillator(),g=this.ctx.createGain(),now=this.ctx.currentTime;o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(gain,now);g.gain.exponentialRampToValueAtTime(.001,now+duration);o.connect(g).connect(this.master);o.start(now);o.stop(now+duration);}
  boost(){this.tone(330,.12,'sawtooth',.05);setTimeout(()=>this.tone(660,.18,'triangle',.04),60)}
  victory(){[261.6,329.6,392,523.3].forEach((f,i)=>setTimeout(()=>this.tone(f,.55,'triangle',.06),i*120))}
  loss(){[392,330,261.6].forEach((f,i)=>setTimeout(()=>this.tone(f,.45,'sawtooth',.04),i*140))}
  stop(){clearInterval(this.timer);this.timer=0;}
}
class VoiceDirector{
  constructor(){this.last=0;}
  speak(text,rate=1,pitch=1){if(!('speechSynthesis'in window))return;window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.rate=rate;u.pitch=pitch;u.volume=.9;window.speechSynthesis.speak(u);this.last=performance.now();}
  ambient(lines){if(performance.now()-this.last<3200)return;const u=new SpeechSynthesisUtterance(lines[Math.floor(Math.random()*lines.length)]);u.rate=1.1;u.pitch=.8+Math.random()*.4;u.volume=.35;window.speechSynthesis.speak(u);this.last=performance.now();}
}
class Comic{
  constructor(){this.timer=0;}
  show(speaker,line,emoji='🎙️',duration=2200){clearTimeout(this.timer);ui.comic.classList.add('show');ui.portrait.textContent=emoji;ui.speaker.textContent=speaker;ui.bubble.textContent=line;this.timer=setTimeout(()=>ui.comic.classList.remove('show'),duration)}
  async sequence(items,voice){for(const x of items){this.show(x.speaker,x.line,x.emoji,x.duration);voice(x.line);await new Promise(r=>setTimeout(r,x.duration))}ui.comic.classList.remove('show')}
}

function spermGeometry(){
  const g=new THREE.Group();
  const head=new THREE.Mesh(new THREE.SphereGeometry(.14,16,12),new THREE.MeshStandardMaterial({color:0xe9d8d2,roughness:.3})); head.scale.set(.9,.65,1.25); head.position.z=-.55;g.add(head);
  const mid=new THREE.Mesh(new THREE.CylinderGeometry(.045,.035,.28,10),new THREE.MeshStandardMaterial({color:0xf2ad72,roughness:.3}));mid.rotation.x=Math.PI/2;mid.position.z=-.38;g.add(mid);
  const tailGeo=new THREE.BufferGeometry();const pts=[];for(let i=0;i<18;i++)pts.push(new THREE.Vector3(0,0,i*.09));tailGeo.setFromPoints(pts);const tail=new THREE.Line(tailGeo,new THREE.LineBasicMaterial({color:0xf5ded6,transparent:true,opacity:.9}));g.add(tail);
  return g;
}
function addSperm(scene,color=0xffffff,scale=1){const s=spermGeometry();s.scale.setScalar(scale);s.traverse(o=>{if(o.isMesh&&o.material)o.material.color.set(color)});scene.add(s);return s;}

function buildTunnel(scene){
  const group=new THREE.Group();
  const mat=new THREE.MeshPhysicalMaterial({color:0x8e2843,roughness:.55,metalness:0,clearcoat:.35,side:THREE.BackSide});
  for(let i=0;i<80;i++){
    const s=i*13;const q=section(s);const ring=new THREE.Mesh(new THREE.TorusGeometry((q.w+q.h)/2,.22,8,32),mat);
    ring.scale.y=q.h/q.w;ring.position.set(centerX(s),centerY(s),-s);ring.rotation.y=Math.PI/2;group.add(ring);
  }
  scene.add(group);
  const particles=new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({color:0xffc6bd,size:.06,transparent:true,opacity:.45}));
  const p=new Float32Array(1400*3);for(let i=0;i<1400;i++){const s=Math.random()*COURSE;const b=bounds(s);p[i*3]=centerX(s)+rand(-b.rx,b.rx);p[i*3+1]=centerY(s)+rand(-b.ry,b.ry);p[i*3+2]=-s}particles.geometry.setAttribute('position',new THREE.BufferAttribute(p,3));scene.add(particles);
}
function buildEgg(scene){const g=new THREE.Group();const egg=new THREE.Mesh(new THREE.SphereGeometry(3.1,40,28),new THREE.MeshPhysicalMaterial({color:0xffefaa,roughness:.16,clearcoat:.7,emissive:0x5a2a0a,emissiveIntensity:.18}));egg.scale.set(1,1,1.15);g.add(egg);const halo=new THREE.Mesh(new THREE.SphereGeometry(4,24,18),new THREE.MeshBasicMaterial({color:0xffd76a,transparent:true,opacity:.1,side:THREE.BackSide}));g.add(halo);g.position.set(centerX(COURSE-4),centerY(COURSE-4),-(COURSE-4));scene.add(g);return g}
function buildATP(scene){const list=[];for(let i=0;i<24;i++){const s=45+i*((COURSE-100)/24)+rand(-8,8),b=bounds(s);const g=new THREE.Group();const orb=new THREE.Mesh(new THREE.IcosahedronGeometry(.35,1),new THREE.MeshStandardMaterial({color:0xffd72e,emissive:0xff8a00,emissiveIntensity:1.6}));const ring=new THREE.Mesh(new THREE.TorusGeometry(.62,.045,8,20),new THREE.MeshBasicMaterial({color:0xffffb0}));g.add(orb,ring);g.position.set(centerX(s)+rand(-b.rx*.7,b.rx*.7),centerY(s)+rand(-b.ry*.7,b.ry*.7),-s);scene.add(g);list.push({s,g,active:true,u:(g.position.x-centerX(s))/b.rx,v:(g.position.y-centerY(s))/b.ry})}return list}
function buildBackground(scene){const list=[];for(let i=0;i<180;i++){const s=rand(0,COURSE),b=bounds(s),m=addSperm(scene,[0x9cc8ff,0xffb3b3,0xb9a6ff][i%3],.5);m.position.set(centerX(s)+rand(-b.rx*.9,b.rx*.9),centerY(s)+rand(-b.ry*.9,b.ry*.9),-s);list.push({m,s,speed:rand(5.4,8.2),u:rand(-.9,.9),v:rand(-.9,.9),phase:Math.random()*6.28});}return list}

function makeCharacter(scene){const g=new THREE.Group();const skin=new THREE.MeshStandardMaterial({color:0xd89b7b,roughness:.7}),dress=new THREE.MeshStandardMaterial({color:0x4b214b,roughness:.55}),hair=new THREE.MeshStandardMaterial({color:0x241514});
  const head=new THREE.Mesh(new THREE.SphereGeometry(.8,24,18),skin);head.position.y=3.3;g.add(head);
  const h=new THREE.Mesh(new THREE.SphereGeometry(.86,24,18,0,Math.PI*2,0,Math.PI*.62),hair);h.position.set(0,3.55,-.08);g.add(h);
  const torso=new THREE.Mesh(new THREE.CylinderGeometry(.72,1.0,2.3,24),dress);torso.position.y=1.9;g.add(torso);
  const belly=new THREE.Mesh(new THREE.SphereGeometry(1.3,28,22),skin);belly.scale.set(1,1.05,.82);belly.position.set(0,1.2,.58);g.add(belly);
  const legGeo=new THREE.CylinderGeometry(.27,.34,2.2,14);[-.4,.4].forEach(x=>{const l=new THREE.Mesh(legGeo,skin);l.position.set(x,-.2,0);g.add(l)});
  const eyeGeo=new THREE.SphereGeometry(.09,10,8);[-.24,.24].forEach(x=>{const e=new THREE.Mesh(eyeGeo,new THREE.MeshBasicMaterial({color:0x211012}));e.position.set(x,3.32,.72);g.add(e)});
  g.scale.setScalar(1.25);scene.add(g);return g;
}

class Race{
  constructor(levelId){
    this.level=LEVELS[levelId];this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0x25050d);this.scene.fog=new THREE.FogExp2(0x25050d,.024);this.camera=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,.1,300);
    this.audio=new AudioDirector();this.voice=new VoiceDirector();this.comic=new Comic();this.elapsed=0;this.ended=false;this.nextAmbient=5;this.nextMain=4;this.lastRank=4;
    buildTunnel(this.scene);this.egg=buildEgg(this.scene);this.atp=buildATP(this.scene);this.background=buildBackground(this.scene);
    this.scene.add(new THREE.HemisphereLight(0xffcfc5,0x21040b,1.2));const light=new THREE.PointLight(0xff7d79,500,100);light.position.set(0,4,-80);this.scene.add(light);const eggLight=new THREE.PointLight(0xffd26d,900,80);eggLight.position.set(centerX(COURSE-10),centerY(COURSE-10),-(COURSE-10));this.scene.add(eggLight);
    this.player=this.racer('YOU',0,6.9,0xffd45a,1.65);this.rivals=[this.racer('NOVA',-3,this.level.rival[0],0xff7777,1.35),this.racer('RICO',-7,this.level.rival[1],0x73d5ff,1.35),this.racer('MILO',-11,this.level.rival[2],0xc69bff,1.35)];
    this.controls=this.makeControls();
  }
  racer(name,s,base,color,scale){const m=addSperm(this.scene,color,scale);return{name,s,base,speed:base,u:rand(-.3,.3),v:rand(-.3,.3),du:0,dv:0,boost:0,m};}
  makeControls(){const keys=new Set(),stick={x:0,y:0},ring=document.querySelector('#stick'),knob=ring.firstElementChild;let pid=null,ox=0,oy=0;const steer=e=>/^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(e.code);addEventListener('keydown',e=>{if(steer(e)){e.preventDefault();keys.add(e.code);this.audio.start()}});addEventListener('keyup',e=>keys.delete(e.code));const axis=(a,b)=>Number(b.some(k=>keys.has(k)))-Number(a.some(k=>keys.has(k)));const surface=document.querySelector('#game');surface.addEventListener('pointerdown',e=>{pid=e.pointerId;ox=e.clientX;oy=e.clientY;ring.style.display='block';ring.style.left=ox+'px';ring.style.top=oy+'px'});surface.addEventListener('pointermove',e=>{if(e.pointerId!==pid)return;const dx=e.clientX-ox,dy=e.clientY-oy,l=Math.hypot(dx,dy)||1,k=Math.min(1,60/l);stick.x=dx*k/60;stick.y=-dy*k/60;knob.style.transform=`translate(${dx*k}px,${dy*k}px)`});const release=()=>{pid=null;stick.x=stick.y=0;knob.style.transform='';ring.style.display='none'};surface.addEventListener('pointerup',release);surface.addEventListener('pointercancel',release);return()=>{let x=axis(['KeyA','ArrowLeft'],['KeyD','ArrowRight'])+stick.x,y=axis(['KeyS','ArrowDown'],['KeyW','ArrowUp'])+stick.y,l=Math.hypot(x,y)||1;if(l>1){x/=l;y/=l}return{x,y}}}
  updateRival(r,i,dt){const gap=this.player.s-r.s,target=this.level.rival[i],mistake=Math.random()<this.level.mistake*dt;let desired=target;if(gap>0)desired+=this.level.aggression*.28;if(gap<-20)desired-=.05;if(mistake)desired-=rand(.35,1);if(r.boost>0)desired+=2.2;r.speed+=(desired-r.speed)*Math.min(1,dt*1.8);if(Math.random()<.1*dt){r.u+=rand(-.2,.2);r.v+=rand(-.2,.2)}if(Math.abs(gap)<25&&this.level.aggression>.5){r.u+=(this.player.u-r.u)*dt*this.level.aggression*.3;r.v+=(this.player.v-r.v)*dt*this.level.aggression*.25}r.boost=Math.max(0,r.boost-dt);r.s+=Math.max(5.2,r.speed)*dt;const b=bounds(r.s);r.u=clamp(r.u,-.9,.9);r.v=clamp(r.v,-.9,.9);r.m.position.set(centerX(r.s)+r.u*b.rx,centerY(r.s)+r.v*b.ry,-r.s);r.m.rotation.y=-Math.atan(centerX(r.s+1)-centerX(r.s))}
  updatePlayer(dt){const input=this.controls();this.player.du+=input.x*this.level.accel*dt;this.player.dv+=input.y*this.level.accel*dt;this.player.du*=Math.exp(-this.level.drag*dt);this.player.dv*=Math.exp(-this.level.drag*dt);const b=bounds(this.player.s);this.player.u+=this.player.du*dt/b.rx;this.player.v+=this.player.dv*dt/b.ry;const radial=Math.hypot(this.player.u,this.player.v);if(radial>.94){this.player.u*=.94/radial;this.player.v*=.94/radial;this.player.speed-=1.5*dt}this.player.speed+=(6.9-this.player.speed)*dt*.65;this.player.boost=Math.max(0,this.player.boost-dt);this.player.s+=(this.player.speed+(this.player.boost>0?2.6:0))*dt;this.player.m.position.set(centerX(this.player.s)+this.player.u*b.rx,centerY(this.player.s)+this.player.v*b.ry,-this.player.s);this.player.m.rotation.y=-Math.atan(centerX(this.player.s+1)-centerX(this.player.s))}
  collectATP(){for(const b of this.atp){if(!b.active||Math.abs(b.s-this.player.s)>1.5)continue;const q=bounds(b.s),dx=this.player.u-b.u,dy=this.player.v-b.v;if(Math.hypot(dx*q.rx,dy*q.ry)<1.5){b.active=false;b.g.visible=false;this.player.boost=2.6;this.audio.boost();this.comic.show('RACE RADIO','ATP ACQUIRED. NOW MOVE!','⚡',1600);this.voice.speak('ATP acquired. Now move!',1.1,1.2)}}}
  rank(){return [this.player,...this.rivals].sort((a,b)=>b.s-a.s).indexOf(this.player)+1}
  mainLine(rank){const l=rank===1?['WE HAVE A LEADER!','BRO IS LOCKED IN!','HE THINKS HE IS HIM!']:rank===2?['THE LEADER IS RIGHT THERE!','ONE BOOST AND YOU ARE FIRST!']:rank===3?['YOU ARE GETTING COOKED!','BRO, WAKE UP!']:['BRO... YOU ARE FOURTH.','EVERYBODY IS PASSING YOU!'];return l[Math.floor(Math.random()*l.length)]}
  async finish(){if(this.ended)return;this.ended=true;const winner=[this.player,...this.rivals].sort((a,b)=>b.s-a.s)[0];const won=winner===this.player;this.audio.stop();if(won){this.audio.victory();this.comic.show('RACE RADIO','HE DID IT. FERTILIZATION ACHIEVED!','🏆',2200);this.voice.speak('He did it. Fertilization achieved!',.95,1.15);await new Promise(r=>setTimeout(r,2300));await this.endCharacter(true,winner)}else{this.audio.loss();this.comic.show(winner.name,'Looks like I beat you to the egg. Ouch.','💀',2200);this.voice.speak(`Looks like ${winner.name} beat you to the egg. Ouch.`,.98,.85);await new Promise(r=>setTimeout(r,2300));await this.endCharacter(false,winner)}}
  async endCharacter(won,winner){ui.result.classList.add('show');ui.resultTitle.textContent=won?'FERTILIZATION ACHIEVED':'YOU LOST';ui.resultText.textContent=won?'You won the race. Now meet the consequences.':`${winner.name} reached the egg first.`;const c=makeCharacter(this.scene);c.position.set(centerX(COURSE-15),centerY(COURSE-15)-1.5,-(COURSE-15));if(won){c.scale.setScalar(.001);for(let i=0;i<45;i++){c.scale.setScalar(.001+1.25*i/45);await new Promise(r=>setTimeout(r,18))}}const lines=won?[{speaker:'HER',line:'So... you actually made it first?',emoji:'😏',duration:2400},{speaker:'HER',line:'Two hundred million competitors. And somehow you were the one.',emoji:'😉',duration:3000},{speaker:'HER',line:'Well... congratulations. You unlocked fatherhood.',emoji:'😂',duration:3000}]:[{speaker:'HER',line:'Oh... you did not make it.',emoji:'😬',duration:2300},{speaker:'HER',line:'I was rooting for you. Kind of.',emoji:'😏',duration:2500},{speaker:'HER',line:`Maybe next time, ${winner.name} will not steal your spotlight.`,emoji:'😂',duration:3000}];await this.comic.sequence(lines,x=>this.voice.speak(x,1,won?1.15:1.05));ui.resultText.textContent=won?'200,000,000 started. One won. Good luck, dad.':`${winner.name} got there first. At least the rematch is free.`}
  tick(dt,t){if(this.ended)return;this.elapsed+=dt;this.audio.start();this.updatePlayer(dt);this.rivals.forEach((r,i)=>this.updateRival(r,i,dt));this.collectATP();this.background.forEach(r=>{r.s+=r.speed*dt;if(r.s>COURSE+30)r.s=0;const b=bounds(r.s);r.m.position.set(centerX(r.s)+r.u*b.rx,centerY(r.s)+r.v*b.ry,-r.s);r.m.rotation.y=-Math.atan(centerX(r.s+1)-centerX(r.s))});const racers=[this.player,...this.rivals].sort((a,b)=>b.s-a.s),rank=racers.indexOf(this.player)+1;ui.position.textContent='#'+rank;ui.speed.textContent=Math.round((this.player.speed+(this.player.boost>0?2.6:0))*10)+' μm/s';ui.distance.textContent=Math.round(Math.max(0,(1-this.player.s/COURSE)*100))+'%';ui.section.textContent=sectionName(this.player.s);ui.event.textContent=rank===1?'LEADING':rank===4?'FALLING BEHIND':'RACING';if(rank!==this.lastRank){this.lastRank=rank;this.comic.show('RACE RADIO',this.mainLine(rank),'🎙️',1700);this.voice.speak(this.mainLine(rank),1.1,.95)}if(this.elapsed>this.nextMain){this.nextMain=this.elapsed+7;this.comic.show('RACE RADIO',this.mainLine(rank),'🎙️',1700);this.voice.speak(this.mainLine(rank),1.1,.95)}if(this.elapsed>this.nextAmbient){this.nextAmbient=this.elapsed+rand(5,10);this.voice.ambient(['MOVE!','BRO, GO!','GET THE ATP!','HE IS PASSING US!','NO WAY!','WHO LET HIM COOK?','HE IS FAST!'])}const p=clamp((this.player.s-COURSE*.82)/(COURSE*.18),0,1);this.egg.scale.setScalar(.1+p*.9);if(racers[0].s>=COURSE)void this.finish();const camS=Math.max(0,this.player.s-7),b=bounds(camS),ease=1-Math.exp(-6*dt);this.camera.position.x+=(centerX(camS)+this.player.u*b.rx-this.camera.position.x)*ease;this.camera.position.y+=(centerY(camS)+this.player.v*b.ry+1.6-this.camera.position.y)*ease;this.camera.position.z=-camS;const lookS=Math.min(COURSE,this.player.s+13);this.camera.lookAt(centerX(lookS),centerY(lookS),-lookS);this.camera.fov+=(70+(this.player.boost>0?9:0)-this.camera.fov)*ease;this.camera.updateProjectionMatrix()}
}

class App{
  constructor(){this.renderer=new THREE.WebGLRenderer({canvas:document.querySelector('#game'),antialias:true,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));this.renderer.setSize(innerWidth,innerHeight,false);this.race=null;this.last=performance.now();this.frames=0;this.fpsTime=this.last;this.bind();addEventListener('resize',()=>this.resize());this.loop=this.loop.bind(this);requestAnimationFrame(this.loop)}
  bind(){document.querySelectorAll('#menu button').forEach(b=>b.addEventListener('click',()=>this.start(b.dataset.level)));ui.playAgain.onclick=()=>location.reload();ui.back.onclick=()=>location.reload()}
  start(level){ui.menu.classList.add('hidden');ui.back.style.display='block';ui.difficulty.textContent=LEVELS[level].name.toUpperCase();this.race=new Race(level);this.resize()}
  resize(){this.renderer.setSize(innerWidth,innerHeight,false);if(this.race){this.race.camera.aspect=innerWidth/innerHeight;this.race.camera.updateProjectionMatrix()}}
  loop(now){const dt=Math.min(.05,(now-this.last)/1000);this.last=now;if(this.race)this.race.tick(dt,now/1000);if(this.race)this.renderer.render(this.race.scene,this.race.camera);this.frames++;if(now-this.fpsTime>700){ui.fps.textContent=Math.round(this.frames*1000/(now-this.fpsTime))+' FPS';this.frames=0;this.fpsTime=now}requestAnimationFrame(this.loop)}
}
new App();
