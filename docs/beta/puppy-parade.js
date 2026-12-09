(() => {
  'use strict';

  const names = ['field','mama','mama-step','tan','tan-step','tan-eat','tan-sleep','patch','patch-step','patch-eat',
    'patch-sleep','kennel-red','kennel-yellow','tunnel','ball'];
  const dishes = [
    ['#d64738','#8e2322','#ffd6a4'],
    ['#e7a71e','#966513','#fff1ac'],
    ['#387fd7','#215187','#c5efff'],
    ['#39a3c3','#1d657f','#aeecfb']
  ];
  const numbers = ['One','Two','Three'];
  const arrowKeys = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  const shortcuts = {f:'food',b:'ball',t:'tunnel',k:'kennel'};
  const startingSpots = [[.49,.65],[.24,.72],[.64,.63],[.33,.86],[.71,.89],[.80,.59]];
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
    let dogs = [], stations, ball, pointer = null, destination = null, pack = null, visit = null, resting = false;
    const emptyBowls = new Set();

    function loadArt() {
      if (art || loading) return;
      status.hidden = false;
      status.textContent = 'Getting the puppy farm ready…';
      retry.hidden = true;
      loading = Promise.all(names.map(async name => {
        const img = new Image();
        img.src = './puppy-parade-art/' + name + '.webp';
        await img.decode();
        return [name,img];
      })).then(entries => {
        art = Object.fromEntries(entries);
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
      const tunnel = clamp(short*.29,76,196);
      const ballSize = clamp(short*.085,34,68);
      const kennelSpots = portrait ? [[.23,.29],[.53,.32]] : [[.19,.47],[.33,.43]];
      const firstBowl = at(portrait ? .32 : .55,portrait ? .47 : .47);
      const spacing = bowl*(portrait ? 1.34 : 1.28);
      const pipe = {...at(portrait ? .69 : .84,portrait ? .77 : .72),size:tunnel};
      return {
        kennels:kennelSpots.map(([u,v],index) => ({
          ...at(u,v),size:kennel,name:index ? 'kennel-yellow' : 'kennel-red'
        })),
        bowls:dishes.map((color,index) => ({
          x:firstBowl.x+index*spacing,y:firstBowl.y+(index%2)*bowl*.17,size:bowl,color
        })),
        tunnel:pipe,
        entry:{x:pipe.x-pipe.size*.33,y:pipe.y-pipe.size*.048},
        exit:{x:pipe.x+pipe.size*.52,y:pipe.y-pipe.size*.14},
        ball:{...at(portrait ? .24 : .70,portrait ? .80 : .81),size:ballSize}
      };
    }

    const size = dog => dog.adult ? mamaWidth : mamaWidth*.55;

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
      if (oldW && oldH) {
        const scale = p => ({x:p.x*w/oldW,y:p.y*h/oldH});
        for (const dog of dogs) {
          Object.assign(dog,inside(scale(dog),dog));
          if (dog.goal) dog.goal = inside(scale(dog.goal),dog);
        }
        if (destination) destination = scale(destination);
        if (pointer) Object.assign(pointer,scale(pointer));
        if (pack) pack.route = pack.route.map(scale);
        if (ball) {
          Object.assign(ball,scale(ball),{size:stations.ball.size});
          if (ball.target) ball.target = scale(ball.target);
        }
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
      const dx = target.x-dog.x;
      const before = distance(dog,target);
      const left = step(dog,target,speed,dt);
      dog.moving = before-left > .18;
      if (dog.moving) {
        if (Math.abs(dx) > Math.max(1,before*.18)) dog.facing = Math.sign(dx);
        dog.stride += dt*11;
      }
      return left;
    }

    function roam(dog,dt) {
      if (!dog.goal || distance(dog,dog.goal)<3) {
        dog.goal = inside(at(.10+Math.random()*.80,.43+Math.random()*.50),dog);
      }
      walk(dog,dog.goal,clamp(short*.12,25,102),dt);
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
        for (const dog of pups) if (dog!==skip) roam(dog,dt);
        return;
      }
      const spots = queueSpots(mama);
      pack.joinDelay = Math.max(0,pack.joinDelay-dt);
      const activeCount = pack.count+Number(pack.joinDelay===0);
      pups.forEach((dog,index) => {
        if (dog===skip) return;
        if (index>=activeCount) {
          roam(dog,dt);
          return;
        }
        const left = walk(dog,spots[index],clamp(short*2.6,280,1100),dt);
        if (index===pack.count && left<9) {
          pack.count++;
          pack.joinDelay = .17;
        }
      });
    }

    function wake() {
      resting = false;
      for (const dog of dogs) {
        if (dog.kennel!=null) {
          const house = stations.kennels[dog.kennel];
          Object.assign(dog,inside({x:house.x+(dog.index%3-1)*size(dog)*.56,y:house.y+size(dog)*.44},dog));
        }
        dog.kennel = null;
        dog.hidden = false;
        dog.pose = '';
        dog.goal = null;
      }
    }

    function clearVisit() {
      if (resting || visit?.kind==='kennel' || visit?.kind==='tunnel') wake();
      for (const dog of dogs) dog.pose = '';
      visit = null;
    }

    function startVisit(kind) {
      if (kind==='kennel' && (resting || visit?.kind==='kennel')) {
        clearVisit();
        pack = null;
        hint(defaultHint);
        return;
      }
      clearVisit();
      destination = null;
      ball.target = ball.chaser = null;
      if (kind==='ball') {
        const options = dogs.slice(1);
        ball.chaser = options.reduce((best,dog) => distance(dog,ball)<distance(best,ball)?dog:best);
        const direction = ball.x>width*.61?-1:1;
        ball.target = {
          x:clamp(ball.x+direction*short*.25,ball.size,width-ball.size),
          y:clamp(ball.y-short*.055,height*.36,height*.94)
        };
        hint('Fetch the ball!');
        return;
      }
      if (kind==='food') emptyBowls.clear();
      gather();
      visit = {kind,index:0,turn:0,phase:'approach',elapsed:0};
      hint(kind==='food'?'Follow the paw prints to the bowls.':kind==='tunnel'?'One puppy at a time through the tunnel.':'Time to rest in the kennels.');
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
      const speed = clamp(short*1.48,205,730);
      if (visit.phase==='approach') {
        const left = walk(mama,{x:bowl.x-mamaWidth*.43,y:bowl.y+bowl.size*.48},speed,dt);
        follow(dt);
        if (left>5) return;
        visit.phase = 'turn';
        const label = numbers[visit.index];
        hint(label ? 'Bowl '+(visit.index+1)+' of 3. Take turns!' : 'Water time!');
        speak(label || 'Water time!');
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
      if (visit.index<3) emptyBowls.add(visit.index);
      if (++visit.index>=stations.bowls.length) {
        finishVisit('All done! Choose where to play next.');
        return;
      }
      visit.turn = 0;
      visit.phase = 'approach';
    }

    function throughTunnel(dt) {
      const dog = dogs[visit.turn];
      if (visit.phase==='inside') {
        visit.elapsed += dt;
        if (visit.elapsed<.43) return;
        Object.assign(dog,inside(stations.exit,dog));
        dog.hidden = false;
        dog.goal = inside({x:stations.exit.x+size(dog)*.60,y:stations.exit.y+size(dog)*.68},dog);
        visit.phase = 'exit';
      }
      const speed = clamp(short*1.48,205,660);
      if (visit.phase==='exit') {
        if (walk(dog,dog.goal,speed,dt)>5) return;
        dog.goal = null;
        if (++visit.turn===dogs.length) {
          finishVisit('Everyone made it through!');
          return;
        }
        visit.phase = 'approach';
      } else if (walk(dog,stations.entry,speed,dt)<=5) {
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
        if (walk(dog,door,clamp(short*1.30,190,700),dt)<5) {
          dog.kennel = index;
          dog.hidden = true;
        } else arrived = false;
      }
      if (arrived) {
        finishVisit('Tap a kennel to call the puppies out.');
        resting = true;
      }
    }

    function updateBall(dt) {
      if (ball.target) {
        const previous = {x:ball.x,y:ball.y};
        const left = step(ball,ball.target,clamp(short*.60,116,385),dt);
        ball.spin += distance(previous,ball)/(ball.size*.5) * Math.sign(ball.x-previous.x);
        if (left<1) ball.target = null;
      }
      if (!ball.chaser) return;
      const dog = ball.chaser;
      const target = {x:ball.x+(dog.x<ball.x?-1:1)*size(dog)*.46,y:ball.y+ball.size*.19};
      const left = walk(dog,target,clamp(short*1.4,180,820),dt);
      if (left<6 && !ball.target) {
        ball.chaser = null;
        hint(defaultHint);
      }
    }

    function nearbyStation(position) {
      const candidates = [
        {kind:'food',p:stations.bowls[0],reach:stations.bowls[0].size*.61},
        {kind:'food',p:stations.bowls[1],reach:stations.bowls[1].size*.54},
        {kind:'kennel',p:stations.kennels[0],reach:stations.kennels[0].size*.36},
        {kind:'kennel',p:stations.kennels[1],reach:stations.kennels[1].size*.36},
        {kind:'tunnel',p:stations.entry,reach:stations.tunnel.size*.27}
      ];
      return candidates.find(({p,reach}) => distance(position,p)<reach)?.kind;
    }

    function update(dt) {
      const mama = dogs[0];
      if (visit) {
        if (visit.kind==='food') eat(dt);
        if (visit?.kind==='tunnel') throughTunnel(dt);
        if (visit?.kind==='kennel') toKennels(dt);
        return;
      }
      if (resting) return;
      if (pack) {
        const speed = clamp(short*2,240,860);
        const dx = Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'));
        const dy = Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'));
        walk(mama,destination??{x:mama.x+dx*dt*speed,y:mama.y+dy*dt*speed},speed,dt);
        if (!pointer && !keys.size && !mama.moving && !ball.chaser) {
          pack.idle += dt;
          if (pack.idle>5.2) pack = null;
        } else pack.idle = 0;
      } else roam(mama,dt);
      const chaser = ball.chaser;
      updateBall(dt);
      follow(dt,chaser);
    }

    function drawImage(name,x,y,w,{face=-1,anchor=.5,base=1,angle=0}={}) {
      const img = art[name], h = w*img.height/img.width;
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(angle);
      ctx.scale(-face,1);
      ctx.drawImage(img,-w*anchor,-h*base,w,h);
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
      const pipe = stations.tunnel;
      drawImage('tunnel',pipe.x,pipe.y,pipe.size);
      stations.bowls.forEach(drawBowl);
      ctx.fillStyle = '#27362345';
      ctx.beginPath();
      ctx.ellipse(ball.x,ball.y+ball.size*.42,ball.size*.41,ball.size*.11,0,0,Math.PI*2);
      ctx.fill();
      drawImage('ball',ball.x,ball.y,ball.size,{base:.54,angle:ball.spin});
      for (const dog of [...dogs].sort((a,b) => a.y-b.y)) {
        if (dog.hidden) continue;
        const w = size(dog);
        const suffix = dog.pose==='eat' ? '-eat' : dog.moving && Math.floor(dog.stride)%2 ? '-step' : '';
        const bob = dog.moving ? Math.sin(dog.stride*Math.PI)*w*.025 : 0;
        ctx.fillStyle = '#26362337';
        ctx.beginPath();
        ctx.ellipse(dog.x,dog.y,w*.36,w*.066,0,0,Math.PI*2);
        ctx.fill();
        drawImage(dog.name+suffix,dog.x,dog.y+bob,w,{face:dog.facing});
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
      if (distance(p,ball)<Math.max(24,ball.size*.60)) return 'ball';
      if (stations.bowls.some(bowl=>distance(p,bowl)<Math.max(23,bowl.size*.57))) return 'food';
      for (const house of stations.kennels) {
        if (Math.abs(p.x-house.x)<house.size*.53 && p.y<house.y+15 && p.y>house.y-house.size*.83) return 'kennel';
      }
      const pipe = stations.tunnel;
      if (Math.abs(p.x-pipe.x)<pipe.size*.53 && p.y<pipe.y+15 && p.y>pipe.y-pipe.size*.65) return 'tunnel';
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
      const p = point(event), mama = dogs[0], w = size(mama);
      const touchesMama = !mama.hidden && Math.abs(mama.x-p.x)<w*.56+9 && p.y>mama.y-w*.87-9 && p.y<mama.y+11;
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
      ball.target = ball.chaser = null;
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
      const station = shortcuts[event.key.toLowerCase()];
      if (!station && !arrowKeys[event.key] && event.key!==' ') return;
      event.preventDefault();
      event.stopPropagation();
      if (station) {
        if (!event.repeat) startVisit(station);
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
        resting = false;
        resize();
        dogs = startingSpots.map(([u,v],index) => {
          const dog = {index,adult:index===0,name:index===0?'mama':index%2?'tan':'patch',facing:index%2?1:-1,
            stride:index,moving:false,pose:'',kennel:null,hidden:false,goal:null};
          return Object.assign(dog,inside(at(u,v),dog));
        });
        ball = {...stations.ball,spin:0,target:null,chaser:null};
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
