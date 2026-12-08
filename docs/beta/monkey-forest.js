'use strict';

const birdFlightDuration=2700;

function makeBirdFlight(width,height,x,y,wingspan) {
  const direction=x<width/2?1:-1;
  const clearance=direction===1?width-x:x;
  const sweep=Math.max(0,Math.min(width*.72,clearance-wingspan*.62));
  const dip=Math.max(0,Math.min(height*.29,height-y-wingspan*.58));
  const sky=-y-wingspan;
  const loopStart=.27;
  const loopEnd=.75;

  function position(progress) {
    if(progress<loopStart){
      const t=progress/loopStart;
      // Sink into the bottom of the loop with outward momentum.
      return {x:sweep*.32*t*t,y:dip*t*t*(3-2*t)};
    }
    if(progress<loopEnd){
      const angle=(progress-loopStart)/(loopEnd-loopStart)*Math.PI*2;
      return {x:sweep*(.32+.20*Math.sin(angle)),y:dip*(.45+.55*Math.cos(angle))};
    }
    const t=(progress-loopEnd)/(1-loopEnd);
    // Leave the loop upward and travel past the top edge.
    return {x:sweep*(.32+.43*t*(2-t)),y:dip+(sky-dip)*t*t};
  }

  return progress=>{
    const point=position(progress);
    const before=position(Math.max(0,progress-.005));
    const after=position(Math.min(1,progress+.005));
    const dx=after.x-before.x,dy=after.y-before.y;
    const bank=Math.max(-.68,Math.min(.68,Math.atan2(dy,Math.abs(dx))));
    const heading=dx>=0?direction:-direction;
    return {x:point.x*direction,y:point.y,heading,bank,scale:1-.24*progress};
  };
}

window.SaNaMonkeyForest = {
  birdFlightDuration,
  makeBirdFlight,
  mount({root,demoButton,hint,speak,stopSpeaking,demoState,feedback,isBlocked,inputLocked,returnToCanopy}) {
    const art='./game-book-art/v379/jump-and-move/';
    const existing='./game-book-art/v375/jump-and-move/';
    const wildlife='./game-book-art/v380/jump-and-move/';
    const mealPoseSource='./monkey-food-eat-v386.webp';
    const mealPoseImage=new Image();
    const visitors=['deer-drinking','zebra-drinking','horse-drinking'];
    const shoreAnimals={rabbit:'./count-art/rabbit.webp',squirrel:'./monkey-pool-squirrel-v388.webp'};
    const shoreSpecies=Object.keys(shoreAnimals);
    const poolActions=['drink','rest','butterfly'];
    const poolDestinations={drink:[27,73],rest:[53,78],butterfly:[75,81]};
    const animalArt=['monkey-drinking','monkey-sleeping','monkey-reaching','mallard','ducklings','stream-fish',...visitors];
    const landscape=root.querySelector('[data-forest-landscape]');
    const birds=[...root.querySelectorAll('[data-forest-bird]')];
    const birdTimers=new Map();
    const pool=root.querySelector('[data-forest-pool]');
    const poolVisuals=root.querySelector('[data-forest-pool-visuals]');
    const trail=root.querySelector('[data-forest-trail]');
    const actor=root.querySelector('[data-forest-actor]');
    const rock=root.querySelector('[data-forest-rock]');
    const butterflyButton=pool.querySelector('[data-forest-action="butterfly"]');
    const shoreImages=[...pool.querySelectorAll('[data-forest-shore-animal]')];
    const heldButterfly=actor.querySelector('[data-forest-held-butterfly]');
    const flight=root.querySelector('[data-forest-flight]');
    const visitorImages=[...pool.querySelectorAll('[data-forest-visitor]')];
    const monkeyImage=actor.querySelector('[data-forest-monkey]');
    const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
    const completedPoolActions=new Set();
    const holdActions='[data-food],[data-forest-action="rest"]';
    let poolTask=null,catchMotion=null,caughtTarget=null,heldControl=null,heldClick=null,queuedFood=null;
    let autoAdvance=false,nextActionIn=0;
    const trailHeading=trail.querySelector('h2');
    const foodCount=trail.querySelector('[data-forest-food-count]');
    const heldFood=root.querySelector('[data-forest-held-food]');
    const foodButtons=[...trail.querySelectorAll('[data-food]')];
    const foods=['figs','berries','nuts','seeds'];
    const prefetched=[];
    const slots=[[30,88],[47,82],[65,90],[84,83]];
    const targetsByAge={2:2,3:3,4:3,5:4};
    const foodNames={figs:'the fig',berries:'the berries',nuts:'the nuts',seeds:'the seeds'};
    const collected=new Set();
    const trailPrompt='SaNa is going to eat the food. Tap or hold a food to choose which one comes next.';
    let stage=null,age=2,cycle=1,foodOrder=[];
    let meal=null,demo=null,finishTime=0,pose='walk',actorX=11,actorY=86,facing=1;
    let instruction='';

    function say(text) {
      instruction=text;
      hint(text);
    }

    function placeActor(x,y) {
      actorX=x;
      actorY=y;
      actor.style.setProperty('--actor-x',x+'%');
      actor.style.setProperty('--actor-y',y/100);
    }

    function setActor(nextPose,x,y,direction=1) {
      pose=nextPose;
      facing=direction;
      actor.dataset.facing=facing<0?'left':'right';
      root.dataset.pose=pose;
      placeActor(x,y);
      const poseImage={drink:'monkey-drinking',rest:'monkey-sleeping',catch:'monkey-reaching','food-reach':'monkey-reaching'}[pose];
      if(poseImage)monkeyImage.src=wildlife+poseImage+'.webp';
      else if(pose==='food-eat'&&mealPoseImage.naturalWidth)monkeyImage.src=mealPoseSource;
      else monkeyImage.src=pose==='walk'?existing+'monkey-walk.webp':art+'monkey-rest.webp';
    }

    function showHeldButterfly(held) {
      root.toggleAttribute('data-butterfly-landed',held);
    }

    function clearFlight() {
      catchMotion=null;
      flight.hidden=true;
      root.removeAttribute('data-butterfly-in-flight');
    }

    function clearCatch() {
      clearFlight();
      caughtTarget?.removeAttribute('data-catching');
      caughtTarget=null;
      showHeldButterfly(false);
    }

    function clearPoolAction() {
      poolTask=null;
      root.removeAttribute('data-pool-step');
      root.removeAttribute('data-pool-action');
      clearCatch();
    }

    function positionSleep() {
      if(stage!=='pool'||pose!=='rest')return;
      const scene=poolVisuals.getBoundingClientRect(),stone=rock.getBoundingClientRect();
      if(!scene.height||!stone.height)return;
      actorY=(stone.top-scene.top+stone.height*.24)/scene.height*100;
      actor.style.setProperty('--actor-y',actorY/100);
    }

    new ResizeObserver(positionSleep).observe(root);
    rock.addEventListener('load',positionSleep);

    function flightPoint(element,x=.5,y=.5) {
      const scene=root.getBoundingClientRect(),point=element.getBoundingClientRect();
      return {
        x:(point.left+point.width*x-scene.left)*root.clientWidth/scene.width,
        y:(point.top+point.height*y-scene.top)*root.clientHeight/scene.height
      };
    }

    function butterflyFlight(release) {
      catchMotion={time:0,release};
      root.setAttribute('data-butterfly-in-flight','');
      flight.hidden=reducedMotion.matches;
      showHeldButterfly(false);
    }

    function updateButterfly(dt) {
      const moving=catchMotion;
      moving.time+=dt;
      const t=Math.min(1,moving.time/(reducedMotion.matches ? .14 : .48));
      if(!flight.hidden){
        const target=caughtTarget.querySelector('img');
        const leaving=flightPoint(moving.release?heldButterfly:target);
        const arriving=flightPoint(moving.release?target:heldButterfly);
        const amount=t*t*(3-2*t);
        const x=leaving.x+(arriving.x-leaving.x)*amount;
        const y=leaving.y+(arriving.y-leaving.y)*amount-Math.sin(t*Math.PI)*48;
        flight.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%) rotate('+Math.sin(t*11)*17+'deg)';
      }
      if(t<1)return;
      clearFlight();
      if(moving.release){
        say('SaNa lets the butterfly fly away.');
        completePoolAction();
      }else{
        showHeldButterfly(true);
        say('The butterfly lands on SaNa’s hand.');
        feedback('butterfly');
        setPoolStep('release');
      }
    }

    function setPoolStep(step) {
      poolTask.step=step;
      poolTask.elapsed=0;
      root.dataset.poolStep=step;
    }

    function beginPoolAction(action,target=butterflyButton) {
      if(!poolActions.includes(action)||poolTask?.action===action)return;
      clearPoolAction();
      let [x,y]=poolDestinations[action];
      if(action==='butterfly'&&target!==butterflyButton){
        const point=flightPoint(target);
        x=Math.max(13,Math.min(87,point.x/root.clientWidth*100));
        y=Math.max(66,Math.min(87,point.y/root.clientHeight*100+26));
      }
      poolTask={action,target,x,y,fromX:actorX,fromY:actorY};
      root.dataset.poolAction=action;
      setActor('walk',actorX,actorY,x<actorX?-1:1);
      setPoolStep('walk');
      const destination={drink:'the shore',rest:'the mossy rock',butterfly:'the butterfly'};
      say('SaNa walks toward '+destination[action]+'.');
    }

    function completePoolAction() {
      if(!demo)completedPoolActions.add(poolTask.action);
      clearPoolAction();
      nextActionIn=.75;
    }

    function updatePool(dt) {
      if(!poolTask){
        if(!autoAdvance||demo||(heldControl&&!heldControl.fired))return;
        nextActionIn-=dt;
        if(nextActionIn>0)return;
        const action=poolActions.find(action=>!completedPoolActions.has(action));
        if(action)beginPoolAction(action);
        else startTrail({focus:pool.contains(document.activeElement)});
        return;
      }
      if(catchMotion){updateButterfly(dt);return;}
      const task=poolTask;
      task.elapsed+=dt;
      if(task.step==='walk'){
        const t=reducedMotion.matches?1:Math.min(1,task.elapsed/.83);
        const eased=t*t*(3-2*t);
        placeActor(task.fromX+(task.x-task.fromX)*eased,task.fromY+(task.y-task.fromY)*eased);
        if(t<1)return;
        if(task.action==='drink'){
          setActor('drink',task.x,task.y);
          say('SaNa bends down to sip from the pool.');
          feedback('drink');
          setPoolStep('drink');
        }else if(task.action==='rest'){
          setActor('rest',task.x,task.y);
          positionSleep();
          say('SaNa curls up on the rock for a short nap.');
          feedback('rest');
          setPoolStep('rest');
        }else{
          caughtTarget=task.target;
          const butterflyImage=caughtTarget.querySelector('img');
          flight.src=butterflyImage.src;
          heldButterfly.src=butterflyImage.src;
          caughtTarget.setAttribute('data-catching','');
          setActor('catch',task.x,task.y);
          say('SaNa raises a hand to catch the butterfly.');
          setPoolStep('catch');
          butterflyFlight(false);
        }
      }else if(task.step==='release'){
        if(task.elapsed>=.18)butterflyFlight(true);
      }else if(task.elapsed>=(task.step==='drink'?2.2:2.55)){
        completePoolAction();
      }
    }

    function foodSlot(index) {
      const spaced=[0,2,3,1];
      return slots[(spaced[index]+cycle-1)%slots.length];
    }

    function renderFood() {
      const finished=collected.size===foodOrder.length;
      foodCount.textContent=collected.size+' / '+foodOrder.length+' eaten';
      trailHeading.textContent=finished?'Food Trail complete!':'Food Trail';
      for(const [index,button] of foodButtons.entries()){
        const [x,y]=foodSlot(index);
        const food=foodOrder[index];
        button.hidden=!food||collected.has(food);
        if(button.hidden)continue;
        button.dataset.food=food;
        button.style.setProperty('--spot-x',x+'%');
        button.style.setProperty('--spot-y',y+'%');
        button.querySelector('[data-food-image]').src=art+food+'.webp';
        button.querySelector('span').textContent=food[0].toUpperCase()+food.slice(1);
        button.setAttribute('aria-label','Pick and eat '+food);
      }
    }

    function clearMeal() {
      meal=null;
      heldFood.hidden=true;
      root.removeAttribute('data-food-step');
    }

    function setMealStep(step) {
      meal.step=step;
      meal.elapsed=0;
      root.dataset.foodStep=step;
    }

    function actorPoint(x,y) {
      return flightPoint(monkeyImage,facing<0?1-x:x,y);
    }

    function positionFood({x,y},scale,opacity=1) {
      heldFood.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%) scale('+scale+')';
      heldFood.style.opacity=String(opacity);
    }

    function moveFood(from,to,t,arc=0) {
      return {
        x:from.x+(to.x-from.x)*t,
        y:from.y+(to.y-from.y)*t-Math.sin(t*Math.PI)*arc
      };
    }

    function foodPoint(image) {
      const {clientWidth:width,clientHeight:height,naturalWidth,naturalHeight}=image;
      if(!height||!naturalWidth)return flightPoint(image);
      const drawnHeight=Math.min(height,width*naturalHeight/naturalWidth);
      return flightPoint(image,.5,1-drawnHeight/(2*height));
    }

    function pickFood(button,{preview=false}={}) {
      const {food}=button.dataset;
      if(meal||button.hidden||!foodOrder.includes(food)||collected.has(food))return;
      const foodImage=button.querySelector('[data-food-image]');
      const point=foodPoint(foodImage);
      const direction=point.x/root.clientWidth*100>=actorX?1:-1;
      const reach=monkeyImage.offsetHeight;
      const x=Math.max(7,Math.min(93,(point.x-direction*reach*.44)/root.clientWidth*100));
      const y=Math.min(96,(point.y+reach*.9)/root.clientHeight*100);
      meal={button,food,foodImage,preview,x,y,fromX:actorX,fromY:actorY};
      setActor('walk',actorX,actorY,direction);
      setMealStep('walk');
      say('SaNa walks over to '+foodNames[food]+'.');
    }

    function updateMeal(dt) {
      if(!meal)return;
      const {step,food,button,foodImage,preview,x,y,fromX,fromY}=meal;
      const duration={walk:.60,pickup:.26,hold:.66,bite:.35,chew:.72}[step];
      meal.elapsed+=dt;
      const reduce=reducedMotion.matches;
      const t=Math.min(1,meal.elapsed/(reduce?Math.min(duration,.23):duration));
      const eased=t*t*(3-2*t);
      if(step==='walk'){
        const amount=reduce?1:eased;
        placeActor(fromX+(x-fromX)*amount,fromY+(y-fromY)*amount);
        if(t<1)return;
        meal.from=foodPoint(foodImage);
        setActor('food-reach',x,y,facing);
        heldFood.src=foodImage.src;
        positionFood(meal.from,1.38);
        heldFood.hidden=false;
        button.hidden=true;
        setMealStep('pickup');
        say('SaNa picks up '+foodNames[food]+'.');
      }else if(step==='pickup'){
        const hand=actorPoint(.94,.07);
        positionFood(moveFood(meal.from,hand,reduce?1:eased),1.38-.38*t);
        if(t===1)setMealStep('hold');
      }else if(step==='hold'){
        positionFood(actorPoint(.94,.07),1);
        if(t<1)return;
        meal.from=actorPoint(.94,.07);
        setActor('food-eat',x,y,facing);
        setMealStep('bite');
        say('SaNa brings '+foodNames[food]+' to the mouth.');
      }else if(step==='bite'){
        const usingMealPose=monkeyImage.getAttribute('src')===mealPoseSource;
        const grip=actorPoint(usingMealPose ? .82 : .85,usingMealPose ? .40 : .31);
        const mouth=actorPoint(usingMealPose ? .79 : .89,usingMealPose ? .29 : .23);
        const route=reduce||t>.47?moveFood(grip,mouth,reduce?1:(t-.47)/.53):
          moveFood(meal.from,grip,t/.47,9);
        positionFood(route,1-t*.35);
        if(t<1)return;
        setMealStep('chew');
        say('SaNa eats '+foodNames[food]+'.');
        feedback('food');
      }else{
        if(t<1){
          const usingMealPose=monkeyImage.getAttribute('src')===mealPoseSource;
          const mouth=actorPoint(usingMealPose ? .79 : .89,usingMealPose ? .29 : .23);
          positionFood(mouth,.65*(1-t*.8),1-t);
          return;
        }
        clearMeal();
        setActor('sit',x,y,facing);
        if(preview){
          renderFood();
          return;
        }
        collected.add(food);
        renderFood();
        if(collected.size===foodOrder.length){
          say('Food Trail complete! SaNa is going back to the banana trees.');
          finishTime=1.05;
          trailHeading.tabIndex=-1;
          trailHeading.focus({preventScroll:true});
        }else{
          say('SaNa ate '+foodNames[food]+'!');
          nextActionIn=.58;
          if(document.activeElement===document.body||trail.contains(document.activeElement))focusFirst();
        }
      }
    }

    function visibleFood() {
      return foodButtons.filter(button=>!button.hidden).sort((left,right)=>
        parseFloat(left.style.getPropertyValue('--spot-x'))-parseFloat(right.style.getPropertyValue('--spot-x')));
    }

    function visibleActions() {
      const section=stage==='pool'?pool:trail;
      const actions=[...section.querySelectorAll('button[data-forest-action]:not([hidden]):not([disabled])')];
      const first=stage==='trail'?visibleFood():actions.filter(button=>button.matches('.forest-pool-object'));
      return [...first,...actions.filter(button=>!first.includes(button)),...birds.filter(button=>!button.hasAttribute('data-airborne'))];
    }

    function focusFirst() {
      visibleActions()[0]?.focus({preventScroll:true});
    }

    function startTrail({focus=true}={}) {
      resetBirds();
      clearPoolAction();
      heldControl=null;
      heldClick=null;
      stage='trail';
      root.dataset.room='trail';
      pool.hidden=true;
      trail.hidden=false;
      landscape.src=art+'food-trail.webp';
      const offset=(cycle-1)%foods.length;
      foodOrder=Array.from({length:targetsByAge[age]},(_,index)=>foods[(offset+index)%foods.length]);
      collected.clear();
      clearMeal();
      queuedFood=null;
      finishTime=0;
      nextActionIn=1.15;
      setActor('walk',10,88);
      renderFood();
      say(trailPrompt);
      if(focus)focusFirst();
    }

    function chooseFood(button) {
      if(button.hidden||meal?.button===button||collected.has(button.dataset.food))return;
      if(meal){
        queuedFood=button;
        say('SaNa will eat '+foodNames[button.dataset.food]+' next.');
      }else{
        queuedFood=null;
        pickFood(button);
      }
    }

    function updateTrail(dt) {
      if(meal){updateMeal(dt);return;}
      if(demo||!autoAdvance)return;
      if(finishTime>0){
        finishTime-=dt;
        if(finishTime<=0)returnToCanopy({fromFood:true});
        return;
      }
      if(heldControl&&!heldControl.fired)return;
      nextActionIn-=dt;
      if(nextActionIn>0)return;
      const next=queuedFood&&!queuedFood.hidden?queuedFood:visibleFood()[0];
      queuedFood=null;
      if(next)pickFood(next);
    }

    function preload() {
      if(prefetched.length)return;
      mealPoseImage.src=mealPoseSource;
      const urls=[
        ...['forest-pool','food-trail','mossy-rock','monkey-rest',...foods].map(name=>art+name+'.webp'),
        ...animalArt.map(name=>wildlife+name+'.webp'),
        ...Object.values(shoreAnimals),
        ...birds.map(button=>button.dataset.flightArt)
      ];
      for(const url of urls){
        const image=new Image();
        image.decoding='async';
        image.src=url;
        prefetched.push(image);
      }
    }

    function start(nextAge,nextCycle,{focus=true,autoplay=true,layout=1}={}) {
      stopDemo();
      resetBirds();
      stage='pool';
      autoAdvance=autoplay;
      clearMeal();
      clearPoolAction();
      heldControl=null;
      completedPoolActions.clear();
      preload();
      age=Number(nextAge)||2;
      cycle=nextCycle;
      finishTime=0;
      nextActionIn=1.1;
      root.hidden=false;
      root.dataset.room='pool';
      root.dataset.age=String(age);
      root.classList.toggle('forest-alternate',cycle%2===0);
      pool.dataset.layout=String(layout);
      pool.hidden=false;
      trail.hidden=true;
      landscape.src=art+'forest-pool.webp';
      rock.src=art+'mossy-rock.webp';
      for(const [index,image] of visitorImages.entries()){
        const visitor=visitors[(layout-1+index)%visitors.length];
        image.dataset.species=visitor;
        image.src=wildlife+visitor+'.webp';
      }
      for(const [index,image] of shoreImages.entries()){
        const animal=shoreSpecies[(layout-1+index)%shoreSpecies.length];
        image.src=shoreAnimals[animal];
        image.dataset.species=animal;
      }
      setActor('stand',11,85);
      say('SaNa can find the shore, rock, and butterflies. Touch a spot to guide SaNa.');
      if(focus)pool.querySelector('h2').focus({preventScroll:true});
    }

    function restoreBird(button) {
      clearTimeout(birdTimers.get(button));
      birdTimers.delete(button);
      button.querySelector('.forest-takeoff')?.remove();
      button.removeAttribute('data-airborne');
      button.removeAttribute('aria-disabled');
    }

    function resetBirds() {
      for(const button of birdTimers.keys())restoreBird(button);
    }

    function startBirdFlight(button) {
      if(birdTimers.has(button))return;
      button.setAttribute('data-airborne','');
      button.setAttribute('aria-disabled','true');
      if(!reducedMotion.matches){
        const flight=document.createElement('span');
        flight.className='forest-takeoff';
        flight.setAttribute('aria-hidden','true');
        const sprite=new Image();
        sprite.alt='';
        sprite.src=button.dataset.flightArt;
        flight.append(sprite);
        button.append(flight);
        const {x,y}=flightPoint(flight);
        const path=makeBirdFlight(root.clientWidth,root.clientHeight,x,y,flight.offsetWidth);
        const frames=Array.from({length:65},(_,index)=>{
          const pose=path(index/64);
          return {transform:'translate('+pose.x+'px,'+pose.y+'px) rotate('+
            pose.bank*pose.heading+'rad) scale('+pose.heading*pose.scale+','+pose.scale+')'};
        });
        flight.animate(frames,{duration:birdFlightDuration,fill:'forwards'});
        sprite.animate([{scale:'1 1'},{scale:'1 .56'}],{duration:135,direction:'alternate',iterations:20});
      }
      birdTimers.set(button,setTimeout(()=>restoreBird(button),5500));
    }

    function interactive() {
      return stage&&!demo&&!isBlocked()&&!inputLocked();
    }

    function update(dt) {
      if(heldControl&&interactive()){
        heldControl.elapsed+=dt;
        if(heldControl.elapsed>=.28&&!heldControl.fired){
          const {button}=heldControl;
          heldControl.fired=true;
          if(!button.hidden){
            if(stage==='trail')chooseFood(button);
            else beginPoolAction('rest');
          }
        }
      }
      if(stage==='pool')updatePool(dt);
      else if(stage==='trail')updateTrail(dt);
    }

    root.addEventListener('pointerdown',event=>{
      heldClick=null;
      const button=event.target.closest(holdActions);
      if(interactive()&&button&&event.isPrimary&&event.button===0){
        heldControl={button,pointer:event.pointerId,x:event.clientX,y:event.clientY,elapsed:0,fired:false};
      }
    });
    window.addEventListener('pointermove',event=>{
      if(heldControl?.pointer===event.pointerId&&Math.hypot(event.clientX-heldControl.x,event.clientY-heldControl.y)>14)heldControl=null;
    });
    for(const type of ['pointerup','pointercancel']){
      window.addEventListener(type,event=>{
        if(heldControl?.pointer!==event.pointerId)return;
        if(type==='pointerup'&&heldControl.fired)heldClick=heldControl.button;
        heldControl=null;
      });
    }
    window.addEventListener('blur',()=>{heldControl=null;heldClick=null;});

    root.addEventListener('click',event=>{
      const target=event.target.closest('button[data-forest-action],[data-forest-flier],[data-forest-bird]');
      if(!interactive()||!target||target.hidden)return;
      if(target.hasAttribute('data-forest-bird')){
        startBirdFlight(target);
        return;
      }
      if(heldClick===target&&(event.detail>0||event.pointerType)){
        heldClick=null;
        return;
      }
      if(target.hasAttribute('data-forest-flier')){
        if(stage==='pool')beginPoolAction('butterfly',target);
        return;
      }
      const action=target.dataset.forestAction;
      if(action==='trail')startTrail();
      else if(action==='skip')returnToCanopy();
      else if(action==='food')chooseFood(target);
      else beginPoolAction(action);
    });

    window.addEventListener('keydown',event=>{
      if(!stage||root.hidden||demo||isBlocked()||inputLocked()||event.defaultPrevented||event.ctrlKey||event.altKey||event.metaKey)return;
      const key=event.code.startsWith('Numpad')?event.code:event.key;
      if(key==='Escape')return;
      const actions=visibleActions();
      const index=actions.indexOf(document.activeElement);
      if(['ArrowLeft','ArrowRight','ArrowDown','Numpad4','Numpad6','Numpad2'].includes(key)){
        event.preventDefault();
        const direction=['ArrowLeft','Numpad4'].includes(key)?-1:1;
        actions[(index<0?0:(index+direction+actions.length)%actions.length)]?.focus({preventScroll:true});
      }else if(key==='ArrowUp'||key==='Numpad8'){
        event.preventDefault();
        if(!event.repeat)actions[Math.max(0,index)]?.click();
      }
    });

    function stopDemo() {
      if(!demo)return;
      const session=demo;
      demo=null;
      session.motion.stop();
      session.highlighted?.removeAttribute('data-forest-demo');
      clearPoolAction();
      clearMeal();
      nextActionIn=session.delay;
      queuedFood=session.queued;
      setActor(session.pose,session.x,session.y,session.facing);
      if(stage==='trail')renderFood();
      demoState(false);
      stopSpeaking();
      say(session.instruction);
      if(session.poolAction)beginPoolAction(session.poolAction.action,session.poolAction.target);
      if(session.foodButton)pickFood(session.foodButton);
    }

    async function showDemo() {
      if(demo){stopDemo();return;}
      if(!stage||isBlocked()||finishTime>0)return;
      const motion=window.SaNaDemoMotion.start('monkey-forest');
      const session={motion,pose,x:actorX,y:actorY,facing,instruction,highlighted:null,
        delay:nextActionIn,queued:queuedFood,poolAction:poolTask,foodButton:meal?.button};
      demo=session;
      heldControl=null;
      clearPoolAction();
      clearMeal();
      if(stage==='trail')renderFood();
      demoState(true);
      let origin=window.SaNaDemoMotion.center(demoButton);
      motion.point(origin);
      const steps=stage==='pool'?[
        ['drink','Tap the shore to watch SaNa walk over and drink.'],
        ['rest','Hold a finger on the rock to watch SaNa take a nap.'],
        ['butterfly','Tap a butterfly. SaNa catches it, then lets it fly.'],
        ['trail','SaNa goes to the Food Trail automatically.']
      ]:[['food','Hold a finger on a food to choose it next.']];
      try{
        for(const [action,text] of steps){
          const button=action==='food'?visibleFood()[0]:pool.querySelector('[data-forest-action="'+action+'"]');
          if(!button)continue;
          hint(text);
          speak(text);
          const target=window.SaNaDemoMotion.center(button);
          const moved=await motion.animate(480,t=>motion.point({x:origin.x+(target.x-origin.x)*t,y:origin.y+(target.y-origin.y)*t}));
          if(!moved)return;
          origin=target;
          session.highlighted=button;
          button.setAttribute('data-forest-demo','');
          motion.press(target);
          if(action==='food')pickFood(button,{preview:true});
          else if(action!=='trail')beginPoolAction(action);
          while(poolTask||meal){if(!await motion.pause(55))return;}
          if(!await motion.pause(490))return;
          button.removeAttribute('data-forest-demo');
          session.highlighted=null;
        }
      }finally{
        if(demo===session)stopDemo();
      }
    }

    function leave() {
      stopDemo();
      resetBirds();
      clearPoolAction();
      clearMeal();
      heldControl=null;
      heldClick=null;
      queuedFood=null;
      root.hidden=true;
      stage=null;
      autoAdvance=false;
      finishTime=0;
    }

    function demoPoolAction(action) {
      if(stage==='pool')beginPoolAction(action);
    }

    function demoOpenTrail() {
      if(stage==='pool')startTrail({focus:false});
    }

    function demoPickFood(button) {
      if(stage==='trail')pickFood(button,{preview:true});
    }

    function demoActionRunning() {
      return Boolean(poolTask||meal);
    }

    return {start,update,leave,showDemo,stopDemo,preload,demoPoolAction,demoOpenTrail,demoPickFood,demoActionRunning};
  }
};
