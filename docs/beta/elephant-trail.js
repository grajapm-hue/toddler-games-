(() => {
  'use strict';

  const names = ['field','adult-0','adult-1','adult-2','calf-0','calf-1','calf-2','falls','mud','pond','log',
    'shade','ball','coconut-tree','banana-tree','apple-tree','coconut','banana','apple','monkey-rest','monkey-jump',
    'mossy-rock','waterfall-frog','deer-drink','zebra-drink','horse-drink','bison-drink',
    'deer-run','zebra-run','horse-run','bison-run'];
  const assetRoot = './elephant-trail-art/';
  const sharedArt = {
    banana:'./game-book-art/v375/jump-and-move/banana-bunch.webp',
    apple:'./count-art/apple.webp',
    'monkey-rest':'./game-book-art/v379/jump-and-move/monkey-rest.webp',
    'monkey-jump':'./game-book-art/v375/jump-and-move/monkey-jump.webp',
    'mossy-rock':'./game-book-art/v379/jump-and-move/mossy-rock.webp',
    'deer-drink':'./game-book-art/v380/jump-and-move/deer-drinking.webp',
    'zebra-drink':'./game-book-art/v380/jump-and-move/zebra-drinking.webp',
    'horse-drink':'./game-book-art/v380/jump-and-move/horse-drinking.webp'
  };
  const visitorsAt = [
    {name:'deer',x:-1.11,y:.36,scale:.70,drinkFace:-1},
    {name:'zebra',x:-.56,y:.95,scale:.94,drinkFace:-1},
    {name:'horse',x:.53,y:1.02,scale:1,drinkFace:1},
    {name:'bison',x:1.15,y:.47,scale:1.08,drinkFace:1}
  ];
  const wildlifeHabitat = {
    treesBehind:true, treeScale:.239, minTree:47, birdScale:.47, fishScale:.68, craneScale:.68, flowerScale:.69,
    homes:(w,h)=>w<h*.97
      ? [[.11,.245,false],[.90,.237,true],[.29,.206,false],[.50,.205,true],[.73,.218,true]]
      : [[.10,.273,false],[.92,.264,true],[.30,.227,false],[.49,.232,true],[.69,.248,true]],
    flowers:[[.076,.65,'orchid'],[.25,.86,'gold'],[.34,.92,'coral'],[.54,.96,'orchid'],[.63,.86,'gold'],
      [.78,.93,'shrub'],[.95,.92,'orchid'],[.94,.68,'coral'],[.32,.57,'gold'],[.55,.55,'shrub'],[.78,.45,'gold']]
  };
  // Positions in each canopy, measured from the root line.
  const groves = {
    coconut:{label:'Coconut',plural:'coconuts',scale:.112,slots:[[-.08,.52],[.02,.49],[.13,.52],
      [-.13,.60],[-.03,.60],[.08,.60],[.19,.60],[-.06,.68],[.12,.68]]},
    banana:{label:'Banana',plural:'bananas',scale:.147,slots:[[-.27,.54],[-.03,.52],[.22,.56],
      [-.14,.66],[.09,.64],[.29,.70],[-.25,.77],[.08,.79],[.22,.83]]},
    apple:{label:'Apple',plural:'apples',scale:.117,slots:[[-.28,.55],[.01,.53],[.30,.56],
      [-.38,.66],[-.15,.68],[.12,.66],[.35,.70],[-.21,.79],[.19,.81]]}
  };
  const treeKeys = Object.keys(groves);
  const startSpots = [[.42,.50],[.61,.38],[.40,.62],[.53,.67],[.66,.74]];
  const keysForSpots = {l:'log',m:'mud',w:'falls',p:'pondLeft',o:'pondRight',r:'shade',c:'coconut',n:'banana',f:'apple'};
  const arrows = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  const notices = {
    log:'The log rolls. The calves climb over one by one.',
    mud:'Here come the calves for a muddy wallow!',
    falls:'March to the waterfall for a rinse.',
    pondLeft:'Come to the pond for a drink and a splash.',
    pondRight:'Come to the pond for a drink and a splash.',
    shade:'Time for a rest in the shade.'
  };
  const clamp = (n,min,max) => Math.min(max,Math.max(min,n));
  const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  const between = (a,b,t) => a+(b-a)*t;
  const random = (a,b) => between(a,b,Math.random());

  function mount({room,app,hint:showHint,speak,feedback,isBlocked,defaultHint,demoState}) {
    const canvas = room.querySelector('canvas');
    const ctx = canvas.getContext('2d',{alpha:false});
    const wildlife = window.SaNaDuckPondWildlife?.mount({ctx,habitat:wildlifeHabitat});
    const status = room.querySelector('[role=status]');
    const retry = room.querySelector('button');
    const keys = new Set();
    let art, muddyArt, loading, active = false, frame = 0, last = 0, clock = 0;
    let width = 0, height = 0, density = 1, baseSize = 0, field;
    let animals = [], ball, stock, pointer, herd, activity, selected = 0, logShift = 0, logAngle = 0;
    let ripples = [], drops = [], prints = [];
    let branches = [], fallsRocks = [], frogRocks = [], monkeys = [], frog = null;
    let visitorSpots = [], visitors = [], disturbedAt = -Infinity;
    const demo = window.SaNaHabitatDemo.mount({room,ctx,speak,onState:demoState,
      ready:()=>active&&Boolean(art)&&!isBlocked(),
      capture:()=>({animals,ball,stock,herd,activity,selected,logShift,logAngle,clock,
        ripples,drops,prints,monkeys,frog,visitors,disturbedAt,wildlifeState:wildlife?.snapshot()}),
      practice:()=>{release();keys.clear();resetClearing();},
      restore(saved){
        ({animals,ball,stock,herd,activity,selected,logShift,logAngle,clock,
          ripples,drops,prints,monkeys,frog,visitors,disturbedAt}=saved);
        if (saved.wildlifeState) wildlife.restore(saved.wildlifeState);
      }
    });
    const hint = words => { if (!demo.active) showHint(words); };

    const pointAt = (x,y) => ({x:width*x,y:height*y});
    const size = a => baseSize*(a.index===1?1.09:a.adult?1:.62+(a.index-2)*.035);
    const travelSpeed = () => clamp(baseSize*1.55,105,280);

    async function loadArt() {
      if (art || loading) return;
      loading = true;
      status.hidden = false;
      status.textContent = 'Getting the jungle ready…';
      retry.hidden = true;
      try {
        const [pictures] = await Promise.all([
          Promise.all(names.map(async name => {
            const url = sharedArt[name] ?? assetRoot+name+'.webp';
            const image = new Image();
            image.src = url;
            await image.decode();
            return [name,image];
          })),
          wildlife?.load().catch(()=>{})
        ]);
        art = Object.fromEntries(pictures);
        muddyArt = Object.fromEntries(names.slice(1,7).map(name => [name,paintMud(art[name])]));
        measure();
        for (const v of visitors) Object.assign(v,visitorSpots[v.index].bank);
        status.hidden = true;
        schedule();
      } catch {
        status.textContent = 'The jungle could not load.';
        retry.hidden = false;
      } finally {
        loading = false;
      }
    }

    function paintMud(image) {
      const layer = document.createElement('canvas');
      layer.width = image.width;
      layer.height = image.height;
      const ink = layer.getContext('2d');
      ink.drawImage(image,0,0);
      ink.globalCompositeOperation = 'source-atop';
      for (const [x,y,r] of [[.24,.59,.112],[.36,.38,.080],[.47,.68,.10],[.17,.81,.075],[.69,.46,.071],[.53,.87,.09],[.89,.53,.048]]) {
        const cx = x*layer.width, cy = y*layer.height, radius = r*layer.width;
        const shade = ink.createRadialGradient(cx,cy,0,cx,cy,radius);
        shade.addColorStop(0,'#583318e0');
        shade.addColorStop(.62,'#785126c8');
        shade.addColorStop(1,'#885b2500');
        ink.fillStyle = shade;
        ink.fillRect(cx-radius,cy-radius,radius*2,radius*2);
      }
      return layer;
    }

    function measure() {
      if (!width || !height) return;
      const portrait = width<height*.97;
      const short = Math.min(width,height);
      baseSize = clamp(short*(portrait?.29:.237),43,178);
      const prop = (name,x,y,scale,max) => {
        const w = Math.min(short*scale,width*max);
        const image = art?.[name];
        return {...pointAt(x,y),name,w,h:w*(image ? image.height/image.width : .62)};
      };
      field = {
        falls:portrait?prop('falls',.24,.445,.45,.45):prop('falls',.20,.55,.51,.30),
        mud:portrait?prop('mud',.73,.515,.41,.41):prop('mud',.69,.57,.39,.29),
        pondLeft:portrait?prop('pond',.22,.717,.37,.37):prop('pond',.16,.81,.32,.22),
        pondRight:portrait?prop('pond',.77,.884,.36,.36):prop('pond',.86,.85,.34,.22),
        log:portrait?prop('log',.72,.665,.34,.34):prop('log',.69,.705,.30,.23),
        shade:portrait?prop('shade',.83,.31,.31,.31):prop('shade',.86,.425,.40,.24),
        ball:portrait?prop('ball',.43,.815,.116,.16):prop('ball',.48,.84,.106,.14),
        coconut:portrait?prop('coconut-tree',.16,.30,.27,.27):prop('coconut-tree',.37,.40,.27,.16),
        banana:portrait?prop('banana-tree',.434,.32,.28,.28):prop('banana-tree',.51,.42,.25,.15),
        apple:portrait?prop('apple-tree',.69,.355,.32,.32):prop('apple-tree',.66,.335,.29,.17)
      };
      field.ball.radius = field.ball.w*.48;
      measureFallsWildlife();
      if (wildlife) {
        const waterRegions = ['pondLeft','pondRight','falls'].map(basin);
        const waterline = new Path2D();
        for (const b of waterRegions) {
          waterline.moveTo(b.x+b.rx,b.y);
          waterline.ellipse(b.x,b.y,b.rx,b.ry,0,0,Math.PI*2);
        }
        wildlife.resize({w:width,h:height,pond:waterline,projection:{y:0,h:height},waterRegions,
          inWater:(x,y)=>Boolean(waterAt({x,y})),motherWidth:baseSize});
        branches = wildlife.branches().sort((a,b)=>a.x-b.x);
      }
    }

    function resize() {
      if (!active) return;
      const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(2,window.devicePixelRatio||1);
      if (!w || !h || (w===width && h===height && density===dpr)) return;
      demo.stop();
      const oldW = width, oldH = height;
      width = w;
      height = h;
      density = dpr;
      canvas.width = Math.round(w*density);
      canvas.height = Math.round(h*density);
      ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
      measure();
      if (oldW && oldH) {
        const scale = p => ({x:p.x*w/oldW,y:p.y*h/oldH});
        for (const a of animals) {
          Object.assign(a,inside(scale(a),size(a)*.48,size(a)*.82));
          a.goal = null;
          a.pond = null;
        }
        for (const v of visitors) {
          const place = visitorSpots[v.index];
          Object.assign(v,v.phase==='drinking'?place.bank:v.phase==='sheltered'?place.shelter:scale(v));
        }
        if (ball) Object.assign(ball,inside(scale(ball),field.ball.radius));
        if (herd) herd.route = herd.route.map(scale);
        if (pointer) {
          pointer.offset = scale(pointer.offset);
          pointer.anchor = scale(pointer.anchor);
        }
        ripples = [];
        drops = [];
        prints = [];
      }
      schedule();
    }

    function inside(p,margin,raise=0) {
      return {
        x:clamp(p.x,margin,width-margin),
        y:clamp(p.y,Math.max(margin,height*.20+raise*.43),height-margin*.46)
      };
    }

    function basin(key) {
      const p = field[key];
      const falls = key==='falls';
      return {x:p.x,y:p.y-p.h*(falls?.20:.36),rx:p.w*(falls?.41:.36),ry:p.h*(falls?.175:.26)};
    }

    function measureFallsWildlife() {
      const b = basin('falls');
      const image = art?.['mossy-rock'];
      const aspect = image ? image.height/image.width : .49;
      const rockWidth = clamp(field.falls.w*.14,17,54);
      const rocks = (positions,scale) => positions.map(([x,y,variation]) => {
        const w = rockWidth*scale*variation, h = w*aspect;
        return {x:clamp(b.x+x*b.rx,w*.51+3,width-w*.51-3),y:b.y+y*b.ry,w,h};
      });
      fallsRocks = rocks([[-1.01,-.17,1.04],[-.52,.52,.88],[0,.72,1.05],[.53,.55,.91],[1.03,-.18,1.10]],1);
      frogRocks = rocks([[-.34,1.35,1.08],[.02,1.42,.91],[.39,1.43,1]],.58);
      const size = clamp(Math.min(width,height)*.153,32,117);
      visitorSpots = visitorsAt.map(({x,y,scale},i) => {
        const w = Math.min(size*scale,b.rx*1.04);
        const bank = {x:clamp(b.x+x*b.rx,w*.52+4,width-w*.52-4),y:b.y+b.ry*y};
        const shelter = x<0 ? {x:-w*.70,y:b.y+b.ry*(.98+i*.57)}
          : {x:Math.min(width-w*.52,b.x+b.rx*(2.12+(i-2)*.55)),
            y:Math.max(height*.23,b.y-b.ry*(2.0+(i-2)*.46))};
        return {w,bank,shelter};
      });
    }

    function onBasin(p,key,scale=1) {
      const b = basin(key);
      return ((p.x-b.x)/b.rx)**2+((p.y-b.y)/b.ry)**2<=scale**2;
    }

    function waterAt(p) {
      return ['falls','pondLeft','pondRight'].find(key => onBasin(p,key));
    }

    function ring(p,mud=false,radius=4) {
      ripples.push({x:p.x,y:p.y,age:0,life:.75,mud,radius});
    }

    function burst(p,mud=false,power=1) {
      ring(p,mud);
      for (let i=0;i<9;i++) {
        drops.push({x:p.x,y:p.y,vx:random(-54,54)*power,vy:random(-107,-32)*power,life:random(.32,.66),mud});
      }
    }

    function trunk(a) {
      const w = size(a);
      return {x:a.x+a.face*w*.46,y:a.y-w*(a.adult?.43:.48)+a.lift};
    }

    function spray(a,aim=null,count=10) {
      const p = trunk(a);
      const dx = aim ? aim.x-p.x : a.face*baseSize*.66;
      const dy = aim ? aim.y-p.y : -baseSize*.55;
      for (let i=0;i<count;i++) {
        drops.push({x:p.x,y:p.y,vx:clamp(dx*1.65,-280,280)+random(-17,17),
          vy:clamp(dy*1.45,-240,140)+random(-24,8),life:random(.39,.78),mud:false});
      }
      a.pose = 'spray';
      a.poseUntil = clock+.55;
    }

    function stepEffect(a) {
      const w = size(a);
      const foot = {x:a.x+a.face*w*(Math.sin(a.stride*Math.PI)*.13),y:a.y-1};
      const wet = waterAt(a), mud = onBasin(a,'mud');
      if (wet) ring(foot,false,w*.065);
      else if (a.muddy) {
        prints.push({...foot,rotation:a.face*.20,life:8,w:w*.11});
        if (prints.length>65) prints.shift();
      }
      if (mud) a.muddy = true;
      if ((pointer?.kind==='adult' && pointer.item===a) || (pointer?.kind==='ball' && a.index===2)) {
        feedback(wet?'waterStep':mud?'mudStep':'step');
      }
    }

    function walk(a,goal,speed,dt) {
      const safe = inside(goal,size(a)*.48,size(a)*.82);
      const dx = safe.x-a.x, dy = safe.y-a.y, gap = Math.hypot(dx,dy);
      const step = Math.min(gap,speed*dt*(waterAt(a)?.72:1));
      a.walking = step>.15;
      if (gap>0 && a.walking) {
        a.x += dx/gap*step;
        a.y += dy/gap*step;
        if (Math.abs(dx)>1.5 || Math.abs(dx)>.25*Math.abs(dy)) a.face = Math.sign(dx)||a.face;
        const foot = Math.floor(a.stride*2);
        a.stride = (a.stride+step/(size(a)*.73))%1;
        if (Math.floor(a.stride*2)!==foot) stepEffect(a);
      }
      return gap-step<3;
    }

    function spreadAt(key,index) {
      const p = field[key];
      if (key==='shade') return {x:p.x+(index-1.8)*baseSize*.42,y:p.y+(index%2?.11:.20)*baseSize};
      const b = basin(key);
      return {x:b.x+(index-1)*b.rx*.59,y:b.y+(index%2?.31:-.11)*b.ry};
    }

    function roam(a,dt) {
      if (a.pond) {
        const {key,arrived} = a.pond;
        if (!arrived && walk(a,spreadAt(key,a.index-2),travelSpeed()*.48,dt)) {
          a.pond.arrived = clock || .01;
          a.pose = 'drink';
          a.poseUntil = clock+.7;
          ring(a);
        }
        if (arrived && clock-arrived>.94) {
          spray(a);
          a.pond = null;
          a.nextPond = clock+random(11,20);
          a.goal = null;
          a.waitUntil = clock+.7;
        }
        return;
      }
      if (clock<a.waitUntil) {
        a.walking = false;
        return;
      }
      if (!a.adult && clock>=a.nextPond) {
        a.pond = {key:Math.random()<.5?'pondLeft':'pondRight',arrived:0};
        return;
      }
      if (!a.goal) a.goal = pointAt(random(.10,.90),random(.38,.91));
      if (walk(a,a.goal,travelSpeed()*(a.adult?.29:.36),dt)) {
        a.goal = null;
        a.waitUntil = clock+random(.22,1.1);
      }
    }

    function releaseHerd() {
      herd = null;
      for (const a of animals) {
        a.goal = null;
        a.pond = null;
        a.waitUntil = 0;
        if (!a.adult) a.nextPond = clock+random(5,13);
      }
    }

    function startTrail(kind,leader) {
      stopActivity();
      releaseHerd();
      const spacing = size(animals[2])*.86;
      const direction = leader.face||1;
      herd = {kind,leader,until:Infinity,route:[{x:leader.x-direction*spacing*4,y:leader.y},{x:leader.x,y:leader.y}]};
      hint(kind==='ball'?'The calves follow the ball. Let go to let them roam.':'The calves follow '+(leader.index===0?'Mother Elephant.':'Father Elephant.'));
    }

    function rememberTrail() {
      const {leader,route} = herd;
      if (dist(leader,route.at(-1))>3) route.push({x:leader.x,y:leader.y});
    }

    function followTrail(dt) {
      rememberTrail();
      const {leader,route} = herd;
      const spacing = size(animals[2])*.86;
      let remaining = spacing*(herd.kind==='ball'?.95:1.24);
      let from = leader, index = route.length-1;
      for (const calf of animals.slice(2)) {
        while (index>=0) {
          const to = route[index], gap = dist(from,to);
          if (gap>=remaining) {
            const fraction = remaining/gap;
            from = {x:between(from.x,to.x,fraction),y:between(from.y,to.y,fraction)};
            break;
          }
          remaining -= gap;
          from = to;
          index--;
        }
        walk(calf,from,travelSpeed()*1.14,dt);
        remaining = spacing;
      }
      if (index>0) route.splice(0,index);
      if (clock>=herd.until) {
        releaseHerd();
        hint(defaultHint);
      }
    }

    function stopActivity() {
      activity = null;
      for (const a of animals) {
        a.tilt = a.lift = 0;
        a.pose = '';
      }
    }

    function begin(kind) {
      if (groves[kind]) {
        beginHarvest(kind);
        return;
      }
      keys.clear();
      releaseHerd();
      stopActivity();
      activity = {kind,stage:kind==='log'?'roll':'approach',time:0,from:logShift};
      hint(notices[kind]);
      feedback(kind);
    }

    function finish(message) {
      stopActivity();
      releaseHerd();
      hint(message);
    }

    function beginHarvest(kind) {
      if (activity?.kind===kind) return;
      const grove = groves[kind], calves = animals.slice(2);
      const available = grove.slots.map((slot,index)=>({index,x:slot[0],height:slot[1]}))
        .filter(slot=>stock[kind][slot.index]<=clock)
        .sort((a,b)=>a.height-b.height)
        .slice(0,calves.length)
        .sort((a,b)=>a.x-b.x);
      if (available.length<calves.length) {
        hint('More '+grove.plural+' are growing. Try another tree.');
        return;
      }
      keys.clear();
      releaseHerd();
      stopActivity();
      const picks = calves.map((calf,i)=>({calf,slot:available[i].index,side:i-(calves.length-1)*.5,phase:'approach',time:0}));
      activity = {kind,picks,time:0};
      hint('Each calf finds its own '+grove.label.toLowerCase()+' in the tree.');
    }

    function fruitPoint(kind,slot) {
      const tree = field[kind], [x,y] = groves[kind].slots[slot];
      return {x:tree.x+x*tree.w,y:tree.y-y*tree.h};
    }

    function updateHarvest(group,dt) {
      const tree = field[group.kind];
      for (const pick of group.picks) {
        const {calf,slot,side} = pick;
        if (pick.phase==='done') {
          roam(calf,dt);
          continue;
        }
        const branch = fruitPoint(group.kind,slot);
        const w = size(calf);
        if (pick.phase==='approach') {
          const goal = {x:tree.x+side*baseSize*.61,y:tree.y+baseSize*(side===0?.34:.12)};
          if (walk(calf,goal,travelSpeed(),dt)) {
            calf.face = branch.x>=calf.x ? 1 : -1;
            calf.walking = false;
            calf.pose = 'reach';
            pick.phase = 'reach';
          }
          continue;
        }
        pick.time += dt;
        if (pick.phase==='reach' && pick.time>=.43) {
          stock[group.kind][slot] = clock+8;
          pick.phase = 'eat';
          pick.time = 0;
          feedback('fruit');
        } else if (pick.phase==='eat' && pick.time>=1.33) {
          calf.pose = '';
          calf.lift = calf.tilt = 0;
          calf.goal = null;
          pick.phase = 'done';
        }
        if (pick.phase!=='done') {
          const lift = pick.phase==='reach' ? Math.min(1,pick.time/.43) : Math.max(0,1-pick.time/.54);
          calf.lift = -w*.052*lift;
          calf.tilt = -.12*lift;
        }
      }
      if (group.picks.every(pick=>pick.phase==='done')) finish('Each calf had a snack. The fruit grows back for next time.');
    }

    function logPlace(index) {
      const p = field.log;
      return {x:p.x+logShift-p.w*.39+(index-1)*baseSize*.22,y:p.y+baseSize*(index+1)*.14};
    }

    function updateLog(group,calves,dt) {
      const p = field.log;
      if (group.stage==='roll') {
        const t = Math.min(1,group.time/.7);
        logShift = between(group.from,group.from>0?-p.w*.095:p.w*.095,Math.sin(t*Math.PI/2));
        logAngle = Math.sin(t*Math.PI)*.12;
        for (const calf of calves) roam(calf,dt);
        if (t===1) Object.assign(group,{stage:'approach',time:0});
        return;
      }
      if (group.stage==='approach') {
        const ready = calves.map((calf,i)=>walk(calf,logPlace(i),travelSpeed(),dt)).every(Boolean);
        if (ready) Object.assign(group,{stage:'cross',time:0});
        return;
      }
      calves.forEach((calf,index) => {
        const t = clamp((group.time-index*.79)/.72,0,1);
        const start = logPlace(index), crest = Math.sin(Math.PI*t);
        const target = inside({x:start.x+p.w*.76*t,y:start.y-p.h*.24*crest},size(calf)*.48);
        Object.assign(calf,target,{face:1,walking:t>0&&t<1,lift:-crest*baseSize*.29,tilt:crest*.39,stride:t});
      });
      if (group.time>2.48) finish('All three calves made it over the log!');
    }

    function updateActivity(dt) {
      const group = activity;
      const {kind} = group;
      group.time += dt;
      const calves = animals.slice(2);
      if (group.picks) {
        updateHarvest(group,dt);
        return;
      }
      if (kind==='log') {
        updateLog(group,calves,dt);
        return;
      }
      const actors = kind==='shade' ? animals : calves;
      if (group.stage==='approach' || group.stage==='return') {
        const back = group.stage==='return';
        const arrived = actors.map((a,i) => {
          if (pointer?.kind==='spray' && pointer.item===a) return false;
          const target = back ? pointAt(.40+i*.13,.65+(i%2)*.10) : spreadAt(kind,i);
          return walk(a,target,travelSpeed(),dt);
        }).every(Boolean);
        if (arrived && back) finish('Clean calves are back in the clearing.');
        else if (arrived) {
          Object.assign(group,{stage:'play',time:0,next:0});
          for (const a of actors) a.walking = false;
          if (kind==='falls') {
            hint('Splash! The waterfall washes the mud away.');
            feedback('falls');
          }
          if (kind==='shade') hint('The herd rests together in the shade.');
        }
        return;
      }
      if (kind==='mud') {
        actors.forEach((a,i) => {
          const t = clamp((group.time-i*.28)/.85,0,1);
          a.muddy = t>.12 || a.muddy;
          a.tilt = Math.sin(t*Math.PI)*(i%2?-.95:.95);
          a.lift = Math.sin(t*Math.PI)*baseSize*.12;
        });
        if (group.time>=group.next && group.next<1.2) {
          burst(actors[Math.min(2,Math.round(group.next/.34))],true);
          group.next += .34;
        }
        if (group.time>1.72) finish('Muddy calves! Tap the waterfall to wash them.');
      } else if (kind==='falls') {
        if (group.time>=group.next) {
          for (const a of actors) burst(a);
          group.next += .46;
        }
        if (group.time>1) for (const a of actors) a.muddy = false;
        if (group.time>1.7) Object.assign(group,{stage:'return',time:0});
      } else if (kind==='shade') {
        for (const a of actors) a.pose = 'rest';
        if (group.time>3.8) finish(defaultHint);
      } else {
        if (group.time<.65) for (const a of actors) a.pose = 'drink';
        if (group.time>.68 && !group.sprayed) {
          group.sprayed = true;
          for (const a of actors) spray(a);
          feedback('pond');
        }
        if (group.time>1.82) finish(defaultHint);
      }
    }

    function update(dt) {
      clock += dt;
      wildlife?.tick(dt);
      updateMonkeys();
      updateFrog();
      if (!activity || activity.kind!=='shade') {
        for (const a of animals.slice(0,2)) {
          if (herd?.leader!==a && pointer?.item!==a) roam(a,dt);
        }
      }
      if (activity) updateActivity(dt);
      else if (herd) {
        const {leader} = herd;
        if (leader.adult && keys.size) {
          let x = 0, y = 0;
          for (const key of keys) { x += arrows[key][0]; y += arrows[key][1]; }
          walk(leader,{x:leader.x+x*baseSize,y:leader.y+y*baseSize},travelSpeed(),dt);
        }
        followTrail(dt);
      } else {
        for (const calf of animals.slice(2)) if (pointer?.item!==calf) roam(calf,dt);
      }
      updateVisitors(dt);
      for (const a of animals) if (a.pose && a.poseUntil<clock && !activity) a.pose = '';
      for (const p of drops) {
        p.life -= dt;
        p.x += p.vx*dt;
        p.y += p.vy*dt;
        p.vy += dt*350;
      }
      for (const p of ripples) p.age += dt;
      for (const p of prints) p.life -= dt;
      drops = drops.filter(p=>p.life>0);
      ripples = ripples.filter(p=>p.age<p.life);
      prints = prints.filter(p=>p.life>0);
    }

    function monkeyRoute(monkey) {
      return monkey.home==='falls' ? fallsRocks : branches;
    }

    function jumpMonkey(monkey) {
      if (monkey.to!==null) return false;
      const route = monkeyRoute(monkey), origin = route[monkey.at];
      if (!origin) return false;
      const busy = new Set(monkeys.filter(other=>other!==monkey&&other.home===monkey.home).flatMap(other=>[other.at,other.to]));
      const available = i => i>=0&&i<route.length&&!busy.has(i);
      let landing;
      if (monkey.home==='falls') {
        landing = [monkey.at+monkey.direction,monkey.at-monkey.direction].find(available);
      } else {
        landing = route.map((b,i)=>({i,gap:dist(b,origin)}))
          .filter(({i})=>i!==monkey.at&&available(i))
          .sort((a,b)=>a.gap-b.gap)[0]?.i;
      }
      if (landing===undefined) return false;
      monkey.direction = Math.sign(landing-monkey.at);
      monkey.to = landing;
      monkey.began = clock;
      return true;
    }

    function updateMonkeys() {
      for (const monkey of monkeys) {
        if (monkey.to!==null && clock-monkey.began>=.69) {
          monkey.at = monkey.to;
          monkey.to = null;
          monkey.ready = clock+random(1.3,2.7);
          if (monkey.home==='falls') rippleAtRock(fallsRocks[monkey.at],5);
        } else if (monkey.to===null && clock>=monkey.ready) {
          if (!jumpMonkey(monkey)) monkey.ready = clock+.25;
        }
      }
    }

    function monkeyPosition(monkey) {
      const route = monkeyRoute(monkey), from = route[monkey.at];
      if (!from) return null;
      const to = route[monkey.to];
      const pool = monkey.home==='falls';
      const fromY = pool ? from.y-from.h*.57 : from.y;
      const toY = to && (pool ? to.y-to.h*.57 : to.y);
      const t = to ? clamp((clock-monkey.began)/.69,0,1) : 0;
      const arc = Math.sin(Math.PI*t);
      const w = clamp(Math.min(width,height)*(pool?.138:.121),pool?28:24,pool?103:92)*(to?1:.84);
      const jumpImage = art['monkey-jump'];
      const clearance = w*(jumpImage.height/jumpImage.width*.73+.115)+5;
      const heightLimit = pool ? Math.min(dist(from,to??from)*.51+8,61) : 57;
      const jumpHeight = to ? Math.max(0,Math.min(height*.073,heightLimit,Math.min(fromY,toY)-clearance)) : 0;
      return {x:to?between(from.x,to.x,t):from.x,
        y:to?between(fromY,toY,t)-arc*jumpHeight:fromY,
        face:monkey.direction,w,arc,jumping:Boolean(to)};
    }

    function drawMonkeys() {
      for (const monkey of monkeys) {
        const p = monkeyPosition(monkey);
        if (!p) continue;
        const image = art[p.jumping?'monkey-jump':'monkey-rest'], h = p.w*image.height/image.width;
        ctx.save();
        ctx.translate(p.x,p.y);
        ctx.scale(p.face,1);
        ctx.rotate(-p.arc*.14);
        ctx.drawImage(image,-p.w*(p.jumping?.51:.70),-h*(p.jumping?.73:.96),p.w,h);
        ctx.restore();
      }
    }

    function tapMonkey(p) {
      return monkeys.find(monkey => {
        const perch = monkeyPosition(monkey);
        return perch && !perch.jumping && Math.abs(p.x-perch.x)<perch.w*.58 &&
          p.y>=perch.y-perch.w*.92 && p.y<=perch.y+6 && jumpMonkey(monkey);
      });
    }

    function rippleAtRock(rock,radius) {
      const b = basin('falls');
      const edge = Math.hypot((rock.x-b.x)/b.rx,(rock.y-b.y)/b.ry);
      const fraction = Math.min(.77,.95/edge);
      ring({x:between(b.x,rock.x,fraction),y:between(b.y,rock.y,fraction)},false,radius);
    }

    function hopFrog() {
      if (frog.to!==null) return false;
      if (frog.at+frog.direction<0 || frog.at+frog.direction>=frogRocks.length) frog.direction *= -1;
      frog.to = frog.at+frog.direction;
      frog.began = clock;
      return true;
    }

    function updateFrog() {
      if (frog.to!==null && clock-frog.began>=.49) {
        frog.at = frog.to;
        frog.to = null;
        frog.ready = clock+random(2.7,4.5);
        rippleAtRock(frogRocks[frog.at],2);
      } else if (frog.to===null && clock>=frog.ready) hopFrog();
    }

    function frogPosition() {
      const from = frogRocks[frog.at], to = frogRocks[frog.to];
      const t = to ? clamp((clock-frog.began)/.49,0,1) : 0;
      const arc = Math.sin(t*Math.PI);
      const w = clamp(Math.min(width,height)*.062,21,48);
      const sourceY = from.y-from.h*.58;
      return {x:to?between(from.x,to.x,t):from.x,
        y:to?between(sourceY,to.y-to.h*.58,t)-arc*w*.62:sourceY,w,arc};
    }

    function drawPoolWildlife() {
      for (const rock of [...fallsRocks,...frogRocks]) {
        shadow(rock.x,rock.y,rock.w,.24);
        prop({...rock,name:'mossy-rock'});
      }
      drawMonkeys();
      const p = frogPosition();
      const image = art['waterfall-frog'], h = p.w*image.height/image.width;
      ctx.save();
      ctx.translate(p.x,p.y);
      ctx.scale(frog.direction*(1+p.arc*.12),1-p.arc*.15);
      ctx.rotate(-p.arc*.18);
      ctx.drawImage(image,-p.w*.50,-h,p.w,h);
      ctx.restore();
    }

    function tapFrog(p) {
      const spot = frogPosition();
      return Math.abs(p.x-spot.x)<spot.w*.63 && p.y>=spot.y-spot.w*.73 && p.y<=spot.y+5 && hopFrog();
    }

    function updateVisitors(dt) {
      const b = basin('falls');
      const near = clock>.7 && animals.some(a=>a.adult && (onBasin(a,'falls',1.04) || visitorSpots.some(({bank,w})=>
        Math.hypot(a.x-bank.x,(a.y-bank.y)*1.32)<Math.min(b.rx*.74+17,baseSize*.59+w*.21))));
      if (near) disturbedAt = clock;
      for (const v of visitors) {
        const {bank,shelter,w} = visitorSpots[v.index];
        if (near && (v.phase==='drinking' || v.phase==='returning')) v.phase = 'fleeing';
        if (v.phase==='sheltered') {
          if (clock-disturbedAt>=2.9+v.index*.37 && clock-v.since>=1.1+v.index*.2) v.phase = 'returning';
          continue;
        }
        if (v.phase==='drinking') {
          if (clock>=v.since) {
            const snout = {x:v.x+Math.sign(b.x-v.x)*w*.40,y:v.y-w*.055};
            const ripple = {x:between(snout.x,b.x,.18),y:between(snout.y,b.y,.20)};
            if (onBasin(ripple,'falls')) ring(ripple,false,2.3);
            v.since = clock+random(1.9,3.2);
          }
          continue;
        }
        const leaving = v.phase==='fleeing', goal = leaving?shelter:bank;
        const gap = dist(v,goal), pace = travelSpeed()*(leaving?1.84:1.06);
        const step = Math.min(gap,pace*dt);
        if (gap>0) {
          const dx = goal.x-v.x;
          v.x += dx/gap*step;
          v.y += (goal.y-v.y)/gap*step;
          if (Math.abs(dx)>1) v.face = Math.sign(dx);
          v.stride = (v.stride+step/(w*.62))%1;
        }
        if (gap-step<1) {
          Object.assign(v,goal,{phase:leaving?'sheltered':'drinking',since:clock});
        }
      }
    }

    function drawVisitor(v) {
      if (v.phase==='sheltered') return;
      const {name,drinkFace} = visitorsAt[v.index];
      const {w,shelter,bank} = visitorSpots[v.index];
      const drinking = v.phase==='drinking';
      const image = art[name+(drinking?'-drink':'-run')];
      const h = w*image.height/image.width;
      const face = drinking ? (bank.x<basin('falls').x?1:-1)*drinkFace : v.face;
      const stride = Math.sin(v.stride*Math.PI*2);
      const opacity = drinking || shelter.x<0 ? 1 : clamp(dist(v,shelter)/(w*.72),0,1);
      ctx.save();
      ctx.globalAlpha = opacity;
      shadow(v.x,v.y,w,.21);
      ctx.translate(v.x,v.y-(drinking?Math.sin(clock*2.5+v.index)*w*.006:Math.abs(stride)*w*.076));
      ctx.scale(face,1);
      ctx.rotate(drinking?0:stride*.045);
      ctx.drawImage(image,-w*.5,-h,w,h);
      ctx.restore();
    }

    function playDemo() {
      resize();
      let leader,from,to,perch,monkey;
      const slide = window.SaNaHabitatDemo.slide;
      const spot = key => () => {
        const p = field[key];
        return {x:p.x,y:p.y-p.h*.4};
      };
      const lead = (text,index,destination,length,after,clearBank=false) => ({
        text,length,after,limit:11,
        start(){leader=animals[index];from={...leader};to=destination();startTrail('adult',leader);},
        move(t){
          walk(leader,slide(from,to,t),Infinity,1/60);
          rememberTrail();
          if (clearBank) {
            const father = animals[1];
            walk(father,pointAt(.82,.49),travelSpeed(),1/55);
            father.waitUntil = clock+.20;
          }
        },
        point:()=>({x:leader.x,y:leader.y-size(leader)*.47})
      });
      const visit = (kind,text,length=4.4) => ({text,length,after:()=>!activity,limit:11,
        start:()=>begin(kind),point:spot(kind)});
      demo.toggle([
        lead('Drag Mother Elephant. The calves march behind her.',0,()=>pointAt(.66,.65),4.2),
        lead('You can also lead the herd with Father Elephant.',1,()=>pointAt(.52,.56),3.5),
        {text:'Drag the woven ball. The calves follow it.',length:4.1,
          start(){startTrail('ball',ball);from={...ball};to=pointAt(.66,.75);},
          move(t){
            const p=inside(slide(from,to,t),field.ball.radius);
            ball.spin+=dist(ball,p)/field.ball.radius*Math.sign(p.x-ball.x);
            Object.assign(ball,p);rememberTrail();
          },point:()=>ball},
        visit('coconut','Tap a coconut tree. Each calf picks its own coconut.'),
        visit('banana','The calves can pick bananas from the leaves.'),
        visit('apple','Tap the apple tree to watch three different apples get picked.'),
        visit('log','Tap the log. The calves tumble over one at a time.'),
        visit('mud','Tap the mud. Look for muddy footprints.'),
        visit('falls','Tap the waterfall to rinse the calves clean.'),
        visit('pondLeft','Tap a pond. The calves drink and spray water from their trunks.'),
        {text:'Tap a monkey or frog to make it hop around the falls.',length:3.1,
          start(){monkey=monkeys.find(m=>m.home==='falls'&&m.to===null);if(monkey)jumpMonkey(monkey);hopFrog();},
          point:()=>monkey?monkeyPosition(monkey):frogPosition()},
        {text:'Tap a bird. Watch it fly close and return to its tree.',length:4,
          start(){perch=wildlife?.perch(0);if(perch)wildlife.tap({x:perch.x,y:perch.y-perch.height*.45});},
          point:()=>perch&&{x:perch.x,y:perch.y-perch.height*.45}},
        lead('When a big elephant gets close, the drinking animals run off.',0,()=>basin('falls'),4.4,
          ()=>visitors.every(v=>v.phase==='sheltered'),true),
        lead('Lead the elephant away. The zebra, deer, horse, and bison return to drink.',0,
          ()=>pointAt(.73,.68),4.1,()=>visitors.every(v=>v.phase==='drinking'),true),
        visit('shade','Tap the shade tree to give the herd a rest.',4.4)
      ]);
    }

    function resetClearing() {
      clock = logShift = logAngle = 0;
      selected = 0;
      herd = activity = null;
      stock = Object.fromEntries(treeKeys.map(key=>[key,groves[key].slots.map(()=>0)]));
      monkeys = [
        {home:'trees',at:0,to:null,direction:1,ready:1.45,began:0},
        {home:'trees',at:2,to:null,direction:-1,ready:2.6,began:0},
        {home:'falls',at:0,to:null,direction:1,ready:1.9,began:0},
        {home:'falls',at:4,to:null,direction:-1,ready:3.2,began:0}
      ];
      frog = {at:0,to:null,direction:1,ready:2.2,began:0};
      wildlife?.start();
      drops = [];
      prints = [];
      ripples = [];
      const spots = width<height*.97 ? [[.51,.59],...startSpots.slice(1)] : startSpots;
      animals = spots.map(([x,y],index) => ({
        ...pointAt(x,y),index,adult:index<2,face:index%2?-1:1,muddy:false,lift:0,tilt:0,
        stride:0,walking:false,pose:'',poseUntil:0,goal:null,pond:null,
        waitUntil:.3+index*.16,nextPond:4+index*2.4
      }));
      disturbedAt = -Infinity;
      visitors = visitorSpots.map(({bank},index)=>({...bank,index,phase:'drinking',since:1.2+index*.5,face:1,stride:0}));
      ball = {...field.ball,spin:0};
    }

    function shadow(x,y,w,opacity=.28) {
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(w*.48,w*.13);
      const shade = ctx.createRadialGradient(0,0,.12,0,0,1);
      shade.addColorStop(0,'rgba(45,34,14,'+opacity+')');
      shade.addColorStop(1,'rgba(45,34,14,0)');
      ctx.fillStyle = shade;
      ctx.fillRect(-1,-1,2,2);
      ctx.restore();
    }

    function prop(p,angle=0) {
      ctx.save();
      ctx.translate(p.x,p.y);
      ctx.rotate(angle);
      ctx.drawImage(art[p.name],-p.w*.5,-p.h,p.w,p.h);
      ctx.restore();
    }

    function animal(a) {
      const w = size(a);
      const steps = ['0','1','0','2'];
      const pose = a.walking ? steps[Math.floor(a.stride*4)%4] : '0';
      const name = (a.adult?'adult-':'calf-')+pose;
      const image = (a.muddy?muddyArt:art)[name];
      const h = w*image.height/image.width;
      const wet = waterAt(a);
      const bob = a.walking ? -Math.abs(Math.sin(a.stride*Math.PI*2))*w*.024 : 0;
      shadow(a.x,a.y,w,wet?.16:.30);
      ctx.save();
      if (wet) {
        ctx.beginPath();
        ctx.rect(0,0,width,a.y+w*.025);
        ctx.clip();
      }
      const sway = a.pose==='wave' || a.pose==='spray' ? Math.sin(clock*21)*.058 : a.pose==='drink' ? .11 : 0;
      ctx.translate(a.x,a.y+bob+a.lift+(wet?w*.074:0));
      ctx.scale(a.face,1);
      ctx.rotate(a.tilt+sway);
      if (a.index===1) ctx.filter = 'brightness(.85) saturate(.84)';
      if (a.index===3) ctx.filter = 'brightness(1.07)';
      if (a.index===4) ctx.filter = 'saturate(.66)';
      const stretch = a.pose==='rest' ? .76 : 1;
      ctx.drawImage(image,-w*.5,-h*stretch,w,h*stretch);
      ctx.restore();
    }

    function drawFruit(kind,p,w,angle=0) {
      const image = art[kind], h = w*image.height/image.width;
      ctx.save();
      ctx.translate(p.x,p.y);
      ctx.rotate(angle);
      ctx.drawImage(image,-w*.5,-h*.5,w,h);
      ctx.restore();
    }

    function drawCanopy(kind) {
      const tree = field[kind], {slots,scale} = groves[kind];
      slots.forEach((slot,i) => {
        if (stock[kind][i]>clock) return;
        drawFruit(kind,fruitPoint(kind,i),tree.w*scale,(i%3-1)*.17);
      });
    }

    function drawHarvest() {
      if (!activity?.picks) return;
      const {kind,picks} = activity;
      for (const pick of picks) {
        if (pick.phase!=='reach' && pick.phase!=='eat') continue;
        const {calf,slot,phase,time} = pick;
        const w = size(calf), branch = fruitPoint(kind,slot);
        const sin = Math.sin(calf.tilt), cos = Math.cos(calf.tilt);
        const trunkTip = {x:calf.x+calf.face*w*(.46*cos+.55*sin),
          y:calf.y+calf.lift+w*(.46*sin-.55*cos)};
        const pull = Math.min(1,time/.67);
        const reach = phase==='reach' ? Math.min(1,time/.43) : 1-pull;
        const end = {x:between(trunkTip.x,branch.x,reach),y:between(trunkTip.y,branch.y,reach)};
        if (reach>.015) {
          const mid = {x:between(trunkTip.x,end.x,.53)+calf.face*w*.10,
            y:between(trunkTip.y,end.y,.53)+w*.06};
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(trunkTip.x,trunkTip.y);
          ctx.quadraticCurveTo(mid.x,mid.y,end.x,end.y);
          ctx.lineCap = 'round';
          ctx.lineWidth = Math.max(3,w*.081);
          ctx.strokeStyle = '#786858';
          ctx.stroke();
          ctx.lineWidth *= .53;
          ctx.strokeStyle = '#ad997e';
          ctx.stroke();
          ctx.restore();
        }
        if (phase==='eat') {
          const bite = clamp((time-.69)/.64,0,1);
          const mouth = {x:calf.x+calf.face*w*.28,y:calf.y-w*.46+calf.lift};
          const snack = {x:between(end.x,mouth.x,bite),y:between(end.y,mouth.y,bite)};
          drawFruit(kind,snack,Math.max(2,field[kind].w*groves[kind].scale*(1-bite)),calf.face*bite*.45);
        }
      }
    }

    function draw() {
      const background = art.field;
      const zoom = Math.max(width/background.width,height/background.height);
      const w = background.width*zoom, h = background.height*zoom;
      ctx.drawImage(background,(width-w)*.50,(height-h)*.29,w,h);
      wildlife?.drawTrees();
      const scenery = ['shade','falls','mud','pondLeft','pondRight',...treeKeys].sort((a,b)=>field[a].y-field[b].y);
      for (const key of scenery) {
        const p = field[key];
        shadow(p.x,p.y-p.h*.055,p.w,.18);
        prop(p);
        if (groves[key]) drawCanopy(key);
      }
      wildlife?.drawGround();
      drawPoolWildlife();
      const f = field.falls;
      if (Math.floor(clock*14)%4===0 && drops.length<60) {
        drops.push({x:f.x+random(-.15,.16)*f.w,y:f.y-f.h*.34,vx:random(-17,17),vy:random(-42,-14),life:.27,mud:false});
      }
      for (const p of prints) {
        ctx.save();
        ctx.translate(p.x,p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = p.life/8*.69;
        ctx.fillStyle = '#614024';
        ctx.beginPath();
        ctx.ellipse(0,0,p.w*.73,p.w*.44,0,0,Math.PI*2);
        ctx.fill();
        for (let i=-1;i<=1;i++) {
          ctx.beginPath();
          ctx.ellipse(i*p.w*.39,-p.w*.34,p.w*.17,p.w*.13,0,0,Math.PI*2);
          ctx.fill();
        }
        ctx.restore();
      }
      const log = field.log;
      shadow(log.x+logShift,log.y-log.h*.06,log.w);
      prop({...log,x:log.x+logShift},logAngle);
      if (pointer?.item!==ball) drawToy(ball);
      for (const a of [...animals,...visitors].sort((a,b)=>a.y-b.y)) {
        if ('phase' in a) drawVisitor(a);
        else animal(a);
      }
      drawHarvest();
      if (pointer?.item===ball) drawToy(ball);
      wildlife?.drawAir();
      for (const p of ripples) {
        const t = p.age/p.life, radius = p.radius+32*t;
        ctx.beginPath();
        ctx.ellipse(p.x,p.y,radius,radius*.34,0,0,Math.PI*2);
        ctx.strokeStyle = p.mud?'#d1a273':'#d0f5f1';
        ctx.lineWidth = 1.7;
        ctx.globalAlpha = 1-t;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (const p of drops) {
        ctx.beginPath();
        ctx.ellipse(p.x,p.y,p.mud?3.0:2,p.mud?2:3.2,-.4,0,Math.PI*2);
        ctx.fillStyle = p.mud?'#81522b':'#d5fbf8';
        ctx.globalAlpha = Math.min(1,p.life*3);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function drawToy(toy) {
      const p = field[toy.name];
      shadow(toy.x,toy.y+p.h*.39,p.w,.26);
      ctx.save();
      ctx.translate(toy.x,toy.y);
      ctx.rotate(toy.spin||0);
      ctx.drawImage(art[toy.name],-p.w*.5,-p.h*.5,p.w,p.h);
      ctx.restore();
    }

    function schedule() {
      if (!frame && active && art && width && height && !document.hidden) frame = requestAnimationFrame(tick);
    }

    function tick(now) {
      frame = 0;
      const dt = last ? clamp((now-last)/1000,0,.047) : 0;
      last = now;
      if (isBlocked()) demo.stop();
      else demo.tick(dt,update);
      draw();
      demo.draw();
      schedule();
    }

    function point(event) {
      const box = canvas.getBoundingClientRect();
      return app.classList.contains('rotated')
        ? {x:(event.clientY-box.top)*width/box.height,y:(box.right-event.clientX)*height/box.width}
        : {x:(event.clientX-box.left)*width/box.width,y:(event.clientY-box.top)*height/box.height};
    }

    function atAnimal(p) {
      return [...animals].sort((a,b)=>b.y-a.y).find(a => {
        const w = size(a);
        return Math.abs(p.x-a.x)<w*.48 && p.y>a.y-w*.81+a.lift && p.y<a.y+w*.08;
      });
    }

    function atSpot(p) {
      const frontFirst = [...Object.keys(notices),...treeKeys].sort((a,b)=>field[b].y-field[a].y);
      return frontFirst.find(key => {
        if (key==='mud' || key.startsWith('pond')) return onBasin(p,key,1.27);
        const s = field[key];
        return Math.abs(p.x-s.x-(key==='log'?logShift:0))<s.w*.49 && p.y>s.y-s.h*.90 && p.y<s.y+4;
      });
    }

    function atCanopy(p) {
      return treeKeys.find(kind => {
        const tree = field[kind];
        const center = Math.abs(p.x-tree.x)<tree.w*.29 && p.y>tree.y-tree.h*.96 && p.y<tree.y-tree.h*.36;
        return center || groves[kind].slots.some((slot,i)=>stock[kind][i]<=clock &&
          dist(p,fruitPoint(kind,i))<Math.max(8,tree.w*groves[kind].scale*.67));
      });
    }

    function beginPointer(event,kind,item,p) {
      pointer = {id:event.pointerId,kind,item,offset:{x:item.x-p.x,y:item.y-p.y},anchor:p,lastSpray:-Infinity};
      canvas.setPointerCapture(event.pointerId);
    }

    canvas.addEventListener('pointerdown',event => {
      if (!active || !art || isBlocked() || pointer || event.button!==0) return;
      const p = point(event), a = atAnimal(p);
      event.preventDefault();
      canvas.focus({preventScroll:true});
      keys.clear();
      const canopy = atCanopy(p);
      if (canopy) {
        beginHarvest(canopy);
        return;
      }
      const monkey = tapMonkey(p);
      if (monkey) {
        hint(monkey.home==='falls'?'Watch the monkey leap across the waterfall pool!':'Watch the monkey leap to another branch!');
        return;
      }
      if (tapFrog(p)) {
        feedback('waterStep');
        hint('The little frog hops along the water.');
        return;
      }
      if (wildlife?.tap(p)) {
        hint('The bird flies around and comes back to its branch.');
        return;
      }
      if (dist(p,ball)<Math.max(19,field.ball.radius)) {
        startTrail('ball',ball);
        beginPointer(event,'ball',ball,p);
      } else if (a?.adult) {
        selected = a.index;
        startTrail('adult',a);
        beginPointer(event,'adult',a,p);
      } else if (a) {
        if (waterAt(a)) {
          beginPointer(event,'spray',a,p);
          spray(a);
          feedback('pond');
        } else {
          a.pose = 'wave';
          a.poseUntil = clock+.65;
          feedback('wave');
        }
      } else {
        const spot = atSpot(p);
        if (spot) begin(spot);
      }
    });

    function movePointer(p) {
      const {kind,item,offset} = pointer;
      if (kind==='spray') {
        if (clock-pointer.lastSpray>.09) {
          spray(item,p,5);
          pointer.lastSpray = clock;
        }
        return;
      }
      const target = {x:p.x+offset.x,y:p.y+offset.y};
      if (kind==='adult') {
        walk(item,target,Infinity,1/60);
        rememberTrail();
      } else {
        const to = inside(target,field[kind].radius);
        if (kind==='ball') item.spin += dist(to,item)/field.ball.radius*Math.sign(to.x-item.x || to.y-item.y);
        Object.assign(item,to);
        if (kind==='ball') rememberTrail();
      }
    }

    function release() {
      const held = pointer;
      pointer = null;
      if (!held) return;
      if (canvas.hasPointerCapture(held.id)) canvas.releasePointerCapture(held.id);
      if (held.kind==='adult') {
        held.item.walking = false;
        if (herd) herd.until = clock+2.15;
      }
      if (held.kind==='ball') {
        releaseHerd();
        hint(defaultHint);
      }
    }

    canvas.addEventListener('pointermove',event => {
      if (pointer?.id===event.pointerId) movePointer(point(event));
    });
    canvas.addEventListener('pointerup',event => {
      if (pointer?.id!==event.pointerId) return;
      if (dist(point(event),pointer.anchor)>2 && pointer.kind!=='spray') movePointer(point(event));
      release();
    });
    for (const name of ['pointercancel','lostpointercapture']) {
      canvas.addEventListener(name,event => { if (pointer?.id===event.pointerId) release(); });
    }

    canvas.addEventListener('keydown',event => {
      if (!active || !art || pointer || isBlocked()) return;
      const key = event.key, lower = key.toLowerCase();
      if (!(key in arrows) && ![' ','1','2','b',...Object.keys(keysForSpots)].includes(lower)) return;
      event.preventDefault();
      event.stopPropagation();
      if (key in arrows) {
        if (!keys.size || herd?.kind!=='adult') startTrail('adult',animals[selected]);
        herd.until = Infinity;
        keys.add(key);
      } else if (!event.repeat) {
        if (key==='1' || key==='2') selected = Number(key)-1;
        if (key==='1' || key==='2' || key===' ') {
          startTrail('adult',animals[selected]);
          herd.until = clock+3.5;
        } else if (lower==='b') {
          startTrail('ball',ball);
          const old = {...ball};
          Object.assign(ball,inside({x:ball.x+(ball.x>width*.5?-1:1)*baseSize*1.9,y:ball.y-height*.11},field.ball.radius));
          ball.spin += dist(ball,old)/field.ball.radius;
          herd.until = clock+3.2;
        } else begin(keysForSpots[lower]);
      }
    });

    function finishKeys() {
      if (keys.size && herd?.kind==='adult') herd.until = clock+2.15;
      keys.clear();
    }

    canvas.addEventListener('keyup',event => {
      if (keys.has(event.key)) event.preventDefault();
      if (keys.size===1 && keys.has(event.key)) finishKeys();
      else keys.delete(event.key);
    });
    canvas.addEventListener('blur',finishKeys);

    function pause() {
      demo.stop();
      release();
      finishKeys();
      last = 0;
    }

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
        resetClearing();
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

  window.SaNaElephantTrail = {mount};
})();
