'use strict';

window.SaNaMonkeyClimb = {
  mount({room,demoButton,hint,speak,stopSpeaking,demoState,soundEnabled,touchFeedback,isBlocked}) {
    const app=room.closest('#app');
    const canvas=room.querySelector('canvas');
    const levelClear=room.querySelector('.monkey-level-clear');
    const levelCard=levelClear.querySelector('.monkey-level-card');
    const poolNext=room.querySelector('[data-monkey-pool-next]');
    const poolSkip=room.querySelector('[data-monkey-pool-skip]');
    const demoMenu=room.querySelector('#monkey-demo-menu');
    const poolScene=room.querySelector('[data-forest-pool]');
    const trailScene=room.querySelector('[data-forest-trail]');
    const levelTitle=room.querySelector('#monkey-level-title');
    const levelSummary=room.querySelector('[data-monkey-level-summary]');
    const levelAward=room.querySelector('[data-monkey-award]');
    const levelPraise=room.querySelector('[data-monkey-praise]');
    const levelIndicators=room.querySelectorAll('.monkey-levels li');
    const awards=[
      {rank:'bronze',praise:'Great work, SaNa!'},
      {rank:'silver',praise:'You reached the hilltop!'},
      {rank:'gold',praise:'You finished all three levels!'}
    ];
    const goalEl=room.querySelector('[data-monkey-goal]');
    const treesPerLevel=15;
    const summitGoal=treesPerLevel*2;
    const finalGoal=treesPerLevel*3;
    let summitTier=null,backgroundOriginX=0;
    let goal=treesPerLevel,phase='canopy',poolVisit=1,checkpointMove=null;
    const forest=window.SaNaMonkeyForest.mount({
      root:room.querySelector('#monkey-forest-scene'),
      demoButton,hint,speak,stopSpeaking,demoState,isBlocked,inputLocked:()=>Boolean(demoSession),
      feedback:forestFeedback,returnToCanopy:resumeCanopy
    });
        const ctx = canvas.getContext('2d');

        let width=1,height=1,pixelRatio=1;
        function resizeCanvas(){
          if(!canvas.clientWidth||!canvas.clientHeight)return;
          width=canvas.clientWidth;
          height=canvas.clientHeight;
          pixelRatio=Math.min(2,window.devicePixelRatio||1);
          canvas.width=Math.round(width*pixelRatio);
          canvas.height=Math.round(height*pixelRatio);
          fieldPointer=null;
          centerCamera();
          if(phase==='clear'&&room.dataset.monkeyArt==='ready')draw();
        }
        let audioCtx=null,audioOutput=null;
        const tones=new Set();
        const masterVolume=.7;
        const canPlaySound=()=>active&&!document.hidden&&soundEnabled();
        function stopTones(){
          for(const osc of tones){
            osc.disconnect();
            try{osc.stop();}catch{/* The oscillator has already ended. */}
          }
          tones.clear();
        }
        window.addEventListener('sana-sound-change',()=>{
          const enabled=soundEnabled();
          if(audioOutput)audioOutput.gain.value=enabled?masterVolume:0;
          if(!enabled)stopTones();
        });
        function initAudio() {
          if(!canPlaySound())return;
          if(!audioCtx){
            const AudioContextClass=window.AudioContext||window.webkitAudioContext;
            if(!AudioContextClass)return;
            audioCtx=new AudioContextClass();
            audioOutput=audioCtx.createGain();
            audioOutput.gain.value=masterVolume;
            audioOutput.connect(audioCtx.destination);
          }
          if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume().catch(()=>{});
          }
        }

        function playTone(freq, type, duration, delay = 0, slideTo = null, volScale = 0.25) {
          if(!canPlaySound()||!audioOutput)return;
          const now = audioCtx.currentTime + delay;
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = type;
          osc.frequency.setValueAtTime(freq, now);
          if (slideTo) {
            osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
          }
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(volScale, now + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
          osc.connect(gain);
          gain.connect(audioOutput);
          tones.add(osc);
          osc.onended=()=>{tones.delete(osc);osc.disconnect();gain.disconnect();};
          osc.start(now);
          osc.stop(now + duration + 0.02);
        }

        function playStepSound() {
          playTone(140 + Math.random() * 40, 'triangle', 0.07, 0, 90, 0.12);
        }

        function playClimbSound() {
          playTone(220 + Math.random() * 50, 'sine', 0.08, 0, 290, 0.15);
        }

        function playEatingSound() {
    playTone(520, 'triangle', 0.14, 0.08, 660, 0.28);
    playTone(540, 'triangle', 0.14, 0.24, 680, 0.28);
    playTone(720, 'triangle', 0.22, 0.40, 480, 0.30);
    [587.33, 739.99, 880, 1174.66].forEach((n, i) => {
    playTone(n, 'sine', 0.18, 0.55 + i * 0.07, null, 0.2);
    });
    }
    function playJumpWhoosh() {
    playTone(260, 'sine', 0.32, 0, 680, 0.25);
    playTone(440, 'triangle', 0.25, 0.08, 820, 0.2);
    }
    function playTreeCrossedFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.50];
    notes.forEach((n, i) => playTone(n, 'triangle', 0.22, i * 0.09, null, 0.24));
    }
    function forestFeedback(action) {
      initAudio();
      if(action==='drink'){
        playTone(335,'sine',.13,0,255,.12);
        playTone(410,'sine',.14,.15,285,.11);
      }else if(action==='rest'){
        playTone(392,'sine',.28,0,310,.11);
      }else{
        if(action==='food')playEatingSound();
        else playTone(485,'sine',.18,0,740,.15);
      }
    }
    const tiers = [];
    const popups = [];
    const confetti = [];
    const touchRipples = [];
    const TIER_WIDTH = 330;
    const STEP_RISE = 95;
    const FLAT_START_TIERS = 2;
    const TREE_OFFSET = TIER_WIDTH * .55;
    function tierGroundY(index) {
      const peak=Math.min(index,summitTier??index);
      const uphillSteps=Math.max(0,peak-FLAT_START_TIERS+1);
      const downhillSteps=index-peak;
      return 520+STEP_RISE*(downhillSteps-uphillSteps);
    }
    function createTier(index) {
    const xStart = index * TIER_WIDTH;
    const groundY = tierGroundY(index);
    const treeX = xStart + TREE_OFFSET;
    const treeHeight = 190 + (index % 3) * 18;
    const bananaCount = index % 2 === 0 ? 10 : 5;
    return {
    index,
    xStart,
    xEnd: xStart + TIER_WIDTH,
    groundY,
    treeX,
    treeHeight,
    bananaCount,
    bananasRemaining: bananaCount,
    crossed: false
    };
    }
    function populateWorld() {
      for (let i = 0; i < 14; i++) {
      tiers.push(createTier(i));
      }

    }
    populateWorld();
    // ==========================================
    // MONKEY PLAYER STATE
    // ==========================================
    const monkey = {
    x: tiers[0].treeX - 55,
    y: tiers[0].groundY,
    facing: 1,
    state: 'idle',
    climbingTreeIndex: -1,
    harvest: null,
    animPhase: 0,
    stepSoundTimer: 0,
    leapStartX: 0,
    leapStartY: 0,
    leapTargetX: 0,
    leapTargetY: 0,
    leapTargetTreeIndex: -1,
    leapProgress: 0,
    leapArcHeight: 0,
    leapRate: 0
    };
    const initialMonkey={...monkey};
    let treesCrossed = 0;
    let treesClimbed = 0;
    let bananasEaten = 0;
    const treesCountEl=room.querySelector('[data-monkey-trees]');
    const crossedCountEl=room.querySelector('[data-monkey-crossed]');
    const bananasCountEl=room.querySelector('[data-monkey-bananas]');
    const treesWordEl=room.querySelector('[data-monkey-tree-word]');
    const bananasWordEl=room.querySelector('[data-monkey-banana-word]');
    let camX = monkey.x - width * 0.28;
    let camY = monkey.y - height * 0.65;
    let cameraScale=1;
    const viewWidth=()=>width/cameraScale;
    const viewHeight=()=>height/cameraScale;
    function ensureTiersAhead(currentIndex) {
    while (tiers.length <= currentIndex + 10) {
    tiers.push(createTier(tiers.length));
    }
    }
    function getTierAtX(x) {
    const idx = Math.max(0, Math.floor(x / TIER_WIDTH));
    ensureTiersAhead(idx);
    return tiers[idx];
    }
    function spawnConfetti(worldX, worldY) {
    const colors = ['#ff6b6b', '#feca57', '#48dbfb', '#1dd1a1', '#ff9ff3', '#f368e0'];
    for (let i = 0; i < 65; i++) {
    confetti.push({
    x: worldX,
    y: worldY - 40,
    vx: (Math.random() - 0.5) * 12,
    vy: -Math.random() * 11 - 3,
    size: 6 + Math.random() * 6,
    color: colors[i % colors.length],
    rot: Math.random() * Math.PI * 2,
    vRot: (Math.random() - 0.5) * 0.3,
    life: 1.0
    });
    }
    }

    function markTreeCrossed(tree,x,y) {
      if(tree.crossed)return;
      tree.crossed=true;
      treesCrossed++;
      crossedCountEl.textContent=String(treesCrossed);
      if(treesCrossed===treesPerLevel-3)forest.preload();
      if(treesCrossed!==goal)playTreeCrossedFanfare();
      if(treesCrossed%5===0){
        spawnConfetti(x,y);
        popups.push({x,y:y-72,text:treesCrossed+' TREES!',color:'#ff6b6b',life:1.4});
      }
    }

    function launchLeap(x,y,{treeIndex=-1,arc=68,rate=2.65}={}) {
      initAudio();
      playJumpWhoosh();
      autoMove=null;
      fieldPointer=null;
      monkey.state='leap';
      monkey.facing=Math.sign(x-monkey.x)||monkey.facing;
      monkey.climbingTreeIndex=-1;
      monkey.leapStartX=monkey.x;
      monkey.leapStartY=monkey.y;
      monkey.leapTargetX=x;
      monkey.leapTargetY=y;
      monkey.leapTargetTreeIndex=treeIndex;
      monkey.leapProgress=0;
      monkey.leapArcHeight=arc;
      monkey.leapRate=rate;
    }

    function triggerDirectTreeLeap() {
      const sourceTree=treeReadyToJump();
      if(!sourceTree)return false;
      ensureTiersAhead(sourceTree.index);
      const next=tiers[sourceTree.index+1];
      const landing=next.bananasRemaining ? bananaPickupHeight(next)+15 : canopyHeight(next);
      launchLeap(next.treeX,landing,{treeIndex:next.index,arc:135,rate:1.9});
      return true;
    }

    function jumpFromInput(direction=0,drop=false) {
      if(monkey.harvest||monkey.state==='leap')return false;
      if(!drop&&triggerDirectTreeLeap())return true;
      if(monkey.climbingTreeIndex>=0)return false;
      const current=getTierAtX(monkey.x);
      const forward=Math.sign(direction)||monkey.facing||1;
      let x=Math.max(35,monkey.x+forward*86);
      if(forward>0&&current.xEnd-monkey.x<112)x=Math.max(x,current.xEnd+42);
      if(drop)x=Math.max(35,Math.min(x,current.xStart-bankLength-9));
      const landingY=groundHeightAt(x);
      launchLeap(x,landingY,{arc:drop?48:landingY<monkey.y?93:68});
      return true;
    }

    function descendStep() {
      if(monkey.harvest||monkey.state==='leap'||monkey.climbingTreeIndex>=0)return;
      const tier=getTierAtX(monkey.x);
      if(tier.index>0&&monkey.x-tier.xStart<56)jumpFromInput(-1,true);
    }

    function finishLeap() {
      monkey.x=monkey.leapTargetX;
      monkey.y=monkey.leapTargetY;
      monkey.climbingTreeIndex=monkey.leapTargetTreeIndex;
      const targetTree=tiers[monkey.climbingTreeIndex];
      monkey.state=targetTree?'climb':'idle';
      if(targetTree?.bananasRemaining)autoMove={x:targetTree.treeX,treeIndex:targetTree.index};
      const before=getTierAtX(monkey.leapStartX),after=targetTree||getTierAtX(monkey.x);
      if(after.index>before.index)markTreeCrossed(before,monkey.x,monkey.y);
    }



    const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
    const profiles={
      2:{walk:155,climb:145,reach:47},
      3:{walk:175,climb:160,reach:44},
      4:{walk:200,climb:180,reach:40},
      5:{walk:225,climb:200,reach:37}
    };
    let age=2,demoSession=null,active=false;

    const keyDirections=new Map([
      ['arrowleft','left'],['a','left'],['numpad4','left'],
      ['arrowright','right'],['d','right'],['numpad6','right'],
      ['arrowup','up'],['w','up'],['numpad8','up'],
      ['arrowdown','down'],['s','down'],['numpad2','down']
    ]);
    const keys=new Set();
    let fieldPointer=null,lastTap=null,autoMove=null;
    const visibleRoosts=[];
    const canopyFlights=new Map();
    const visibleBankAnimals=[];
    const bankEscapes=new Map();
    const {birdFlightEnd,birdReturnStart,birdFlightOrigin,birdFlightPose}=window.SaNaMonkeyForest;
    const interactive='button,input,select,textarea,summary,a,[contenteditable="true"]';
    const canStartDemo=()=>active&&room.dataset.monkeyArt==='ready'&&!isBlocked();
    const playerCanMove=()=>phase==='canopy'&&canStartDemo()&&!demoSession&&!demoMenu.open;
    function keyId(event){
      const code=event.code.toLowerCase();
      return keyDirections.has(code)?code:event.key.toLowerCase();
    }
    function heldDirections(){
      return new Set([...keys].map(key=>keyDirections.get(key)));
    }
    function horizontalDirection(directions){
      return Number(directions.has('right'))-Number(directions.has('left'));
    }
    function pressUp() {
      const tree=getTierAtX(monkey.x);
      const canClimb=monkey.climbingTreeIndex>=0||Math.abs(monkey.x-tree.treeX)<profiles[age].reach;
      if(treeReadyToJump()||!canClimb)jumpFromInput(horizontalDirection(heldDirections()));
    }
    function clearInputs() {
      keys.clear();
      fieldPointer=null;
      lastTap=null;
      autoMove=null;
    }
    window.addEventListener('keydown',event=>{
      if(event.defaultPrevented||!playerCanMove()||fieldPointer?.grab||event.target.closest?.('input,select,textarea,[contenteditable="true"]')||event.altKey||event.ctrlKey||event.metaKey)return;
      const key=keyId(event),dir=keyDirections.get(key);
      if(dir){
        event.preventDefault();
        initAudio();
        autoMove=null;
        if(!event.repeat&&!keys.has(key)){
          if(dir==='up')pressUp();
          if(dir==='down')descendStep();
        }
        keys.add(key);
      }else if((key===' '||key==='enter')&&!event.target.closest?.(interactive)){
        event.preventDefault();
        if(!event.repeat)jumpFromInput(horizontalDirection(heldDirections()));
      }
    });
    window.addEventListener('keyup',event=>keys.delete(keyId(event)));


    window.addEventListener('blur',()=>{if(!demoSession)clearInputs();stopTones();});
    document.addEventListener('visibilitychange',()=>{
      if(!active||!document.hidden)return;
      finishDemo();
      clearInputs();
      stopTones();
    });
    function fieldPoint({clientX,clientY}) {
      const rect=canvas.getBoundingClientRect();
      if(app.classList.contains('rotated')){
        return {x:(clientY-rect.top)*width/rect.height,y:(rect.right-clientX)*height/rect.width};
      }
      return {x:(clientX-rect.left)*width/rect.width,y:(clientY-rect.top)*height/rect.height};
    }
    function screenPoint(x,y) {
      const rect=canvas.getBoundingClientRect();
      if(app.classList.contains('rotated'))return {x:rect.right-y*rect.width/height,y:rect.top+x*rect.height/width};
      return {x:rect.left+x*rect.width/width,y:rect.top+y*rect.height/height};
    }
    function worldPoint(point) {
      return {x:point.x/cameraScale+camX,y:point.y/cameraScale+camY};
    }
    function hitMonkey(point,pointerType) {
      if(monkey.harvest||monkey.state==='leap')return false;
      const sprite=monkeySprite();
      if(!sprite)return false;
      const {x,y}=worldPoint(point);
      const originX=sprite.x+sprite.left*sprite.facing;
      const endX=originX+sprite.wide*sprite.facing;
      const slop=(pointerType==='touch'?9:3)/cameraScale;
      return x>=Math.min(originX,endX)-slop&&x<=Math.max(originX,endX)+slop
        &&y>=sprite.y+sprite.top-slop&&y<=sprite.y+sprite.top+sprite.tall+slop;
    }
    function hitRoost(point,pointerType) {
      const {x,y}=worldPoint(point);
      const slop=(pointerType==='touch'?10:4)/cameraScale;
      return visibleRoosts.find(roost=>Math.abs(x-roost.x)<roost.wide*(roost.species==='eagle'?.48:.29)+slop
        &&Math.abs(y-roost.y)<roost.tall*.43+slop);
    }

    function hitBankAnimal(point,pointerType) {
      const {x,y}=worldPoint(point);
      const padding=(pointerType==='touch'?9:3)/cameraScale;
      return visibleBankAnimals.find(animal=>Math.abs(x-animal.x)<animal.wide*.42+padding
        &&y>=animal.y-animal.tall-padding&&y<=animal.y+padding);
    }

    function scareBankAnimal(animal) {
      if(bankEscapes.has(animal.index))return;
      const nearby=[Math.max(-1,animal.index-1),animal.index,animal.index+1].map(bankHabitat);
      const distance=burrow=>Math.hypot(animal.x-burrow.burrowX,animal.y-bankWildlifeGround(burrow.burrowX));
      const burrow=nearby.reduce((nearest,option)=>distance(option)<distance(nearest)?option:nearest);
      bankEscapes.set(animal.index,{start:performance.now(),from:animal.x,to:burrow.burrowX});
    }

    function startCanopyFlight(roost) {
      if(canopyFlights.has(roost.id))return;
      const x=(roost.x-camX)*cameraScale;
      const y=(roost.y-camY)*cameraScale;
      const wide=roost.wide*cameraScale*1.22;
      const origin=birdFlightOrigin(width,height,x,y,wide);
      canopyFlights.set(roost.id,{roost,origin,start:performance.now()});
    }

    function dropMonkey(pointer) {
      const current=getTierAtX(monkey.x);
      const x=Math.max(35,monkey.x+(Math.min(width,Math.max(0,pointer.x))-pointer.startX)/cameraScale);
      const y=monkey.y+(pointer.y-pointer.startY)/cameraScale;
      const target=getTierAtX(x);
      const groundY=groundHeightAt(x,target);
      for(let i=current.index;i<target.index;i++){
        markTreeCrossed(tiers[i],x,groundY);
        if(treesCrossed>=goal){
          monkey.x=tiers[i].xEnd;
          monkey.y=groundHeightAt(monkey.x);
          monkey.climbingTreeIndex=-1;
          monkey.state='idle';
          return;
        }
      }
      monkey.x=x;
      monkey.y=groundY;
      monkey.climbingTreeIndex=-1;
      monkey.state='idle';
      if(Math.abs(x-target.treeX)<profiles[age].reach&&y<target.groundY-24&&y>=canopyHeight(target)-42){
        monkey.x=target.treeX;
        const reachY=target.bananasRemaining?bananaPickupHeight(target):canopyHeight(target);
        monkey.y=Math.max(y,reachY);
        monkey.climbingTreeIndex=target.index;
        monkey.state='climb';
        moveToTree(target);
      }
    }
    function moveToTree(tree) {
      if(monkey.harvest)return;
      const ready=treeReadyToJump();
      if(ready&&tree.index===ready.index+1){
        triggerDirectTreeLeap();
        return;
      }
      autoMove={x:tree.treeX,treeIndex:tree.index};
    }
    function activatePoint(point) {
      if(monkey.state==='leap')return;
      const {x:worldX,y:worldY}=point;
      const tree=getTierAtX(worldX);
      const {tall,wide}=plantSize(tree);
      const nearTree=Math.abs(worldX-tree.treeX)<=wide*.52
        && worldY>=tree.groundY-tall-6 && worldY<=tree.groundY+8;
      if(nearTree)moveToTree(tree);
      else autoMove={x:Math.max(35,worldX),ground:true};
    }
    canvas.addEventListener('pointerdown',event=>{
      if(!playerCanMove()||fieldPointer||event.button!==0)return;
      initAudio();
      const point=fieldPoint(event);
      if(touchFeedback())touchRipples.push({...point,r:8,alpha:.9});
      const grab=hitMonkey(point,event.pointerType);
      if(grab)autoMove=null;
      const roost=grab?null:hitRoost(point,event.pointerType);
      const bankAnimal=grab||roost?null:hitBankAnimal(point,event.pointerType);
      fieldPointer={...point,startX:point.x,startY:point.y,id:event.pointerId,grab,roost,bankAnimal,dragged:false,target:worldPoint(point)};
      canvas.setPointerCapture(event.pointerId);
    });
    function trackPointer(pointer,point) {
      if(Math.hypot(point.x-pointer.startX,point.y-pointer.startY)>(pointer.roost||pointer.bankAnimal?13:7))pointer.dragged=true;
      Object.assign(pointer,point);
    }
    canvas.addEventListener('pointermove',event=>{
      if(fieldPointer?.id===event.pointerId)trackPointer(fieldPointer,fieldPoint(event));
    });
    function commitTap(point,target=worldPoint(point)) {
      const now=performance.now();
      if(lastTap&&now-lastTap.time<350&&Math.hypot(point.x-lastTap.x,point.y-lastTap.y)<65){
        lastTap=null;
        const diff=target.x-monkey.x;
        if(jumpFromInput(Math.abs(diff)>20?Math.sign(diff):0))return;
      }
      lastTap={...point,time:now};
      activatePoint(target);
    }


    canvas.addEventListener('pointerup',event=>{
      if(fieldPointer?.id!==event.pointerId)return;
      const pointer=fieldPointer;
      fieldPointer=null;
      if(!playerCanMove())return;
      const point=fieldPoint(event);
      trackPointer(pointer,point);
      if(pointer.roost&&!pointer.dragged){
        lastTap=null;
        startCanopyFlight(pointer.roost);
        return;
      }
      if(pointer.bankAnimal&&!pointer.dragged){
        lastTap=null;
        scareBankAnimal(pointer.bankAnimal);
        return;
      }
      if(pointer.dragged){
        lastTap=null;
        if(pointer.grab)dropMonkey(pointer);
      }else commitTap(point,pointer.target);
    });
    for(const type of ['pointercancel','lostpointercapture']){
      canvas.addEventListener(type,event=>{
        if(fieldPointer?.id===event.pointerId)fieldPointer=null;
      });
    }
    canvas.addEventListener('wheel',event=>{
      if(!playerCanMove()||event.ctrlKey||event.metaKey)return;
      event.preventDefault();
      if(monkey.state==='leap'||fieldPointer?.grab)return;
      const dx=event.shiftKey?event.deltaY||event.deltaX:event.deltaX;
      const dy=event.shiftKey?0:event.deltaY;
      if(Math.abs(dx)>Math.abs(dy)){
        const step=Math.max(28,Math.min(110,Math.abs(dx)*(event.deltaMode?12:1)));
        const start=autoMove?.treeIndex===undefined&&autoMove?.x!==undefined?autoMove.x:monkey.x;
        autoMove={x:Math.max(monkey.x-220,Math.min(monkey.x+220,start+Math.sign(dx)*step),35)};
      }else if(dy<0){
        const tree=tiers[monkey.climbingTreeIndex]||getTierAtX(monkey.x);
        moveToTree(tree);
      }else if(dy>0&&monkey.climbingTreeIndex>=0) {
        autoMove={descend:true};
      }
    },{passive:false});
    function autoDirection() {
      if(!autoMove)return {dx:0,dy:0};
      const {x,treeIndex,descend,ground}=autoMove;
      if(ground&&monkey.climbingTreeIndex>=0)return {dx:0,dy:1};
      if(descend){
        if(monkey.climbingTreeIndex>=0)return {dx:0,dy:1};
      }else if(treeIndex!==undefined&&monkey.climbingTreeIndex===treeIndex){
        const tree=tiers[treeIndex];
        if(monkey.y>canopyHeight(tree))return {dx:0,dy:-1};
      }else{
        const diff=x-monkey.x;
        const arrival=ground?0:treeIndex===undefined?6:Math.min(16,profiles[age].reach/2);
        if(Math.abs(diff)>arrival)return {dx:Math.sign(diff),dy:0};
        if(treeIndex!==undefined)return {dx:0,dy:-1};
      }
      autoMove=null;
      return {dx:0,dy:0};
    }
    function getCombinedDirection() {
      const directions=heldDirections();
      if(directions.size)return {
        dx:horizontalDirection(directions),
        dy:Number(directions.has('down'))-Number(directions.has('up'))
      };
      if(fieldPointer?.dragged){
        autoMove=null;
        const diffX=fieldPointer.x-(monkey.x-camX)*cameraScale;
        const diffY=fieldPointer.y-(monkey.y-35-camY)*cameraScale;
        return {dx:Math.abs(diffX)>22?Math.sign(diffX):0,dy:Math.abs(diffY)>24?Math.sign(diffY):0};
      }
      return autoDirection();
    }



    function treeReadyToJump() {
      if(monkey.harvest||monkey.state==='leap'||monkey.climbingTreeIndex<0)return null;
      const tree=tiers[monkey.climbingTreeIndex];
      return tree.bananasRemaining===0&&monkey.y<=tree.groundY-tree.treeHeight*.6?tree:null;
    }
    let lastGuide='';
    function say(text,animate=false) {
      if(text===lastGuide)return;
      lastGuide=text;
      hint(text);
      if(animate&&demoSession)speak(text);
    }
    function syncControls() {
      const ready=Boolean(treeReadyToJump());
      if(!active||phase!=='canopy'||room.dataset.monkeyArt!=='ready'||demoSession||isBlocked())return;
      if(fieldPointer?.grab&&fieldPointer.dragged)say('Release to set SaNa down.');
      else if(monkey.state==='leap')say(monkey.leapTargetTreeIndex>=0?'Here comes the next tree!':'SaNa is jumping!');
      else if(monkey.harvest?.stage==='grasp')say('SaNa grabbed the bananas!');
      else if(monkey.harvest?.stage==='carry')say('SaNa is carrying the bananas to the top.');
      else if(monkey.harvest?.stage==='eat')say('SaNa is eating at the treetop.');
      else if(ready)say('Press Up or double-tap to jump to the next tree.');
      else if(monkey.climbingTreeIndex>=0)say('Climb to the bananas.');
      else {
        const tree=getTierAtX(monkey.x);
        const distance=tree.treeX-monkey.x;
        if(Math.abs(distance)<profiles[age].reach)say('Tap the tree, press Up, or scroll up to climb.');
        else say(autoMove?.treeIndex!==undefined?'Walking to the banana tree…':'Tap a tree, or use the arrows. Up jumps.');
      }
    }
    function paintScore() {
      treesCountEl.textContent=String(treesClimbed);
      treesWordEl.textContent=treesClimbed===1?'Tree':'Trees';
      bananasCountEl.textContent=String(bananasEaten);
      bananasWordEl.textContent=bananasEaten===1?'Banana':'Bananas';
    }
    const worldLists={tiers,popups,confetti,touchRipples};
    function setPhase(value) {
      phase=value;
      room.dataset.monkeyPhase=value;
      levelClear.hidden=value!=='clear';
      canvas.hidden=value==='forest';
    }

    function paintLevels() {
      const current=goal/treesPerLevel;
      levelIndicators.forEach((indicator,index)=>{
        const level=index+1;
        const complete=treesCrossed>=level*treesPerLevel;
        indicator.hidden=level>current;
        indicator.toggleAttribute('data-complete',complete);
        if(level===current)indicator.setAttribute('aria-current','step');
        else indicator.removeAttribute('aria-current');
        indicator.setAttribute('aria-label','Level '+level+(complete?' complete':' in progress'));
      });
    }

    function renderCheckpoint() {
      const level=goal/treesPerLevel;
      const {rank,praise}=awards[level-1];
      levelAward.dataset.rank=rank;
      levelPraise.textContent=praise;
      levelTitle.textContent='Level '+level+' Complete!';
      levelSummary.textContent='SaNa crossed '+treesCrossed+' banana trees.';
      poolSkip.textContent=goal===finalGoal?'Skip Pool · Start Again':
        goal===summitGoal?'Skip Pool · Go Downhill':'Skip Pool · Keep Climbing';
    }

    function showLevelComplete() {
      if(goal===summitGoal){
        summitTier=getTierAtX(monkey.x).index;
        for(const tree of tiers)tree.groundY=tierGroundY(tree.index);
        centerCamera();
      }
      if(goal<finalGoal)backgroundOriginX=camX;
      draw();
      checkpointMove=autoMove;
      clearInputs();
      renderCheckpoint();
      paintLevels();
      setPhase('clear');
      playTreeCrossedFanfare();
      if(!demoSession){
        const next=goal===finalGoal?'start again':goal===summitGoal?'go downhill':'keep climbing';
        say(levelPraise.textContent+' '+levelTitle.textContent+' Tap outside the card to '+next+'.');
        poolNext.focus({preventScroll:true});
      }
    }

    function enterPool() {
      if(phase!=='clear'||isBlocked())return;
      setPhase('forest');
      forest.start(age,poolVisit++,{focus:!demoSession,autoplay:!demoSession,layout:goal/treesPerLevel});
    }

    function resumeCanopy({fromFood=false}={}) {
      if((phase!=='clear'&&phase!=='forest')||isBlocked())return;
      if(goal===finalGoal){
        resetRound({keepTotals:true});
        if(fromFood)moveToTree(tiers[0]);
      }else{
        goal+=treesPerLevel;
        goalEl.textContent=String(goal);
        paintLevels();
        forest.leave();
        setPhase('canopy');
        resizeCanvas();
        clearInputs();
        autoMove=checkpointMove;
        checkpointMove=null;
        if(fromFood)startNextTree();
        syncControls();
      }
      canvas.focus({preventScroll:true});
    }

    function startNextTree() {
      const next=tiers[autoMove?.treeIndex]||getTierAtX(monkey.x);
      const previous=tiers[next.index-1];
      if(previous?.crossed&&next.bananasRemaining){
        if(previous.bananasRemaining){
          // A walking checkpoint returns SaNa to the ground beside the next tree.
          launchLeap(next.treeX,next.groundY,{treeIndex:next.index,arc:72});
        }else{
          // Replay the canopy jump without counting the previous tree again.
          monkey.x=previous.treeX;
          monkey.y=canopyHeight(previous);
          monkey.state='climb';
          monkey.climbingTreeIndex=previous.index;
          centerCamera();
          triggerDirectTreeLeap();
        }
      }else if(next.bananasRemaining){
        moveToTree(next);
      }else if(!triggerDirectTreeLeap()){
        ensureTiersAhead(next.index);
        moveToTree(tiers[next.index+1]);
      }
    }

    poolNext.addEventListener('click',()=>{if(!demoSession)enterPool();});
    poolSkip.addEventListener('click',()=>{if(!demoSession)resumeCanopy();});
    app.addEventListener('click',event=>{
      if(!active||phase!=='clear'||demoSession||isBlocked()||event.defaultPrevented)return;
      if(levelCard.contains(event.target)||event.target.closest?.(interactive))return;
      resumeCanopy();
    });

    function resetRound({keepTotals=false}={}) {
      visibleRoosts.length=0;
      canopyFlights.clear();
      visibleBankAnimals.length=0;
      bankEscapes.clear();
      forest.leave();
      setPhase('canopy');
      goal=treesPerLevel;
      summitTier=null;
      backgroundOriginX=0;
      goalEl.textContent=String(goal);
      checkpointMove=null;
      resizeCanvas();
      clearInputs();
      stopTones();
      for(const list of Object.values(worldLists))list.length=0;
      populateWorld();
      Object.assign(monkey,initialMonkey);
      treesCrossed=0;
      crossedCountEl.textContent='0';
      if(!keepTotals){poolVisit=1;treesClimbed=0;bananasEaten=0;}
      centerCamera();
      paintScore();
      paintLevels();
      syncControls();
    }
    function centerCamera() {
      followCamera(1);
    }

    function followCamera(blend,anchorX=.28,anchorY=.65) {
      let scale=1;
      let x=monkey.x-width*anchorX;
      let y=monkey.y-height*anchorY;
      if(summitTier!==null&&monkey.x>=summitTier*TIER_WIDTH){
        const current=getTierAtX(monkey.x);
        const firstIndex=current.bananasRemaining&&monkey.x<current.treeX-30?current.index:current.index+1;
        const first=tiers[firstIndex],last=tiers[firstIndex+(width>=940?1:0)];
        const left=monkey.x-78,right=last.treeX+108;
        const top=Math.min(monkey.y-95,first.groundY-plantSize(first).tall-8,last.groundY-plantSize(last).tall-8);
        const bottom=Math.max(monkey.y+20,last.groundY+18);
        const topPadding=Math.min(height*.22,80);
        scale=Math.max(.18,Math.min(1,(width-24)/(right-left),(height-topPadding-18)/(bottom-top)));
        x=Math.max(right-(width-12)/scale,Math.min(left-12/scale,monkey.x-width*.28/scale));
        y=Math.max(bottom-(height-18)/scale,Math.min(top-topPadding/scale,monkey.y-height*.40/scale));
      }
      cameraScale+=(scale-cameraScale)*blend;
      camX+=(x-camX)*blend;
      camY+=(y-camY)*blend;
    }
    function saveRound() {
      return structuredClone({
        monkey,worldLists,treesCrossed,treesClimbed,bananasEaten,goal,summitTier,backgroundOriginX,poolVisit,width,height,camX,camY,cameraScale,phase,autoMove,checkpointMove,lastGuide
      });
    }
    function restoreRound(snapshot) {
      Object.assign(monkey,snapshot.monkey);
      for(const [key,list] of Object.entries(worldLists)){
        list.length=0;
        for(const item of snapshot.worldLists[key])list.push(item);
      }
      treesCrossed=snapshot.treesCrossed;
      crossedCountEl.textContent=String(treesCrossed);
      goal=snapshot.goal;
      summitTier=snapshot.summitTier;
      backgroundOriginX=snapshot.backgroundOriginX;
      goalEl.textContent=String(goal);
      poolVisit=snapshot.poolVisit;
      treesClimbed=snapshot.treesClimbed;
      bananasEaten=snapshot.bananasEaten;
      autoMove=snapshot.autoMove;
      checkpointMove=snapshot.checkpointMove;
      if(phase==='clear')renderCheckpoint();
      if(width===snapshot.width&&height===snapshot.height){
        camX=snapshot.camX;camY=snapshot.camY;cameraScale=snapshot.cameraScale;
      }else centerCamera();
      paintScore();
      paintLevels();
      if(phase==='clear')draw();
      lastGuide='';
      if(snapshot.lastGuide)say(snapshot.lastGuide);
      syncControls();
    }
    function finishDemo() {
      if(demoMenu.open)demoMenu.close();
      forest.stopDemo();
      const current=demoSession;
      if(!current)return;
      demoSession=null;
      current.motion.stop();
      clearInputs();
      stopTones();
      demoState(false);
      stopSpeaking();
      const restoreFocus=room.contains(document.activeElement);
      forest.leave();
      setPhase(current.snapshot.phase);
      resizeCanvas();
      restoreRound(current.snapshot);
      if(active&&restoreFocus)demoButton.focus({preventScroll:true});
    }
    async function guideHand(session,targetPoint,text) {
      say(text,true);
      const origin=session.last;
      const move=await session.motion.animate(540,fraction=>{
        const t=fraction*fraction*(3-2*fraction);
        const target=targetPoint();
        session.last={x:origin.x+(target.x-origin.x)*t,y:origin.y+(target.y-origin.y)*t-15*Math.sin(Math.PI*t)};
        session.motion.point(session.last);
      });
      if(!move||!await session.motion.pause(160))return false;
      session.last=targetPoint();
      session.motion.press(session.last);
      return true;
    }
    async function waitDemo(session,condition,max=4200) {
      const deadline=performance.now()+max;
      while(!condition()&&performance.now()<deadline){
        if(!await session.motion.pause(45))return false;
      }
      return !session.motion.signal.aborted&&condition();
    }
    async function demoFirstClimb(session) {
      const targetTree=()=>{
        const tree=tiers[0];
        return screenPoint((tree.treeX-camX)*cameraScale,Math.max(10,Math.min(height-10,(tree.groundY-tree.treeHeight*.53-camY)*cameraScale)));
      };
      if(!await guideHand(session,targetTree,'Tap the banana tree to walk over and climb.'))return false;
      const point=targetTree();
      activatePoint(worldPoint(fieldPoint({clientX:point.x,clientY:point.y})));
      if(!await waitDemo(session,()=>Boolean(monkey.harvest)))return false;
      say('SaNa’s fingers reach the bananas and pick them.',true);
      if(!await waitDemo(session,()=>monkey.harvest?.stage==='eat'))return false;
      say('SaNa eats the banana at the top.',true);
      if(!await waitDemo(session,()=>Boolean(treeReadyToJump())))return false;
      return await demoJump(session,'Double-tap the playfield to jump.');
    }

    async function demoJump(session,instruction) {
      const crossedBefore=treesCrossed;
      const jumpSpot=()=>{
        const tree=treeReadyToJump();
        return screenPoint((tree.treeX-camX)*cameraScale,Math.min(height-14,Math.max(14,(canopyHeight(tree)-camY)*cameraScale+18)));
      };
      if(!await guideHand(session,jumpSpot,instruction))return false;
      const tap=jumpSpot();
      commitTap(fieldPoint({clientX:tap.x,clientY:tap.y}));
      if(!await session.motion.pause(160))return false;
      session.motion.press(tap);
      commitTap(fieldPoint({clientX:tap.x,clientY:tap.y}));
      return await waitDemo(session,()=>treesCrossed>crossedBefore&&Boolean(treeReadyToJump()));
    }

    function demoCheckpoint(target) {
      goal=target;
      treesCrossed=target;
      treesClimbed=target;
      bananasEaten=0;
      ensureTiersAhead(target);
      for(const tree of tiers.slice(0,target)){
        tree.crossed=true;
        tree.bananasRemaining=0;
        bananasEaten+=tree.bananaCount;
      }
      const nextTree=tiers[target];
      Object.assign(monkey,initialMonkey,{
        x:nextTree.treeX,y:bananaPickupHeight(nextTree)+15,state:'climb',climbingTreeIndex:target
      });
      autoMove={x:nextTree.treeX,treeIndex:target};
      crossedCountEl.textContent=String(treesCrossed);
      goalEl.textContent=String(goal);
      paintScore();
      centerCamera();
      draw();
      showLevelComplete();
    }

    async function demoForestPool(session,advance) {
      const actions=[
        ['drink','Tap the shore. SaNa walks there to drink.'],
        ['rest','Hold on the rock to let SaNa rest.'],
        ['butterfly','Tap a butterfly. SaNa catches it and lets it fly away.']
      ];
      for(const [action,text] of actions){
        const button=poolScene.querySelector('[data-forest-action="'+action+'"]');
        if(!await guideHand(session,()=>SaNaDemoMotion.center(button),text))return false;
        forest.demoPoolAction(action);
        if(!await waitDemo(session,()=>!forest.demoActionRunning()))return false;
      }
      say('SaNa heads to the Food Trail automatically.',true);
      if(!await session.motion.pause(720))return false;
      forest.demoOpenTrail();
      const food=trailScene.querySelector('[data-food]:not([hidden])');
      if(!await guideHand(session,()=>SaNaDemoMotion.center(food),'Touch a food to choose it next.'))return false;
      forest.demoPickFood(food);
      if(!await waitDemo(session,()=>!forest.demoActionRunning()))return false;
      say('After the last bite, SaNa goes back to the banana trees.',true);
      if(!await session.motion.pause(850))return false;
      if(advance)resumeCanopy({fromFood:true});
      return true;
    }

    async function runDemo(mode) {
      if(!canStartDemo()||demoSession)return;
      const motion=SaNaDemoMotion.start('monkey-climb');
      const session={motion,snapshot:saveRound(),last:SaNaDemoMotion.center(demoButton)};
      demoSession=session;
      demoState(true);
      resetRound();
      forest.preload();
      initAudio();
      motion.point(session.last);
      try{
        if(mode==='full'){
          if(!await demoFirstClimb(session))return;
          say('Here’s what happens at each of the three levels.',true);
          if(!await motion.pause(720))return;
          for(const target of [treesPerLevel,summitGoal,finalGoal]){
            demoCheckpoint(target);
            say(levelTitle.textContent+' '+levelPraise.textContent,true);
            if(!await motion.pause(950))return;
            const last=target===finalGoal;
            const nextButton=last?poolNext:poolSkip;
            const instruction=last?'Choose Play Forest Pool to take a break.':target===summitGoal?
              'Tap Skip Pool to go downhill from the hilltop.':'Tap Skip Pool to keep climbing toward '+(target+treesPerLevel)+' trees.';
            if(!await guideHand(session,()=>SaNaDemoMotion.center(nextButton),instruction))return;
            if(last)enterPool();
            else{
              resumeCanopy();
              if(target===summitGoal){
                if(!await waitDemo(session,()=>Boolean(treeReadyToJump())))return;
                if(!await demoJump(session,'Double-tap to jump down the slope to the next tree.'))return;
                if(!await motion.pause(1000))return;
              }else if(!await motion.pause(620))return;
            }
          }
        }else{
          setPhase('forest');
          forest.start(age,poolVisit,{focus:false,autoplay:false,layout:goal/treesPerLevel});
          say('Let’s visit the Forest Pool.',true);
          if(!await motion.pause(650))return;
        }
        if(!await demoForestPool(session,mode==='full'))return;
        say(mode==='full'?'Back on flat ground, ready to climb uphill again!':'You can visit the pool at any completed level.',true);
        await motion.pause(1000);
      }finally{
        if(demoSession===session)finishDemo();
      }
    }

    function chooseDemo() {
      if(demoSession){finishDemo();return;}
      if(!canStartDemo())return;
      if(phase==='forest'){void forest.showDemo();return;}
      if(!demoMenu.open)demoMenu.showModal();
    }

    demoMenu.addEventListener('click',event=>{
      const button=event.target.closest('[data-monkey-demo]');
      if(!button)return;
      demoMenu.close();
      void runDemo(button.dataset.monkeyDemo);
    });

    document.addEventListener('keydown',event=>{
      if(!active||event.key!=='Escape')return;
      if(demoSession||(phase==='forest'&&demoButton.getAttribute('aria-pressed')==='true')){
        event.preventDefault();
        finishDemo();
      }
    });

    function beginBananaPickup(tree) {
      if(!tree.bananasRemaining||monkey.harvest)return;
      const count=tree.bananasRemaining;
      monkey.y=bananaPickupHeight(tree);
      monkey.harvest={stage:'grasp',remaining:.26,count};
      tree.bananasRemaining=0;
      playTone(510,'sine',.14,0,850,.22);
    }

    function updateBananaPickup(dt) {
      const harvest=monkey.harvest;
      if(!harvest)return false;
      if(harvest.stage==='carry'){
        const tree=tiers[monkey.climbingTreeIndex];
        const top=canopyHeight(tree);
        monkey.y=Math.max(top,monkey.y-Math.max(profiles[age].climb,165)*dt);
        monkey.animPhase+=12*dt;
        if(monkey.y===top){
          harvest.stage='eat';
          harvest.remaining=.9;
          monkey.state='eat';
          treesClimbed++;
          paintScore();
          playEatingSound();
        }
        return true;
      }
      harvest.remaining-=dt;
      if(harvest.remaining<=0){
        if(harvest.stage==='grasp')harvest.stage='carry';
        else{
          bananasEaten+=harvest.count;
          paintScore();
          popups.push({x:monkey.x+44,y:monkey.y-78,text:'+'+harvest.count,color:'#f9ca24',life:1.3});
          monkey.harvest=null;
          monkey.state='climb';
          autoMove=null;
        }
      }
      return true;
    }



    function update(dt) {
    for (let i = touchRipples.length - 1; i >= 0; i--) {
    touchRipples[i].r += 90 * dt;
    touchRipples[i].alpha -= 1.8 * dt;
    if (touchRipples[i].alpha <= 0) touchRipples.splice(i, 1);
    }
    for (let i = popups.length - 1; i >= 0; i--) {
    popups[i].y -= 48 * dt;
    popups[i].life -= dt;
    if (popups[i].life <= 0) popups.splice(i, 1);
    }
    for (let i = confetti.length - 1; i >= 0; i--) {
    const c = confetti[i];
    c.x += c.vx;
    c.y += c.vy;
    c.vy += 0.35;
    c.rot += c.vRot;
    c.life -= 0.014;
    if (c.life <= 0) confetti.splice(i, 1);
    }
    if(fieldPointer?.grab)return;
    if (monkey.state === 'leap') {
    monkey.leapProgress=Math.min(1,monkey.leapProgress+dt*monkey.leapRate);
    monkey.animPhase += dt * 14;
    if (monkey.leapProgress >= 1) {
    finishLeap();
    } else {
    const t = monkey.leapProgress;
    monkey.x = monkey.leapStartX + (monkey.leapTargetX - monkey.leapStartX) * t;
    const linearY = monkey.leapStartY + (monkey.leapTargetY - monkey.leapStartY) * t;
    const arcHeight=monkey.leapArcHeight*Math.sin(t*Math.PI);
    const jumpY=linearY-arcHeight;
    monkey.y=monkey.leapTargetTreeIndex<0?Math.min(jumpY,groundHeightAt(monkey.x)):jumpY;
    }
    followCamera(6*dt,.32,.60);
    return;
    }
    if (updateBananaPickup(dt)) {
    followCamera(Math.min(1,dt*6.5));
    return;
    }
    const { dx, dy } = getCombinedDirection();
    const {walk:WALK_SPEED,climb:CLIMB_SPEED,reach}=profiles[age];
    if (monkey.climbingTreeIndex >= 0) {
    const tree = tiers[monkey.climbingTreeIndex];
    const treeTopY = canopyHeight(tree);
    if (dy < 0) {
    const nextY=monkey.y-CLIMB_SPEED*dt;
    const touching=tree.bananasRemaining>0 && monkey.y>=bananaPickupHeight(tree) && nextY<=bananaPickupHeight(tree);
    if(touching)beginBananaPickup(tree);
    else monkey.y=Math.max(treeTopY,nextY);
    monkey.animPhase+=dt*12;
    monkey.stepSoundTimer -= dt;
    if (monkey.stepSoundTimer <= 0) {
    playClimbSound();
    monkey.stepSoundTimer = 0.24;
    }
    } else if (dy > 0) {
    monkey.y += CLIMB_SPEED * dt;
    monkey.animPhase += dt * 12;
    monkey.stepSoundTimer -= dt;
    if (monkey.stepSoundTimer <= 0) {
    playClimbSound();
    monkey.stepSoundTimer = 0.24;
    }
    if (monkey.y >= tree.groundY) {
    monkey.y = tree.groundY;
    monkey.climbingTreeIndex = -1;
    monkey.state = 'idle';
    }
    } else if (dx !== 0) {
    if (monkey.y >= tree.groundY - 26) {
    monkey.y = tree.groundY;
    monkey.climbingTreeIndex = -1;
    monkey.state = 'walk';
    } else {
    monkey.y += CLIMB_SPEED * 1.15 * dt;
    monkey.animPhase += dt * 12;
    if (monkey.y >= tree.groundY) {
    monkey.y = tree.groundY;
    monkey.climbingTreeIndex = -1;
    monkey.state = 'walk';
    }
    }
    }
    } else {
    const currentTier = getTierAtX(monkey.x);
    if (dy < 0 && Math.abs(monkey.x - currentTier.treeX) < reach) {
    monkey.x = currentTier.treeX;
    monkey.climbingTreeIndex = currentTier.index;
    monkey.state = 'climb';
    monkey.y -= CLIMB_SPEED * dt;
    playClimbSound();
    } else if (dx !== 0) {
    monkey.facing = dx > 0 ? 1 : -1;
    monkey.state = 'walk';
    monkey.animPhase += dt * 13;
    monkey.stepSoundTimer -= dt;
    if (monkey.stepSoundTimer <= 0) {
    playStepSound();
    monkey.stepSoundTimer = 0.26;
    }
    let nextX=Math.max(35,monkey.x+dx*WALK_SPEED*dt);
    if(autoMove?.ground)nextX=dx>0?Math.min(nextX,autoMove.x):Math.max(nextX,autoMove.x);
    const nextTier = getTierAtX(nextX);
    if(nextTier.index>currentTier.index)markTreeCrossed(currentTier,nextX,nextTier.groundY);
    monkey.x = nextX;
    monkey.y=groundHeightAt(nextX,nextTier);
    } else {
    monkey.state = 'idle';
    monkey.y=groundHeightAt(monkey.x,currentTier);
    }
    }
    followCamera(Math.min(1,dt*6.5));
    }
    // ==========================================
    // RENDERING
    // ==========================================

    const artPath='./game-book-art/v375/jump-and-move/';
    const artFiles={
      jungle:'jungle.webp',
      tree:'banana-plant.webp',
      fruit:'banana-bunch.webp',
      walk:'monkey-walk.webp',
      climb:'monkey-climb.webp',
      jump:'monkey-jump.webp',
      eat:'monkey-eat.webp',
      greenBank:'green-bank.webp',
      flowerCoral:'flowers-coral.webp',
      flowerGold:'flowers-gold.webp',
      flowerOrchid:'flowers-orchid.webp',
      butterflyAmber:'butterfly-amber.webp',
      butterflyBlue:'butterfly-blue.webp',
      birdUp:'bird-wings-up.webp',
      birdLevel:'bird-wings-level.webp'
    };
    const wildlifePath='./game-book-art/v376/jump-and-move/';
    const wildlifeFiles={
      limeSapling:'lime-sapling.webp',
      broadleafSapling:'broadleaf-sapling.webp',
      floweringShrub:'flowering-shrub.webp',
      bee:'honeybee.webp',
      dragonflyBlue:'blue-dragonfly.webp',
      dragonflyAmber:'amber-dragonfly.webp'
    };
    const canopyArtPath='./v383/jump-and-move/';
    const canopyFiles={figForest:'strangler-fig-forest.webp',hilltopForest:'ceiba-hilltop.webp'};
    const forestAnimals=['bat','owl','spider','ant','trunk'].map(name=>[name,'./monkey-v406-'+name+'.webp']);
    const takeoffArt=['bat','owl'].map(name=>[name+'Flight','./monkey-v407-'+name+'-flight.webp']);
    const eagleArt=[
      ['eagle','./monkey-v411-eagle-perched.webp'],
      ['eagleFlight','./monkey-v411-eagle-wings.webp'],
      ['eagleFlap','./monkey-v411-eagle-flap.webp'],
      ['eagleAway','./monkey-v411-eagle-away.webp']
    ];
    const bankWildlifeArt=Object.entries({
      ratFeed:'rat-feed',ratRun:'rat-run',ratTuck:'rat-tuck',
      bunnyFeed:'bunny-feed',bunnyRun:'bunny-hop',bunnyTuck:'bunny-land',
      burrow:'burrow',carrot:'carrot'
    }).map(([id,name])=>[id,'./monkey-v415-'+name+'.webp']);
    const wildlifeContrast={
      bat:'brightness(1.44) saturate(1.36) drop-shadow(0 0 2px #f8d596) drop-shadow(2px 3px 3px #201a10)',
      spider:'brightness(1.52) saturate(1.35) drop-shadow(0 0 2px #ffe5a6) drop-shadow(2px 3px 3px #251b13)'
    };
    const canopyBackgrounds=['jungle','figForest','hilltopForest'];
    const sceneArtwork=[
      ...Object.entries(artFiles).map(([id,file])=>[id,artPath+file]),
      ...Object.entries(wildlifeFiles).map(([id,file])=>[id,wildlifePath+file])
    ];
    const art={};
    const loadingBackdrops=new Set();
    let artPromise=null;
    const available=image=>Boolean(image?.complete&&image.naturalWidth);
    room.querySelector('[data-monkey-tree-icon]').src=artPath+artFiles.tree;
    room.querySelector('[data-monkey-banana-icon]').src=artPath+artFiles.fruit;

    async function loadImage(id,url) {
      const image=new Image();
      image.src=url;
      await image.decode();
      art[id]=image;
      const filter=wildlifeContrast[id];
      if(!filter||!('filter' in ctx))return;
      // Render the color and edge contrast once so animated frames draw a regular sprite.
      const sprite=document.createElement('canvas');
      sprite.width=image.naturalWidth+16;
      sprite.height=image.naturalHeight+16;
      const paint=sprite.getContext('2d');
      paint.filter=filter;
      paint.drawImage(image,8,8);
      art[id]=sprite;
    }

    function loadBackdrops() {
      const backdrops=Object.entries(canopyFiles).map(([id,file])=>[id,canopyArtPath+file]);
      for(const [id,url] of [...backdrops,...forestAnimals,...takeoffArt,...eagleArt,...bankWildlifeArt]){
        if(art[id]||loadingBackdrops.has(id))continue;
        loadingBackdrops.add(id);
        void loadImage(id,url).then(()=>{
          if(active&&phase==='clear'&&room.dataset.monkeyArt==='ready')draw();
        },()=>{/* Decorative images can be retried the next time the game opens. */})
          .finally(()=>loadingBackdrops.delete(id));
      }
    }

    function loadArt() {
      if(artPromise)return artPromise;
      room.dataset.monkeyArt='loading';
      hint('Getting Monkey Climb ready…');
      artPromise=Promise.all(sceneArtwork.map(([id,url])=>loadImage(id,url))).then(()=>{
        room.dataset.monkeyArt='ready';
        if(active){
          demoButton.disabled=false;
          syncControls();
        }
      }).catch(()=>{
        room.dataset.monkeyArt='error';
        artPromise=null;
        if(active)hint('The jungle pictures could not load. Tap Try again.');
      });
      return artPromise;
    }

    function drawBackground() {
      const level=Math.min(canopyBackgrounds.length-1,Math.floor(treesCrossed/treesPerLevel));
      const stage=available(art[canopyBackgrounds[level]])?level:0;
      const image=art[canopyBackgrounds[stage]];
      if(!available(image)){
        ctx.fillStyle='#263b25';
        ctx.fillRect(0,0,width,height);
        return;
      }
      const scale=Math.max(width/image.naturalWidth,height/image.naturalHeight);
      const span=image.naturalWidth*scale,depth=image.naturalHeight*scale;
      const movement=Math.max(-width*.10,Math.min(width*.14,(camX-backgroundOriginX)*.11));
      const landmark=span*(stage===1?.30:.20);
      const cropStart=Math.max(0,Math.min(span-width,landmark-width*.36));
      const scroll=stage===0?camX*.17:cropStart+movement;
      const tile=Math.floor(scroll/span);
      const offset=tile*span-scroll;
      const crop=Math.max(height-depth,Math.min(0,(height-depth)*.43+camY*.045));
      for(let i=0;offset+i*span<width;i++){
        const x=offset+i*span,flipped=(tile+i)%2!==0;
        ctx.save();
        ctx.translate(flipped?x+span:x,crop);
        if(flipped)ctx.scale(-1,1);
        ctx.drawImage(image,0,0,span+.7,depth);
        ctx.restore();
      }
      const shade=ctx.createLinearGradient(0,0,0,height);
      shade.addColorStop(0,'rgba(15,31,15,.05)');
      shade.addColorStop(.68,'rgba(14,36,19,.14)');
      shade.addColorStop(1,'rgba(12,32,17,.32)');
      ctx.fillStyle=shade;
      ctx.fillRect(0,0,width,height);
    }


    let sceneryTime=0;

    function tickScenery(dt) {
      if(!reducedMotion.matches)sceneryTime+=dt;
    }

    const flowers=['flowerCoral','flowerGold','flowerOrchid'];
    const butterflies=['butterflyAmber','butterflyBlue'];

    // Roots sit at varied depths down the bank, below the walkable edge.
    const hillsideGardens=[
      {tree:[94,154,99],shade:[259,258,85],shrub:[166,213,72]},
      {tree:[211,144,110],shade:[69,259,86],shrub:[289,198,69]},
      {tree:[103,219,94],shade:[253,142,94],shrub:[159,273,76]},
      {tree:[185,237,115],shade:[63,139,81],shrub:[286,219,72]},
      {tree:[124,227,103],shade:[273,135,94],shrub:[48,195,71]}
    ];

    function drawBankPlant(sprite,x,y,tall,sway) {
      const wide=tall*sprite.naturalWidth/sprite.naturalHeight;
      if(x<camX-wide||x>camX+viewWidth()+wide||y<camY||y-tall>camY+viewHeight())return;
      ctx.save();
      ctx.translate(x,y);
      ctx.fillStyle='rgba(9,25,10,.38)';
      ctx.beginPath();
      ctx.ellipse(0,0,wide*.29,Math.max(3,wide*.065),0,0,Math.PI*2);
      ctx.fill();
      ctx.rotate(sway);
      ctx.drawImage(sprite,-wide/2,3-tall,wide,tall);
      ctx.restore();
    }

    function drawBankGarden({xStart,index},time) {
      const {tree,shade,shrub}=hillsideGardens[index%hillsideGardens.length];
      const scatter=[
        [art.limeSapling,tree,.035],
        [art.broadleafSapling,shade,.03],
        [art.floweringShrub,shrub,.055],
        [art[flowers[index%flowers.length]],[34+index%4*21,97+index%3*18,43],.079],
        [art[flowers[(index+2)%flowers.length]],[238+index%3*26,274-index%3*18,51],.072]
      ];
      for(const [slot,[sprite,[offset,depth,tall],sway]] of scatter.entries()){
        const x=xStart+offset;
        const y=groundHeightAt(x)+depth;
        drawBankPlant(sprite,x,y,tall,Math.sin(time*1.41+index*1.7+slot*2.1)*sway);
      }
    }

    function drawFlyingInsect(sprite,{x,y,wide,heading,tilt,flutter}) {
      const tall=spriteHeight(sprite,wide);
      if(x<camX-wide||x>camX+viewWidth()+wide||y<camY-tall||y>camY+viewHeight()+tall)return;
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(heading,flutter);
      ctx.rotate(tilt);
      ctx.drawImage(sprite,-wide/2,-tall/2,wide,tall);
      ctx.restore();
    }

    function spriteHeight(sprite,wide) {
      return wide*(sprite.naturalHeight||sprite.height)/(sprite.naturalWidth||sprite.width);
    }

    function queueRoost(species,id,x,y,wide,tilt) {
      const sprite=art[species];
      const ready=species==='eagle'?art.eagleFlight&&art.eagleFlap&&art.eagleAway:art[species+'Flight'];
      if(!sprite||!ready)return;
      const tall=spriteHeight(sprite,wide);
      const roost={species,id,x,y,wide,tall,heading:1,tilt,flutter:1};
      const flying=canopyFlights.get(id);
      if(flying){
        flying.roost=roost;
        return;
      }
      if(x+wide/2<camX||x-wide/2>camX+viewWidth()||y+tall/2<camY||y-tall/2>camY+viewHeight())return;
      visibleRoosts.push(roost);
    }

    function drawCanopyFlights(now) {
      if(reducedMotion.matches)return;
      for(const {roost,origin,start} of canopyFlights.values()){
        const elapsed=now-start;
        let home=origin;
        if(elapsed>=birdReturnStart){
          const x=(roost.x-camX)*cameraScale,y=(roost.y-camY)*cameraScale;
          home=birdFlightOrigin(width,height,x,y,roost.wide*cameraScale);
        }
        const pose=birdFlightPose(origin,width,height,elapsed,home);
        if(!pose)continue;
        const eagle=roost.species==='eagle';
        const sprite=eagle&&pose.departing?art.eagleAway:eagle&&pose.downstroke?art.eagleFlap:art[roost.species+'Flight'];
        drawFlyingInsect(sprite,{
          x:camX+pose.x/cameraScale,y:camY+pose.y/cameraScale,
          wide:pose.wide/cameraScale,heading:pose.heading,tilt:pose.bank,flutter:eagle?1:pose.flutter
        });
      }
    }

    const roostSpecies=['bat','owl','eagle'];
    const roostWidths={bat:54,owl:62,eagle:58};

    function drawCanopyWildlife({treeX,index},time) {
      if(!art.trunk)return;
      const highTrunkX=treeX-108+(index%4)*9;
      const highTrunkHeight=280+(index%4)*13;
      const lowTrunkX=treeX+10+(index%3)*6;
      const lowSpecies=roostSpecies[index%3];
      const lowTrunkHeight=lowSpecies==='bat'?53:80+(index%3)*2;
      const highGround=groundHeightAt(highTrunkX);
      const lowGround=groundHeightAt(lowTrunkX);
      const midTrunkX=treeX+67+(index%3)*7;
      const midTrunkHeight=169+(index%4)*8;
      const midGround=groundHeightAt(midTrunkX);
      const trunkAspect=art.trunk.naturalWidth/art.trunk.naturalHeight;
      drawBankPlant(art.trunk,highTrunkX,highGround,highTrunkHeight,0);
      drawBankPlant(art.trunk,midTrunkX,midGround,midTrunkHeight,0);
      drawBankPlant(art.trunk,lowTrunkX,lowGround,lowTrunkHeight,0);

      const midSpecies=roostSpecies[(index+2)%roostSpecies.length];
      const perches=[
        [lowSpecies,lowTrunkX,lowTrunkHeight,lowGround,1],
        [roostSpecies[(index+1)%roostSpecies.length],highTrunkX,highTrunkHeight,highGround,1],
        [midSpecies,midTrunkX,midTrunkHeight,midGround,1]
      ];
      if(lowSpecies!=='bat'){
        const snagX=treeX-43;
        const snagHeight=53;
        const snagGround=groundHeightAt(snagX);
        drawBankPlant(art.trunk,snagX,snagGround,snagHeight,0);
        perches.push(['bat',snagX,snagHeight,snagGround,1]);
      }
      if(midSpecies!=='bat')perches.push(['bat',midTrunkX,midTrunkHeight,midGround,-1]);

      for(const [slot,[species,trunkX,trunkHeight,ground,side]] of perches.entries()){
        const sprite=art[species];
        if(!sprite)continue;
        const wide=roostWidths[species];
        const tall=spriteHeight(sprite,wide);
        const x=trunkX+side*trunkHeight*trunkAspect*(side>0?.27:.29);
        const branchY=ground-trunkHeight*(side>0?.855:.91);
        const y=species==='bat'?branchY+tall*.36:branchY-tall*.36;
        queueRoost(species,index+':'+slot,x,y,wide,species==='bat'?Math.sin(time*.9+index)*.025:0);
      }

      if(art.spider){
        const stride=time*.65+index*1.6;
        drawFlyingInsect(art.spider,{
          x:highTrunkX+Math.sin(stride*2)*3,
          y:highGround-highTrunkHeight*(.46+.21*Math.sin(stride)),
          wide:63+index%3*5,
          heading:1,
          tilt:(Math.cos(stride)>0?0:Math.PI)+Math.sin(time*12+index)*.07,
          flutter:1
        });
      }
    }

    function drawBankAnts({treeX,index},time) {
      if(!art.ant)return;
      for(let i=0;i<5;i++){
        const stride=time*.59+index*.95+i*Math.PI*.4;
        const x=treeX-105+74*Math.cos(stride);
        const y=groundHeightAt(x)+47+23*Math.sin(stride);
        const routeRise=groundHeightAt(x+3)-groundHeightAt(x-3);
        const dx=-74*Math.sin(stride);
        const dy=23*Math.cos(stride)+dx*routeRise/6;
        drawFlyingInsect(art.ant,{x,y,wide:35+index%3,heading:1,tilt:Math.atan2(dy,dx),flutter:1});
      }
    }

    const bankRunTime=850;
    const bankReturnTime=3650;
    const bankEscapeEnd=bankReturnTime+bankRunTime;

    function bankHabitat(index) {
      const species=(index+1)%2===0?'rat':'bunny';
      const side=index<0||index%2===0?1:-1;
      const burrowX=index*TIER_WIDTH+162+(Math.abs(index)%4)*12;
      return {index,species,side,burrowX,foodX:burrowX+side*(species==='rat'?110:95)};
    }

    function bankWildlifeGround(x) {
      const depth=Math.min(218,Math.max(40,height*.26));
      return groundHeightAt(x)+depth;
    }

    function drawBurrow(x) {
      const wide=Math.min(83,Math.max(49,height*.26));
      const tall=spriteHeight(art.burrow,wide),y=bankWildlifeGround(x);
      if(x+wide<camX||x-wide>camX+viewWidth()||y<camY||y-tall>camY+viewHeight())return;
      ctx.drawImage(art.burrow,x-wide/2,y-tall,wide,tall);
    }

    function drawBankAnimal(habitat,now,time) {
      const {index,species,side,foodX}=habitat;
      const feedArt=art[species+'Feed'],runArt=art[species+'Run'],tuckArt=art[species+'Tuck'];
      if(!feedArt||!runArt||!tuckArt||!(species==='rat'?art.ant:art.carrot))return;
      const escape=bankEscapes.get(index);
      const elapsed=escape?now-escape.start:0;
      if(escape&&(reducedMotion.matches||elapsed>=bankRunTime&&elapsed<bankReturnTime))return;

      let x=foodX,heading=-side,sprite=feedArt,scale=1,hop=0,opacity=1;
      const nibble=(time+Math.abs(index)*.64)%4.5;
      if(escape){
        const returning=elapsed>=bankReturnTime;
        const progress=(elapsed-(returning?bankReturnTime:0))/bankRunTime;
        const travel=progress*progress*(3-2*progress);
        const from=returning?escape.to:escape.from,to=returning?foodX:escape.to;
        x=from+(to-from)*travel;
        heading=to<from?1:-1;
        sprite=Math.floor(progress*(species==='bunny'?9:14))%2===0?runArt:tuckArt;
        hop=Math.abs(Math.sin(progress*Math.PI*(species==='bunny'?3:7)))*(species==='bunny'?14:3);
        const outside=Math.min(1,(returning?progress:1-progress)/.25);
        scale=.24+.76*outside;
        opacity=outside;
      }
      // Keep the foreground wildlife within the bank on compact screens.
      const maxTall=Math.max(34,height*.26/cameraScale);
      const nativeWide=species==='rat'?112:91;
      const wide=Math.min(nativeWide,maxTall/spriteHeight(feedArt,1))*scale;
      const tall=spriteHeight(sprite,wide);
      const ground=bankWildlifeGround(x);
      const denOffset=escape?(1-scale)*11:0;
      const y=ground-hop-denOffset;
      if(x+wide<camX||x-wide>camX+viewWidth()||y<camY||y-tall>camY+viewHeight())return;

      if(!escape){
        const eatingInsects=species==='rat';
        const food=eatingInsects?art.ant:art.carrot;
        if(nibble<(eatingInsects?3.08:3.8)){
          const foodScale=eatingInsects?1:Math.max(.68,1-nibble*.11);
          const screenWidth=eatingInsects?38:56;
          const maxWidth=wide*(eatingInsects?.55:.86);
          const foodWidth=Math.min(screenWidth/cameraScale,maxWidth)*foodScale;
          const foodHeight=spriteHeight(food,foodWidth);
          const approach=eatingInsects?Math.max(0,1-nibble/2.8)*22:0;
          const foodX=x+side*(wide*.38+foodWidth*.44+approach);
          ctx.save();
          ctx.translate(foodX,ground-2);
          ctx.scale(eatingInsects?-side:side,1);
          ctx.drawImage(food,-foodWidth/2,-foodHeight,foodWidth,foodHeight);
          ctx.restore();
        }
        visibleBankAnimals.push({index,species,x,y,wide,tall});
      }

      ctx.save();
      ctx.globalAlpha=opacity;
      ctx.translate(x,y);
      ctx.scale(heading,1);
      const bob=!escape&&nibble>2.65&&nibble<3.65?Math.sin(time*27)*1.2:0;
      ctx.drawImage(sprite,-wide/2,-tall+bob,wide,tall);
      ctx.restore();
    }

    function drawBankWildlife(now,time) {
      visibleBankAnimals.length=0;
      for(const [index,{start}] of bankEscapes){
        if(now-start>=bankEscapeEnd)bankEscapes.delete(index);
      }
      if(!art.burrow)return;
      const first=Math.max(-1,Math.floor((camX-160)/TIER_WIDTH));
      const last=Math.floor((camX+viewWidth()+160)/TIER_WIDTH);
      for(let index=first;index<=last;index++){
        const habitat=bankHabitat(index);
        drawBurrow(habitat.burrowX);
        drawBankAnimal(habitat,now,time);
      }
    }

    function drawBee({xStart,index},time) {
      const [offset,depth,shrubHeight]=hillsideGardens[index%hillsideGardens.length].shrub;
      const shrubX=xStart+offset;
      const phase=time*1.74+index*2.06;
      drawFlyingInsect(art.bee,{
        x:shrubX+Math.sin(phase)*43,
        y:groundHeightAt(shrubX)+depth-shrubHeight-9+Math.cos(phase*1.45)*15+Math.sin(phase*3.7)*5,
        wide:27+index%3*2,
        heading:Math.cos(phase)>=0?1:-1,
        tilt:Math.sin(phase*2)*.22,
        flutter:.88+.12*Math.cos(time*28+index)
      });
    }

    function drawDragonfly({xStart,index},time) {
      if(index%3===2)return;
      const phase=time*.8+index*1.69+.55;
      const x=xStart+TIER_WIDTH*.53+Math.sin(phase)*214;
      const nearBank=index%2===0;
      const y=groundHeightAt(x)+(nearBank?105:-123)+Math.sin(phase*1.66)*46;
      drawFlyingInsect(nearBank?art.dragonflyBlue:art.dragonflyAmber,{
        x,y,wide:nearBank?57:48,
        heading:Math.cos(phase)>=0?1:-1,
        tilt:Math.cos(phase*1.66)*.27,
        flutter:.87+.13*Math.sin(time*27+index)
      });
    }

    function drawFlowers({xStart,index},time) {
      const anchors=[44,112,276];
      for(let i=0;i<anchors.length;i++){
        const sprite=art[flowers[(index+i)%flowers.length]];
        if(!sprite||!available(sprite))continue;
        const phase=index*.83+i*1.96;
        const tall=38+(index*11+i*7)%17;
        const wide=tall*sprite.naturalWidth/sprite.naturalHeight;
        ctx.save();
        const x=xStart+anchors[i];
        ctx.translate(x,groundHeightAt(x));
        ctx.rotate(Math.sin(time*1.45+phase)*.105);
        ctx.drawImage(sprite,-wide*.5,-tall,wide,tall);
        ctx.restore();
      }
    }

    function drawButterflies({xStart,groundY,index},time) {
      for(let i=0;i<2;i++){
        const sprite=art[butterflies[(index+i)%2]];
        if(!sprite||!available(sprite))continue;
        const phase=time*(1.08+i*.18)+index*1.73+i*2.35;
        const x=xStart+(i===0?76:278)+Math.sin(phase)*29;
        const y=groundY-(i===0?126:190)+Math.cos(phase*1.28)*30+Math.sin(phase*2.5)*6;
        const flap=.47+.53*(.5+.5*Math.cos(time*19+index*2+i*1.3));
        const wide=38+i*5;
        const tall=wide*sprite.naturalHeight/sprite.naturalWidth;
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(Math.sin(phase+.5)*.36+(i===0?.36:-.46));
        ctx.scale(flap,1);
        ctx.drawImage(sprite,-wide/2,-tall/2,wide,tall);
        ctx.restore();
      }
    }

    function drawBirds(time) {
      if(!art.birdUp||!available(art.birdUp)||!available(art.birdLevel))return;
      const span=width+290;
      const speed=Math.max(62,width/14);
      const altitude=Math.min(123,height*.28);
      for(let i=0;i<3;i++){
        const distance=(span*.36+time*speed-i*72)%span;
        const x=distance-125;
        const y=altitude*(.69+i*.18)+Math.sin(time*1.7-i*.92)*7;
        const flap=Math.cos(time*15-i*1.32);
        const wingsUp=flap>.05;
        const sprite=wingsUp?art.birdUp:art.birdLevel;
        const wide=(64-i*6)*(wingsUp?.76:1);
        const tall=wide*sprite.naturalHeight/sprite.naturalWidth;
        ctx.save();
        ctx.globalAlpha=.98-i*.025;
        ctx.filter='brightness(1.46) saturate(1.15)';
        ctx.translate(x,y);
        ctx.rotate(Math.sin(time*1.7-i*.92)*.075);
        ctx.drawImage(sprite,-wide*(wingsUp?.73:.56),-tall*(wingsUp?.67:.38),wide,tall);
        ctx.restore();
      }
    }

    const bankLength=136;

    function groundHeightAt(x,tier=getTierAtX(x)) {
      const beforeTrunk=x<tier.treeX;
      const bankStartIndex=beforeTrunk?tier.index-1:tier.index;
      if(summitTier!==null&&bankStartIndex>=summitTier){
        // Shape the downhill bank between trunks so the roots stay on the terrain.
        const distance=x-tier.treeX+(beforeTrunk?TIER_WIDTH:0);
        const t=distance/TIER_WIDTH;
        return tierGroundY(bankStartIndex)+STEP_RISE*t*t*(3-2*t);
      }
      const t=Math.max(0,Math.min(1,(x-tier.xEnd+bankLength)/bankLength));
      const nextY=tierGroundY(tier.index+1);
      return tier.groundY+(nextY-tier.groundY)*t*t*(3-2*t);
    }

    let bankPattern;
    function terrainPattern() {
      if(!bankPattern&&art.greenBank&&available(art.greenBank)){
        const texture=art.greenBank;
        const tile=document.createElement('canvas');
        const tileWidth=texture.naturalWidth,tileHeight=texture.naturalHeight;
        tile.width=tileWidth*2;
        tile.height=tileHeight*2;
        const tileContext=tile.getContext('2d');
        for(let row=0;row<2;row++){
          for(let column=0;column<2;column++){
            tileContext.setTransform(column?-1:1,0,0,row?-1:1,column*tile.width,row*tile.height);
            tileContext.drawImage(texture,0,0);
          }
        }
        bankPattern=ctx.createPattern(tile,'repeat');
        bankPattern.setTransform(new DOMMatrix().scale(.66));
      }
      return bankPattern||'#435d27';
    }

    function drawBankGrass(left,right,bottom) {
      const shades=['#33541c','#628637','#799940'];
      for(let pass=0;pass<shades.length;pass++){
        ctx.fillStyle=shades[pass];
        ctx.beginPath();
        for(let i=Math.ceil(left/7);i*7<right;i++){
          const seed=(Math.abs(i*48271+2039*pass)%101)/101;
          const x=i*7+seed*6;
          const y=groundHeightAt(x)-1;
          if(y>bottom+13||y<camY-8)continue;
          const tall=1.7+seed*5.4;
          const lean=(seed-.5)*10;
          ctx.moveTo(x-2,y+2);
          ctx.quadraticCurveTo(x+lean*.3,y-tall*.74,x+lean,y-tall);
          ctx.quadraticCurveTo(x+1,y-tall*.38,x+3,y+2);
        }
        ctx.fill();
      }
    }

    function drawTerrain() {
      const left=camX-10,right=camX+viewWidth()+10,bottom=camY+viewHeight()+10;
      const profile=new Path2D();
      let y=groundHeightAt(left)-2;
      profile.moveTo(left,y);
      for(let x=Math.ceil(left/5)*5;x<right;x+=5){
        y=groundHeightAt(x)-2;
        profile.lineTo(x,y);
      }
      profile.lineTo(right,groundHeightAt(right)-2);
      profile.lineTo(right,bottom+Math.max(height,500));
      profile.lineTo(left,bottom+Math.max(height,500));
      profile.closePath();
      ctx.fillStyle=terrainPattern();
      ctx.fill(profile);
      const shade=ctx.createLinearGradient(0,camY,0,bottom);
      shade.addColorStop(0,'rgba(18,35,15,0)');
      shade.addColorStop(.6,'rgba(18,35,15,.045)');
      shade.addColorStop(1,'rgba(10,28,14,.27)');
      ctx.fillStyle=shade;
      ctx.fill(profile);
      drawBankGrass(left,right,bottom);
    }

    function plantSize(tree) {
      const tall=tree.treeHeight+62;
      const wide=tall*(art.tree.naturalWidth/art.tree.naturalHeight||.66);
      return {tall,wide};
    }


    const climbSpriteHeight=112;
    const climbSpriteWidth=climbSpriteHeight*331/500;
    const climbAnchor={x:.84,y:.78};
    const reachingFinger={x:.957,y:.035};
    const bananaGrip={x:.22,y:.902};
    const climbFingerOffset={
      x:(reachingFinger.x-climbAnchor.x)*climbSpriteWidth,
      y:(reachingFinger.y-climbAnchor.y)*climbSpriteHeight
    };

    function bananaBunch(tree) {
      const {wide,tall}=plantSize(tree);
      return {x:tree.treeX+3,y:tree.groundY-tall*.64,width:wide*.20,height:wide*.184};
    }

    function bananaGripPoint(tree) {
      const fruit=bananaBunch(tree);
      return {x:fruit.x+fruit.width*bananaGrip.x,y:fruit.y+fruit.height*bananaGrip.y};
    }

    function bananaPickupHeight(tree) {
      return bananaGripPoint(tree).y-climbFingerOffset.y;
    }

    function canopyHeight(tree) {
      return tree.groundY-plantSize(tree).tall*.70-16;
    }

    function renderedFingertip(tree,y=monkey.y) {
      return {x:bananaGripPoint(tree).x,y:y+climbFingerOffset.y};
    }

    function drawHeldBananas(tree) {
      const harvest=monkey.harvest;
      if(!harvest||harvest.stage==='eat'||!available(art.fruit))return;
      const fruit=bananaBunch(tree),finger=renderedFingertip(tree);
      const travel=(bananaPickupHeight(tree)-monkey.y)/(bananaPickupHeight(tree)-canopyHeight(tree));
      const scale=1-.24*Math.max(0,Math.min(1,travel));
      ctx.drawImage(art.fruit,finger.x-fruit.width*bananaGrip.x*scale,
        finger.y-fruit.height*bananaGrip.y*scale,fruit.width*scale,fruit.height*scale);
    }



    function drawBananaTree(tree) {
      const {treeX,groundY,bananasRemaining}=tree;
      const {tall,wide}=plantSize(tree);
      const top=groundY-tall;
      if(available(art.tree)){
        ctx.save();
        if(tree.index%2){ctx.translate(2*treeX,0);ctx.scale(-1,1);}
        ctx.drawImage(art.tree,treeX-wide/2,top,wide,tall+1);
        ctx.restore();
      }
      if(!bananasRemaining)return;
      const fruit=art.fruit,bunch=bananaBunch(tree),startY=bunch.y,bunchWidth=bunch.width;
      if(available(fruit)){
        if(bananasRemaining>5)ctx.drawImage(fruit,treeX-bunchWidth*.93,startY+4,bunchWidth*.92,bunchWidth*.84);
        ctx.drawImage(fruit,bunch.x,bunch.y,bunch.width,bunch.height);
      }
      const x=treeX+wide*.27,y=startY+12;
      ctx.beginPath();
      ctx.fillStyle='#ffec98';
      ctx.strokeStyle='#6e4c20';
      ctx.lineWidth=1.7;
      ctx.arc(x,y,11,0,Math.PI*2);
      ctx.fill();ctx.stroke();
      ctx.font='850 13px system-ui,sans-serif';
      ctx.textAlign='center';
      ctx.textBaseline='middle';
      ctx.fillStyle='#452c15';
      ctx.fillText(bananasRemaining,x,y+.6);
    }

    function monkeySprite() {
      const pose=monkey.state==='leap'?'jump':monkey.state==='eat'?'eat':monkey.climbingTreeIndex>=0?'climb':'walk';
      const image=art[pose];
      if(!available(image))return;
      const tall={walk:84,climb:climbSpriteHeight,jump:97,eat:102}[pose];
      const wide=tall*image.naturalWidth/image.naturalHeight;
      const walk=monkey.state==='walk';
      const bob=walk?Math.abs(Math.sin(monkey.animPhase))*2.1:0;
      const anchors={walk:[.52,.98],climb:[climbAnchor.x,climbAnchor.y],jump:[.50,.67],eat:[.65,.81]};
      const [ax,ay]=anchors[pose];
      const tree=tiers[monkey.climbingTreeIndex];
      const x=pose==='climb'?renderedFingertip(tree).x-climbFingerOffset.x:monkey.x;
      return {pose,image,tall,wide,walk,tree,x,y:monkey.y-bob,left:-wide*ax,top:-tall*ay,
        facing:pose==='climb'||pose==='eat'?1:monkey.facing};
    }

    function drawMonkey() {
      const sprite=monkeySprite();
      if(!sprite)return;
      const {pose,image,tall,wide,walk,tree,x,y,left,top,facing}=sprite;
      const grab=fieldPointer?.grab?fieldPointer:null;
      const dragX=grab?(grab.x-grab.startX)/cameraScale:0;
      const dragY=grab?(grab.y-grab.startY)/cameraScale:0;
      if(pose==='walk'&&!grab){
        ctx.fillStyle='rgba(20,26,14,.33)';
        ctx.beginPath();
        ctx.ellipse(monkey.x+4,monkey.y+1,wide*.31,4,0,0,Math.PI*2);ctx.fill();
      }
      ctx.save();
      ctx.translate(x+dragX,y+dragY);
      ctx.scale(facing,1);
      if(walk)ctx.rotate(Math.sin(monkey.animPhase)*.028);
      if(pose==='jump')ctx.rotate((monkey.leapProgress-.5)*.27);
      ctx.shadowColor='rgba(11,23,13,.55)';
      ctx.shadowBlur=4;
      ctx.shadowOffsetY=2;
      ctx.drawImage(image,left,top,wide,tall);
      ctx.restore();
      if(pose==='climb')drawHeldBananas(tree);
    }

    function draw() {
      ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0);
      drawBackground();
      const time=reducedMotion.matches?0:sceneryTime;
      drawBirds(time);
      ctx.save();
      ctx.scale(cameraScale,cameraScale);
      ctx.translate(-camX,-camY);
      const firstVisible=Math.max(0,Math.floor((camX-140)/TIER_WIDTH));
      const lastVisible=Math.floor((camX+viewWidth()+140)/TIER_WIDTH);
      ensureTiersAhead(lastVisible);
      const visible=tiers.slice(firstVisible,lastVisible+1);
      const now=performance.now();
      for(const [id,{start}] of canopyFlights){
        if(now-start>=birdFlightEnd)canopyFlights.delete(id);
      }
      visibleRoosts.length=0;
      for(const tier of visible)drawCanopyWildlife(tier,time);
      drawTerrain();
      for(const tier of visible){
        drawBankGarden(tier,time);
        drawBankAnts(tier,time);
      }
      for(const tier of visible)drawFlowers(tier,time);
      drawBankWildlife(now,time);
      for(const tier of visible)drawBananaTree(tier);
      for(const tier of visible){
        drawButterflies(tier,time);
        drawBee(tier,time);
        drawDragonfly(tier,time);
      }
      for(const roost of visibleRoosts)drawFlyingInsect(art[roost.species],roost);
      drawCanopyFlights(now);
      drawMonkey();


    // Score Pop-ups
    popups.forEach((p) => {
    ctx.save();
    ctx.globalAlpha = Math.min(1, p.life);
    ctx.font = '900 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#2d3436';
    ctx.lineWidth = 4;
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
    ctx.restore();
    });
    // Confetti
    confetti.forEach((c) => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, c.life);
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.size / 2, -c.size / 2, c.size, c.size * 0.6);
    ctx.restore();
    });
    ctx.restore();
    // Touch Ripples
    touchRipples.forEach((r) => {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 255, 255, ${r.alpha})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    });
    }
    new ResizeObserver(resizeCanvas).observe(canvas);
    const retry=room.querySelector('[data-monkey-retry]');
    retry.addEventListener('click',()=>void loadArt());

    let frame=0,lastTime=0;
    function loop(now) {
      const dt=Math.min(.05,(now-lastTime)/1000);
      lastTime=now;
      if(active&&!demoMenu.open&&!isBlocked()&&!document.hidden&&room.dataset.monkeyArt==='ready'){
        if(phase==='canopy'){
          update(dt);
          tickScenery(dt);
          syncControls();
          draw();
          if(treesCrossed>=goal&&!demoSession)showLevelComplete();
        }else if(phase==='forest'){
          forest.update(dt);
        }
      }
      frame=requestAnimationFrame(loop);
    }

    function start(nextAge) {
      finishDemo();
      age=Object.hasOwn(profiles,nextAge)?Number(nextAge):2;
      active=true;
      room.hidden=false;
      demoButton.disabled=room.dataset.monkeyArt!=='ready';
      if(room.dataset.monkeyArt!=='ready')void loadArt();
      loadBackdrops();
      resizeCanvas();
      lastGuide='';
      resetRound();
      if(!frame){
        lastTime=performance.now();
        frame=requestAnimationFrame(loop);
      }
    }

    function leave() {
      if(!active)return;
      active=false;
      finishDemo();
      clearInputs();
      stopTones();
      cancelAnimationFrame(frame);
      frame=0;
      forest.leave();
      room.hidden=true;
    }

    function pause() {
      if(!active)return;
      finishDemo();
      clearInputs();
      stopTones();
    }

    return {start,leave,pause,stopDemo:finishDemo,playDemo:chooseDemo};
  }
};
