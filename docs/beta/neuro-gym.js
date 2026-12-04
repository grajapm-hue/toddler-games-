(() => {
  'use strict';

  // These guides use a common coordinate space. Each board fits its path without stretching it.
  const paths = {
    sail: 'M 22 75 Q 32 25 78 28',
    stripe: 'M 24 78 L 76 22',
    rainbow: 'M 20 70 C 20 23 80 23 80 70',
    creek: 'M 20 58 C 36 22 58 79 80 41',
    rocket: 'M 50 80 L 50 20',
    hill: 'M 18 67 Q 33 33 49 67 Q 66 28 82 66',
    bowl: 'M 21 25 Q 34 85 77 69',
    bend: 'M 23 74 V 48 Q 23 29 44 29 H 77',
    sunny: 'M 21 73 Q 24 24 49 24 Q 70 24 80 60',
    ripple: 'M 18 56 C 25 28 39 28 50 56 S 72 84 82 50',
    swoop: 'M 20 27 C 18 78 52 84 73 42 L 79 23',
    zig: 'M 22 73 L 39 28 L 55 69 L 77 25',
    gate: 'M 22 77 V 38 Q 22 22 38 22 H 62 Q 78 22 78 38 V 70',
    coil: 'M 20 71 C 15 34 41 18 69 25 C 87 30 88 64 66 71 C 50 76 38 61 46 49',
    winding: 'M 21 21 H 68 Q 81 21 81 34 Q 81 47 68 47 H 34 Q 20 47 20 62 Q 20 77 34 77 H 78',
    heart: 'M 50 78 C 43 67 18 54 18 37 C 18 14 45 14 50 32 C 56 14 82 14 82 37 C 82 55 67 61 57 70',
    cloud: 'M 19 72 C 9 50 25 43 34 48 C 30 23 56 19 61 40 C 84 31 90 60 74 66',
    rectangular: 'M 20 78 V 23 H 80 V 76 H 37',
    glider: 'M 21 65 L 48 22 L 78 65 L 49 55 L 33 69',
    flower: 'M 50 78 C 23 89 17 58 40 56 C 10 54 26 24 46 40 C 38 13 68 13 63 42 C 83 21 97 50 72 58 C 84 70 73 85 63 77',
    octagon: 'M 21 67 L 21 38 L 39 22 H 64 L 80 39 V 65 L 64 80 H 34',
    bubble: 'M 30 78 C 7 59 17 20 48 20 C 83 19 92 61 67 74 C 59 79 49 78 43 75',
    steps: 'M 20 77 H 36 V 62 H 51 V 48 H 65 V 33 H 80 V 20',
    double: 'M 20 71 C 21 88 56 87 59 68 C 61 51 24 49 23 36 C 19 12 70 17 77 33 C 87 51 59 53 51 59',
    quick: 'M 20 77 C 20 30 42 17 53 44 S 72 70 80 23',
    shell: 'M 17 73 C 9 52 24 22 54 20 C 80 18 90 43 76 65 C 65 84 32 76 32 54 C 32 40 57 30 65 44 C 70 54 62 62 51 59',
    spark: 'M 50 18 L 61 39 L 83 43 L 66 59 L 70 81 L 50 70 L 30 81 L 34 59 L 17 43 L 38 39',
    corners: 'M 19 28 H 78 L 29 51 L 79 74 H 18',
    bow: 'M 20 71 Q 12 48 27 38 C 53 21 66 88 83 56 C 94 27 69 17 55 42 L 39 60',
    loop: 'M 22 80 C 25 59 70 24 77 49 C 86 82 15 80 21 48 C 26 23 52 14 75 28',
    updown: 'M 22 76 Q 10 60 22 52 T 40 36 T 57 25 Q 73 23 79 53 T 72 77',
    kite: 'M 50 17 L 82 41 L 52 71 L 20 41 L 43 24',
    beach: 'M 20 72 C 21 44 40 78 46 55 S 63 32 71 54 Q 80 68 83 27'
  };

  const books = {
    2: [
      ['Sail trails','sail'], ['Rainbow hills','rainbow'], ['Slide down','stripe'],
      ['Little creek','creek'], ['Lift off','rocket'], ['Two humps','hill'],
      ['Scooping bowls','bowl'], ['Round a corner','bend']
    ],
    3: [
      ['Sunny slopes','sunny'], ['Rolling ripples','ripple'], ['Big swoop','swoop'],
      ['Mountain zigzags','zig'], ['Garden gates','gate'], ['Snail trails','coil'],
      ['Winding roads','winding'], ['Painted hearts','heart']
    ],
    4: [
      ['Floating clouds','cloud'], ['Corner parade','rectangular'], ['Glider wings','glider'],
      ['Garden flowers','flower'], ['Octagon tour','octagon'], ['Bubble loops','bubble'],
      ['Step by step','steps'], ['Double loops','double']
    ],
    5: [
      ['Quick curves','quick','beach'], ['Spiral shells','shell','shell'],
      ['Star and kite','spark','kite'], ['Mixed corners','corners','rectangular'],
      ['Ribbon bows','bow','bow'], ['Loops and waves','loop','ripple'],
      ['Different hills','updown','zig'], ['Coil and heart','coil','heart']
    ]
  };
  const colors = ['#52f0dd', '#ff84ca'];
  const ns = 'http://www.w3.org/2000/svg';
  function svg(name, attributes) {
    const node = document.createElementNS(ns, name);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    return node;
  }
  function star(point) {
    return Array.from({length:10}, (_, index) => {
      const angle = index * Math.PI / 5 - Math.PI / 2;
      const radius = index % 2 ? 2.6 : 5.5;
      return (point.x + Math.cos(angle) * radius) + ',' + (point.y + Math.sin(angle) * radius);
    }).join(' ');
  }

  function mount({scene, hint, feedback, celebrate, demoState}) {
    const room = document.createElement('section');
    room.id = 'neuro-room';
    room.hidden = true;
    room.setAttribute('aria-label', 'Little Hands Neuro Gym');
    room.innerHTML =
      '<div class="neuro-tools" role="group" aria-label="Neuro Gym tools">' +
        '<button id="neuro-previous" class="soft-button" type="button" aria-label="Previous exercise">‹</button>' +
        '<select id="neuro-exercise" aria-label="Choose an exercise"></select>' +
        '<button id="neuro-next" class="soft-button" type="button" aria-label="Next exercise">›</button>' +
        '<button id="neuro-rainbow" class="soft-button" type="button" aria-pressed="true">Rainbow</button>' +
        '<button id="neuro-undo" class="soft-button" type="button" aria-label="Undo last drawing" disabled>Undo</button>' +
      '</div>' +
      '<div class="neuro-pair">' +
        '<section class="neuro-lane" data-neuro-lane="left" aria-label="Left hand drawing board"></section>' +
        '<div class="neuro-divider" aria-hidden="true"></div>' +
        '<section class="neuro-lane" data-neuro-lane="right" aria-label="Right hand drawing board"></section>' +
      '</div>';
    scene.before(room);
    const $ = id => room.querySelector('#neuro-' + id);
    const picker = $('exercise');
    const renderer = window.SaNaStudioBeams;
    const contacts = new Map();
    const history = [];
    const selectedByAge = new Map();
    const lanes = [...room.querySelectorAll('.neuro-lane')].map((element, index) => {
      const badge = document.createElement('span');
      badge.className = 'neuro-hand';
      badge.textContent = index ? 'Right' : 'Left';
      badge.setAttribute('role','status');
      const guide = svg('svg', {viewBox:'0 0 100 100', 'aria-hidden':'true'});
      const ink = document.createElement('canvas');
      const sample = document.createElement('canvas');
      ink.className = 'neuro-ink';
      sample.className = 'neuro-sample';
      ink.setAttribute('aria-hidden','true');
      sample.setAttribute('aria-hidden','true');
      element.append(guide, ink, sample, badge);
      element.style.setProperty('--lane-color', colors[index]);
      return {element, badge, guide, ink, sample, index, checkpoints:[], progress:0, strokes:[]};
    });
    let age = 2;
    let exercise = 0;
    let rainbow = true;
    let demo = null;

    function clearCanvas(canvas) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    }

    function drawSegment(canvas, from, to, brush) {
      const ctx = canvas.getContext('2d');
      const width = Math.max(4, Math.min(10, canvas.clientWidth * .045));
      if (brush.rainbow) {
        brush.hue = renderer.rainbowStroke(ctx, from.x, from.y, to.x, to.y, width, brush.hue, true);
      } else {
        renderer.solidStroke(ctx, from.x, from.y, to.x, to.y, width, brush.color, true);
      }
    }

    function redraw(lane) {
      const {ink} = lane;
      clearCanvas(ink);
      for (const stroke of lane.strokes) {
        const brush = {...stroke, hue:stroke.startHue};
        let previous = null;
        for (const point of stroke.points) {
          if (!point) { previous = null; continue; }
          const next = {x:point.x * ink.clientWidth, y:point.y * ink.clientHeight};
          drawSegment(ink, previous || {x:next.x + .05, y:next.y}, next, brush);
          previous = next;
        }
      }
    }

    function resize() {
      if (room.hidden) return;
      for (const contact of contacts.values()) {
        if (contact.last) contact.stroke.points.push(null);
        contact.last = null;
      }
      for (const lane of lanes) {
        for (const canvas of [lane.ink, lane.sample]) {
          const scale = Math.min(window.devicePixelRatio || 1, 2);
          const width = Math.round(canvas.clientWidth * scale);
          const height = Math.round(canvas.clientHeight * scale);
          if (!width || !height || (canvas.width === width && canvas.height === height && canvas.dataset.ready)) continue;
          canvas.width = width;
          canvas.height = height;
          canvas.getContext('2d').setTransform(scale, 0, 0, scale, 0, 0);
          canvas.dataset.ready = 'true';
        }
        redraw(lane);
      }
    }

    function clearContacts() {
      for (const [id, contact] of contacts) {
        finishContact(id,contact);
        if (contact.lane.ink.hasPointerCapture(id)) contact.lane.ink.releasePointerCapture(id);
      }
    }

    function buildGuide(lane, path, mirror) {
      const route = svg('path', {d:path, 'stroke-width':age === 2 ? 14 : 11});
      const group = svg('g', {transform:mirror ? 'translate(100 0) scale(-1 1)' : ''});
      route.classList.add('neuro-route');
      const edge = route.cloneNode();
      edge.classList.replace('neuro-route', 'neuro-route-edge');
      edge.setAttribute('stroke-width', Number(route.getAttribute('stroke-width')) + 2);
      const dashes = svg('path', {d:path, class:'neuro-dashes'});
      group.append(edge,route,dashes);
      lane.guide.replaceChildren(group);
      const length = route.getTotalLength();
      const count = age + 8;
      lane.route = route;
      lane.mirror = mirror;
      lane.checkpoints = Array.from({length:count}, (_, index) => {
        const p = route.getPointAtLength(length * index / (count - 1));
        return {x:mirror ? 100 - p.x : p.x, y:p.y};
      });
      const first = lane.checkpoints[0], last = lane.checkpoints.at(-1);
      const marker = svg('circle', {cx:first.x, cy:first.y, r:5.2, class:'neuro-start'});
      const finish = svg('polygon', {points:star(last), class:'neuro-finish'});
      lane.guide.append(finish,marker);
      lane.marker = marker;
    }

    function updateBadge(lane) {
      const done = lane.progress === lane.checkpoints.length;
      lane.element.toggleAttribute('data-complete',done);
      const label = (lane.index ? 'Right' : 'Left') + (done ? ' ✓' : '');
      if (lane.badge.textContent !== label) lane.badge.textContent = label;
      const waypoint = lane.checkpoints[lane.progress];
      if (waypoint) {
        lane.marker.setAttribute('cx',waypoint.x);
        lane.marker.setAttribute('cy',waypoint.y);
      }
      lane.marker.setAttribute('visibility',done ? 'hidden' : 'visible');
    }

    function instructions() {
      hint('Neuro Gym · Follow the dots to the stars.');
    }

    function setExercise(index) {
      stopDemo(false);
      clearContacts();
      exercise = index;
      selectedByAge.set(age, index);
      picker.value = String(index);
      $('previous').disabled = index === 0;
      $('next').disabled = index === books[age].length - 1;
      history.length = 0;
      $('undo').disabled = true;
      const [, left, right = left] = books[age][index];
      for (const lane of lanes) {
        lane.progress = 0;
        lane.strokes.length = 0;
        buildGuide(lane, paths[lane.index ? right : left], lane.index === 1);
        updateBadge(lane);
      }
      resize();
      instructions();
    }

    function start(nextAge) {
      room.hidden = false;
      if (age !== nextAge || !picker.options.length) {
        age = nextAge;
        picker.replaceChildren(...books[age].map(([label], index) => new Option((index + 1) + '. ' + label, index)));
      }
      setExercise(selectedByAge.get(age) ?? 0);
    }

    function leave() {
      stopDemo(false);
      clearContacts();
      room.hidden = true;
    }

    function guidePoint(ink, x, y) {
      const w = ink.clientWidth, h = ink.clientHeight, edge = Math.min(w,h);
      return {x:(x - (w - edge) / 2) * 100 / edge, y:(y - (h - edge) / 2) * 100 / edge};
    }

    function trackProgress(lane, from, to) {
      if (lane.progress === lane.checkpoints.length) return;
      const a = guidePoint(lane.ink, from.x, from.y), b = guidePoint(lane.ink, to.x, to.y);
      const count = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 2));
      const tolerance = age === 2 ? 11 : 9;
      let advanced = false;
      for (let i = 1; i <= count; i++) {
        const point = lane.checkpoints[lane.progress];
        if (!point) break;
        const x = a.x + (b.x - a.x) * i / count, y = a.y + (b.y - a.y) * i / count;
        if (Math.hypot(x - point.x,y - point.y) <= tolerance) {
          lane.progress++;
          advanced = true;
        }
      }
      if (!advanced) return;
      updateBadge(lane);
      if (lane.progress !== lane.checkpoints.length) return;
      if (lanes.every(side => side.progress === side.checkpoints.length)) {
        hint('Both stars lit up! Try another exercise.');
        celebrate();
      } else {
        hint('One star lit up! Try the other side.');
      }
    }

    function addPoint(contact, event) {
      const lane = contact.lane, canvas = lane.ink, box = canvas.getBoundingClientRect();
      // A captured contact remains owned by its starting side until it lifts.
      // Break its stroke at the boundary before it can enter the middle or other side.
      if (event.clientX < box.left || event.clientX >= box.right || event.clientY < box.top || event.clientY >= box.bottom) {
        if (contact.last) contact.stroke.points.push(null);
        contact.last = null;
        return;
      }
      const point = {x:event.clientX - box.left, y:event.clientY - box.top};
      if (contact.last && Math.hypot(point.x - contact.last.x, point.y - contact.last.y) < .75) return;
      const previous = contact.last || {x:point.x + .05, y:point.y};
      contact.stroke.points.push({x:point.x / box.width, y:point.y / box.height});
      drawSegment(canvas, previous, point, contact.stroke);
      trackProgress(lane, previous, point);
      contact.last = point;
    }

    function finishContact(id, contact) {
      contacts.delete(id);
      history.push(contact);
      $('undo').disabled = false;
    }

    for (const lane of lanes) {
      lane.ink.addEventListener('pointerdown', event => {
        if (demo || event.button !== 0 || [...contacts.values()].some(contact => contact.lane === lane)) return;
        const hue = lane.index ? 320 : 165;
        const stroke = {points:[], before:lane.progress, startHue:hue, hue, rainbow, color:colors[lane.index]};
        const contact = {lane, stroke, last:null};
        contacts.set(event.pointerId,contact);
        lane.strokes.push(stroke);
        try { lane.ink.setPointerCapture(event.pointerId); } catch { /* Synthetic input can lack capture. */ }
        addPoint(contact,event);
        feedback();
      });
      lane.ink.addEventListener('pointermove', event => {
        const contact = contacts.get(event.pointerId);
        if (!contact || contact.lane !== lane) return;
        const samples = event.getCoalescedEvents?.();
        for (const sample of samples?.length ? samples : [event]) addPoint(contact,sample);
      });
      for (const type of ['pointerup','pointercancel','lostpointercapture']) {
        lane.ink.addEventListener(type, event => {
          const contact = contacts.get(event.pointerId);
          if (!contact || contact.lane !== lane) return;
          finishContact(event.pointerId,contact);
        });
      }
    }

    function updateRainbow() {
      $('rainbow').setAttribute('aria-pressed',String(rainbow));
      $('rainbow').textContent = rainbow ? 'Rainbow' : 'Lane colors';
    }
    $('rainbow').addEventListener('click', () => { rainbow = !rainbow; updateRainbow(); });
    $('previous').addEventListener('click', () => setExercise(exercise - 1));
    $('next').addEventListener('click', () => setExercise(exercise + 1));
    picker.addEventListener('change', () => setExercise(Number(picker.value)));
    $('undo').addEventListener('click', () => {
      if (contacts.size || !history.length) return;
      const {lane, stroke} = history.pop();
      lane.strokes.pop();
      lane.progress = stroke.before;
      updateBadge(lane);
      redraw(lane);
      $('undo').disabled = !history.length;
      instructions();
    });

    function stopDemo(restoreHint = true) {
      if (!demo) return;
      demo.stop();
      demo = null;
      room.removeAttribute('data-demonstrating');
      for (const {sample} of lanes) clearCanvas(sample);
      demoState(false);
      if (restoreHint) instructions();
    }

    async function playDemo() {
      if (demo) { stopDemo(); return; }
      clearContacts();
      resize();
      room.setAttribute('data-demonstrating','');
      demoState(true);
      const motion = demo = window.SaNaDemoMotion.start('neuro-gym');
      const status = [
        {hue:165,rainbow:true,color:colors[0],previous:null},
        {hue:320,rainbow:true,color:colors[1],previous:null}
      ];
      function trace(lane, progress) {
        const box = lane.sample.getBoundingClientRect(), edge = Math.min(box.width, box.height);
        const point = lane.route.getPointAtLength(lane.route.getTotalLength() * progress);
        return {
          x:(box.width - edge) / 2 + (lane.mirror ? 100 - point.x : point.x) * edge / 100,
          y:(box.height - edge) / 2 + point.y * edge / 100,
          box
        };
      }
      const absolute = ({x,y,box}) => ({x:box.left + x,y:box.top + y});
      const other = motion.addPointer(absolute(trace(lanes[1],0)));
      const hands = [motion.point,other];
      hint('Demo: start at both dots. Tap anywhere to stop.');
      motion.press(absolute(trace(lanes[0],0)));
      if (!await motion.pause(650)) return;
      hint('Demo: keep each finger on its own side.');
      let lastStep = -1;
      if (!await motion.animate(4000, progress => {
        const nextStep = Math.round(progress * 100);
        for (let step = lastStep + 1; step <= nextStep; step++) {
          for (const lane of lanes) {
            const hand = status[lane.index], point = trace(lane,step / 100);
            if (hand.previous) drawSegment(lane.sample,hand.previous,point,hand);
            hand.previous = point;
            hands[lane.index](absolute(point));
          }
        }
        lastStep = nextStep;
      })) return;
      hint('Demo: both fingers reached their stars. Now try it!');
      if (await motion.pause(1150)) stopDemo();
    }

    document.addEventListener('click', event => {
      if (!demo || !event.isTrusted) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      stopDemo();
    }, true);
    document.addEventListener('keydown', event => {
      if (!demo || event.key !== 'Escape') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      stopDemo();
    }, true);
    new ResizeObserver(resize).observe(room);
    return {start,leave,playDemo,stopDemo:()=>stopDemo(false)};
  }
  window.SaNaNeuroGym = {mount};
})();

