(() => {
  'use strict';
  // Each path runs from the start of a pen stroke to its end. A point marks a tap.
  const oval='M1 -34C-34 -34 -34 34 0 34C34 34 34 -34 1 -34';
  const round='M19 -15C-9 -36 -36 0 -18 24C-8 37 12 35 20 20';
  const loop='M19 -15C-9 -36 -36 0 -18 24C-8 37 12 35 19 21';
  window.sanaHandwriting={
    A:['M0 -33L-27 34','M0 -33L27 34','M-15 9H15'],
    B:['M-23 -34V34','M-23 -34H1C32 -34 32 -1 1 -1H-23','M4 -1C35 -1 35 34 3 34H-23'],
    C:['M25 -24C-5 -53 -33 -24 -31 4C-29 34 1 46 25 25'],
    D:['M-23 -34V34','M-23 -34H-8C42 -34 42 34 -8 34H-23'],
    E:['M-22 -34V34','M-22 -34H25','M-22 -1H15','M-22 34H25'],
    F:['M-22 -34V34','M-22 -34H25','M-22 -1H15'],
    G:['M25 -24C-5 -53 -33 -24 -31 4C-29 34 2 47 25 24V4','M4 4H25'],
    H:['M-24 -34V34','M-24 0H24','M24 -34V34'],
    I:['M0 -34V34','M-18 -34H18','M-18 34H18'],
    J:['M18 -34V13Q18 46 -11 31Q-21 26 -22 16','M-7 -34H31'],
    K:['M-24 -34V34','M24 -34L-24 7','M-4 -10L26 34'],
    L:['M-20 -34V34','M-20 34H25'],
    M:['M-30 -34V34','M-30 -34L0 12','M0 12L30 -34','M30 -34V34'],
    N:['M-24 -34V34','M-24 -34L24 34','M24 34V-34'],
    O:[oval],
    P:['M-22 -34V34','M-22 -34H3C33 -34 33 2 3 2H-22'],
    Q:[oval,'M10 16L29 38'],
    R:['M-22 -34V34','M-22 -34H3C33 -34 33 2 3 2H-22','M1 2L26 34'],
    S:['M22 -24C4 -48 -32 -30 -23 -9C-16 6 20 -2 25 17C31 42 -11 45 -26 25'],
    T:['M0 -34V34','M-28 -34H28'],
    U:['M-25 -34V8C-25 43 25 43 25 8V-34'],
    V:['M-27 -34L0 34','M27 -34L0 34'],
    W:['M-35 -34L-19 34','M-19 34L0 -13','M0 -13L19 34','M19 34L35 -34'],
    X:['M-25 -34L25 34','M25 -34L-25 34'],
    Y:['M-26 -34L0 0','M26 -34L0 0','M0 0V34'],
    Z:['M-24 -34H24','M24 -34L-24 34','M-24 34H24'],
    a:[loop,'M20 -20V32'],
    b:['M-21 -36V32','M-21 -12C0 -36 30 -16 22 14C17 35 -8 39 -21 22'],
    c:[round],
    d:[loop,'M20 -36V32'],
    e:['M-21 4H23','M23 4C23 -17 6 -27 -10 -18C-39 -3 -18 53 21 25'],
    f:['M20 -33C1 -45 -10 -28 -10 -13V32','M-23 -12H14'],
    g:[loop,'M20 -20V32C20 58 -8 62 -22 45'],
    h:['M-21 -36V32','M-21 -8C-9 -29 21 -27 21 -4V32'],
    i:['M0 -17V32',[0,-34,false]],
    j:['M7 -17V36Q7 61 -15 49',[7,-34,false]],
    k:['M-20 -36V32','M20 -19L-20 12','M-3 -2L22 32'],
    l:['M0 -36V32'],
    m:['M-34 -19V32','M-34 -7C-26 -27 0 -24 0 -4V32','M0 -7C8 -27 34 -24 34 -4V32'],
    n:['M-21 -19V32','M-21 -8C-9 -29 21 -27 21 -4V32'],
    o:['M0 -21C-30 -21 -30 33 0 33C30 33 30 -21 0 -21'],
    p:['M-21 -19V54','M-21 -11C0 -36 30 -16 22 14C17 35 -8 39 -21 22'],
    q:[loop,'M20 -20V54'],
    r:['M-15 -19V32','M-15 -7Q-4 -28 16 -18'],
    s:['M19 -14C7 -29 -24 -21 -19 -6C-14 8 20 3 21 17C23 37 -9 39 -22 24'],
    t:['M-6 -34V17Q-6 37 15 29','M-23 -15H17'],
    u:['M-20 -20V10C-20 39 20 42 20 10V-20'],
    v:['M-23 -20L0 33','M0 33L23 -20'],
    w:['M-32 -20L-17 32','M-17 32L0 -7','M0 -7L17 32','M17 32L32 -20'],
    x:['M-21 -20L21 32','M21 -20L-21 32'],
    y:['M-22 -20V7C-22 34 13 40 21 14','M21 -20V30C21 55 -7 63 -22 47'],
    z:['M-21 -20H21','M21 -20L-21 32','M-21 32H21'],
    0:['M19 -25C8 -44 -25 -39 -25 -8V9C-25 44 25 44 25 9V-8Q25 -19 19 -25'],
    1:['M-23 -24L1 -34','M1 -34V34','M-24 34H25'],
    2:['M-24 -19C-20 -43 23 -42 25 -17C27 1 -4 12 -24 34','M-24 34H25'],
    3:['M-23 -24C-8 -43 26 -35 24 -17Q23 -2 1 -2','M9 0C36 6 32 35 4 35Q-14 37 -25 24'],
    4:['M15 -34L-25 11H28','M15 -34V34'],
    5:['M-20 -34L-23 0C-4 -14 26 -6 25 15C23 40 -8 41 -24 25','M-20 -34H24'],
    6:['M18 -30C-10 -47 -33 -7 -24 20C-16 43 26 38 25 12C24 -11 -10 -15 -25 3'],
    7:['M-25 -34H26','M26 -34L-13 34'],
    8:['M1 -35C-29 -36 -34 -13 0 -3C37 9 32 35 0 35Q-17 35 -23 23','M-25 22Q-30 5 0 -3C29 -13 32 -24 17 -32'],
    9:['M18 -23C1 -49 -30 -31 -27 -7C-24 16 13 18 22 -4Q26 -14 18 -23','M25 4C24 24 7 35 -13 37'],
    '●':[[0,-3,false]],'—':['M-36 -3H36'],'|':['M0 -40V34'],
    '○':['M0 -37C-46 -37 -46 33 0 33C46 33 46 -37 0 -37'],
    '+':['M-35 -3H35','M0 -38V32'],'−':['M-35 -3H35'],'=':['M-35 -16H35','M-35 10H35'],
    '×':['M-28 -31L28 25','M28 -31L-28 25'],'÷':['M-35 -3H35',[0,-27,false],[0,21,false]]
  };
  const alphabetExamples=['Apple','Bee','Car','Duck','Elephant','Fish','Grapes','House','Ice cream','Jellyfish','Koala','Ladybug','Milk','Nest','Octopus','Pizza','Queen','Rabbit','Sun','Tree','Umbrella','Volcano','Watermelon','Xylophone','Yarn','Zebra'];
  function categoryPicker(guideSelect,label){
    let guideTrigger=null,guideMenu=null;
    if(typeof HTMLElement.prototype.showPopover==='function'){
      guideTrigger=document.createElement('button');
      guideTrigger.type='button';
      guideTrigger.id=guideSelect.id+'-trigger';
      guideTrigger.className='writing-category-trigger';
      guideTrigger.hidden=true;
      guideTrigger.setAttribute('aria-expanded','false');
      guideTrigger.setAttribute('aria-controls',guideSelect.id+'-menu');
      guideSelect.after(guideTrigger);
      guideMenu=document.createElement('div');
      guideMenu.id=guideSelect.id+'-menu';
      guideMenu.className='writing-category-menu';
      guideMenu.setAttribute('popover','auto');
      guideMenu.setAttribute('role','group');
      guideMenu.setAttribute('aria-label',label+' categories');
      for(const option of guideSelect.options){
        const choice=document.createElement('button');
        choice.type='button';
        choice.textContent=option.text;
        choice.dataset.category=option.value;
        choice.addEventListener('click',()=>{
          guideSelect.value=option.value;
          guideSelect.dispatchEvent(new Event('change'));
          guideMenu.hidePopover();
          guideTrigger.focus({preventScroll:true});
        });
        guideMenu.append(choice);
      }
      document.body.append(guideMenu);
      guideTrigger.addEventListener('click',()=>{
        if(guideMenu.matches(':popover-open')){guideMenu.hidePopover();return;}
        updateGuidePicker();
        const rect=guideTrigger.getBoundingClientRect();
        guideMenu.style.width=rect.width+'px';
        guideMenu.style.left=rect.left+'px';
        const below=innerHeight-rect.bottom-6,above=rect.top-6;
        guideMenu.style.maxHeight=Math.max(below,above)+'px';
        const opensUp=below<guideMenu.children.length*36+2&&above>below;
        guideMenu.style.top=opensUp?'auto':rect.bottom+3+'px';
        guideMenu.style.bottom=opensUp?innerHeight-rect.top+3+'px':'auto';
        guideMenu.showPopover();
        guideMenu.querySelector('[aria-current="true"]').focus({preventScroll:true});
      });
      guideMenu.addEventListener('toggle',event=>guideTrigger.setAttribute('aria-expanded',String(event.newState==='open')));
      window.addEventListener('resize',()=>{if(guideMenu.matches(':popover-open'))guideMenu.hidePopover();});
    }
    function updateGuidePicker(){
      if(!guideTrigger)return;
      const selected=guideSelect.selectedOptions[0].text;
      guideTrigger.textContent=selected;
      guideTrigger.setAttribute('aria-label',label+' category: '+selected);
      for(const choice of guideMenu.children)choice.setAttribute('aria-current',String(choice.dataset.category===guideSelect.value));
    }
    return {trigger:guideTrigger,menu:guideMenu,sync:updateGuidePicker};
  }

  function renderExample(value,example,exampleImage,quantityGrid){
    const isLetter=/^[A-Za-z]$/.test(value);
    const quantity=/^[1-9][0-9]*$/.test(value)?Number(value):0;
    const caption=example.querySelector('figcaption');
    const kind=isLetter?'letter':quantity?'quantity':'';
    example.dataset.kind=kind;
    example.hidden=!kind;
    exampleImage.hidden=!isLetter;
    quantityGrid.hidden=!quantity;
    quantityGrid.replaceChildren();
    if(quantity){
      const columns=Math.min(5,quantity);
      quantityGrid.style.setProperty('--quantity-columns',String(columns));
      quantityGrid.style.setProperty('--portrait-quantity-columns',String(Math.min(10,quantity)));
      quantityGrid.append(...Array.from({length:quantity},()=>document.createElement('span')));
      caption.textContent=quantity+(quantity===1?' apple':' apples');
      return;
    }
    if(!isLetter){
      caption.textContent='';
      return;
    }
    const index=value.toUpperCase().charCodeAt(0)-65;
    const first=index<16;
    const tile=first?index:index-16;
    const rows=first?4:3;
    const word=alphabetExamples[index];
    exampleImage.style.backgroundImage='url(alphabet-art-'+(first?'a-p':'q-z')+'-transparent-v374.png)';
    exampleImage.style.backgroundSize='400% '+rows*100+'%';
    exampleImage.style.backgroundPosition=(tile%4)*100/3+'% '+Math.floor(tile/4)*100/(rows-1)+'%';
    exampleImage.setAttribute('aria-label',word);
    caption.textContent=value.toUpperCase()+' · '+word;
  }
  function tracingStrokes(value){
    if(!value)return [];
    return [...value].flatMap((character,i)=>{
      const x=(i-(value.length-1)/2)*68;
      return (window.sanaHandwriting[character]||[]).map((stroke,i)=>({x,stroke,step:i+1,earlyArrow:i===0&&/^[OoQ]$/.test(character)}));
    });
  }
  function renderGuide(value,guideArt,guideOrder){
    const strokes=tracingStrokes(value);
    const shape=({x,stroke},className)=>typeof stroke==='string'
      ?'<path class="'+className+'" transform="translate('+x+' 0)" d="'+stroke+'"/>'
      :'<circle cx="'+(x+stroke[0])+'" cy="'+stroke[1]+'" r="5.2"/>';
    guideArt.innerHTML=strokes.filter(({stroke})=>typeof stroke==='string').map(item=>shape(item,'guide-outline')).join('')
      +strokes.map(item=>shape(item,'guide-interior')).join('');
    guideOrder.innerHTML=strokes.map(item=>typeof item.stroke==='string'
      ?shape(item,'guide-arrow guide-dashes'):'<g/>').join('');
    const arrows=[],markers=[],positions=[];
    for(const [i,node] of [...guideOrder.children].entries()){
      const {x,step,earlyArrow,stroke}=strokes[i];
      if(node.localName!=='path'){
        if(stroke[2]!==false)markers.push(guideStepMarker(x+stroke[0],stroke[1],step));
        continue;
      }
      const length=node.getTotalLength();
      let start=node.getPointAtLength(0);
      for(let distance=12;distance<length*.65&&positions.some(p=>Math.hypot(p.x-x-start.x,p.y-start.y)<11);distance+=6){
        start=node.getPointAtLength(distance);
      }
      positions.push({x:x+start.x,y:start.y});
      markers.push(guideStepMarker(x+start.x,start.y,step));
      const arrow=length*(earlyArrow?.18:.87);
      const tip=node.getPointAtLength(arrow);
      const tail=node.getPointAtLength(Math.max(0,arrow-3));
      const angle=Math.atan2(tip.y-tail.y,tip.x-tail.x)*180/Math.PI;
      arrows.push('<path class="guide-arrow" d="M-4 -2.3L0 0L-4 2.3" transform="translate('+(x+tip.x)+' '+tip.y+') rotate('+angle+')"/>');
    }
    // Paint every label after every path so crossing strokes cannot obscure it.
    guideOrder.insertAdjacentHTML('beforeend',arrows.join('')+markers.join(''));
    return strokes;
  }
  function guideStepMarker(x,y,step){
    return '<g transform="translate('+x+' '+y+')"><circle r="4.8"/><text>'+step+'</text></g>';
  }
  function surfaceControls(container,surface,initialPaper,onChange){
    const paperButtons=[...container.querySelectorAll('[data-writing-paper]')];
    const gridButton=container.querySelector('[data-writing-grid]');
    let paper,grid;
    function set(style){
      paper=style?.paper==='black'?'black':'white';
      grid=style?.grid===true;
      surface.dataset.writingPaper=paper;
      surface.toggleAttribute('data-writing-grid',grid);
      for(const button of paperButtons)button.setAttribute('aria-pressed',String(button.dataset.writingPaper===paper));
      gridButton.setAttribute('aria-pressed',String(grid));
    }
    for(const button of paperButtons)button.addEventListener('click',()=>{
      set({paper:button.dataset.writingPaper,grid});
      onChange?.({paper,grid});
    });
    gridButton.addEventListener('click',()=>{
      set({paper,grid:!grid});
      onChange?.({paper,grid});
    });
    set({paper:initialPaper,grid:false});
    return {set};
  }
  window.SaNaWriting={categoryPicker,renderExample,renderGuide,tracingStrokes,surfaceControls};
})();
