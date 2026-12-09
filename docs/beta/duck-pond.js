(() => {
  'use strict';

  const artFiles = ['field', 'mother', 'mother-step', 'duckling', 'duckling-step'];
  const startingSpots = [[.57,.57], [.23,.48], [.34,.76], [.13,.81], [.69,.83], [.82,.44], [.87,.67]];
  const arrowKeys = {ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1]};
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function mount({room, app, isBlocked}) {
    const canvas = room.querySelector('canvas');
    const ctx = canvas.getContext('2d', {alpha:false});
    const status = room.querySelector('[role="status"]');
    const retry = room.querySelector('button');
    const keys = new Set();
    let width = 0, height = 0, pixelRatio = 1;
    let birds = [], art, loading, frame = 0, previousTime = 0;
    let active = false, gathering = false, joined = 0, joinDelay = 0, restTime = 0;
    let pointer = null, dragTarget = null, grab = null, trail = [];

    function loadArt() {
      if (art || loading) return;
      status.hidden = false;
      status.textContent = 'Getting the pond ready…';
      retry.hidden = true;
      loading = Promise.all(artFiles.map(async name => {
        const img = new Image();
        img.src = './duck-pond-art/' + name + '.webp';
        await img.decode();
        return [name, img];
      })).then(entries => {
        art = Object.fromEntries(entries);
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

    function resize() {
      if (!active) return;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      if (!w || !h || (w === width && h === height && ratio === pixelRatio)) return;
      const oldWidth = width, oldHeight = height;
      width = w;
      height = h;
      pixelRatio = ratio;
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
      if (oldWidth && oldHeight) {
        const scale = point => ({x:point.x * w/oldWidth, y:point.y * h/oldHeight});
        for (const bird of birds) {
          Object.assign(bird, inside(scale(bird), bird));
          if (bird.goal) bird.goal = inside(scale(bird.goal), bird);
        }
        trail = trail.map(scale);
        if (dragTarget) dragTarget = scale(dragTarget);
        if (grab) grab = scale(grab);
      }
      schedule();
    }

    function walk(bird, goal, speed, dt) {
      const dx = goal.x - bird.x, dy = goal.y - bird.y;
      const remaining = Math.hypot(dx, dy);
      const step = Math.min(speed * dt, remaining);
      bird.moving = step > .18;
      if (!step) return;
      bird.x += dx * step/remaining;
      bird.y += dy * step/remaining;
      if (Math.abs(dx) > Math.max(2, remaining * .23)) bird.facing = Math.sign(dx);
      bird.stride += dt * (bird.adult ? 8 : 11);
    }

    function roam(bird, dt) {
      if (!bird.goal || distance(bird, bird.goal) < 3) {
        bird.goal = inside({
          x:width * (.06 + Math.random() * .88),
          y:height * (.28 + Math.random() * .67)
        }, bird);
      }
      walk(bird, bird.goal, clamp(Math.min(width,height) * (bird.adult ? .069 : .098), 17, 58), dt);
    }

    function gather() {
      restTime = 0;
      if (gathering) return;
      gathering = true;
      joined = 0;
      joinDelay = 0;
      const [mother, chick] = birds;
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
        birds.forEach(bird => roam(bird, dt));
        return;
      }
      const speed = clamp(Math.min(width,height) * 2, 260, 920);
      const dx = Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'));
      const dy = Number(keys.has('ArrowDown')) - Number(keys.has('ArrowUp'));
      const keyboardTarget = {x:mother.x + dx * speed * dt, y:mother.y + dy * speed * dt};
      walk(mother, inside(dragTarget ?? keyboardTarget, mother), speed, dt);
      const spacing = Math.min(birdSize(mother).w * .55, Math.hypot(width,height) / 15);
      const spots = lineSpots(mother, spacing, chicks.length);
      const gatheringSpeed = clamp(speed * 1.46, 385, 1280);
      joinDelay = Math.max(0, joinDelay - dt);
      const activeCount = joined + Number(joinDelay === 0);
      for (let i = 0; i < chicks.length; i++) {
        const chick = chicks[i];
        if (i >= activeCount) {
          roam(chick, dt);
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
        if (restTime > 5) {
          gathering = false;
          for (const bird of birds) bird.goal = null;
        }
      } else {
        restTime = 0;
      }
    }

    function draw() {
      const field = art.field;
      const zoom = Math.max(width/field.width, height/field.height);
      const w = field.width * zoom, h = field.height * zoom;
      ctx.drawImage(field, (width-w)*.31, (height-h)*.29, w, h);
      for (const bird of [...birds].sort((a,b) => a.y - b.y)) {
        const {w,h} = birdSize(bird);
        const type = bird.adult ? 'mother' : 'duckling';
        const img = art[type + (bird.moving && Math.floor(bird.stride)%2 ? '-step' : '')];
        const imgHeight = w * img.height / img.width;
        ctx.fillStyle = 'rgba(20,35,16,.23)';
        ctx.beginPath();
        ctx.ellipse(bird.x, bird.y - 1, w * .37, w * .07, 0, 0, Math.PI*2);
        ctx.fill();
        ctx.save();
        ctx.translate(bird.x, bird.y);
        ctx.scale(-bird.facing, 1);
        const bob = bird.moving ? Math.sin(bird.stride * Math.PI) * h * .02 : 0;
        ctx.drawImage(img, -w/2, -imgHeight+bob, w, imgHeight);
        ctx.restore();
      }
    }

    function tick(time) {
      frame = 0;
      if (!active || document.hidden) return;
      const dt = previousTime ? Math.min((time - previousTime)/1000, .04) : 0;
      previousTime = time;
      if (isBlocked()) {
        pause();
      } else {
        play(dt);
        draw();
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
      const id = pointer;
      pointer = null;
      grab = null;
      if (id !== null && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    }

    function pause() {
      releasePointer();
      keys.clear();
      dragTarget = null;
      previousTime = 0;
    }

    canvas.addEventListener('pointerdown', event => {
      if (!art || !active || isBlocked() || pointer !== null || event.button !== 0) return;
      const mother = birds[0], p = point(event);
      const {w,h} = birdSize(mother);
      if (Math.abs(p.x-mother.x) > w/2+9 || p.y < mother.y-h-8 || p.y > mother.y+10) return;
      event.preventDefault();
      canvas.focus({preventScroll:true});
      keys.clear();
      pointer = event.pointerId;
      grab = {x:mother.x-p.x,y:mother.y-p.y};
      dragTarget = {x:mother.x,y:mother.y};
      canvas.setPointerCapture(pointer);
      gather();
    });
    canvas.addEventListener('pointermove', event => {
      if (event.pointerId !== pointer) return;
      const p = point(event);
      dragTarget = {x:p.x+grab.x,y:p.y+grab.y};
    });
    canvas.addEventListener('pointerup', event => {
      if (event.pointerId === pointer) releasePointer();
    });
    for (const name of ['pointercancel','lostpointercapture']) {
      canvas.addEventListener(name, event => { if (event.pointerId === pointer) pause(); });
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
        gathering = false;
        trail = [];
        room.hidden = false;
        resize();
        birds = startingSpots.map(([x,y], index) => {
          const bird = {adult:index === 0, facing:index%2 ? 1 : -1, moving:false, stride:index, goal:null};
          return Object.assign(bird, inside({x:x*width,y:y*height}, bird));
        });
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

  window.SaNaDuckPond = {mount};
})();
