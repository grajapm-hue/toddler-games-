(() => {
  'use strict';

  const artFiles = {
    ...Object.fromEntries(['field', 'mother', 'mother-step', 'mother-peck', 'duckling', 'duckling-step', 'duckling-peck']
      .map(name => [name, './duck-pond-art/' + name + '.webp'])),
    ant:'./monkey-v406-ant.webp'
  };
  const startingSpots = [[.57,.57], [.23,.48], [.34,.76], [.13,.81], [.69,.83], [.82,.44], [.87,.67]];
  // Waterline traced on field.webp, in image coordinates from 0 to 1.
  const shoreline = [[0,.32],[.065,.30],[.087,.25],[.23,.32],[.36,.34],[.419,.39],
    [.439,.46],[.431,.51],[.394,.60],[.359,.63],[.332,.68],[.258,.72],
    [.207,.76],[.136,.80],[.062,.81],[0,.81]];
  const biteTime = .85;
  const finishTime = 1.32;
  const hopTime = .42;
  const arrowKeys = {ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1]};
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function mount({room,app,isBlocked,speak,demoState}) {
    const canvas = room.querySelector('canvas');
    const ctx = canvas.getContext('2d', {alpha:false});
    const wildlife = window.SaNaDuckPondWildlife?.mount({ctx});
    const status = room.querySelector('[role="status"]');
    const retry = room.querySelector('button');
    const keys = new Set();
    let width = 0, height = 0, pixelRatio = 1;
    let birds = [], art, loading, frame = 0, previousTime = 0;
    let active = false, gathering = false, joined = 0, joinDelay = 0, restTime = 0;
    let pointer = null, dragTarget = null, grab = null, trail = [];
    let waterline, fieldViewport, splashes = [];
    const demo = window.SaNaHabitatDemo.mount({room,ctx,speak,onState:demoState,
      ready:()=>active&&Boolean(art)&&!isBlocked(),
      capture:()=>({birds,gathering,joined,joinDelay,restTime,dragTarget,trail,splashes,wildlifeState:wildlife?.snapshot()}),
      practice:()=>{releasePointer();keys.clear();resetPond();},
      restore(saved){
        ({birds,gathering,joined,joinDelay,restTime,dragTarget,trail,splashes}=saved);
        if (saved.wildlifeState) wildlife.restore(saved.wildlifeState);
      }
    });

    function loadArt() {
      if (art || loading) return;
      status.hidden = false;
      status.textContent = 'Getting the pond ready…';
      retry.hidden = true;
      loading = Promise.all(Object.entries(artFiles).map(async ([name, source]) => {
        const img = new Image();
        img.src = source;
        await img.decode();
        return [name, img];
      })).then(entries => {
        art = Object.fromEntries(entries);
        fitHabitat();
        status.hidden = true;
        schedule();
      }).catch(() => {
        status.textContent = 'The pond could not load.';
        retry.hidden = false;
      }).finally(() => { loading = null; });
    }

    function birdSize(bird) {
      const adultWidth = clamp(Math.min(width,height) * .29, 54, 150);
      const w = bird.adult ? adultWidth : adultWidth * .48;
      return {w, h:w * (bird.adult ? .91 : 1.01)};
    }

    function inside(point, bird) {
      const {w,h} = birdSize(bird);
      return {
        x:clamp(point.x, w/2 + 4, width - w/2 - 4),
        y:clamp(point.y, h + 5, height - 6)
      };
    }

    function fitHabitat() {
      if (!art || !width || !height) return;
      const field = art.field;
      const zoom = Math.max(width/field.width, height/field.height);
      const w = field.width * zoom, h = field.height * zoom;
      const x = (width-w)*.31, y = (height-h)*.29;
      fieldViewport = {x,y,w,h};
      waterline = new Path2D();
      shoreline.forEach(([u,v], index) => {
        const method = index ? 'lineTo' : 'moveTo';
        waterline[method](x + u*w, y + v*h);
      });
      waterline.closePath();
      wildlife?.resize({w:width,h:height,pond:waterline,projection:fieldViewport,inWater,motherWidth:birdSize({adult:true}).w});
    }

    function inWater(x, y) {
      return ctx.isPointInPath(waterline, x * canvas.width / width, y * canvas.height / height);
    }

    function resize() {
      if (!active) return;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      if (!w || !h || (w === width && h === height && ratio === pixelRatio)) return;
      demo.stop();
      const oldWidth = width, oldHeight = height;
      width = w;
      height = h;
      pixelRatio = ratio;
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
      fitHabitat();
      if (oldWidth && oldHeight) {
        const scale = point => ({x:point.x * w/oldWidth, y:point.y * h/oldHeight});
        for (const bird of birds) {
          Object.assign(bird, inside(scale(bird), bird));
          if (bird.meal) bird.meal = {...bird.meal,...scale(bird.meal)};
          if (bird.hop) bird.hop.end = inside(scale(bird.hop.end), bird);
        }
        splashes = [];
        trail = trail.map(scale);
        if (dragTarget) dragTarget = scale(dragTarget);
        if (grab) grab = scale(grab);
        if (pointer) pointer.start = scale(pointer.start);
      }
      schedule();
    }

    function walk(bird, goal, speed, dt) {
      const dx = goal.x - bird.x, dy = goal.y - bird.y;
      const remaining = Math.hypot(dx, dy);
      const step = Math.min(speed * dt, remaining);
      bird.moving = step > .18;
      if (!step) return;
      bird.speed = step / dt;
      bird.headingX = dx / remaining;
      bird.headingY = dy / remaining;
      bird.x += bird.headingX * step;
      bird.y += bird.headingY * step;
      if (Math.abs(dx) > Math.max(2, remaining * .23)) bird.facing = Math.sign(dx);
      bird.stride += dt * (bird.adult ? 8 : 11);
    }

    function beginHop(bird) {
      if (bird.hop) return;
      const stride = birdSize(bird).w * .60;
      const end = inside({x:bird.x + bird.facing * stride,y:bird.y}, bird);
      if (Math.abs(end.x - bird.x) < stride * .35) {
        bird.facing *= -1;
        end.x = inside({x:bird.x + bird.facing * stride,y:bird.y}, bird).x;
      }
      bird.meal = null;
      bird.hop = {end,elapsed:0};
    }

    function advanceHop(bird, dt) {
      const hop = bird.hop;
      const remaining = hopTime - hop.elapsed;
      walk(bird, hop.end, distance(bird,hop.end) / remaining, Math.min(dt,remaining));
      hop.elapsed += dt;
      if (dt < remaining) return;
      bird.hop = null;
      bird.landed = true;
    }

    function peckSpot(bird, meal) {
      return inside({x:meal.x - meal.facing * birdSize(bird).w * .52, y:meal.y}, bird);
    }

    function onGrass(bird, meal) {
      const spot = peckSpot(bird, meal);
      const beakX = spot.x + meal.facing * birdSize(bird).w * .52;
      return Math.abs(beakX - meal.x) < 5 && Math.abs(spot.y - meal.y) < 5 &&
        (meal.y - fieldViewport.y) / fieldViewport.h > .34 &&
        !inWater(meal.x, meal.y) && !inWater(spot.x, spot.y);
    }

    function findInsect(bird) {
      const shortEdge = Math.min(width,height);
      const preferredDistance = clamp(shortEdge * .22, 42, 130);
      let best, bestScore = Infinity;
      for (let i = 0; i < 38; i++) {
        const x = width * (.04 + Math.random() * .92);
        const y = height * (.28 + Math.random() * .66);
        const facing = x < bird.x ? -1 : 1;
        const meal = {x,y,facing,elapsed:0};
        if (!onGrass(bird,meal)) continue;
        const spot = peckSpot(bird,meal);
        const separation = birdSize(bird).w * .65;
        const occupied = birds.some(other => other !== bird && other.meal &&
          (distance(other.meal,meal) < separation || distance(peckSpot(other,other.meal),spot) < separation));
        const score = Math.abs(distance(bird,spot) - preferredDistance) + (occupied ? shortEdge : 0);
        if (score < bestScore) {
          best = meal;
          bestScore = score;
        }
      }
      return best;
    }

    function forage(bird, dt) {
      if (bird.hop) {
        advanceHop(bird,dt);
        return;
      }
      if (!bird.meal || !onGrass(bird,bird.meal)) bird.meal = findInsect(bird);
      const meal = bird.meal;
      if (!meal) {
        bird.moving = false;
        return;
      }
      const spot = peckSpot(bird,meal);
      const speed = clamp(Math.min(width,height) * (bird.adult ? .12 : .15), 23, 108);
      walk(bird, spot, speed, dt);
      if (distance(bird,spot) > .5) {
        meal.elapsed = 0;
        return;
      }
      bird.moving = false;
      bird.facing = meal.facing;
      meal.elapsed += dt;
      if (meal.elapsed >= finishTime) bird.meal = null;
    }

    function gather() {
      restTime = 0;
      if (gathering) return;
      gathering = true;
      joined = 0;
      joinDelay = 0;
      const [mother, chick] = birds;
      mother.meal = null;
      const left = inside({x:0,y:0}, chick), right = inside({x:width,y:height}, chick);
      // Seed the line across the field so all six ducklings have space even before the first drag.
      trail = [{
        x:mother.x - left.x > right.x - mother.x ? left.x : right.x,
        y:mother.y - left.y > right.y - mother.y ? left.y : right.y
      }];
      mother.facing = Math.sign(mother.x - trail[0].x);
    }

    function lineSpots(mother, spacing, count) {
      const last = trail.at(-1);
      if (distance(last, mother) >= 3) trail.push({x:mother.x,y:mother.y});
      let from = mother, travelled = 0, pointIndex = trail.length - 1;
      const spots = [];
      while (pointIndex >= 0 && spots.length < count) {
        const to = trail[pointIndex--];
        const length = distance(from, to);
        while (length > 0 && spots.length < count && (spots.length + 1) * spacing <= travelled + length) {
          const fraction = ((spots.length + 1) * spacing - travelled) / length;
          spots.push({x:from.x + (to.x-from.x) * fraction,y:from.y + (to.y-from.y) * fraction});
        }
        travelled += length;
        from = to;
      }
      if (pointIndex > 0) trail.splice(0, pointIndex + 1);
      while (spots.length < count) spots.push(from);
      return spots;
    }

    function play(dt) {
      const [mother, ...chicks] = birds;
      if (!gathering) {
        birds.forEach(bird => forage(bird, dt));
        return;
      }
      const speed = clamp(Math.min(width,height) * 2, 260, 920);
      const dx = Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'));
      const dy = Number(keys.has('ArrowDown')) - Number(keys.has('ArrowUp'));
      const keyboardTarget = {x:mother.x + dx * speed * dt, y:mother.y + dy * speed * dt};
      if (mother.hop) advanceHop(mother,dt);
      else walk(mother, inside(dragTarget ?? keyboardTarget, mother), speed, dt);
      const spacing = Math.min(birdSize(mother).w * .55, Math.hypot(width,height) / 15);
      const spots = lineSpots(mother, spacing, chicks.length);
      const gatheringSpeed = clamp(speed * 1.46, 385, 1280);
      joinDelay = Math.max(0, joinDelay - dt);
      const activeCount = joined + Number(joinDelay === 0);
      for (let i = 0; i < chicks.length; i++) {
        const chick = chicks[i];
        if (i >= activeCount) {
          forage(chick, dt);
          continue;
        }
        chick.meal = null;
        if (chick.hop) {
          advanceHop(chick,dt);
          continue;
        }
        const target = inside(spots[i], chick);
        walk(chick, target, gatheringSpeed, dt);
        if (i === joined && distance(chick,target) < 6) {
          joined++;
          joinDelay = .16;
        }
        if (!chick.moving) {
          const leader = chicks[i-1] || mother;
          chick.facing = Math.abs(leader.x-chick.x) > 2 ? Math.sign(leader.x-chick.x) : leader.facing;
        }
      }
      if (pointer === null && !keys.size && !mother.moving && joined === chicks.length) {
        restTime += dt;
        if (restTime > 5) gathering = false;
      } else {
        restTime = 0;
      }
    }

    function localSample(wet,u,v) {
      const mother = birds[0], desired = {x:u*width,y:v*height};
      const samples = [];
      for (let x=.06;x<1;x+=.083) {
        for (let y=.30;y<.92;y+=.085) {
          const point = inside({x:x*width,y:y*height},mother);
          if (inWater(point.x,point.y)===wet) samples.push(point);
        }
      }
      return samples.sort((a,b)=>distance(a,desired)-distance(b,desired))[0]??mother;
    }

    function playDemo() {
      resize();
      let from,to,chick,perch;
      const drag = (text,length,wet,u,v) => ({
        text,length,
        start(){gather();from={...birds[0]};to=localSample(wet,u,v);},
        move(t){dragTarget=window.SaNaHabitatDemo.slide(from,to,t);},
        point:()=>({x:birds[0].x,y:birds[0].y-birdSize(birds[0]).h*.48})
      });
      demo.toggle([
        drag('Drag Mother Duck. Her ducklings line up.',4.1,false,.76,.54),
        drag('Lead the ducklings into the pond. Watch the splashes!',4.3,true,.19,.61),
        {text:'Tap a duckling to make it hop.',length:2.2,speed:1,
          start(){chick=birds.slice(1).find(b=>inWater(b.x,b.y))??birds[1];beginHop(chick);},
          point:()=>({x:chick.x,y:chick.y-birdSize(chick).h*.40})},
        drag('Lead the family back to the grass.',3.1,false,.67,.74),
        {text:'Let go. The ducks look for insects.',length:4.5,
          start(){gathering=false;dragTarget=null;for(const bird of birds)bird.meal=findInsect(bird);},
          point:()=>birds.find(b=>b.meal&&b.meal.elapsed>.1)?.meal},
        {text:'Tap a bird. It flies close, then returns.',length:4.2,
          start(){perch=wildlife?.perch(0);if(perch)wildlife.tap({x:perch.x,y:perch.y-perch.height*.45});},
          point:()=>perch&&{x:perch.x,y:perch.y-perch.height*.45}},
        {text:'Look for fish, butterflies, bees, and the fishing crane.',length:3.8,
          start(){to=localSample(true,.28,.64);},point:()=>to}
      ]);
    }

    function resetPond() {
      gathering = false;
      dragTarget = null;
      trail = [];
      splashes = [];
      wildlife?.start();
      birds = startingSpots.map(([x,y], index) => {
        const bird = {adult:index===0,facing:index%2?1:-1,moving:false,stride:index,meal:null,splashIn:0};
        return Object.assign(bird,inside({x:x*width,y:y*height},bird));
      });
    }

    function updateWater(dt) {
      for (const splash of splashes) splash.age += dt;
      splashes = splashes.filter(splash => splash.age < .72);
      for (const bird of birds) {
        bird.wet = inWater(bird.x,bird.y);
        bird.splashIn -= dt;
        const landed = bird.landed;
        bird.landed = false;
        if (!bird.wet || bird.hop || (!landed && (!bird.moving || bird.splashIn > 0))) continue;
        const size = birdSize(bird).w;
        splashes.push({
          x:bird.x - bird.headingX * size * .17,
          y:bird.y - bird.headingY * size * .12,
          size,
          age:0
        });
        bird.splashIn = clamp(size * .34 / (bird.speed || 1), .05, .19);
      }
    }

    function drawWater() {
      if (!splashes.length) return;
      ctx.save();
      ctx.clip(waterline);
      for (const {x,y,size,age} of splashes) {
        const progress = age / .72;
        const spread = size * (.12 + progress * .31);
        ctx.globalAlpha = (1 - progress) * .78;
        ctx.strokeStyle = '#dbf7ff';
        ctx.lineWidth = Math.max(1.4,size * .017);
        ctx.beginPath();
        ctx.ellipse(x,y,spread,spread * .34,0,0,Math.PI*2);
        ctx.stroke();
        const jump = size * Math.sin(Math.PI * Math.min(1,progress*1.6));
        const dropSize = Math.max(1.5,size * .025) * (1 - progress * .55);
        ctx.fillStyle = '#f4fdff';
        ctx.beginPath();
        ctx.moveTo(x-spread*.82+dropSize,y-jump*.19);
        ctx.ellipse(x-spread*.82,y-jump*.19,dropSize,dropSize*1.38,0,0,Math.PI*2);
        ctx.moveTo(x+spread*.79+dropSize,y-jump*.15);
        ctx.ellipse(x+spread*.79,y-jump*.15,dropSize,dropSize*1.2,0,0,Math.PI*2);
        ctx.moveTo(x+dropSize*.72,y-jump*.27);
        ctx.ellipse(x,y-jump*.27,dropSize*.72,dropSize,0,0,Math.PI*2);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawInsects() {
      const size = clamp(Math.min(width,height)*.055, 22, 38);
      const h = size * art.ant.height / art.ant.width;
      for (const bird of birds) {
        const meal = bird.meal;
        if (!meal || meal.elapsed >= biteTime) continue;
        ctx.save();
        ctx.translate(meal.x,meal.y);
        ctx.rotate(meal.facing * .33);
        ctx.drawImage(art.ant, -size/2, -h/2, size, h);
        ctx.restore();
      }
    }

    function birdPicture(bird) {
      const {w,h} = birdSize(bird);
      const type = bird.adult ? 'mother' : 'duckling';
      const eating = bird.meal?.elapsed || 0;
      const pecking = (eating > .1 && eating < .33) || (eating > .56 && eating < .93);
      const pose = pecking ? '-peck' : bird.moving && !bird.wet && !bird.hop && Math.floor(bird.stride)%2 ? '-step' : '';
      const img = art[type + pose];
      const imgWidth = pecking ? w * 1.10 : w;
      const imgHeight = imgWidth * img.height / img.width;
      const bob = bird.moving ? Math.sin(bird.stride * Math.PI) * h * .02 : 0;
      const submerged = bird.wet ? h * .22 : 0;
      const lift = bird.hop ? Math.sin(Math.PI * bird.hop.elapsed / hopTime) * h * .35 : 0;
      return {img, width:imgWidth, height:imgHeight, top:-imgHeight+bob+submerged-lift};
    }

    function draw() {
      const field = fieldViewport;
      ctx.drawImage(art.field,field.x,field.y,field.w,field.h);
      wildlife?.drawGround();
      drawInsects();
      drawWater();
      for (const bird of [...birds].sort((a,b) => a.y - b.y)) {
        const {w} = birdSize(bird);
        const picture = birdPicture(bird);
        ctx.fillStyle = 'rgba(20,35,16,.23)';
        ctx.beginPath();
        ctx.ellipse(bird.x, bird.y - 1, w * .37, w * .07, 0, 0, Math.PI*2);
        ctx.fill();
        ctx.save();
        ctx.translate(bird.x, bird.y);
        ctx.scale(-bird.facing, 1);
        if (bird.wet) {
          ctx.beginPath();
          ctx.rect(-w/2,picture.top,w,1-picture.top);
          ctx.clip();
        }
        ctx.drawImage(picture.img, -picture.width/2, picture.top, picture.width, picture.height);
        ctx.restore();
      }
      wildlife?.drawAir();
    }

    function tick(time) {
      frame = 0;
      if (!active || document.hidden) return;
      const dt = previousTime ? Math.min((time - previousTime)/1000, .04) : 0;
      previousTime = time;
      if (isBlocked()) {
        pause();
      } else {
        demo.tick(dt,step=>{
          play(step);
          updateWater(step);
          wildlife?.tick(step);
        });
        draw();
        demo.draw();
      }
      schedule();
    }

    function schedule() {
      if (!frame && art && active && width && height && !document.hidden) frame = requestAnimationFrame(tick);
    }

    function point(event) {
      const rect = canvas.getBoundingClientRect();
      if (app.classList.contains('rotated')) return {
        x:(event.clientY-rect.top)*width/rect.height, y:(rect.right-event.clientX)*height/rect.width
      };
      return {x:(event.clientX-rect.left)*width/rect.width, y:(event.clientY-rect.top)*height/rect.height};
    }

    function releasePointer() {
      const id = pointer?.id;
      pointer = null;
      grab = null;
      if (id != null && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    }

    function pause() {
      demo.stop();
      releasePointer();
      keys.clear();
      dragTarget = null;
      previousTime = 0;
    }

    canvas.addEventListener('pointerdown', event => {
      if (!art || !active || isBlocked() || pointer !== null || event.button !== 0) return;
      const p = point(event);
      if (wildlife?.tap(p)) {
        event.preventDefault();
        return;
      }
      const bird = [...birds].sort((a,b) => b.y-a.y).find(candidate => {
        const {width,height,top} = birdPicture(candidate);
        const padding = candidate.adult ? 9 : 6;
        return Math.abs(p.x-candidate.x) <= width/2 + padding &&
          p.y >= candidate.y + top - padding && p.y <= candidate.y + Math.min(0,top + height) + padding;
      });
      if (!bird) return;
      event.preventDefault();
      canvas.focus({preventScroll:true});
      keys.clear();
      pointer = {id:event.pointerId,bird,start:p,moved:false};
      canvas.setPointerCapture(pointer.id);
      if (bird.adult) {
        grab = {x:bird.x-p.x,y:bird.y-p.y};
        dragTarget = {x:bird.x,y:bird.y};
        gather();
      }
    });
    canvas.addEventListener('pointermove', event => {
      if (event.pointerId !== pointer?.id) return;
      const p = point(event);
      pointer.moved ||= distance(p,pointer.start) > 10;
      if (pointer.moved && pointer.bird.adult) {
        pointer.bird.hop = null;
        dragTarget = {x:p.x+grab.x,y:p.y+grab.y};
      }
    });
    canvas.addEventListener('pointerup', event => {
      if (event.pointerId !== pointer?.id) return;
      const {bird,moved,start} = pointer;
      releasePointer();
      if (moved || distance(point(event),start) > 10 || isBlocked()) return;
      if (bird.adult) dragTarget = null;
      beginHop(bird);
    });
    for (const name of ['pointercancel','lostpointercapture']) {
      canvas.addEventListener(name, event => { if (event.pointerId === pointer?.id) pause(); });
    }
    canvas.addEventListener('keydown', event => {
      if (!art || !active || isBlocked() || pointer !== null) return;
      if (!Object.hasOwn(arrowKeys,event.key) && ![' ','Enter'].includes(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      dragTarget = null;
      keys.add(event.key);
      gather();
    });
    canvas.addEventListener('keyup', event => {
      if (keys.delete(event.key)) event.stopPropagation();
    });
    canvas.addEventListener('blur', () => keys.clear());

    new ResizeObserver(resize).observe(canvas);
    retry.addEventListener('click', loadArt);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) pause();
      else schedule();
    });

    return {
      start() {
        pause();
        active = true;
        room.hidden = false;
        resize();
        resetPond();
        loadArt();
        wildlife?.load().then(() => { if (active) fitHabitat(); }).catch(error => {
          console.warn('The extra farm wildlife could not load.',error);
        });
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

  window.SaNaDuckPond = {mount};
})();
