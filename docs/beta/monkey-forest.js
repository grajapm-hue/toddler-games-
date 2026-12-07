'use strict';

window.SaNaMonkeyForest = {
  mount({root,demoButton,hint,speak,stopSpeaking,demoState,feedback,isBlocked,inputLocked,returnToCanopy}) {
    const art='./game-book-art/v379/jump-and-move/';
    const existing='./game-book-art/v375/jump-and-move/';
    const wildlife='./game-book-art/v380/jump-and-move/';
    const mealPoseSource='./monkey-food-eat-v386.webp';
    const mealPoseImage=new Image();
    const visitors=['deer-drinking','zebra-drinking','horse-drinking'];
    const animalArt=['monkey-drinking','monkey-sleeping','monkey-reaching','mallard','ducklings','stream-fish',...visitors];
    const landscape=root.querySelector('[data-forest-landscape]');
    const pool=root.querySelector('[data-forest-pool]');
    const poolVisuals=root.querySelector('[data-forest-pool-visuals]');
    const trail=root.querySelector('[data-forest-trail]');
    const actor=root.querySelector('[data-forest-actor]');
    const rock=root.querySelector('[data-forest-rock]');
    const butterflyButton=root.querySelector('[data-forest-butterfly]');
    const butterflyTarget=pool.querySelector('.forest-pool-butterfly img');
    const heldButterfly=actor.querySelector('[data-forest-held-butterfly]');
    const flight=root.querySelector('[data-forest-flight]');
    const visitorImages=[...pool.querySelectorAll('[data-forest-visitor]')];
    const monkeyImage=actor.querySelector('[data-forest-monkey]');
    const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
    let catchMotion=null;
    const trailHeading=trail.querySelector('h2');
    const foodCount=trail.querySelector('[data-forest-food-count]');
    const heldFood=root.querySelector('[data-forest-held-food]');
    const foodButtons=[...trail.querySelectorAll('[data-food]')];
    const foods=['figs','berries','nuts','seeds'];
    const prefetched=[];
    const slots=[[16,73],[38,61],[62,74],[84,63]];
    const targetsByAge={2:2,3:3,4:3,5:4};
    const foodNames={figs:'the fig',berries:'the berries',nuts:'the nuts',seeds:'the seeds'};
    const collected=new Set();
    const trailPrompt='Tap or click a food for SaNa. You can also choose with the arrows and press Up.';
    let stage=null,age=2,cycle=1,foodOrder=[];
    let meal=null,demo=null,finishTime=0,landed=false,pose='walk',actorX=11,actorY=86,facing=1;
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

    function setButterfly(onHand) {
      landed=onHand;
      root.toggleAttribute('data-butterfly-landed',landed);
      butterflyButton.textContent=landed?'Release butterfly':'Catch butterfly';
    }

    function clearCatch() {
      catchMotion=null;
      flight.hidden=true;
      root.removeAttribute('data-butterfly-in-flight');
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

    function butterflyFlight(releasing) {
      catchMotion={step:'fly',time:0,release:releasing};
      root.setAttribute('data-butterfly-in-flight','');
      flight.hidden=reducedMotion.matches;
    }

    function updateButterfly(dt) {
      const moving=catchMotion;
      if(!moving)return;
      moving.time+=dt;
      if(moving.step==='raise'){
        if(moving.time<(reducedMotion.matches?.05:.48))return;
        setActor('catch',75,82);
        catchMotion={step:'ready',time:0,release:false};
        return;
      }
      if(moving.step==='ready'){
        if(!monkeyImage.complete||!monkeyImage.naturalWidth)return;
        butterflyFlight(false);
        return;
      }
      const t=Math.min(1,moving.time/(reducedMotion.matches?.19:.62));
      if(!flight.hidden){
        const leaving=flightPoint(moving.release?heldButterfly:butterflyTarget);
        const arriving=flightPoint(moving.release?butterflyTarget:heldButterfly);
        const smoothly=t*t*(3-2*t);
        const x=leaving.x+(arriving.x-leaving.x)*smoothly;
        const y=leaving.y+(arriving.y-leaving.y)*smoothly-Math.sin(t*Math.PI)*48;
        flight.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%) rotate('+Math.sin(t*11)*17+'deg)';
      }
      if(t<1)return;
      clearCatch();
      setButterfly(!moving.release);
      say(landed?'The butterfly landed on SaNa’s raised hand. Tap again to let it fly.':'There it goes! The butterfly is flying again.');
      feedback('butterfly');
    }

    function poolAction(action) {
      if(action==='butterfly'){
        if(catchMotion)return;
        if(landed){
          butterflyFlight(true);
          setButterfly(false);
          say('SaNa lets the butterfly fly away.');
        }else{
          setActor('ready',75,82);
          catchMotion={step:'raise',time:0};
          say('SaNa lifts a hand. Watch the butterfly land.');
        }
        return;
      }
      clearCatch();
      setButterfly(false);
      if(action==='drink'){
        setActor('drink',27,72);
        say('SaNa bends down to sip water with the other animals.');
      }else{
        setActor('rest',53,78);
        positionSleep();
        say('SaNa curls up and sleeps on the mossy rock.');
      }
      feedback(action);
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

    function pickFood(button,{preview=false}={}) {
      const {food}=button.dataset;
      if(meal||button.hidden||!foodOrder.includes(food)||collected.has(food))return;
      const foodImage=button.querySelector('[data-food-image]');
      const point=flightPoint(foodImage);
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
        meal.from=flightPoint(foodImage);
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
          say('Food Trail complete! Back to the banana trees.');
          finishTime=1.05;
          trailHeading.tabIndex=-1;
          trailHeading.focus({preventScroll:true});
        }else{
          say('SaNa ate '+foodNames[food]+'! Choose another food.');
          focusFirst();
        }
      }
    }

    function visibleActions() {
      const activeSection=stage==='pool'?pool:trail;
      const actions=[...activeSection.querySelectorAll('button[data-forest-action]:not([hidden]):not([disabled])')];
      if(stage!=='trail')return actions;
      const food=actions.filter(button=>button.dataset.forestAction==='food');
      food.sort((left,right)=>parseFloat(left.style.getPropertyValue('--spot-x'))-parseFloat(right.style.getPropertyValue('--spot-x')));
      return [...food,...actions.filter(button=>button.dataset.forestAction!=='food')];
    }

    function focusFirst() {
      visibleActions()[0]?.focus({preventScroll:true});
    }

    function startTrail() {
      stopDemo();
      stage='trail';
      root.dataset.room='trail';
      pool.hidden=true;
      trail.hidden=false;
      landscape.src=art+'food-trail.webp';
      const offset=(cycle-1)%foods.length;
      foodOrder=Array.from({length:targetsByAge[age]},(_,index)=>foods[(offset+index)%foods.length]);
      collected.clear();
      clearMeal();
      clearCatch();
      setButterfly(false);
      setActor('walk',10,88);
      renderFood();
      say(trailPrompt);
      focusFirst();
    }

    function preload() {
      if(prefetched.length)return;
      mealPoseImage.src=mealPoseSource;
      const urls=[
        ...['forest-pool','food-trail','mossy-rock','monkey-rest',...foods].map(name=>art+name+'.webp'),
        ...animalArt.map(name=>wildlife+name+'.webp')
      ];
      for(const url of urls){
        const image=new Image();
        image.decoding='async';
        image.src=url;
        prefetched.push(image);
      }
    }

    function start(nextAge,nextCycle,{focus=true}={}) {
      stopDemo();
      stage='pool';
      clearMeal();
      preload();
      age=Number(nextAge)||2;
      cycle=nextCycle;
      finishTime=0;
      root.hidden=false;
      root.dataset.room='pool';
      root.dataset.age=String(age);
      root.classList.toggle('forest-alternate',cycle%2===0);
      pool.hidden=false;
      trail.hidden=true;
      landscape.src=art+'forest-pool.webp';
      rock.src=art+'mossy-rock.webp';
      for(const [index,image] of visitorImages.entries()){
        const visitor=visitors[(cycle-1+index)%visitors.length];
        image.dataset.species=visitor;
        image.src=wildlife+visitor+'.webp';
      }
      clearCatch();
      setButterfly(false);
      setActor('walk',11,85);
      say('Welcome to the Forest Pool. Drink, rest, or catch and release a butterfly.');
      if(focus)pool.querySelector('[data-forest-action="drink"]').focus({preventScroll:true});
    }

    function update(dt) {
      if(stage==='pool')updateButterfly(dt);
      else if(stage==='trail')updateMeal(dt);
      if(!finishTime||demo)return;
      finishTime=Math.max(0,finishTime-dt);
      if(finishTime===0)returnToCanopy();
    }

    root.addEventListener('click',event=>{
      const button=event.target.closest('button[data-forest-action],button[data-forest-target]');
      if(!stage||demo||isBlocked()||inputLocked()||!button||button.hidden)return;
      const action=button.dataset.forestAction||button.dataset.forestTarget;
      if(button.dataset.forestTarget){
        pool.querySelector('[data-forest-action="'+action+'"]')?.focus({preventScroll:true});
      }
      if(action==='trail')startTrail();
      else if(action==='skip')returnToCanopy();
      else if(action==='food')pickFood(button);
      else poolAction(action);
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
      const previous=demo;
      demo=null;
      previous.motion.stop();
      previous.highlighted?.removeAttribute('data-forest-demo');
      clearCatch();
      clearMeal();
      setActor(previous.pose,previous.x,previous.y,previous.facing);
      setButterfly(previous.landed);
      if(stage==='trail')renderFood();
      demoState(false);
      stopSpeaking();
      say(previous.instruction);
    }

    async function showDemo() {
      if(demo){stopDemo();return;}
      if(!stage||isBlocked()||catchMotion||meal||finishTime)return;
      const motion=window.SaNaDemoMotion.start('monkey-forest');
      const session={motion,pose,x:actorX,y:actorY,facing,landed,instruction,highlighted:null};
      demo=session;
      demoState(true);
      let origin=window.SaNaDemoMotion.center(demoButton);
      motion.point(origin);
      const highlightedFood=foodOrder.find(food=>!collected.has(food));
      const steps=stage==='pool'?[
        ['drink','Tap here to see SaNa sip water.'],['rest','Tap the rock to see SaNa sleep.'],['butterfly','Tap to bring the butterfly to SaNa’s hand.'],['trail','Open the Food Trail when you’re ready.'],['skip','Skip to Bananas takes you straight back.']
      ]:[['food','Tap a food. SaNa walks over, picks it up, and eats it.']];
      try{
        for(const [action,text] of steps){
          const button=action==='food'?foodButtons.find(node=>!node.hidden&&node.dataset.food===highlightedFood)
            :root.querySelector('[data-forest-action="'+action+'"]');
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
          if(stage==='pool'&&['drink','rest','butterfly'].includes(action)){
            if(action==='butterfly')setButterfly(false);
            poolAction(action);
          }else if(stage==='trail'&&action==='food'){
            pickFood(button,{preview:true});
            while(meal){if(!await motion.pause(55))return;}
            hint('Eat the last food to return to the banana trees.');
            speak('Eat the last food to return to the banana trees.');
          }
          if(!await motion.pause(action==='butterfly'?1450:820))return;
          button.removeAttribute('data-forest-demo');
          session.highlighted=null;
        }
      }finally{
        if(demo===session)stopDemo();
      }
    }

    function leave() {
      stopDemo();
      clearCatch();
      clearMeal();
      setButterfly(false);
      root.hidden=true;
      stage=null;
      finishTime=0;
    }

    function demoPoolAction(action) {
      if(stage==='pool')poolAction(action);
    }

    function butterflyAtHand(expected) {
      return !catchMotion&&landed===expected;
    }

    return {start,update,leave,showDemo,stopDemo,preload,demoPoolAction,butterflyAtHand};
  }
};
