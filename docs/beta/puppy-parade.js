(() => {
  'use strict';

  const names = ['field','mama','mama-eat','mama-sleep','tan','tan-eat','tan-sleep',
    'patch','patch-eat','patch-sleep','puppy-home','grass-floor-tunnel','ball','bed','pool','bone','march','walk-cycle'];
  const strideFrames = {
    'mama-front-0':[39,4,151,224],
    'mama-front-1':[267,4,156,224],
    'mama-front-2':[499,4,151,224],
    'mama-front-3':[727,4,155,224],
    'tan-front-0':[48,234,133,224],
    'tan-front-1':[276,234,137,224],
    'tan-front-2':[508,234,133,224],
    'tan-front-3':[736,234,138,224],
    'patch-front-0':[46,464,137,224],
    'patch-front-1':[273,464,143,224],
    'patch-front-2':[506,464,137,224],
    'patch-front-3':[733,464,143,224],
    'mama-side-0':[3,763,224,155],
    'mama-side-1':[233,752,224,166],
    'mama-side-2':[463,757,224,161],
    'mama-side-3':[693,760,224,158],
    'tan-side-0':[3,1000,224,148],
    'tan-side-1':[233,992,224,156],
    'tan-side-2':[463,998,224,150],
    'tan-side-3':[693,998,224,150],
    'patch-side-0':[3,1229,224,149],
    'patch-side-1':[233,1219,224,159],
    'patch-side-2':[463,1225,224,153],
    'patch-side-3':[693,1226,224,152],
    'mama-back-0':[52,1384,126,224],
    'mama-back-1':[282,1384,126,224],
    'mama-back-2':[513,1384,123,224],
    'mama-back-3':[742,1384,126,224],
    'tan-back-0':[53,1614,123,224],
    'tan-back-1':[283,1614,124,224],
    'tan-back-2':[514,1614,122,224],
    'tan-back-3':[741,1614,127,224],
    'patch-back-0':[54,1844,121,224],
    'patch-back-1':[282,1844,125,224],
    'patch-back-2':[515,1844,119,224],
    'patch-back-3':[743,1844,124,224]
  };
  const marchFrames = {
    'mama-front':[46,6,185,270],
    'tan-front':[41,284,195,270],
    'patch-front':[44,562,190,270],
    'mama-back':[621,6,148,270],
    'tan-back':[618,284,154,270],
    'patch-back':[619,562,151,270]
  };
  const dishes = [
    ['#d64738','#8e2322','#ffd6a4'],
    ['#e7a71e','#966513','#fff1ac'],
    ['#387fd7','#215187','#c5efff'],
    ['#80a84b','#416a30','#e0f29b'],
    ['#a467c1','#6e4388','#f2d3ff'],
    ['#db8446','#92532d','#ffdaae'],
    ['#39a3c3','#1d657f','#aeecfb']
  ];
  const waterBowl = dishes.length-1;
  const arrowKeys = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  const shortcuts = {f:'food',b:'ball',t:'tunnel',k:'kennel',s:'bed',w:'pool',e:'bone'};
  const startingSpots = [[.49,.65],[.24,.72],[.64,.63],[.33,.86],[.71,.89],[.80,.59]];
  const bedSpots = [[0,.20],[-.31,.20],[.31,.20],[-.27,.51],[0,.51],[.27,.51]];
  const poolSpots = [[-.52,.02],[-.40,.50],[-.19,.68],[.10,.72],[.35,.56],[.53,.08]];
  const clamp = (value,min,max) => Math.min(max,Math.max(min,value));
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);

  function mount({room,app,hint:showHint,speak:voice,isBlocked,defaultHint,demoState}) {
    const canvas = room.querySelector('canvas');
    const ctx = canvas.getContext('2d',{alpha:false});
    const status = room.querySelector('[role="status"]');
    const retry = room.querySelector('button');
    const keys = new Set();
    let art, loading, active = false, frame = 0, last = 0;
    let width = 0, height = 0, ratio = 1, short = 0, mamaWidth = 0;
    let dogs = [], stations, balls = [], treats = [], clock = 0, refillIn = 0;
    let pointer = null, destination = null, pack = null, visit = null, resting = null;
    let emptyBowls = new Set();
    const demo = window.SaNaHabitatDemo.mount({room,ctx,speak:voice,onState:demoState,
      ready:()=>active&&Boolean(art)&&!isBlocked(),
      capture:()=>({dogs,balls,treats,clock,refillIn,destination,pack,visit,resting,emptyBowls}),
      practice:()=>{releasePointer();keys.clear();resetFarm();},
      restore(saved){
        pointer=null;
        ({dogs,balls,treats,clock,refillIn,destination,pack,visit,resting,emptyBowls}=saved);
      }
    });
    const hint = words => { if (!demo.active) showHint(words); };
    const speak = words => { if (!demo.active) voice(words); };

    async function loadSprite(name) {
      const source = './puppy-parade-art/'+name+'.webp';
      for (const suffix of ['', '?sana_retry=v431']) {
        const img = new Image();
        let timer;
        try {
          img.src = source+suffix;
          await Promise.race([
            img.decode(),
            new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('The artwork took too long to load.')),16000);})
          ]);
          return [name,img];
        } catch (error) {
          img.removeAttribute('src');
          if (suffix) throw error;
        } finally {
          clearTimeout(timer);
        }
      }
    }

    function loadArt() {
      if (art || loading) return;
      status.hidden = false;
      status.textContent = 'Getting the puppy farm ready…';
      retry.hidden = true;
      loading = Promise.all(names.map(loadSprite)).then(entries => {
        art = Object.fromEntries(entries);
        if (width && height) stations = measureStations();
        status.hidden = true;
        schedule();
      }).catch(() => {
        status.textContent = 'The puppy farm could not load.';
        retry.hidden = false;
      }).finally(() => { loading = null; });
    }

    function at(u,v) {
      return {x:u*width,y:v*height};
    }

    function measureStations() {
      const portrait = width < height*.88;
      const compactLandscape = !portrait && height<370;
      const bowl = clamp(short*.087,24,64);
      const tunnel = Math.min(mamaWidth*2.60,width*(portrait?.54:.31),height*.62);
      const ballSize = clamp(short*.105,40,82);
      const boneSize = clamp(short*.10,34,65);
      const tunnelSpots = portrait ? [[.30,.505],[.74,.72],[.54,.88]]
        : [[.52,.39],[.55,.86],[.855,compactLandscape?.54:.47]];
      const boneSpots = portrait ? [[.12,.30],[.88,.55],[.40,.58],[.11,.86],[.70,.94]]
        : [[.12,.59],[.33,.62],[.37,.91],[.72,.57],[.94,.90]];
      const ballSpots = portrait ? [[.09,.55],[.93,.32],[.90,.93]]
        : compactLandscape ? [[.34,.75],[.33,.56],[.74,.63]]
        : [[.34,.79],[.40,.58],[.963,.73]];
      const fit = app.classList.contains('playroom-fit');
      const plateFloor = height-(fit ? Math.max(64,bowl*.46+8) : bowl*.46+8);
      const frontRow = Math.min(height*.952,plateFloor);
      const secondRow = Math.min(height*.902,frontRow-bowl*.76);
      const foodSpots = portrait
        ? [[.16,frontRow],[.305,frontRow],[.445,frontRow],[.23,secondRow],[.49,secondRow],[.76,secondRow]]
        : [[.122,height*.952],[.226,height*.955],[.314,height*.931],
           [.688,height*.928],[.786,height*.927],[.87,height*.927]];
      const bedSize = Math.min(clamp(short*.54,150,410),width*(portrait?.49:.50));
      const poolSize = clamp(short*.42,125,324);
      const aspect = (name,fallback) => art ? art[name].height/art[name].width : fallback;
      const prop = (name,p,size) => ({
        x:clamp(p.x,size*.50+5,width-size*.50-5),y:p.y,size,height:size*aspect(name,.60)
      });
      const tunnelAspect = .48;
      const homeAspect = aspect('puppy-home',.42);
      const poolAspect = aspect('pool',.60);
      const homeSize = Math.min(width*.92,Math.max(tunnel*1.23,tunnel*.60/homeAspect,
        compactLandscape ? poolSize*poolAspect/(.90*homeAspect) : 0));
      const home = prop('puppy-home',at(portrait ? .50 : .18,portrait ? .231 : .445),homeSize);
      home.y = Math.max(home.y,home.height+4);
      const fitProp = (preferred,propAspect) => Math.min(preferred,home.size*.90,home.height*.90/propAspect);
      return {
        home,
        kennels:[-.237,.226].map(side=>({
          x:home.x+home.size*side,y:home.y-home.height*.075,size:home.size*.25
        })),
        bowls:dishes.map((color,index) => {
          if (index===waterBowl) return {
            x:Math.max(width*(portrait?.079:.044),bowl*.57+7),
            y:height*(portrait?.249:.538),size:bowl,color
          };
          const [u,y] = foodSpots[index];
          return {x:width*u,y:Math.min(y,plateFloor),size:bowl*(index===0?1.23:1),color};
        }),
        tunnels:tunnelSpots.map(([u,v],index) => {
          const w = tunnel*(portrait&&index===2?.96:1);
          const h = w*tunnelAspect;
          const safe = Math.max(w*.5+5,w*.337+mamaWidth*.52+6);
          const besideHome = !portrait && index===0 ? home.x+home.size*.50+w*.46 : 0;
          const x = clamp(Math.max(width*u,besideHome),safe,width-safe);
          const y = clamp(height*v,h+4,height-mamaWidth*.82-8);
          return {x,y,size:w,height:h,length:w*.67+h*.47,
            mouths:[-.335,.324].map(side=>({x:x+w*side,y:y-h*.158,centerY:y-h*.398,rx:w*.122,ry:h*.24}))};
        }),
        bed:prop('bed',at(portrait ? .23 : .18,portrait ? .675 : .88),fitProp(bedSize,aspect('bed',.46))),
        pool:prop('pool',at(portrait ? .79 : compactLandscape ? .875 : .82,
          portrait ? .535 : compactLandscape ? .79 : .83),fitProp(poolSize,poolAspect)),
        bones:boneSpots.map(([u,v])=>({...at(u,v),size:fitProp(boneSize,aspect('bone',.89))})),
        balls:ballSpots.map(([u,v],index)=>({...at(u,v),size:fitProp(ballSize,aspect('ball',1.02)),hue:[0,158,273][index]}))
      };
    }

    const size = dog => dog.adult ? mamaWidth : mamaWidth*.55;
    const travelSpeed = () => mamaWidth*1.51;
    const dogHeight = dog => size(dog)*art[dog.name].height/art[dog.name].width;

    function waterGeometry() {
      const p = stations.pool;
      return {x:p.x,y:p.y-p.height*.50,rx:p.size*.363,ry:p.height*.307};
    }

    function inPool(point) {
      const {x,y,rx,ry} = waterGeometry();
      return ((point.x-x)/rx)**2 + ((point.y-y)/ry)**2 <= 1;
    }

    function inside(p,dog) {
      const w = size(dog);
      return {x:clamp(p.x,w*.52+4,width-w*.52-4),y:clamp(p.y,w*.86+5,height-6)};
    }

    function insideBall(p,ball) {
      const radius = ball.size*.54;
      return {x:clamp(p.x,radius,width-radius),y:clamp(p.y,radius,height-radius)};
    }

    function resize() {
      if (!active) return;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const density = Math.min(2,window.devicePixelRatio||1);
      if (!w || !h || (w === width && h === height && density === ratio)) return;
      demo.stop();
      const oldW = width, oldH = height;
      width = w;
      height = h;
      ratio = density;
      short = Math.min(w,h);
      mamaWidth = clamp(short*.29,58,143);
      canvas.width = Math.round(w*ratio);
      canvas.height = Math.round(h*ratio);
      ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
      stations = measureStations();
      treats.forEach((treat,i)=>Object.assign(treat,stations.bones[i]));
      if (oldW && oldH) {
        const scale = p => ({x:p.x*w/oldW,y:p.y*h/oldH});
        for (const dog of dogs) {
          Object.assign(dog,inside(scale(dog),dog));
          if (dog.goal) dog.goal = inside(scale(dog.goal),dog);
        }
        if (destination) destination = scale(destination);
        if (pointer) {
          Object.assign(pointer,scale(pointer));
          if (pointer.route) pointer.route = pointer.route.map(scale);
        }
        if (pack) pack.route = pack.route.map(scale);
        balls.forEach((ball,index)=>{
          ball.size = stations.balls[index].size;
          Object.assign(ball,insideBall(scale(ball),ball));
          if (ball.target) ball.target = scale(ball.target);
        });
      }
      schedule();
    }

    function step(actor,goal,speed,dt) {
      const dx = goal.x-actor.x, dy = goal.y-actor.y;
      const remaining = Math.hypot(dx,dy), travel = Math.min(remaining,speed*dt);
      if (travel) {
        actor.x += dx*travel/remaining;
        actor.y += dy*travel/remaining;
      }
      return remaining-travel;
    }

    function walk(dog,goal,speed,dt) {
      const target = inside(goal,dog);
      const dx = target.x-dog.x, dy = target.y-dog.y;
      const before = distance(dog,target);
      const acceleration = mamaWidth*4.8;
      const surfaceSpeed = inPool(dog)?speed*.61:speed;
      const desiredSpeed = Math.min(surfaceSpeed,Math.sqrt(2*acceleration*before));
      if (before) {
        const ux = dx/before, uy = dy/before;
        if (ux*dog.headingX+uy*dog.headingY<.25) dog.pace *= .58;
        dog.headingX = ux;
        dog.headingY = uy;
      }
      dog.pace = clamp(desiredSpeed,dog.pace-acceleration*dt,dog.pace+acceleration*dt);
      const left = step(dog,target,dog.pace,dt);
      if (left<.5) dog.pace = 0;
      const travelled = before-left;
      dog.moving = travelled > .18;
      if (travelled) footfall(dog,dx,dy,travelled);
      return left;
    }

    function footfall(dog,dx,dy,travelled) {
      const turnThreshold = dog.view==='side' ? .82 : 1.22;
      if (Math.abs(dx)>Math.abs(dy)*turnThreshold) {
        dog.view = 'side';
        dog.facing = Math.sign(dx);
      } else {
        dog.view = dy<0 ? 'back' : 'front';
      }
      const stepLength = size(dog)*(dog.adult?.43:.61);
      dog.stride = (dog.stride+travelled/stepLength*2)%4;
    }

    function roam(dog,dt) {
      if (!dog.goal || distance(dog,dog.goal)<3) {
        dog.goal = inside(at(.07+Math.random()*.86,.30+Math.random()*.64),dog);
      }
      walk(dog,dog.goal,clamp(short*.068,15,59),dt);
    }

    function gather() {
      if (pack) {
        pack.idle = 0;
        return;
      }
      const mama = dogs[0];
      const end = inside({x:mama.x>width*.5?0:width,y:mama.y>height*.65?height*.38:height},dogs[1]);
      pack = {count:0,joinDelay:0,idle:0,route:[end,{x:mama.x,y:mama.y}]};
    }

    function queueSpots(leader,route,spacing) {
      if (distance(leader,route.at(-1))>3) route.push({x:leader.x,y:leader.y});
      const targets = [];
      let from = leader, accumulated = 0, index = route.length-1;
      while (index>=0 && targets.length<5) {
        const to = route[index--];
        const segment = distance(from,to);
        while (segment && targets.length<5 && accumulated+segment >= spacing*(targets.length+1.32)) {
          const fraction = (spacing*(targets.length+1.32)-accumulated)/segment;
          targets.push({x:from.x+(to.x-from.x)*fraction,y:from.y+(to.y-from.y)*fraction});
        }
        accumulated += segment;
        from = to;
      }
      if (index>0) route.splice(0,index+1);
      while (targets.length<5) targets.push(from);
      return targets;
    }

    function follow(dt,skip) {
      const [mama,...pups] = dogs;
      if (!pack) {
        for (const dog of pups) if (dog!==skip && dog.treat==null && dog.ball==null) roam(dog,dt);
        return;
      }
      const spacing = Math.min(mamaWidth*.49,Math.hypot(width,height)*.073);
      const spots = queueSpots(mama,pack.route,spacing);
      pack.joinDelay = Math.max(0,pack.joinDelay-dt);
      const activeCount = pack.count+Number(pack.joinDelay===0);
      pups.forEach((dog,index) => {
        if (dog===skip || dog.treat!=null || dog.ball!=null) return;
        if (index>=activeCount) {
          roam(dog,dt);
          return;
        }
        const left = walk(dog,spots[index],travelSpeed()*1.26,dt);
        if (index===pack.count && left<9) {
          pack.count++;
          pack.joinDelay = .17;
        }
      });
    }

    function wake() {
      resting = null;
      for (const dog of dogs) {
        if (dog.kennel!=null) {
          const house = stations.kennels[dog.kennel];
          Object.assign(dog,inside({x:house.x+(dog.index%3-1)*size(dog)*.56,y:house.y+size(dog)*.44},dog));
        }
        if (dog.onBed) {
          const bed = stations.bed;
          const [offset,depth] = bedSpots[dog.index];
          Object.assign(dog,inside({x:bed.x+offset*bed.size,y:bed.y+size(dog)*(.2+depth)},dog));
        }
        dog.kennel = null;
        dog.onBed = false;
        dog.hidden = false;
        dog.pose = '';
        dog.goal = null;
        dog.pace = 0;
      }
    }

    function clearVisit() {
      if (visit?.kind==='tunnel') {
        const route = tunnelRoute();
        for (const dog of dogs) {
          const phase = visit.passages[dog.index].phase;
          const mouth = phase==='emerge' ? route.exit : route.entry;
          if (['enter','covered','emerge'].includes(phase)) Object.assign(dog,outsideMouth(mouth,dog));
        }
      }
      if (resting || ['kennel','bed','tunnel'].includes(visit?.kind)) wake();
      for (const dog of dogs) dog.pose = '';
      visit = null;
    }

    function cancelChases() {
      for (const ball of balls) ball.target = ball.chaser = null;
      for (const treat of treats) {
        if (treat.chaser) treat.chaser.pose = '';
        treat.chaser = null;
        treat.chew = 0;
      }
      for (const dog of dogs) dog.treat = dog.ball = null;
    }

    function availablePuppies() {
      return dogs.slice(1).filter(dog=>!dog.hidden && dog.ball==null && dog.treat==null);
    }

    function fetchBone(index) {
      const treat = treats[index];
      if (!treat || treat.cooldown>0 || treat.chaser) return;
      if (resting || visit) clearVisit();
      const candidates = availablePuppies();
      candidates.sort((a,b)=>distance(a,treat)-distance(b,treat));
      const dog = candidates[0];
      if (!dog) return;
      treat.chaser = dog;
      dog.treat = index;
      hint('Catch the bone-shaped treat!');
    }

    function fetchBall(index) {
      const ball = balls[index];
      if (!ball || ball.chaser) return;
      if (resting || visit) clearVisit();
      const candidates = availablePuppies();
      candidates.sort((a,b)=>distance(a,ball)-distance(b,ball));
      const dog = candidates[0];
      if (!dog) return;
      ball.chaser = dog;
      dog.ball = index;
      const direction = ball.x>width*.61?-1:1;
      ball.target = {
        x:clamp(ball.x+direction*short*.22,ball.size,width-ball.size),
        y:clamp(ball.y-short*.048,height*.36,height*.94)
      };
      hint('Fetch the ball!');
    }

    function startVisit({kind,index=0,reverse=false}) {
      if (kind==='bone') {
        fetchBone(index);
        return;
      }
      if (kind==='ball') {
        fetchBall(index);
        return;
      }
      if (['kennel','bed'].includes(kind) && (resting===kind || visit?.kind===kind)) {
        clearVisit();
        pack = null;
        hint(defaultHint);
        return;
      }
      clearVisit();
      destination = null;
      cancelChases();
      if (kind==='food') {
        emptyBowls.clear();
        refillIn = 0;
      }
      gather();
      visit = {kind,station:index,phase:'approach',elapsed:0};
      if (kind==='tunnel') {
        visit.reverse = reverse;
        visit.passages = dogs.map((_,i)=>({phase:i?'queued':'approach',progress:0}));
      }
      const notices = {food:'Find your own food plate.',tunnel:reverse?'Enter blue. Come out red.':'Enter red. Come out blue.',
        kennel:'Time to rest in the puppy home.',bed:'Nap time together on the big bed.',pool:'Come to the pool for a drink.'};
      hint(notices[kind]);
    }

    function finishVisit(message) {
      visit = null;
      pack = null;
      for (const dog of dogs) {
        dog.pose = '';
        dog.goal = null;
      }
      hint(message);
    }

    function eat(dt) {
      const speed = travelSpeed();
      let arrived = true;
      for (const dog of dogs) {
        const plate = stations.bowls[dog.index];
        const dogWidth = size(dog);
        const face = dog.adult && plate.x>dogWidth*.98+4 ? 1 : -1;
        const spot = {x:plate.x-face*dogWidth*.46,y:plate.y+plate.size*.13};
        if (walk(dog,spot,speed,dt)>5) {
          arrived = false;
          continue;
        }
        dog.facing = face;
        dog.moving = false;
      }
      if (!arrived) return;
      if (visit.phase==='approach') {
        visit.phase = 'eating';
        hint('Everyone has a plate. Time to eat!');
        speak('Time to eat!');
      }
      for (const dog of dogs) dog.pose = 'eat';
      visit.elapsed += dt;
      if (visit.elapsed<2.65) return;
      for (const dog of dogs) emptyBowls.add(dog.index);
      refillIn = 7.5;
      startVisit({kind:'pool'});
    }

    function tunnelRoute() {
      const tunnel = stations.tunnels[visit.station];
      const entry = tunnel.mouths[Number(visit.reverse)], exit = tunnel.mouths[Number(!visit.reverse)];
      return {tunnel,entry,exit};
    }

    function outsideMouth(mouth,dog) {
      return inside({x:mouth.x,y:mouth.y+dogHeight(dog)*1.02},dog);
    }

    function crossMouth(dog,mouth,passage,entering,dt) {
      const near = outsideMouth(mouth,dog).y;
      const under = mouth.y-mouth.ry*.62;
      const length = near-under;
      const travelled = Math.min(length*(1-passage.progress),travelSpeed()*.78*dt);
      passage.progress += travelled/length;
      if (passage.progress>1-1e-7) passage.progress = 1;
      dog.x = mouth.x;
      dog.y = near+(under-near)*(entering?passage.progress:1-passage.progress);
      dog.moving = travelled>.05;
      if (travelled) footfall(dog,0,entering?-1:1,travelled);
    }

    function throughTunnel(dt) {
      const {tunnel,entry,exit} = tunnelRoute();
      const speed = travelSpeed(), direction = Math.sign(exit.x-entry.x);
      const passages = visit.passages;
      for (const dog of dogs) {
        const i = dog.index, stage = passages[i], before = passages[i-1];
        if (stage.phase==='queued') {
          if (['covered','emerge','leave','done'].includes(before.phase)) stage.phase = 'approach';
          else {
            const atDoor = outsideMouth(entry,dog);
            walk(dog,{x:atDoor.x-direction*mamaWidth*.24*i,y:atDoor.y+mamaWidth*.12*i},speed,dt);
            continue;
          }
        }
        if (stage.phase==='approach') {
          if (walk(dog,outsideMouth(entry,dog),speed,dt)<=3) stage.phase = 'enter';
        } else if (stage.phase==='enter') {
          crossMouth(dog,entry,stage,true,dt);
          if (stage.progress===1) {
            dog.hidden = true;
            stage.phase = 'covered';
            stage.progress = 0;
          }
        } else if (stage.phase==='covered') {
          const t = stage.progress = Math.min(1,stage.progress+speed*.90*dt/tunnel.length);
          dog.x = entry.x+(exit.x-entry.x)*t;
          dog.y = entry.y-entry.ry*.62-4*t*(1-t)*tunnel.height*.69;
          if (t===1) {
            dog.hidden = false;
            dog.pace = 0;
            dog.view = 'front';
            stage.phase = 'emerge';
            stage.progress = 0;
          }
        } else if (stage.phase==='emerge') {
          crossMouth(dog,exit,stage,false,dt);
          if (stage.progress===1) stage.phase = 'leave';
        } else if (stage.phase==='leave') {
          const near = outsideMouth(exit,dog);
          const away = {x:near.x+direction*mamaWidth*(.39+.18*i),y:near.y+mamaWidth*(.13+i%3*.22)};
          if (walk(dog,away,speed,dt)<5) {
            dog.moving = false;
            stage.phase = 'done';
          }
        }
      }
      if (passages.every(stage=>stage.phase==='done')) finishVisit('Everyone came out the other side!');
    }

    function toKennels(dt) {
      let arrived = true;
      for (const dog of dogs) {
        if (dog.kennel!=null) continue;
        const index = dog.index<3 ? 0 : 1;
        const house = stations.kennels[index];
        const door = {x:house.x+(dog.index%3-1)*house.size*.14,y:house.y-house.size*.045};
        if (walk(dog,door,travelSpeed(),dt)<5) {
          dog.kennel = index;
          dog.hidden = true;
        } else arrived = false;
      }
      if (arrived) {
        finishVisit('Tap the puppy home to call them out.');
        resting = 'kennel';
      }
    }

    function bedPlace(dog) {
      const bed = stations.bed, [across,depth] = bedSpots[dog.index];
      return {x:bed.x+across*bed.size,y:bed.y-depth*bed.height};
    }

    function toBed(dt) {
      let occupied = 0;
      for (const dog of dogs) {
        if (!dog.onBed && walk(dog,bedPlace(dog),travelSpeed(),dt)<5) {
          dog.onBed = dog.hidden = true;
        }
        if (dog.onBed) occupied++;
      }
      if (occupied===dogs.length) {
        finishVisit('All asleep. Tap the bed to wake them.');
        resting = 'bed';
      }
    }

    function drinkTogether(dt) {
      const pool = stations.pool, water = waterGeometry();
      let arrived = true;
      for (const dog of dogs) {
        const [across,depth] = poolSpots[dog.index];
        const goal = {x:water.x+across*pool.size,y:water.y+depth*pool.size*.46};
        if (walk(dog,goal,travelSpeed(),dt)>5) arrived = false;
        dog.facing = across<0 ? 1 : -1;
      }
      if (!arrived) {
        for (const dog of dogs) dog.pose = '';
        return;
      }
      if (!visit.elapsed) {
        hint('Water time! Everyone drinks together.');
        speak('Water time!');
      }
      for (const dog of dogs) {
        dog.pose = 'eat';
        dog.moving = false;
      }
      visit.elapsed += dt;
      if (visit.elapsed>2.5) finishVisit('All done! Choose where to play next.');
    }

    function updateTreats(dt) {
      for (const treat of treats) {
        const dog = treat.chaser;
        if (!dog) continue;
        if (treat.chew>0) {
          treat.chew -= dt;
          if (treat.chew>0) continue;
          dog.pose = '';
          dog.treat = null;
          treat.chaser = null;
          if (!treats.some(item=>item.chaser)) hint(defaultHint);
          continue;
        }
        const side = dog.x<treat.x ? -1 : 1;
        const spot = {x:treat.x+side*size(dog)*.44,y:treat.y+size(dog)*.08};
        if (walk(dog,spot,travelSpeed()*1.10,dt)>5) continue;
        dog.pose = 'eat';
        dog.facing = -side;
        dog.moving = false;
        treat.cooldown = 8;
        treat.chew = .72;
      }
    }

    function updateBall(ball,dt) {
      if (pointer?.ball===ball) return;
      if (ball.target) {
        const previous = {x:ball.x,y:ball.y};
        const left = step(ball,ball.target,clamp(short*.535,72.5,225),dt);
        ball.spin += distance(previous,ball)/(ball.size*.5) * Math.sign(ball.x-previous.x);
        if (left<1) ball.target = null;
      }
      if (!ball.chaser) return;
      const dog = ball.chaser;
      const target = {x:ball.x+(dog.x<ball.x?-1:1)*size(dog)*.46,y:ball.y+ball.size*.19};
      const left = walk(dog,target,travelSpeed()*1.12,dt);
      if (left<6 && !ball.target) {
        dog.ball = null;
        ball.chaser = null;
        if (!balls.some(item=>item.chaser) && !treats.some(item=>item.chaser)) hint(defaultHint);
      }
    }

    function dragBall(p) {
      const {ball,x,y} = pointer;
      const next = insideBall({x:p.x+x,y:p.y+y},ball);
      const travelled = distance(next,ball);
      if (!pointer.moved) {
        if (travelled<5) return;
        clearVisit();
        cancelChases();
        pack = destination = null;
        pointer.moved = true;
        const spacing = Math.min(mamaWidth*.46,Math.hypot(width,height)*.062);
        const tail = spacing*6.32/travelled;
        pointer.route = [{x:ball.x-(next.x-ball.x)*tail,y:ball.y-(next.y-ball.y)*tail},{x:ball.x,y:ball.y}];
        pointer.spacing = spacing;
        hint('The puppies follow the ball. Let go to let them roam.');
      }
      const dx = next.x-ball.x, dy = next.y-ball.y;
      ball.spin += travelled/(ball.size*.5)*Math.sign(Math.abs(dx)>=Math.abs(dy)?dx:dy);
      Object.assign(ball,next);
    }

    function nearbyStation(position) {
      if (inPool(position)) return {kind:'pool'};
      const candidates = [
        ...stations.bowls.map((p,index)=>({kind:index===waterBowl?'pool':'food',p,reach:p.size*.56})),
        {kind:'kennel',p:stations.kennels[0],reach:stations.kennels[0].size*.36},
        {kind:'kennel',p:stations.kennels[1],reach:stations.kennels[1].size*.36},
        {kind:'bed',p:{x:stations.bed.x,y:stations.bed.y-stations.bed.height*.48},reach:stations.bed.height*.47},
        ...stations.tunnels.flatMap((pipe,index)=>pipe.mouths.map((p,side)=>({kind:'tunnel',index,reverse:side===1,p,reach:p.rx*.94})))
      ];
      return candidates.find(({p,reach}) => distance(position,p)<reach);
    }

    function update(dt) {
      const mama = dogs[0];
      if (refillIn>0) {
        refillIn = Math.max(0,refillIn-dt);
        if (!refillIn) emptyBowls.clear();
      }
      for (const treat of treats) treat.cooldown = Math.max(0,treat.cooldown-dt);
      if (pointer?.ball && pointer.moved) {
        roam(mama,dt);
        const {ball,route,spacing} = pointer;
        const spots = queueSpots(ball,route,spacing);
        const speed = travelSpeed()*1.26;
        for (let i=1;i<dogs.length;i++) walk(dogs[i],spots[i-1],speed,dt);
        return;
      }
      if (visit) {
        if (visit.kind==='food') eat(dt);
        if (visit?.kind==='tunnel') throughTunnel(dt);
        if (visit?.kind==='kennel') toKennels(dt);
        if (visit?.kind==='bed') toBed(dt);
        if (visit?.kind==='pool') drinkTogether(dt);
        return;
      }
      if (resting) return;
      if (pack) {
        const speed = travelSpeed();
        const dx = Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'));
        const dy = Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'));
        walk(mama,destination??{x:mama.x+dx*dt*speed,y:mama.y+dy*dt*speed},speed,dt);
        if (!pointer && !keys.size && !mama.moving && !balls.some(ball=>ball.chaser)) {
          pack.idle += dt;
          if (pack.idle>5.2) pack = null;
        } else pack.idle = 0;
      } else roam(mama,dt);
      balls.forEach(ball=>updateBall(ball,dt));
      updateTreats(dt);
      follow(dt);
    }

    function playDemo() {
      resize();
      let from,to,ball;
      const slide = window.SaNaHabitatDemo.slide;
      const station = key => () => {
        const p = stations[key];
        return {x:p.x,y:p.y-p.height*.35};
      };
      const rest = (kind,text) => ({text,length:4,after:()=>resting===kind,
        start:()=>startVisit({kind}),point:station(kind==='kennel'?'home':'bed')});
      demo.toggle([
        {text:'Drag Mama. Watch the puppies line up behind her.',length:4.8,
          start(){from={...dogs[0]};to=at(.68,.52);gather();},
          move(t){destination=slide(from,to,t);},
          point:()=>({x:dogs[0].x,y:dogs[0].y-dogHeight(dogs[0])*.47})},
        {text:'Drag a ball. The puppies follow while Mama roams.',length:4.8,
          start(){ball=balls[0];from={...ball};to=at(.74,.64);
            pointer={ball,x:0,y:0,moved:false};},
          move(t){if(pointer)dragBall(slide(from,to,t));},point:()=>ball},
        {text:'Let go and the puppies roam. Tap a ball to play fetch.',length:3.7,
          start(){releasePointer();fetchBall(1);},point:()=>balls[1]},
        {text:'Tap a bone. The nearest puppy fetches it.',length:3.9,
          after:()=>treats[0].cooldown>0,start:()=>fetchBone(0),point:()=>treats[0]},
        {text:'Tap an opening. The dogs come out the other end.',length:5.4,limit:14,
          after:()=>!visit,start:()=>startVisit({kind:'tunnel'}),
          point:()=>{const p=stations.tunnels[0].mouths[0];return {x:p.x,y:p.centerY};}},
        {text:'Tap any food plate. Each dog has its own.',length:4.7,
          after:()=>visit?.kind==='pool'||!visit,start:()=>startVisit({kind:'food'}),point:()=>stations.bowls[0]},
        {text:'The dogs go to the pool for a drink.',length:4.3,
          after:()=>!visit,start(){if(visit?.kind!=='pool')startVisit({kind:'pool'});},point:station('pool')},
        rest('bed','Tap the shared bed. The family naps together.'),
        {text:'Tap the bed again to wake the dogs.',length:2.2,start:()=>startVisit({kind:'bed'}),point:station('bed')},
        rest('kennel','Tap the puppy home to let them rest there.'),
        {text:'Tap the puppy home again to bring them out.',length:2.7,start:()=>startVisit({kind:'kennel'}),point:station('home')}
      ]);
    }

    function resetFarm() {
      emptyBowls = new Set();
      refillIn = clock = 0;
      pack = visit = resting = destination = null;
      dogs = startingSpots.map(([u,v],index) => {
        const dog = {index,adult:index===0,name:index===0?'mama':index%2?'tan':'patch',view:'front',facing:index%2?1:-1,
          stride:index*.5,moving:false,pace:0,headingX:0,headingY:1,pose:'',kennel:null,onBed:false,hidden:false,goal:null,treat:null,ball:null};
        return Object.assign(dog,inside(at(u,v),dog));
      });
      balls = stations.balls.map(ball=>({...ball,spin:0,target:null,chaser:null}));
      treats = stations.bones.map(bone=>({...bone,cooldown:0,chew:0,chaser:null}));
    }

    function drawImage(name,x,y,w,{face=-1,anchor=.5,base=1,angle=0,displayHeight}={}) {
      const stride = strideFrames[name];
      const source = stride || marchFrames[name];
      const img = stride ? art['walk-cycle'] : source ? art.march : art[name];
      const h = displayHeight ?? w*(source ? source[3]/source[2] : img.height/img.width);
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(angle);
      ctx.scale(-face,1);
      if (source) ctx.drawImage(img,...source,-w*anchor,-h*base,w,h);
      else ctx.drawImage(img,-w*anchor,-h*base,w,h);
      ctx.restore();
    }

    function drawBowl(bowl,index) {
      const {x,y,size:p,color:[rim,base,light]} = bowl;
      ctx.save();
      if (index!==waterBowl) {
        ctx.translate(0,y);
        ctx.scale(1,.73);
        ctx.translate(0,-y);
      }
      ctx.fillStyle = '#35262240';
      ctx.beginPath();
      ctx.ellipse(x,y+p*.23,p*.52,p*.19,0,0,Math.PI*2);
      ctx.fill();
      const sides = ctx.createLinearGradient(x-p*.5,y,x+p*.5,y+p*.30);
      sides.addColorStop(0,base);
      sides.addColorStop(.49,rim);
      sides.addColorStop(1,base);
      ctx.fillStyle = sides;
      ctx.beginPath();
      ctx.ellipse(x,y+p*.17,p*.47,p*.20,0,0,Math.PI*2);
      ctx.fill();
      ctx.fillRect(x-p*.43,y,p*.86,p*.19);
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.ellipse(x,y,p*.47,p*.24,0,0,Math.PI*2);
      ctx.fill();
      ctx.fillStyle = index===waterBowl?'#609ebf':emptyBowls.has(index)?base:'#815024';
      ctx.beginPath();
      ctx.ellipse(x,y,p*.39,p*.175,0,0,Math.PI*2);
      ctx.fill();
      if (index!==waterBowl && !emptyBowls.has(index)) {
        for (let spot=0;spot<13;spot++) {
          const angle = spot*2.39996,radius = Math.sqrt((spot+1)/14);
          ctx.fillStyle = spot%2 ? '#d8a15b' : '#b87539';
          ctx.beginPath();
          ctx.ellipse(x+Math.cos(angle)*radius*p*.35,y+Math.sin(angle)*radius*p*.14,p*.038,p*.025,angle,0,Math.PI*2);
          ctx.fill();
        }
      }
      if (index===waterBowl) {
        ctx.strokeStyle = '#daf5fe';
        ctx.lineWidth = Math.max(1,p*.025);
        ctx.beginPath();
        ctx.ellipse(x,y,p*.19,p*.055,-.12,.15,2.8);
        ctx.stroke();
      }
      ctx.restore();
    }

    function paw(x,y,r,ink='#6846209b') {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.ellipse(x,y+r*.28,r*.36,r*.26,0,0,Math.PI*2);
      ctx.fill();
      for (const offset of [-1,0,1]) {
        ctx.beginPath();
        ctx.ellipse(x+offset*r*.32,y-r*(offset===0?.32:.19),r*.13,r*.19,offset*.29,0,Math.PI*2);
        ctx.fill();
      }
    }

    function drawRipples() {
      const water = waterGeometry();
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(water.x,water.y,water.rx,water.ry,0,0,Math.PI*2);
      ctx.clip();
      for (const dog of dogs) {
        if (dog.hidden || !inPool(dog) || !dog.moving) continue;
        const w = size(dog);
        for (let i=0;i<2;i++) {
          const phase = (clock*2.1+i*.5+dog.index*.17)%1;
          const radius = w*(.16+phase*.26);
          const x = dog.x-dog.facing*w*(.13+phase*.28);
          ctx.strokeStyle = 'rgba(238,252,255,'+(.78*(1-phase))+')';
          ctx.lineWidth = Math.max(1.4,w*.018);
          ctx.beginPath();
          ctx.ellipse(x,dog.y,radius,radius*.32,0,0,Math.PI*2);
          ctx.stroke();
          ctx.fillStyle = 'rgba(247,254,255,'+(.88*(1-phase))+')';
          ctx.beginPath();
          ctx.arc(x+radius*.65,dog.y-w*.20*Math.sin(phase*Math.PI),Math.max(1.5,w*.021),0,Math.PI*2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    function dogPicture(dog) {
      const swimming = inPool(dog) && dog.pose!=='eat';
      const standing = dog.view==='side' ? dog.name : dog.name+'-'+dog.view;
      const image = dog.pose==='eat' ? dog.name+'-eat' :
        dog.moving && !swimming ? dog.name+'-'+dog.view+'-'+Math.floor(dog.stride) : standing;
      const source = strideFrames[image] || marchFrames[image], reference = art[dog.name];
      const aspect = source ? source[3]/source[2] : art[image].height/art[image].width;
      const width = size(dog)*(source ? (reference.height/reference.width)/aspect : 1);
      const face = dog.pose==='eat' || dog.view==='side' ? dog.facing : -1;
      return {image,width,height:width*aspect,face,swimming};
    }

    function clipAtTunnelMouth(dog) {
      if (visit?.kind!=='tunnel') return;
      const stage = visit.passages[dog.index];
      if (stage.phase!=='enter' && stage.phase!=='emerge') return;
      const {entry,exit} = tunnelRoute();
      const entering = stage.phase==='enter';
      const mouth = entering ? entry : exit;
      ctx.beginPath();
      ctx.ellipse(mouth.x,mouth.centerY,mouth.rx,mouth.ry,0,0,Math.PI*2);
      ctx.rect(0,mouth.y,width,height-mouth.y);
      ctx.clip();
      ctx.globalAlpha *= entering ? clamp((1-stage.progress)/.26,0,1) : clamp(stage.progress/.25,0,1);
    }

    function behindTunnel(dog) {
      if (dog.onBed || dog.hidden || ['enter','emerge'].includes(visit?.passages?.[dog.index]?.phase)) return false;
      return stations.tunnels.some(pipe=>Math.abs(dog.x-pipe.x)<pipe.size*.57 &&
        dog.y<pipe.mouths[0].y && dog.y>pipe.y-pipe.height && !onTunnelGrass(dog,pipe));
    }

    function onTunnelGrass(point,pipe) {
      const depth = (point.y-pipe.y)/pipe.height;
      return depth>=-.53 && Math.abs(point.x-pipe.x)<pipe.size*(.175+depth*.17);
    }

    function drawDog(dog) {
      if (dog.onBed) {
        const place = bedPlace(dog);
        drawImage(dog.name+'-sleep',place.x,place.y,stations.bed.size*(dog.adult?.31:.21),
          {face:dog.index%2?1:-1});
        return;
      }
      if (dog.hidden) return;
      const {image,width:w,face,swimming} = dogPicture(dog);
      const bob = dog.moving ? Math.sin(dog.stride*Math.PI)*w*.016 : 0;
      ctx.save();
      clipAtTunnelMouth(dog);
      if (swimming) {
        ctx.beginPath();
        ctx.rect(0,0,width,dog.y+2);
        ctx.clip();
      }
      ctx.fillStyle = '#26362337';
      ctx.beginPath();
      ctx.ellipse(dog.x,dog.y,w*.36,w*.066,0,0,Math.PI*2);
      ctx.fill();
      drawImage(image,dog.x,dog.y+bob+(swimming?size(dog)*.19:0),w,{face});
      ctx.restore();
    }

    function groundShadow(x,y,rx,ry,opacity) {
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(rx,ry);
      const shadow = ctx.createRadialGradient(0,0,.12,0,0,1);
      shadow.addColorStop(0,'rgba(31,28,13,'+opacity+')');
      shadow.addColorStop(.62,'rgba(38,37,17,'+(opacity*.64)+')');
      shadow.addColorStop(1,'rgba(39,40,20,0)');
      ctx.fillStyle = shadow;
      ctx.fillRect(-1,-1,2,2);
      ctx.restore();
    }

    function drawTunnel(pipe) {
      groundShadow(pipe.x,pipe.y-pipe.height*.42,pipe.size*.36,pipe.height*.13,.29);
      for (const mouth of pipe.mouths) {
        groundShadow(mouth.x,pipe.y-pipe.height*.035,pipe.size*.174,pipe.height*.077,.49);
      }
      drawImage('grass-floor-tunnel',pipe.x,pipe.y,pipe.size,{displayHeight:pipe.height});
      pipe.mouths.forEach((mouth,i)=>{
        const ink = i?'#194b9688':'#922f2588';
        const mark = Math.max(4,pipe.size*.026);
        paw(mouth.x-mark*.44,pipe.y+mark*.65,mark,ink);
        paw(mouth.x+mark*.45,pipe.y+mark*1.70,mark,ink);
      });
    }

    function drawBall(ball) {
      ctx.fillStyle = '#27362345';
      ctx.beginPath();
      ctx.ellipse(ball.x,ball.y+ball.size*.42,ball.size*.41,ball.size*.11,0,0,Math.PI*2);
      ctx.fill();
      ctx.save();
      if (ball.hue) ctx.filter = 'hue-rotate('+ball.hue+'deg)';
      drawImage('ball',ball.x,ball.y,ball.size,{base:.54,angle:ball.spin});
      ctx.restore();
    }

    function draw() {
      const field = art.field, zoom = Math.max(width/field.width,height/field.height);
      const w = field.width*zoom, h = field.height*zoom;
      ctx.drawImage(field,(width-w)*.52,(height-h)*.26,w,h);
      const first = stations.bowls[0];
      for (let i=0;i<5;i++) {
        const stepSize = first.size*.38;
        paw(first.x+(i%2?1:-1)*stepSize*.45-i*stepSize*.18,first.y-first.size*.62-i*stepSize,stepSize*.44);
      }
      const {bed,pool,home} = stations;
      groundShadow(home.x,home.y,home.size*.53,home.size*.040,.37);
      drawImage('puppy-home',home.x,home.y,home.size);
      drawImage('bed',bed.x,bed.y,bed.size);
      drawImage('pool',pool.x,pool.y,pool.size);
      drawRipples();
      const orderedDogs = [...dogs].sort((a,b)=>a.y-b.y);
      const obscured = new Set(orderedDogs.filter(behindTunnel));
      for (const dog of obscured) drawDog(dog);
      for (const pipe of stations.tunnels) drawTunnel(pipe);
      stations.bowls.forEach(drawBowl);
      treats.forEach((treat,index)=>{
        if (treat.cooldown<=0) drawImage('bone',treat.x,treat.y,treat.size,{base:.54,angle:index%2?.13:-.10});
      });
      const draggedBall = pointer?.moved ? pointer.ball : null;
      for (const ball of balls) if (ball!==draggedBall) drawBall(ball);
      for (const dog of orderedDogs) if (!obscured.has(dog)) drawDog(dog);
      if (draggedBall) drawBall(draggedBall);
      stations.kennels.forEach((house,index) => {
        const sleeper = dogs.find(dog=>!dog.adult && dog.kennel===index);
        if (sleeper) drawImage(sleeper.name+'-sleep',house.x,house.y-3,house.size*.57);
      });
    }

    function tick(now) {
      frame = 0;
      if (!active || document.hidden) return;
      const dt = last ? Math.min((now-last)/1000,.04) : 0;
      last = now;
      if (isBlocked()) pause();
      else {
        demo.tick(dt,step=>{clock+=step;update(step);});
        draw();
        demo.draw();
      }
      schedule();
    }

    function schedule() {
      if (!frame && active && art && width && height && !document.hidden) frame = requestAnimationFrame(tick);
    }

    function point(event) {
      const box = canvas.getBoundingClientRect();
      if (app.classList.contains('rotated')) return {
        x:(event.clientY-box.top)*width/box.height,y:(box.right-event.clientX)*height/box.width
      };
      return {x:(event.clientX-box.left)*width/box.width,y:(event.clientY-box.top)*height/box.height};
    }

    function hitStation(p) {
      const ball = balls.findLastIndex(item=>distance(p,item)<Math.max(24,item.size*.60));
      if (ball>=0) return {kind:'ball',index:ball};
      const drink = stations.bowls.at(-1);
      if (distance(p,drink)<Math.max(22,drink.size*.54)) return {kind:'pool'};
      if (stations.bowls.slice(0,-1).some(bowl=>distance(p,bowl)<Math.max(23,bowl.size*.57))) return {kind:'food'};
      const bone = treats.findIndex(treat=>treat.cooldown<=0 && !treat.chaser && distance(p,treat)<Math.max(22,treat.size*.57));
      if (bone>=0) return {kind:'bone',index:bone};
      const home = stations.home;
      if (Math.abs(p.x-home.x)<home.size*.51 && p.y<home.y+12 && p.y>home.y-home.height-4) return {kind:'kennel'};
      const tunnel = stations.tunnels.findLastIndex(pipe=>
        Math.abs(p.x-pipe.x)<pipe.size*.53 && p.y<pipe.y+15 && p.y>pipe.y-pipe.height-3 && !onTunnelGrass(p,pipe));
      if (tunnel>=0) return {kind:'tunnel',index:tunnel,reverse:p.x>stations.tunnels[tunnel].x};
      for (const kind of ['bed','pool']) {
        const place = stations[kind];
        if (Math.abs(p.x-place.x)<place.size*.53 && p.y<place.y+10 && p.y>place.y-place.height-4) return {kind};
      }
      return null;
    }

    function releasePointer() {
      const held = pointer;
      pointer = null;
      if (!held) return;
      if (held.id!=null && canvas.hasPointerCapture(held.id)) canvas.releasePointerCapture(held.id);
      if (held.ball && held.moved) {
        for (const dog of dogs) dog.goal = null;
        hint(defaultHint);
      }
    }

    function pause() {
      demo.stop();
      releasePointer();
      destination = null;
      keys.clear();
      last = 0;
    }

    canvas.addEventListener('pointerdown',event => {
      if (!active || !art || isBlocked() || pointer || event.button!==0) return;
      const p = point(event), mama = dogs[0];
      const picture = dogPicture(mama);
      const top = mama.y-picture.height+(picture.swimming?size(mama)*.19:0);
      const touchesMama = !mama.hidden && Math.abs(mama.x-p.x)<picture.width*.53+9 &&
        p.y>top-9 && p.y<mama.y+11;
      const station = hitStation(p);
      const ball = station?.kind==='ball' ? balls[station.index] : null;
      if (!touchesMama && !station) return;
      event.preventDefault();
      canvas.focus({preventScroll:true});
      keys.clear();
      if (ball) {
        pointer = {id:event.pointerId,ball,x:ball.x-p.x,y:ball.y-p.y,moved:false};
        canvas.setPointerCapture(event.pointerId);
        return;
      }
      if (!touchesMama) {
        startVisit(station);
        return;
      }
      clearVisit();
      cancelChases();
      gather();
      hint(defaultHint);
      pointer = {id:event.pointerId,x:mama.x-p.x,y:mama.y-p.y,moved:false};
      destination = {x:mama.x,y:mama.y};
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove',event => {
      if (event.pointerId!==pointer?.id) return;
      const p = point(event);
      if (pointer.ball) {
        dragBall(p);
        return;
      }
      destination = {x:p.x+pointer.x,y:p.y+pointer.y};
      pointer.moved = true;
    });
    canvas.addEventListener('pointerup',event => {
      if (event.pointerId!==pointer?.id) return;
      if (pointer.ball) {
        dragBall(point(event));
        const {ball,moved} = pointer;
        releasePointer();
        if (!moved) fetchBall(balls.indexOf(ball));
        return;
      }
      const station = pointer.moved ? nearbyStation(destination) ?? hitStation(point(event)) : null;
      releasePointer();
      if (station) startVisit(station);
    });
    for (const eventName of ['pointercancel','lostpointercapture']) {
      canvas.addEventListener(eventName,event => { if (event.pointerId===pointer?.id) pause(); });
    }

    canvas.addEventListener('keydown',event => {
      if (!active || !art || isBlocked() || pointer) return;
      const kind = shortcuts[event.key.toLowerCase()];
      if (!kind && !arrowKeys[event.key] && event.key!==' ') return;
      event.preventDefault();
      event.stopPropagation();
      if (kind) {
        if (!event.repeat) {
          const index = kind==='bone' ? treats.findIndex(treat=>treat.cooldown<=0 && !treat.chaser) :
            kind==='ball' ? balls.findIndex(ball=>!ball.chaser) : 0;
          startVisit({kind,index});
        }
        return;
      }
      if (visit || resting) clearVisit();
      destination = null;
      keys.add(event.key);
      gather();
    });
    canvas.addEventListener('keyup',event => {
      if (!keys.delete(event.key)) return;
      event.stopPropagation();
      if (!keys.size && Object.hasOwn(arrowKeys,event.key)) {
        const station = nearbyStation(dogs[0]);
        if (station) startVisit(station);
      }
    });
    canvas.addEventListener('blur',() => keys.clear());

    new ResizeObserver(resize).observe(canvas);
    retry.addEventListener('click',loadArt);
    document.addEventListener('visibilitychange',() => {
      if (document.hidden) pause();
      else schedule();
    });

    return {
      start() {
        pause();
        active = true;
        room.hidden = false;
        resize();
        resetFarm();
        hint(defaultHint);
        loadArt();
        schedule();
      },
      leave() {
        pause();
        active = false;
        room.hidden = true;
        cancelAnimationFrame(frame);
        frame = 0;
      },
      pause,playDemo,stopDemo:demo.stop
    };
  }

  window.SaNaPuppyParade = {mount};
})();
