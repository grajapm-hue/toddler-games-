'use strict';

window.SaNaMonkeyForest = {
  mount({root,demoButton,hint,speak,stopSpeaking,demoState,feedback,isBlocked,returnToCanopy}) {
    const art='./game-book-art/v379/jump-and-move/';
    const existing='./game-book-art/v375/jump-and-move/';
    const landscape=root.querySelector('[data-forest-landscape]');
    const pool=root.querySelector('[data-forest-pool]');
    const trail=root.querySelector('[data-forest-trail]');
    const actor=root.querySelector('[data-forest-actor]');
    const rock=root.querySelector('[data-forest-rock]');
    const butterflyButton=root.querySelector('[data-forest-butterfly]');
    const butterflyLabel=butterflyButton.querySelector('span');
    const trailHeading=trail.querySelector('h2');
    const foodCount=trail.querySelector('[data-forest-food-count]');
    const clue=trail.querySelector('[data-forest-clue]');
    const cluePicture=clue.querySelector('img');
    const clueText=clue.querySelector('span');
    const returnButton=trail.querySelector('[data-forest-return]');
    const foodButtons=[...trail.querySelectorAll('[data-food]')];
    const foods=['figs','berries','nuts','seeds'];
    const prefetched=[];
    const slots=[[16,73],[38,61],[62,74],[84,63]];
    const targetsByAge={2:2,3:3,4:3,5:4};
    const collected=new Set(),revealed=new Set();
    let stage=null,age=2,cycle=1,foodOrder=[],secretFoods=new Set();
    let demo=null,finishTime=0,landed=false,pose='walk',actorX=11,actorY=86;
    let instruction='';

    function say(text) {
      instruction=text;
      hint(text);
    }

    function setActor(nextPose,x,y) {
      pose=nextPose;
      actorX=x;
      actorY=y;
      root.dataset.pose=pose;
      actor.style.setProperty('--actor-x',x+'%');
      actor.style.setProperty('--actor-y',y+'%');
      actor.querySelector('img').src=pose==='walk'?existing+'monkey-walk.webp':art+'monkey-rest.webp';
    }

    function setButterfly(onHand) {
      landed=onHand;
      root.toggleAttribute('data-butterfly-landed',landed);
      butterflyLabel.textContent=landed?'Release butterfly':'Catch butterfly';
    }

    function poolAction(action) {
      if(action==='drink'){
        setButterfly(false);
        setActor('drink',29,69);
        say('SaNa takes a drink from the forest pool.');
        feedback('drink');
      }else if(action==='rest'){
        setButterfly(false);
        setActor('rest',53,81);
        say('SaNa rests on the mossy rock.');
        feedback('rest');
      }else{
        setActor('catch',75,83);
        setButterfly(!landed);
        say(landed?'The butterfly landed on SaNa’s hand. Tap again to let it fly.':'There it goes! The butterfly is flying again.');
        feedback('butterfly');
      }
    }

    function currentFood() {
      return foodOrder.find(food=>!collected.has(food));
    }

    function foodSlot(index) {
      const spaced=[0,2,3,1];
      return slots[(spaced[index]+cycle-1)%slots.length];
    }

    function renderFood() {
      const remaining=currentFood();
      const finished=collected.size===foodOrder.length;
      clue.hidden=age<4||finished;
      if(!clue.hidden){
        cluePicture.src=art+remaining+'.webp';
        clueText.textContent='Find '+remaining;
      }
      foodCount.textContent=collected.size+' / '+foodOrder.length+' found';
      trailHeading.textContent=finished?'Food Trail complete!':'Food Trail';
      returnButton.hidden=!finished;
      for(const [index,button] of foodButtons.entries()){
        const [x,y]=foodSlot(index);
        const food=foodOrder[index];
        const isCovered=secretFoods.has(food)&&!revealed.has(food);
        button.hidden=!food||collected.has(food);
        if(button.hidden)continue;
        button.dataset.food=food;
        button.style.setProperty('--spot-x',x+'%');
        button.style.setProperty('--spot-y',y+'%');
        button.querySelector('[data-food-image]').src=isCovered?existing+'flowers-gold.webp':art+food+'.webp';
        button.querySelector('span').textContent=isCovered?'Look here':food[0].toUpperCase()+food.slice(1);
        button.setAttribute('aria-label',isCovered?'Look in the plants at spot '+(index+1):'Pick '+food);
      }
    }

    function pickFood(button) {
      const {food}=button.dataset;
      const [x,y]=foodSlot(foodOrder.indexOf(food));
      setActor('search',x,Math.min(90,y+14));
      if(secretFoods.has(food)&&!revealed.has(food)){
        revealed.add(food);
        renderFood();
        say('You uncovered '+food+'. Tap the food to pick it.');
        feedback('reveal');
        return;
      }
      if(age>=4&&food!==currentFood()){
        say('Those are '+food+'. Look for '+currentFood()+' next.');
        return;
      }
      collected.add(food);
      renderFood();
      feedback('food');
      if(collected.size===foodOrder.length){
        say('Food Trail complete! Back to the banana canopy.');
        finishTime=3.8;
        returnButton.focus({preventScroll:true});
      }else{
        say(age>=4?'Good find! Now look for '+currentFood()+'.':'You found '+food+'! Find another.');
        focusFirst();
      }
    }

    function visibleActions() {
      const activeSection=stage==='pool'?pool:trail;
      return [...activeSection.querySelectorAll('button:not([hidden]):not([disabled])')];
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
      secretFoods=new Set(age===5?foodOrder.slice(0,2):age===4?foodOrder.slice(0,1):[]);
      collected.clear();
      revealed.clear();
      setButterfly(false);
      setActor('walk',10,88);
      renderFood();
      say(age>=4?'Use the picture clue to find '+currentFood()+'. Tap the plants to look behind them.':'Tap the foods to help SaNa find a snack.');
      focusFirst();
    }

    function preload() {
      if(prefetched.length)return;
      for(const name of ['forest-pool','food-trail','mossy-rock','monkey-rest',...foods]){
        const image=new Image();
        image.decoding='async';
        image.src=art+name+'.webp';
        prefetched.push(image);
      }
    }

    function start(nextAge,nextCycle) {
      stopDemo();
      stage='pool';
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
      setButterfly(false);
      setActor('walk',11,85);
      say('Welcome to the Forest Pool. Drink, rest, or catch and release a butterfly.');
      pool.querySelector('[data-forest-action="drink"]').focus({preventScroll:true});
    }

    function update(dt) {
      if(!finishTime||demo)return;
      finishTime=Math.max(0,finishTime-dt);
      if(finishTime===0)returnToCanopy();
    }

    root.addEventListener('click',event=>{
      const button=event.target.closest('button[data-forest-action]');
      if(!stage||demo||isBlocked()||!button||button.hidden)return;
      const action=button.dataset.forestAction;
      if(action==='trail')startTrail();
      else if(action==='return')returnToCanopy();
      else if(action==='food')pickFood(button);
      else poolAction(action);
    });

    window.addEventListener('keydown',event=>{
      if(!stage||root.hidden||demo||isBlocked()||event.defaultPrevented||event.ctrlKey||event.altKey||event.metaKey)return;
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
      setActor(previous.pose,previous.x,previous.y);
      setButterfly(previous.landed);
      revealed.clear();
      for(const food of previous.revealed)revealed.add(food);
      if(stage==='trail')renderFood();
      demoState(false);
      stopSpeaking();
      say(previous.instruction);
    }

    async function showDemo() {
      if(demo){stopDemo();return;}
      if(!stage||isBlocked())return;
      const motion=window.SaNaDemoMotion.start('monkey-forest');
      const session={motion,pose,x:actorX,y:actorY,landed,revealed:[...revealed],instruction,highlighted:null};
      demo=session;
      demoState(true);
      let origin=window.SaNaDemoMotion.center(demoButton);
      motion.point(origin);
      const highlightedFood=age>=4?currentFood():foodOrder.find(food=>!collected.has(food));
      const steps=stage==='pool'?[
        ['drink','Tap here for a drink.'],['rest','Tap the rock to rest.'],['butterfly','Tap the butterfly to catch or release it.'],['trail','Open the Food Trail when you’re ready.']
      ]:highlightedFood?[['food',age>=4?'Use the picture clue. Tap the plants if the food is hidden.':'Tap a food for SaNa.']]:[['return','Return to the banana canopy.']];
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
          if(stage==='pool'&&action!=='trail'){
            if(action==='butterfly'){
              setActor('catch',75,83);
              setButterfly(true);
            }else{
              setActor(action,action==='drink'?29:53,action==='drink'?69:81);
            }
          }else if(stage==='trail'&&action==='food'){
            revealed.add(highlightedFood);
            renderFood();
          }
          if(!await motion.pause(750))return;
          button.removeAttribute('data-forest-demo');
          session.highlighted=null;
        }
      }finally{
        if(demo===session)stopDemo();
      }
    }

    function leave() {
      stopDemo();
      root.hidden=true;
      stage=null;
      finishTime=0;
    }

    return {start,update,leave,showDemo,stopDemo,preload};
  }
};
