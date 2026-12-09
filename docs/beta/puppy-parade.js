(() => {
  'use strict';

  const names = ['field','mama','mama-step','mama-eat','mama-sleep','tan','tan-step','tan-eat','tan-sleep',
    'patch','patch-step','patch-eat','patch-sleep','kennel-red','kennel-yellow','tunnel','ball','bed','pool','bone','march'];
  const marchFrames = {
    'mama-front':[46,6,185,270],
    'mama-front-step':[325,6,184,270],
    'tan-front':[41,284,195,270],
    'tan-front-step':[321,284,192,270],
    'patch-front':[44,562,190,270],
    'patch-front-step':[320,562,194,270],
    'mama-back':[621,6,148,270],
    'mama-back-step':[898,6,150,270],
    'tan-back':[618,284,154,270],
    'tan-back-step':[896,284,154,270],
    'patch-back':[619,562,151,270],
    'patch-back-step':[898,562,150,270]
  };
  const dishes = [
    ['#d64738','#8e2322','#ffd6a4'],
    ['#e7a71e','#966513','#fff1ac'],
    ['#387fd7','#215187','#c5efff'],
    ['#39a3c3','#1d657f','#aeecfb']
  ];
  const numbers = ['One','Two','Three'];
  const arrowKeys = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  const shortcuts = {f:'food',b:'ball',t:'tunnel',k:'kennel',s:'bed',w:'pool',e:'bone'};
  const startingSpots = [[.49,.65],[.24,.72],[.64,.63],[.33,.86],[.71,.89],[.80,.59]];
  const bedSpots = [[0,.20],[-.31,.20],[.31,.20],[-.27,.51],[0,.51],[.27,.51]];
  const poolSpots = [[-.52,.02],[-.40,.50],[-.19,.68],[.10,.72],[.35,.56],[.53,.08]];
  const clamp = (value,min,max) => Math.min(max,Math.max(min,value));
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);

  function mount({room,app,hint,speak,isBlocked,defaultHint}) {
    const canvas = room.querySelector('canvas');
    const ctx = canvas.getContext('2d',{alpha:false});
    const status = room.querySelector('[role="status"]');
    const retry = room.querySelector('button');
    const keys = new Set();
    let art, loading, active = false, frame = 0, last = 0;
    let width = 0, height = 0, ratio = 1, short = 0, mamaWidth = 0;
    let dogs = [], stations, balls = [], treats = [], clock = 0;
    let pointer = null, destination = null, pack = null, visit = null, resting = null;
    const emptyBowls = new Set();

    async function loadSprite(name) {
      const source = './puppy-parade-art/'+name+'.webp';
      for (const suffix of ['', '?sana_retry=v426']) {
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
      const kennel = clamp(short*.27,64,188);
      const bowl = clamp(short*.087,25,66);
      const tunnel = clamp(short*.22,63,158);
      const ballSize = clamp(short*.085,34,68);
      const kennelSpots = portrait ? [[.20,.26],[.47,.29]] : [[.16,.43],[.31,.41]];
      const tunnelSpots = portrait ? [[.82,.29],[.17,.57],[.78,.89]] : [[.43,.34],[.61,.73],[.90,.42]];
      const boneSpots = portrait ? [[.13,.42],[.28,.50],[.15,.72],[.54,.90],[.94,.76]]
        : [[.12,.58],[.38,.57],[.43,.90],[.73,.57],[.94,.89]];
      const ballSpots = portrait ? [[.22,.88],[.43,.48],[.87,.69]] : [[.34,.79],[.53,.60],[.91,.65]];
      const firstBowl = at(portrait ? .32 : .54,portrait ? .40 : .44);
      const spacing = bowl*(portrait ? 1.34 : 1.28);
      const bedSize = clamp(short*.46,132,345);
      const poolSize = clamp(short*.36,109,278);
      const prop = (name,p,size) => ({...p,size,height:size*(art ? art[name].height/art[name].width : .64)});
      return {
        kennels:kennelSpots.map(([u,v],index) => ({
          ...at(u,v),size:kennel,name:index ? 'kennel-yellow' : 'kennel-red'
        })),
        bowls:dishes.map((color,index) => ({
          x:firstBowl.x+index*spacing,y:firstBowl.y+(index%2)*bowl*.17,size:bowl,color
        })),
        tunnels:tunnelSpots.map(([u,v]) => {
          const p = at(u,v), direction = u>.72 ? -1 : 1;
          return {...p,size:tunnel,direction,
            entry:{x:p.x-direction*tunnel*.32,y:p.y-tunnel*.05},
            exit:{x:p.x+direction*tunnel*.51,y:p.y-tunnel*.15}};
        }),
        bed:prop('bed',at(portrait ? .50 : .18,portrait ? .73 : .88),bedSize),
        pool:prop('pool',at(portrait ? .70 : .82,portrait ? .58 : .83),poolSize),
        bones:boneSpots.map(([u,v])=>({...at(u,v),size:clamp(short*.080,27,54)})),
        balls:ballSpots.map(([u,v],index)=>({...at(u,v),size:ballSize,hue:[0,158,273][index]}))
      };
    }

    const size = dog => dog.adult ? mamaWidth : mamaWidth*.55;
    const travelSpeed = () => mamaWidth*1.38;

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

    function resize() {
      if (!active) return;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const density = Math.min(2,window.devicePixelRatio||1);
      if (!w || !h || (w === width && h === height && density === ratio)) return;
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
        if (pointer) Object.assign(pointer,scale(pointer));
        if (pack) pack.route = pack.route.map(scale);
        balls.forEach((ball,index)=>{
          Object.assign(ball,scale(ball),{size:stations.balls[index].size});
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
      if (travelled) {
        const turnThreshold = dog.view==='side' ? .82 : 1.22;
        if (Math.abs(dx)>Math.abs(dy)*turnThreshold) {
          dog.view = 'side';
          dog.facing = Math.sign(dx);
        } else {
          dog.view = dy<0 ? 'back' : 'front';
        }
        dog.stride += Math.min(travelled/(size(dog)*.27),dt*(dog.adult?3.5:4.5));
      }
      return left;
    }

    function roam(dog,dt) {
      if (!dog.goal || distance(dog,dog.goal)<3) {
        dog.goal = inside(at(.10+Math.random()*.80,.43+Math.random()*.50),dog);
      }
      walk(dog,dog.goal,clamp(short*.062,14,54),dt);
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

    function queueSpots(mama) {
      const route = pack.route;
      if (distance(mama,route.at(-1))>3) route.push({x:mama.x,y:mama.y});
      const spacing = Math.min(mamaWidth*.49,Math.hypot(width,height)*.073);
      const targets = [];
      let from = mama, accumulated = 0, index = route.length-1;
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
      const spots = queueSpots(mama);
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

    function startVisit({kind,index=0}) {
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
      if (kind==='food') emptyBowls.clear();
      gather();
      visit = {kind,station:index,index:0,turn:0,phase:'approach',elapsed:0};
      const notices = {food:'Follow the paw prints to the bowls.',tunnel:'One puppy at a time through the tunnel.',
        kennel:'Time to rest in the kennels.',bed:'Nap time together on the big bed.',pool:'Come to the pool for a drink.'};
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
      const mama = dogs[0];
      const bowl = stations.bowls[visit.index];
      const speed = travelSpeed();
      if (visit.phase==='approach') {
        const left = walk(mama,{x:bowl.x-mamaWidth*.43,y:bowl.y+bowl.size*.48},speed,dt);
        follow(dt);
        if (left>5) return;
        visit.phase = 'turn';
        hint('Bowl '+(visit.index+1)+' of 3. Take turns!');
        speak(numbers[visit.index]);
        return;
      }
      const puppy = dogs[visit.turn+1];
      follow(dt,puppy);
      const spot = {x:bowl.x+size(puppy)*.47,y:bowl.y+bowl.size*.07};
      if (walk(puppy,spot,speed*1.2,dt)>4) return;
      puppy.facing = -1;
      puppy.moving = false;
      puppy.pose = 'eat';
      visit.elapsed += dt;
      if (visit.elapsed<.34) return;
      puppy.pose = '';
      visit.elapsed = 0;
      if (++visit.turn<5) return;
      emptyBowls.add(visit.index);
      if (++visit.index>=3) {
        startVisit({kind:'pool'});
        return;
      }
      visit.turn = 0;
      visit.phase = 'approach';
    }

    function throughTunnel(dt) {
      const dog = dogs[visit.turn];
      const tunnel = stations.tunnels[visit.station];
      const speed = travelSpeed();
      for (let index=visit.turn+1;index<dogs.length;index++) {
        const place = index-visit.turn;
        walk(dogs[index],{
          x:tunnel.entry.x-tunnel.direction*mamaWidth*.42*place,
          y:tunnel.entry.y+mamaWidth*.14*place
        },speed,dt);
      }
      if (visit.phase==='inside') {
        visit.elapsed += dt;
        if (visit.elapsed<.43) return;
        Object.assign(dog,inside(tunnel.exit,dog));
        dog.hidden = false;
        dog.pace = 0;
        dog.view = 'side';
        dog.facing = tunnel.direction;
        dog.goal = inside({x:tunnel.exit.x+tunnel.direction*size(dog)*.52,y:tunnel.exit.y+size(dog)*.53},dog);
        visit.phase = 'exit';
      }
      if (visit.phase==='exit') {
        if (walk(dog,dog.goal,speed,dt)>5) return;
        dog.moving = false;
        dog.goal = null;
        if (++visit.turn===dogs.length) {
          finishVisit('Everyone made it through!');
          return;
        }
        visit.phase = 'approach';
      } else if (walk(dog,tunnel.entry,speed,dt)<=5) {
        dog.hidden = true;
        visit.phase = 'inside';
        visit.elapsed = 0;
      }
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
        finishVisit('Tap a kennel to call the puppies out.');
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

    function nearbyStation(position) {
      if (inPool(position)) return {kind:'pool'};
      const candidates = [
        {kind:'food',p:stations.bowls[0],reach:stations.bowls[0].size*.61},
        {kind:'food',p:stations.bowls[1],reach:stations.bowls[1].size*.54},
        {kind:'kennel',p:stations.kennels[0],reach:stations.kennels[0].size*.36},
        {kind:'kennel',p:stations.kennels[1],reach:stations.kennels[1].size*.36},
        {kind:'bed',p:{x:stations.bed.x,y:stations.bed.y-stations.bed.height*.48},reach:stations.bed.height*.47},
        ...stations.tunnels.map((pipe,index)=>({kind:'tunnel',index,p:pipe.entry,reach:pipe.size*.27}))
      ];
      return candidates.find(({p,reach}) => distance(position,p)<reach);
    }

    function update(dt) {
      const mama = dogs[0];
      for (const treat of treats) treat.cooldown = Math.max(0,treat.cooldown-dt);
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

    function drawImage(name,x,y,w,{face=-1,anchor=.5,base=1,angle=0}={}) {
      const source = marchFrames[name];
      const img = source ? art.march : art[name];
      const h = w*(source ? source[3]/source[2] : img.height/img.width);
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
      ctx.fillStyle = index===3?'#609ebf':emptyBowls.has(index)?base:'#815024';
      ctx.beginPath();
      ctx.ellipse(x,y,p*.39,p*.175,0,0,Math.PI*2);
      ctx.fill();
      if (index<3 && !emptyBowls.has(index)) {
        for (let spot=0;spot<13;spot++) {
          const angle = spot*2.39996,radius = Math.sqrt((spot+1)/14);
          ctx.fillStyle = spot%2 ? '#d8a15b' : '#b87539';
          ctx.beginPath();
          ctx.ellipse(x+Math.cos(angle)*radius*p*.35,y+Math.sin(angle)*radius*p*.14,p*.038,p*.025,angle,0,Math.PI*2);
          ctx.fill();
        }
      }
      if (index===3) {
        ctx.strokeStyle = '#daf5fe';
        ctx.lineWidth = Math.max(1,p*.025);
        ctx.beginPath();
        ctx.ellipse(x,y,p*.19,p*.055,-.12,.15,2.8);
        ctx.stroke();
      }
    }

    function paw(x,y,r) {
      ctx.fillStyle = '#6846209b';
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
      const stepping = dog.moving && !swimming && Math.floor(dog.stride)%2;
      const view = dog.pose==='eat' || dog.view==='side' ? '' : '-'+dog.view;
      const image = dog.name+view+(dog.pose==='eat' ? '-eat' : stepping ? '-step' : '');
      const source = marchFrames[image], reference = art[dog.name];
      const aspect = source ? source[3]/source[2] : art[image].height/art[image].width;
      const width = size(dog)*(source ? (reference.height/reference.width)/aspect : 1);
      return {image,width,height:width*aspect,face:source?-1:dog.facing,swimming};
    }

    function draw() {
      const field = art.field, zoom = Math.max(width/field.width,height/field.height);
      const w = field.width*zoom, h = field.height*zoom;
      ctx.drawImage(field,(width-w)*.52,(height-h)*.26,w,h);
      const first = stations.bowls[0];
      for (let i=0;i<5;i++) {
        const stepSize = first.size*.38;
        paw(first.x+(i%2?1:-1)*stepSize*.45-i*stepSize*.18,first.y+first.size*.72+i*stepSize,stepSize*.44);
      }
      for (const house of stations.kennels) drawImage(house.name,house.x,house.y,house.size);
      const {bed,pool} = stations;
      drawImage('bed',bed.x,bed.y,bed.size);
      drawImage('pool',pool.x,pool.y,pool.size);
      drawRipples();
      for (const pipe of stations.tunnels) {
        ctx.fillStyle = '#27362342';
        ctx.beginPath();
        ctx.ellipse(pipe.x,pipe.y-pipe.size*.024,pipe.size*.45,pipe.size*.069,0,0,Math.PI*2);
        ctx.fill();
        drawImage('tunnel',pipe.x,pipe.y,pipe.size,{face:-pipe.direction});
      }
      stations.bowls.forEach(drawBowl);
      treats.forEach((treat,index)=>{
        if (treat.cooldown<=0) drawImage('bone',treat.x,treat.y,treat.size,{base:.54,angle:index%2?.13:-.10});
      });
      for (const ball of balls) {
        ctx.fillStyle = '#27362345';
        ctx.beginPath();
        ctx.ellipse(ball.x,ball.y+ball.size*.42,ball.size*.41,ball.size*.11,0,0,Math.PI*2);
        ctx.fill();
        ctx.save();
        if (ball.hue) ctx.filter = 'hue-rotate('+ball.hue+'deg)';
        drawImage('ball',ball.x,ball.y,ball.size,{base:.54,angle:ball.spin});
        ctx.restore();
      }
      for (const dog of [...dogs].sort((a,b) => a.y-b.y)) {
        if (dog.onBed) {
          const place = bedPlace(dog);
          drawImage(dog.name+'-sleep',place.x,place.y,bed.size*(dog.adult?.31:.21),
            {face:dog.index%2?1:-1});
          continue;
        }
        if (dog.hidden) continue;
        const {image,width:w,face,swimming} = dogPicture(dog);
        const bob = dog.moving ? Math.sin(dog.stride*Math.PI)*w*.012 : 0;
        ctx.save();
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
      stations.kennels.forEach((house,index) => {
        const sleeper = dogs.find(dog=>!dog.adult && dog.kennel===index);
        if (sleeper) drawImage(sleeper.name+'-sleep',house.x,house.y-3,house.size*.30);
      });
    }

    function tick(now) {
      frame = 0;
      if (!active || document.hidden) return;
      const dt = last ? Math.min((now-last)/1000,.04) : 0;
      last = now;
      if (isBlocked()) pause();
      else {
        clock += dt;
        update(dt);
        draw();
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
      const ball = balls.findIndex(item=>distance(p,item)<Math.max(24,item.size*.60));
      if (ball>=0) return {kind:'ball',index:ball};
      const drink = stations.bowls.at(-1);
      if (distance(p,drink)<Math.max(22,drink.size*.54)) return {kind:'pool'};
      if (stations.bowls.slice(0,-1).some(bowl=>distance(p,bowl)<Math.max(23,bowl.size*.57))) return {kind:'food'};
      const bone = treats.findIndex(treat=>treat.cooldown<=0 && !treat.chaser && distance(p,treat)<Math.max(22,treat.size*.57));
      if (bone>=0) return {kind:'bone',index:bone};
      for (const house of stations.kennels) {
        if (Math.abs(p.x-house.x)<house.size*.53 && p.y<house.y+15 && p.y>house.y-house.size*.83) return {kind:'kennel'};
      }
      const tunnel = stations.tunnels.findIndex(pipe=>
        Math.abs(p.x-pipe.x)<pipe.size*.53 && p.y<pipe.y+15 && p.y>pipe.y-pipe.size*.65);
      if (tunnel>=0) return {kind:'tunnel',index:tunnel};
      for (const kind of ['bed','pool']) {
        const place = stations[kind];
        if (Math.abs(p.x-place.x)<place.size*.53 && p.y<place.y+10 && p.y>place.y-place.height-4) return {kind};
      }
      return null;
    }

    function pause() {
      const id = pointer?.id;
      pointer = null;
      destination = null;
      keys.clear();
      last = 0;
      if (id!=null && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    }

    canvas.addEventListener('pointerdown',event => {
      if (!active || !art || isBlocked() || pointer || event.button!==0) return;
      const p = point(event), mama = dogs[0];
      const picture = dogPicture(mama);
      const top = mama.y-picture.height+(picture.swimming?size(mama)*.19:0);
      const touchesMama = !mama.hidden && Math.abs(mama.x-p.x)<picture.width*.53+9 &&
        p.y>top-9 && p.y<mama.y+11;
      const station = touchesMama ? null : hitStation(p);
      if (!touchesMama && !station) return;
      event.preventDefault();
      canvas.focus({preventScroll:true});
      keys.clear();
      if (station) {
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
      destination = {x:p.x+pointer.x,y:p.y+pointer.y};
      pointer.moved = true;
    });
    canvas.addEventListener('pointerup',event => {
      if (event.pointerId!==pointer?.id) return;
      const id = pointer.id;
      const station = pointer.moved ? nearbyStation(destination) ?? hitStation(point(event)) : null;
      pointer = null;
      if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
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
        emptyBowls.clear();
        pack = visit = null;
        resting = null;
        clock = 0;
        resize();
        dogs = startingSpots.map(([u,v],index) => {
          const dog = {index,adult:index===0,name:index===0?'mama':index%2?'tan':'patch',view:'front',facing:index%2?1:-1,
            stride:index,moving:false,pace:0,headingX:0,headingY:1,pose:'',kennel:null,onBed:false,hidden:false,goal:null,treat:null,ball:null};
          return Object.assign(dog,inside(at(u,v),dog));
        });
        balls = stations.balls.map(ball=>({...ball,spin:0,target:null,chaser:null}));
        treats = stations.bones.map(bone=>({...bone,cooldown:0,chew:0,chaser:null}));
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
      pause
    };
  }

  window.SaNaPuppyParade = {mount};
})();
