(() => {
  'use strict';

  const frame = window.frameElement;
  const isSample = frame?.id === 'sana-tour-frame';
  const activityNames = {
    drag:'Shape Picnic', bubbles:'Bubble Garden', slide:'Peek-a-boo Friends',
    brush:'Little Art Studio', abacus:'Counting Adventures', puzzle:'Picture Puzzle',
    glossy:'Glossy Blocks', machines:'Kids Assemble Exploring'
  };
  let session;
  let game;
  const $ = selector => typeof selector === 'string' ? document.querySelector(selector) : selector;
  const all = selector => [...document.querySelectorAll(selector)];
  const visible = node => node?.getClientRects?.().length && getComputedStyle(node).visibility !== 'hidden';

  function launch(trigger) {
    if (isSample || session) return;
    const app = $('#app');
    const activity = app.dataset.view;
    if (!activityNames[activity]) return;

    const url = new URL('play.html', location.href);
    const age = app.dataset.age;
    const room = app.hasAttribute('data-creative-studio') ? 'studio' :
      app.hasAttribute('data-white-board') ? 'board' :
      app.hasAttribute('data-cookie-room') ? 'cookies' :
      $('#paint-mode').getAttribute('aria-pressed') === 'true' ? 'paint' : '';
    if (age) url.searchParams.set('age', age);
    url.searchParams.set('demo', activity);
    if (room) url.searchParams.set('room', room);
    if (app.classList.contains('playroom-fit')) url.searchParams.set('fit','1');
    function remember(key,value) {
      if (value!==undefined&&value!==null) url.searchParams.set(key,value);
    }
    if (activity==='bubbles') {
      for(const setting of ['mode','speed','size']) {
        remember(setting,$('[data-bubble-'+setting+'][aria-pressed="true"]')?.getAttribute('data-bubble-'+setting));
      }
      remember('full',$('#bubble-full-set')?.getAttribute('aria-pressed'));
    }
    if (room==='board') {
      const board=$('#white-board');
      remember('paper',board.dataset.writingPaper);
      remember('grid',String(board.hasAttribute('data-writing-grid')));
      remember('guide',$('#white-board-guide').value);
      remember('character',$('[data-board-guide][aria-pressed="true"]')?.dataset.boardGuide);
    }
    if (room==='cookies') remember('shape',$('[data-cookie-shape][aria-pressed="true"]')?.dataset.cookieShape);
    if (activity==='brush'&&!['board','studio'].includes(room)) {
      remember('picture',$('[data-brush-choice]:not(.white-board-choice)[aria-pressed="true"]')?.dataset.brushChoice);
    }
    if (activity === 'machines') {
      for (const field of ['category','store','variant']) {
        const value = $('#robot-' + field)?.value;
        if (value) url.searchParams.set(field,value);
      }
    }
    if (activity === 'glossy') url.searchParams.set('category',$('#glossy-category').value);

    const layer = document.createElement('div');
    layer.id = 'sana-tour';
    layer.setAttribute('role','dialog');
    layer.setAttribute('aria-modal','true');
    layer.setAttribute('aria-busy','true');
    layer.setAttribute('aria-label',activityNames[activity] + ' full demo');
    const sample = document.createElement('iframe');
    sample.id = 'sana-tour-frame';
    sample.title = activityNames[activity] + ' practice round';
    sample.tabIndex = -1;
    sample.src = url.href;
    sample.setAttribute('aria-hidden','true');
    const stop = document.createElement('button');
    stop.id = 'sana-tour-stop';
    stop.type = 'button';
    stop.setAttribute('aria-label','Stop demo and return to your game');
    const cue = document.createElement('span');
    cue.textContent = 'Tap anywhere to stop';
    stop.append(cue);
    stop.addEventListener('click', close);
    layer.append(sample,stop);
    session = {layer,sample,trigger,inert:app.inert};
    session.startTimer = setTimeout(() => {
      if (session?.sample===sample && !layer.hasAttribute('data-tour-ready')) close();
    },16000);
    sample.addEventListener('error',()=>{
      if (session?.sample===sample) close();
    });
    app.inert = true;
    trigger.setAttribute('aria-pressed','true');
    document.body.append(layer);
    stop.focus({preventScroll:true});
  }

  function close() {
    if (!session) return;
    const {layer,trigger,inert,startTimer} = session;
    clearTimeout(startTimer);
    session = null;
    layer.remove();
    $('#app').inert = inert;
    trigger.setAttribute('aria-pressed','false');
    trigger.focus({preventScroll:true});
  }

  document.addEventListener('keydown',event => {
    if (event.key === 'Escape' && session) {
      event.preventDefault();
      event.stopImmediatePropagation();
      close();
    }
  },true);
  window.addEventListener('pagehide',close);

  function previewExport(blob) {
    if (!isSample) return;
    const url=URL.createObjectURL(blob);
    const picture=document.createElement('img');
    picture.className='sana-tour-export';
    picture.alt='Preview of the exported sample PNG';
    picture.src=url;
    document.body.append(picture);
    setTimeout(()=>{picture.remove();URL.revokeObjectURL(url);},2500);
  }

  window.SaNaTour = {
    isSample, launch, previewExport,
    connect(api) { if (isSample) game = api; },
    ready(sample) {
      if (session?.sample!==sample) return false;
      clearTimeout(session.startTimer);
      session.layer.setAttribute('data-tour-ready','');
      session.layer.setAttribute('aria-busy','false');
      sample.removeAttribute('aria-hidden');
      return true;
    },
    finished(sample) { if (session?.sample === sample) close(); }
  };
  if (!isSample) return;

  document.addEventListener('keydown',event=>{
    if(event.isTrusted&&event.key==='Escape')window.parent.SaNaTour?.finished(frame);
  },true);

  window.addEventListener('DOMContentLoaded',() => {
    const params = new URLSearchParams(location.search);
    const activity = params.get('demo');
    if (game && activityNames[activity]) void run(activity,params);
    else window.parent.SaNaTour?.finished(frame);
  },{once:true});

  function makePlayer(motion,notice) {
    const center = window.SaNaDemoMotion.center;
    let hand = null;
    let focused;
    let index = 0;
    const pause = ms => motion.pause(ms);
    function caption(text) {
      index++;
      notice.dataset.step = String(index);
      notice.textContent = text;
    }
    function mark(node) {
      focused?.removeAttribute('data-tour-focus');
      focused = node;
      if (node) {
        node.setAttribute('data-tour-focus','');
        // A thumbnail row may scroll independently of the game canvas.
        if (node.closest('.sana-assemble-scroll,#art-tools,#item-progress-strip,#puzzle-gallery,[role="listbox"]')) {
          node.scrollIntoView({block:'nearest',inline:'nearest'});
        }
      }
    }
    async function move(destination,ms=370) {
      const target = typeof destination==='function' ? destination : () => destination;
      const from = hand || target();
      let next=from;
      const arrived = await motion.animate(ms,t => {
        const point=target();
        const eased=t*t*(3-2*t);
        next={x:from.x+(point.x-from.x)*eased,y:from.y+(point.y-from.y)*eased};
        motion.point(next);
      });
      if (arrived) hand = next;
      return arrived;
    }
    async function show(target,text,hold=520) {
      const node = $(target);
      if (!visible(node)) return null;
      mark(node);
      if (!await move(()=>center(node)) || !node.isConnected) return null;
      caption(text);
      if (!await pause(hold)) return null;
      return node.isConnected ? node : null;
    }
    async function tap(target,text,{after=450,hold=500,action,explain=false}={}) {
      const node = await show(target,text,hold);
      if (!node) return false;
      if (!explain && !node.disabled && node.getAttribute('aria-disabled') !== 'true') {
        motion.press(center(node));
        if (action) await action(node);
        else node.click();
      }
      return pause(after);
    }
    async function choose(target,value,text,options={}) {
      const select = $(target);
      if (!select?.options?.length || ![...select.options].some(o=>o.value===value)) return false;
      const proxy = document.getElementById(select.id+'-menu')?.querySelector('summary');
      if (visible(proxy) && !proxy.parentElement.open) {
        await tap(proxy,text,{after:280,hold:380});
        const list = proxy.parentElement.querySelectorAll('button');
        const option = [...list].find(button => button.textContent.trim() === select.options[select.selectedIndex]?.textContent.trim() && select.value === value)
          || [...list].find(button=>button.textContent.trim() === [...select.options].find(o=>o.value===value)?.textContent.trim());
        if (option && visible(option)) return tap(option,text,options);
      }
      if (select.id==='white-board-guide' && visible($('#white-board-guide-trigger'))) {
        await tap('#white-board-guide-trigger',text,{after:220,hold:380});
        const option = $('#white-board-guide-menu [data-category="'+value+'"]');
        if (visible(option)) return tap(option,text,options);
      }
      const control = visible(select) ? select : proxy;
      if (!control) return false;
      if (!await show(control,text,450)) return false;
      const menu=document.createElement('div');
      menu.className='sana-tour-options';
      menu.setAttribute('aria-hidden','true');
      for(const option of select.options){
        const row=document.createElement('div');
        row.textContent=option.textContent;
        row.classList.toggle('chosen',option.value===value);
        menu.append(row);
      }
      document.body.append(menu);
      const bounds=control.getBoundingClientRect();
      menu.style.left=Math.max(6,Math.min(bounds.left,innerWidth-menu.offsetWidth-6))+'px';
      menu.style.top=Math.max(6,Math.min(bounds.bottom+4,innerHeight-menu.offsetHeight-6))+'px';
      const chosen=menu.querySelector('.chosen');
      if (!await move(center(chosen))||!await pause(430)){menu.remove();return false;}
      motion.press(center(chosen));
      select.value=value;
      select.dispatchEvent(new Event('change',{bubbles:true}));
      menu.remove();
      return pause(options.after??450);
    }
    const send = (target,type,point) => target.dispatchEvent(new PointerEvent('pointer'+type,{
      pointerId:732, pointerType:'mouse', isPrimary:true, clientX:point.x,clientY:point.y,
      button:type==='move'?-1:0,buttons:type==='up'?0:1,bubbles:true,cancelable:true
    }));
    async function drag(target,points,text,{from,owner,after=540}={}) {
      const source = $(target);
      if (!visible(source) || !points.length) return false;
      from ??= center(source);
      owner ??= source;
      mark(source);
      caption(text);
      if (!await move(from) || !await pause(360)) return false;
      send(source,'down',from);
      for (const end of points) {
        const start = hand;
        if (!await motion.animate(points.length===1?810:340,t=>{
          const point={x:start.x+(end.x-start.x)*t,y:start.y+(end.y-start.y)*t};
          send(owner,'move',point);
          motion.point(point);
        })) return false;
        hand = end;
      }
      send(owner,'up',hand);
      return pause(after);
    }
    async function touch(target,point,text) {
      const source = $(target);
      if (!visible(source)) return false;
      caption(text);
      if (!await move(point)||!await pause(280)||!source.isConnected) return false;
      motion.press(point);
      send(source,'down',point);
      send(source,'up',point);
      return pause(400);
    }
    async function tapMoving(target,body,text) {
      const at=()=>center(body);
      if (!await move(at,510)||!target.isConnected||target.dataset.onstage!=='true') return false;
      caption(text);
      const contact=at();
      motion.press(contact);
      send(target,'down',contact);
      send(target,'up',contact);
      return true;
    }
    async function waitFor(test,ms=7000) {
      const deadline = Date.now()+ms;
      while (!motion.signal.aborted && Date.now()<deadline) {
        const result = test();
        if (result) return result;
        if (!await pause(100)) break;
      }
      return null;
    }
    const point = (node,x,y) => {
      const box = $(node).getBoundingClientRect();
      return {x:box.left+box.width*x,y:box.top+box.height*y};
    };
    function svgPoint(x,y,node='#scene') {
      const matrix = $(node).getScreenCTM();
      return new DOMPoint(x,y).matrixTransform(matrix);
    }
    function release() {
      mark(null);
      motion.point({x:-80,y:-80});
      hand=null;
    }
    return {tap,choose,show,drag,touch,tapMoving,waitFor,pause,caption,point,svgPoint,center,release,signal:motion.signal};
  }

  async function run(activity,params) {
    document.documentElement.dataset.tourSample = activity;
    const title = document.createElement('div');
    title.className = 'sana-tour-caption';
    title.setAttribute('role','status');
    title.textContent = 'Let’s watch ' + activityNames[activity] + '!';
    document.body.append(title);
    const motion = window.SaNaDemoMotion.start('tour');
    window.addEventListener('pagehide',motion.stop,{once:true});
    const player = makePlayer(motion,title);
    try {
      game.open(activity,params);
      if (!await player.waitFor(game.ready,12500)) return;
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      if (!window.parent.SaNaTour?.ready(frame)) return;
      await tours[activity](player,params);
      if (!player.signal.aborted) await shared(player);
      player.release();
      player.caption('Your turn! Try it in your game.');
      await player.pause(1800);
    } catch (error) {
      console.warn('Full demo:',error);
      player.caption('Your game is ready to play.');
      await player.pause(900);
    } finally {
      motion.stop();
      window.parent.SaNaTour?.finished(frame);
    }
  }

  async function shared(p) {
    if ($('#app').classList.contains('playroom-fit')) await p.tap('#fit-playroom','Tap Normal view to bring the controls back.');
    await p.tap('#play-settings > summary','Open Sound and vibration to find sound, music and touch feedback.');
    await p.tap('#sound','Game sound plays the activity sounds.',{explain:true});
    // The sample respects the player’s own music and vibration preferences.
    await p.tap('#music-toggle','Music puts a tune behind the game.',{explain:true});
    await p.tap('#vibration-toggle','Touch feedback gives a response when you touch.',{explain:true});
    if ($('#play-settings')?.open) await p.tap('#play-settings > summary','Close the settings to return to play.');
    await p.tap('#how-to-play','How to Play shows every control with pictures.');
    await p.tap('#guide-tab-tools','Controls explains the game you are watching.');
    await p.tap('#guide-tab-shared','Game buttons lists the controls shared by games.');
    await p.tap('#guide-close','Close the guide to keep playing.');
    await p.tap('#fit-playroom','Tap Fit playroom for more room to play.');
    if ($('#app').classList.contains('playroom-fit')) await p.tap('#fit-playroom','Tap Normal view to bring the controls back.');
    await p.tap('#again','New starts a fresh practice round.');
    const age=game.age();
    const other=age===2?3:2;
    const originalMode=$('#app').dataset.view;
    await p.tap('[data-age-option="'+other+'"]','The age buttons change which pictures and challenges you see.');
    await p.tap('[data-age-option="'+age+'"]','Tap your age to choose its level again.');
    if (originalMode==='drag') {
      await p.tap('#game-front','Front goes to the next game or mode.');
      await p.tap('#game-back','Back returns to the previous game or mode.');
    } else {
      await p.tap('#game-back','Back goes to the previous game or mode.');
      await p.tap('#game-front','Front moves to the next game or mode.');
    }
    await p.tap('#game-home','Games goes back to the picture chooser.');
    await p.tap('#more-games','More games opens Glossy Blocks and Kids Assemble Exploring.');
    await p.tap('#first-games','Return to the first six games.');
    await p.tap('.brand','SaNa opens the welcome screen for families.',{explain:true});
    await p.tap('#update-app','Grown-ups use Update to check for a new version.',{explain:true});
  }

  const tours = {};


  tours.drag = async p => {
    await p.tap('#item-progress-strip','The picture row gets a tick for each shape you match.',{explain:true});
    for (let step=0;step<12 && !game.done();step++) {
      const piece = $('[data-piece]');
      const target = piece && $('[data-target="'+piece.dataset.piece+'"] > g');
      if (!target) break;
      const name = piece.dataset.piece;
      if (step===1) {
        await p.touch(piece,p.center(piece),'Tap the '+name+' to pick it up.');
        await p.touch(target,p.center(target),'Tap the matching shadow to place it.');
      } else {
        await p.drag(piece,[p.center(target)],'Slide the '+name+' into its matching shadow.',{owner:$('#scene')});
      }
      if (!await p.pause(450)) return;
    }
  };

  async function demonstrateBubblePops(p,limit) {
    for(let i=0,misses=0;i<limit&&misses<4&&!p.signal.aborted;){
      const bubble=await p.waitFor(()=>all('[data-bubble][data-onstage="true"]')
        .filter(game.bubbleReady).sort((a,b)=>p.center(b).y-p.center(a).y)[0],5000);
      if(!bubble) return;
      const body=bubble.querySelector('[data-balloon-body]');
      const token=bubble.dataset.token;
      if(!await p.tapMoving(bubble,body,token?'Tap '+token+' and watch it splash.':'Tap the bubble and watch it splash.')){
        misses++;
        continue;
      }
      const splash=await p.waitFor(()=>$('#splash-layer [data-splash="'+bubble.dataset.bubble+'"]'),1300);
      if(!splash){misses++;continue;}
      i++;misses=0;
      const mark=token?$('#item-progress-strip [data-bubble-chip="'+CSS.escape(token)+'"]'):null;
      await p.pause(630);
      if (visible(mark)&&mark.classList.contains('is-done')) {
        await p.show(mark,'The '+token+' thumbnail now matches the bubble’s color.',570);
      } else {
        await p.show('#bubble-score',token?'The collection counts the popped bubble.':'Each splash adds one to the pop count.',450);
      }
    }
  }

  tours.bubbles = async p => {
    await demonstrateBubblePops(p,2);
    for (const value of ['slow','medium','fast']) {
      await p.tap('[data-bubble-speed="'+value+'"]','Speed · '+({slow:'Slow bubbles rise gently.',medium:'Medium gives a steady pace.',fast:'High makes bubbles rise faster.'})[value]);
    }
    for (const [value,text] of [['small','Smaller bubbles leave more room.'],['large','Large bubbles are easier to see.'],['medium','Medium is the middle size.']]) {
      await p.tap('[data-bubble-size="'+value+'"]','Size · '+text);
    }
    for (const [mode,label] of [['plain','Plain'],['numbers','1–20'],['letters','A–Z'],['shapes','Shapes']]) {
      if (p.signal.aborted) return;
      await p.tap('[data-bubble-mode="'+mode+'"]','Choose '+label+' to change what the bubbles show.');
      if (mode==='numbers') {
        await p.tap('#bubble-full-set','Full collection adds the rest of the numbers, letters or shapes.');
        await p.tap('#bubble-full-set','Tap again for the smaller starter set.');
      }
      await demonstrateBubblePops(p,4);
    }
  };

  tours.slide = async p => {
    const scene=$('#scene');
    let door=$('[data-slide-swipe]');
    if (door) {
      const from=p.svgPoint(415,225),to=p.svgPoint(820,225);
      await p.drag(door,[to],'Touch the door and slide it right to find a friend.',{from,owner:scene,after:1150});
      door=$('[data-slide-swipe]');
      await p.drag(door,[from],'Slide the open door left to find the next friend.',{from:to,owner:scene,after:1200});
    }
    for (let i=0;i<2;i++) {
      const eye=$('[data-slide-peek]');
      if (eye) await p.touch(eye,p.center(eye),i?'Tap the eye again to close the door.':'Tap SaNa’s eye to open the door without sliding.');
      await p.pause(700);
    }
    await p.tap('#item-progress-strip','The picture row shows the friends you’ve discovered.',{explain:true});
  };

  async function playHarvest(p,age) {
    const fruit = age===2?'apple':'carrot';
    const dest=game.countDestination();
    for (let i=0;i<game.countLimit()&&!game.done();i++) {
      const source=await p.waitFor(()=>game.countReady() && $('[data-count-fruit]'),4000);
      if (!source) break;
      await p.drag(source,[p.svgPoint(dest.x,dest.y)],'Move '+fruit+' number '+(i+1)+' to the '+(age===2?'basket.':'rabbit.'),{owner:$('#scene'),after:550});
      if (p.signal.aborted) return;
    }
    await p.pause(1250);
  }

  async function playTrain(p) {
    for (let i=0;i<game.countLimit()&&!game.done();i++) {
      const number=game.countTarget();
      const carriage=await p.waitFor(()=>game.countReady() && $('[data-count-choice="'+number+'"]'),4500);
      if (!carriage) break;
      await p.touch(carriage,p.center(carriage),'Read the target and tap carriage '+number+'.');
      if (!await p.waitFor(()=>game.countTarget()!==number||game.done(),4500)) break;
    }
  }

  async function playAbacus(p) {
    for (const [row,amount] of [[0,3],[1,4],[0,2],[2,5],[1,0]]) {
      if (p.signal.aborted) return;
      const items=all('[data-bead-row="'+row+'"]');
      const bead=items[amount?10-amount:0];
      if (!bead) continue;
      const g=game.abacusGeometry();
      const from=p.center(bead);
      const end=p.svgPoint(amount?g.end-((amount-1)*g.pitch):g.start,game.abacusY(row));
      await p.drag(bead,[end],amount?'Slide beads right and read the sum.':'Slide the beads back to subtract.',{from,owner:$('#scene'),after:650});
    }
    await p.tap('[data-abacus-total]','The total shows all the beads counted on the right.',{explain:true});
    await p.tap('#item-progress-strip','The row colors show which rows have counted beads.',{explain:true});
  }

  async function playCookies(p) {
    const startingShape=$('[data-cookie-shape][aria-pressed="true"]');
    for (let i=0;i<12;i++) {
      const cookie=await p.waitFor(()=>$('[data-cookie-value]:not(:disabled)'),4200);
      if (!cookie) break;
      const n=cookie.dataset.cookieValue,target=$('[data-cookie-spot="'+n+'"]');
      if (!target) break;
      if(i%3===1) {
        await p.tap(cookie,'Tap the cookie with '+n+(n==='1'?' hole.':' holes.'),{after:180,hold:240});
        await p.tap(target,'Tap '+n+' to place the cookie.',{after:300,hold:250});
      } else {
        await p.drag(cookie,[p.center(target)],'Count the holes, then slide the cookie onto '+n+'.',{after:390});
      }
      if(i===0){
        for(const shape of all('[data-cookie-shape]').filter(node=>node!==startingShape)){
          if(p.signal.aborted)return;
          await p.tap(shape,'Choose '+shape.dataset.cookieShape+' to change how the cookies look.',{hold:220,after:190});
        }
        if(startingShape)await p.tap(startingShape,'Return to the cookie shape you started with.',{hold:220,after:190});
      }
      if (i===3 || i===7) await p.tap('[data-cookie-next]','Next batch opens the next four numbers.',{after:360,hold:320});
      if (p.signal.aborted) return;
    }
    await p.tap('#cookie-score','The score counts all the cookies you matched.',{explain:true});
  }

  tours.abacus=async (p,params) => {
    const first=game.age();
    const ages=[...new Set([first,2,3,4,5])];
    for (const age of ages) {
      if (p.signal.aborted) return;
      if (game.age()!==age) {
        await p.tap('[data-age-option="'+age+'"]','Choose age '+age+' to see its counting game.');
      }
      if (!await p.waitFor(game.ready,6500)) continue;
      if (age===2||age===3) await playHarvest(p,age);
      if (age===4) await playTrain(p);
      if (age===5) {
        const order=params.get('room')==='cookies'?['cookies','abacus']:['abacus','cookies'];
        for (const mode of order) {
          await p.choose('#count-room-picker',mode,mode==='cookies'?'Cookie Counting matches holes to numbers.':'Abacus lets you slide beads and count them.');
          if (mode==='cookies') await playCookies(p);
          else await playAbacus(p);
        }
      }
    }
  };

  async function brushArtwork(p,painting) {
    await p.tap(painting?'#paint-mode':'#clean-mode',painting?'Finger Paint adds color inside the picture.':'Brush Clean washes the muddy picture.');
    await p.tap('[data-brush-choice]:not(.white-board-choice):nth-child(2)','Tap a picture to choose it.');
    await p.tap('#brush-size','Slide to choose the brush thickness.',{action(node){
      node.value=28;
      node.dispatchEvent(new Event('input',{bubbles:true}));
    }});
    for (const chip of all('[data-paint]')) {
      if(p.signal.aborted)return;
      await p.tap(chip,'Pick '+chip.getAttribute('aria-label')+'.',{hold:240,after:190});
    }
    const scene=$('#scene');
    if (painting) {
      const art=$('[data-art-picture]');
      if (!art) return;
      const from=p.point(art,.46,.43),dest=p.point(art,.57,.54);
      await p.drag(scene,[dest,p.point(art,.50,.64)],'Draw inside the outline to color the picture.',{from});
      await p.tap('#erase-paint','Tap Eraser and rub over color to remove it.');
      await p.drag(scene,[dest],'Rub over the painted area.',{from});
    } else {
      for (const dirt of all('[data-dirt]')) {
        if (!dirt.isConnected) continue;
        const from=p.center(dirt);
        await p.drag(dirt,[{x:from.x+12,y:from.y},{x:from.x-12,y:from.y},{x:from.x+9,y:from.y}], 'Rub across a muddy spot to clean it.',{from,owner:scene,after:120});
        if (p.signal.aborted) return;
      }
    }
  }

  async function whiteBoard(p) {
    if (!$('#app').hasAttribute('data-white-board')) await p.tap('.white-board-choice','Open White Board to draw or practice a character.');
    const surface='#white-board-surface';
    await p.choose('#white-board-guide','','Blank Board lets you draw anywhere.');
    const background='#white-board-background';
    const white=background+' [data-writing-paper="white"]', black=background+' [data-writing-paper="black"]';
    const grid=background+' [data-writing-grid]';
    const initialPaper=$('#white-board').dataset.writingPaper;
    const initialGrid=$('#white-board').hasAttribute('data-writing-grid');
    await p.tap(white,'Choose White for a pure white drawing surface.');
    if (!initialGrid) await p.tap(grid,'Turn Grid on to add lines to the white board.');
    else await p.tap(grid,'Grid can be turned off independently of the board color.');
    if (initialGrid) await p.tap(grid,'Turn the grid back on.');
    await p.tap(black,'Choose Black. The same grid stays on the black board.');
    await p.tap(grid,'Turn Grid off to draw on pure black.');
    if (initialPaper==='white') await p.tap(white,'Return to the color you started with.');
    if (initialGrid) await p.tap(grid,'Bring back your grid before drawing.');
    await p.tap('[data-brush-size="pen"]','Tap Pen for the thinnest writing stroke.');
    await p.tap('#brush-size','Move the slider for a wider line.',{action(node){
      node.value=19;
      node.dispatchEvent(new Event('input',{bubbles:true}));
    }});
    await p.tap('#white-board-rainbow','Rainbow changes color along the stroke.');
    await p.drag(surface,[p.point(surface,.42,.30),p.point(surface,.55,.55),p.point(surface,.69,.35)],'Draw a rainbow line.',{from:p.point(surface,.27,.55)});
    await p.tap('#erase-paint','Eraser removes ink as you rub over it.');
    await p.drag(surface,[p.point(surface,.52,.49)],'Rub over part of the picture.',{from:p.point(surface,.39,.34)});
    await p.tap('#white-board-undo','Undo brings back the last change.');
    await p.tap('#white-board-redo','Redo reapplies the erasure.');
    await p.tap('#white-board-clear','Clear removes the ink from this page.');
    await p.tap('#white-board-undo','Use Undo to bring the drawing back.');
    await p.tap('[data-paint]','Pick a solid color for tracing.');
    for (const [mode,label] of [['upper','Uppercase'],['lower','Lowercase'],['numbers','Numbers'],['signs','Signs']]) {
      if (p.signal.aborted) return;
      await p.choose('#white-board-guide',mode,'Open '+label+' and choose a practice page.');
      const example = (mode==='signs' && $('[data-board-guide="÷"],[data-board-guide="●"]')) || all('[data-board-guide]')[1];
      if (example) await p.tap(example,'Tap a character to open its tracing guide.');
      if (mode==='signs') {
        await p.tap('#white-board-sign-example','Read the example on the left. Trace the sign on the right.',{explain:true});
      } else {
        await p.tap('#white-board-example figcaption',mode==='numbers'?'Count the apples to see what the number means.':'The example shows a picture and a word.',{explain:true});
      }
      if (mode==='upper') {
        await p.tap('#white-board-directions','Hide the numbered start points and direction arrows.');
        await p.tap('#white-board-directions','Turn the directions back on.');
      }
      p.release();
      await p.tap('#show-me','Watch the hand trace or tap the marks in order.',{after:120});
      p.release();
      await p.waitFor(()=>!$('[data-board-demo]'),15000);
    }
    await p.tap('#white-board-haptics','Touch feedback changes the response to finger taps.',{explain:true});
  }

  async function studio(p) {
    if (!$('#app').hasAttribute('data-white-board')) await p.tap('.white-board-choice','Open White Board to reach Creative Studio.');
    if (!$('#app').hasAttribute('data-creative-studio')) await p.tap('#white-board-studio-toggle','Open Creative Studio for photos, drawing and 2.5D artwork.');
    const frame = $('#white-board-studio');
    const own = await p.waitFor(()=>frame.contentDocument?.querySelector('#studio-demo-topic'),6500);
    if (!own) return;
    p.release();
    p.caption('Creative Studio · Draw, erase, add a photo, cut and turn it, then watch the Light Beam.');
    own.value='all';
    frame.contentWindow.SaNaStudioDemo.toggle();
    await p.waitFor(()=>!frame.contentDocument.querySelector('#studio-demo-frame'),100000);
    await p.tap('#white-board-studio-toggle','Use Creative Studio again to return to White Board.');
  }

  tours.brush = async (p,params) => {
    const first=params.get('room');
    if (first==='studio') await studio(p);
    if (first==='board'&&params.get('guide')) {
      await p.tap('#show-me','Watch the hand trace the character you selected.',{after:140});
      p.release();
      await p.waitFor(()=>!$('[data-board-demo]'),15000);
    }
    if (first==='studio'||first==='board') await whiteBoard(p);
    if ($('#app').hasAttribute('data-white-board')) await p.tap('.white-board-choice','Return to the picture art activities.');
    await brushArtwork(p,first==='paint');
    await brushArtwork(p,first!=='paint');
    if (first!=='board'&&first!=='studio') await whiteBoard(p);
    if (first!=='studio') await studio(p);
  };


  tours.puzzle = async p => {
    await p.tap('#puzzle-upload','Tap the picture button to choose your own picture. This is a SaNa practice photo.',{
      action:()=>game.puzzlePhoto(),after:850
    });
    await p.waitFor(game.ready,7000);
    await p.tap('#puzzle-default','SaNa takes you back to the built-in photo.');
    await p.waitFor(game.ready,7000);
    const photo=$('[data-puzzle-choice]:not([data-puzzle-choice="sana"])');
    if (photo) {
      await p.tap(photo,'Choose a picture from the gallery.');
      await p.waitFor(game.ready,7000);
      await p.tap('#puzzle-remove','Remove takes the selected sample photo out of this gallery.');
      await p.waitFor(game.ready,7000);
    }
    await p.tap('#puzzle-preview','Look shows the complete picture.');
    await p.tap('#puzzle-preview','Play returns to the pieces.');
    await p.tap('#puzzle-numbers','Hide the matching numbers.');
    await p.tap('#puzzle-numbers','Show the matching numbers again.');
    await p.tap('#puzzle-again','Again mixes the pieces and starts this puzzle over.');
    await p.tap('#puzzle-grid-label','Grid shows the number of rows and columns.',{explain:true});
    for (let i=0;i<25;i++) {
      const tile=$('[data-puzzle-tile]:not([hidden]):not(:disabled)');
      const number=tile?.dataset.puzzleTile;
      const pocket=number&&$('[data-puzzle-target="'+number+'"]');
      if (!pocket || p.signal.aborted) break;
      if (i===1) {
        await p.tap(tile,'Tap a piece to pick it up.',{hold:300,after:180});
        await p.tap(pocket,'Tap its matching space to place it.',{hold:300,after:350});
      } else {
        await p.drag(tile,[p.center(pocket)],'Slide picture piece '+number+' into pocket '+number+'.',{after:300});
      }
    }
    await p.tap('#puzzle-placed','Placed counts the pieces in the picture.',{explain:true});
    await p.pause(700);
  };

  async function editColor(p,selector,color,text) {
    await p.tap(selector,text,{action:node=>{
      node.value=color;
      node.dispatchEvent(new Event('input',{bubbles:true}));
      node.dispatchEvent(new Event('change',{bubbles:true}));
    }});
  }

  tours.glossy = async (p,params) => {
    await p.tap('#glossy-category-toggle','Open Blocks to see all the collections.');
    const category=all('[data-glossy-category-option]').find(node=>node.dataset.glossyCategoryOption===params.get('category'))
      || $('[data-glossy-category-option]');
    if (category) await p.tap(category,'Choose a collection for Stores.');
    await p.tap('#glossy-inventory','Stores counts the blocks in the current collection.',{explain:true});
    await p.tap('#glossy-store-next','Next shows the next page of blocks.');
    await p.tap('#glossy-store-prev','Previous brings back the earlier blocks.');
    const board=$('#glossy-board');
    if (!board) return;
    for (const [index,x,y] of [[0,.34,.38],[1,.54,.52],[2,.69,.39]]) {
      const block=all('[data-glossy-item]')[index];
      if (block) await p.drag(block,[p.point(board,x,y)],'Drag a block from Stores into Assemble.',{owner:board});
    }
    await p.tap('#glossy-look','Look shows the reference picture.');
    if (visible($('#glossy-look-panel'))) await p.tap('#glossy-look','Return to your build.');
    const placed=all('[data-glossy-placed]').at(-1);
    if (placed) await p.touch(placed,p.center(placed),'Tap a placed block to edit it.');
    await p.tap('#glossy-colour-toggle','Open Colour for the swatches and color picker.');
    const swatch=all('[data-glossy-colour]').find(node=>visible(node));
    if (swatch) await p.tap(swatch,'Choose a swatch to recolor the block.');
    await p.tap('#glossy-colour-toggle','Open Colour again to try a custom color.');
    await editColor(p,'#glossy-colour','#d65174','The color picker lets you choose a custom color.');
    if ($('#glossy-colours')?.open) await p.tap('#glossy-colour-toggle','Close the color palette.');
    await p.tap('#glossy-size-toggle','Open Size for width and height controls.');
    await p.choose('#glossy-axis','width','Choose only Width.');
    await p.tap('#glossy-increase','Plus makes the selected block wider.');
    await p.choose('#glossy-axis','height','Choose only Height.');
    await p.tap('#glossy-decrease','Minus makes the selected block shorter.');
    await p.choose('#glossy-axis','both','Both changes width and height together.');
    await p.tap('#glossy-size-toggle','Close the size controls.');
    await p.tap('#glossy-rotate-left','Turn the block left.');
    await p.tap('#glossy-rotate-right','Turn the block right.');
    await p.tap('#glossy-flip','Flip the selected block left to right.');
    await p.tap('#glossy-grid','Turn off Grid for free placement.');
    await p.tap('#glossy-grid','Turn Grid back on for snapping blocks to cells.');
    await p.tap('#glossy-count','The count shows how many blocks are on the board.',{explain:true});
    await p.tap('#glossy-remove','Remove takes away the selected block.');
    await p.tap('#glossy-finish','Done finishes your design.');
    await p.tap('#glossy-snapshot','Save makes a PNG. Here is the sample picture.',{after:3100});
    await p.tap('#glossy-clear','Clear gives you an empty board for the next design.');
  };

  async function chooseModel(p,params) {
    const category=$('#robot-category');
    if (!category) return;
    const requested=params.get('category');
    const other=[...category.options].find(o=>o.value!==requested);
    if (other && requested) await p.choose(category,other.value,'Choose a category to see its models and parts.');
    if (requested) await p.choose(category,requested,'Choose the category for this model.');
    const store=$('#robot-store');
    if (store && [...store.options].some(o=>o.value==='connectors')) {
      await p.choose(store,'connectors','Connectors shows the pieces that can join other parts.');
      await p.choose(store,params.get('store')||'parts','Parts returns to the model’s artwork.');
    }
    const variant=params.get('variant')||$('#robot-variant')?.value;
    if (variant) await p.choose('#robot-variant',variant,'Choose which model to use.');
    await p.tap('#robot-next-page','Next finds more loose parts.');
    await p.tap('#robot-previous-page','Previous returns to the earlier parts.');
  }

  async function assembleParts(p) {
    const used = new Set();
    for (let i=0;i<3;i++) {
      let source=all('[data-robot-part]').find(node=>!used.has(node.dataset.robotPart));
      if (!source && !$('#robot-next-page').disabled) {
        await p.tap('#robot-next-page','Browse Stores for the next part.');
        source=all('[data-robot-part]').find(node=>!used.has(node.dataset.robotPart));
      }
      if (!source || p.signal.aborted) return;
      const id=source.dataset.robotPart;
      used.add(id);
      const artwork=source.querySelector('img')||source;
      const end=game.robotLanding(id)||p.point('#robot-board',.37+i*.14,.50);
      await p.drag(artwork,[end],'Pick up '+source.getAttribute('aria-label')+' in Stores and slide it into Assemble.',{owner:source});
    }
  }

  tours.machines = async (p,params) => {
    await chooseModel(p,params);
    await p.tap('#robot-look','Look shows the completed model and where the parts fit.');
    await p.tap('#robot-look','Build brings back the Assemble table.');
    await assembleParts(p);
    await p.tap('#robot-grid','Grid shows lines to guide your build.');
    await p.tap('#robot-fit, #robot-view-fit','Fit brings the build into view.');
    await p.tap('#robot-zoom-in','Plus zooms the canvas when nothing is selected.');
    await p.tap('#robot-zoom-out','Minus zooms back out.');
    await p.tap('#robot-zoom-level','The percentage button returns to the reference size.');
    const board=$('#robot-board');
    const selected=all('[data-robot-placed]').at(-1);
    if (selected) {
      await p.choose('#robot-selection-mode','part','Tap part selects a single piece.');
      await p.touch(board,p.center(selected),'Tap one piece on the table to edit it.');
      await p.choose('#robot-part-axis','width','Width changes one dimension of the selected part.');
      await p.tap('#robot-zoom-in','Plus makes the selected part larger.');
      await p.choose('#robot-part-axis','height','Height changes the other dimension.');
      await p.tap('#robot-zoom-out','Minus makes the selected part smaller.');
      await p.choose('#robot-part-axis','both','Both changes the two dimensions together.');
      await p.tap('#robot-rotate-left','Turn the selected piece left by 45°.');
      await p.tap('#robot-rotate-right','Turn right by 45°.');
      await p.tap('#robot-turn-minus','Use the small minus for a one-degree turn.');
      await p.tap('#robot-turn-plus','Use the small plus for a one-degree turn.');
      await p.tap('#robot-turn-slider','Slide Turn to choose an exact angle.',{action:node=>{
        node.value=22;
        node.dispatchEvent(new Event('input',{bubbles:true}));
        node.dispatchEvent(new Event('change',{bubbles:true}));
      }});
      await p.tap('#robot-part-mirror','Mirror flips the selection left to right.');
      await p.tap('#robot-transform-undo','Undo brings back the previous edit.');
      await p.tap('#robot-transform-redo','Redo reapplies the edit.');
      await editColor(p,'#robot-color','#dd5987','Pick a color for the selected piece.');
      await p.tap('#robot-apply-color','Apply puts the chosen color on the selection.',{after:1050});
      await p.tap('#robot-part-original','Original brings back the original artwork.');
      await p.tap('#robot-bring-front','Bring to Front puts the part in front of overlapping pieces.');
      await p.tap('#robot-copy','Copy remembers the selection.');
      await p.tap('#robot-paste','Paste places a separate copy on the table.');
      await p.tap('#robot-remove','Remove deletes the selected copy.');
      await p.choose('#robot-selection-mode','rect','Rectangle selects the artwork inside a box.');
      let part=all('[data-robot-placed]').at(-1);
      if (part) {
        const box=part.getBoundingClientRect();
        const x=box.x+box.width*.45,y=box.y-8;
        await p.drag(board,[{x:box.right+8,y:box.bottom+8}],'Drag a box across part of the image.',{from:{x,y},after:850});
        await p.tap('#robot-turn-plus','Turn the artwork in the rectangle.');
        await p.tap('#robot-transform-undo','Undo restores the previous artwork.');
      }
      await p.choose('#robot-selection-mode','free','Free uses points to outline the artwork.');
      part=all('[data-robot-placed]').at(-1);
      if (part) {
        const box=part.getBoundingClientRect();
        const a={x:box.x+box.width*.44,y:box.top-6};
        const points=[a,{x:box.right+7,y:box.top-3},{x:box.right+7,y:box.bottom+6},{x:a.x,y:box.bottom+6}];
        for(const [i,point] of points.entries()) await p.touch(board,point,i===0?'Tap to set the green start point.':'Tap to set a red outline point.');
        await p.tap('#robot-transform-undo','Undo removes the last outline point.');
        await p.tap('#robot-transform-redo','Redo puts the point back.');
        await p.touch(board,a,'Return to the green point to close the outline.');
        await p.pause(950);
        await p.tap('#robot-part-mirror','Mirror the artwork inside the outline.');
      }
    }
    await p.tap('#robot-done','Done locks the design.');
    await p.waitFor(()=>!$('#robot-snapshot')?.disabled,4500);
    await p.tap('#robot-snapshot','Save makes a PNG of the assembled design.',{after:3100});
    await p.tap('#robot-done','Edit unlocks the build.');
    await p.tap('#robot-clear','Clear removes the pieces from the table.');
    await p.tap('#robot-transform-undo','Undo brings the design back after clearing.');
  };
})();

