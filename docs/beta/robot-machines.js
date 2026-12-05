/* Free building with transparent machine parts. */
((root,factory)=>{
  const catalogue=typeof module==='object'&&module.exports?require('./robot-catalogue.js'):root.SaNaRobotCatalogue;
  const viewport=typeof module==='object'&&module.exports?require('./robot-viewport.js'):root.SaNaRobotViewport;
  if(typeof module==='object'&&module.exports)module.exports=factory(catalogue,viewport);
  else root.SaNaRobotMachines=factory(catalogue,viewport);
})(typeof window==='object'?window:globalThis,(catalogue,viewport)=>{
  'use strict';
  // Standalone SVG connector artwork; no network assets or third-party libraries.
  const connectorSVG=(kind,color)=>{
    const ribs=Array.from({length:7},(_,i)=>`<ellipse cx="60" cy="${36+i*18}" rx="${kind==='spring'?25:32}" ry="9" fill="none" stroke="url(#metal)" stroke-width="${kind==='spring'?8:11}"/><path d="M${kind==='spring'?40:32} ${33+i*18} Q60 ${25+i*18} ${kind==='spring'?80:88} ${33+i*18}" fill="none" stroke="#fff" opacity=".72" stroke-width="3"/>`).join('');
    const tube=kind==='elbow45'?'M37 151 L37 99 Q37 73 61 60 L94 40':kind==='elbow90'?'M35 151 V85 Q35 49 74 49 H101':'';
    const body=tube?`<path d="${tube}" fill="none" stroke="#183d5c" stroke-width="43" stroke-linecap="round"/><path d="${tube}" fill="none" stroke="url(#metal)" stroke-width="35" stroke-linecap="round"/><path d="${tube}" fill="none" stroke="#fff" stroke-width="8" opacity=".8" stroke-dasharray="12 9"/>`:kind==='coupler'?`<rect x="25" y="48" width="70" height="83" rx="17" fill="url(#metal)" stroke="#20405b" stroke-width="4"/><path d="M40 54V125" stroke="white" opacity=".8" stroke-width="8"/><rect x="19" y="46" width="82" height="16" rx="5" fill="url(#silver)"/><rect x="19" y="117" width="82" height="16" rx="5" fill="url(#silver)"/>`:`<rect x="29" y="22" width="62" height="138" rx="13" fill="url(#metal)" stroke="#1e455d" stroke-width="4"/>${ribs}`;
    const collars=(!tube&&kind!=='coupler')?`<rect x="23" y="11" width="74" height="23" rx="7" fill="url(#silver)" stroke="#26455d" stroke-width="3"/><rect x="23" y="145" width="74" height="23" rx="7" fill="url(#silver)" stroke="#26455d" stroke-width="3"/>`:'';
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="180" viewBox="0 0 120 180"><defs><linearGradient id="metal"><stop stop-color="#14364f"/><stop offset=".16" stop-color="#fff"/><stop offset=".32" stop-color="${color}"/><stop offset=".55" stop-color="#e9ffff"/><stop offset=".72" stop-color="${color}"/><stop offset="1" stop-color="#163a58"/></linearGradient><linearGradient id="silver"><stop stop-color="#3e687d"/><stop offset=".25" stop-color="#fff"/><stop offset=".55" stop-color="#8feaff"/><stop offset=".8" stop-color="#fff"/><stop offset="1" stop-color="#37516b"/></linearGradient></defs>${body}${collars}</svg>`);
  };
  const connectorParts=[['straight','Straight bellows','#3677b9'],['spring','Spring','#4c8790'],['coupler','Short coupler','#c45c42'],['elbow45','45° elbow','#427cb9'],['elbow90','90° elbow','#d18b31'],['straight','Red bellows','#b83d38'],['straight','Black bellows','#383e47'],['coupler','Blue coupler','#3a77ad']].map(([kind,name,color],i)=>({id:'connector-'+i,name,x:111+(i%4)*168,y:412+Math.floor(i/4)*260,width:120,height:180,storeScale:.8,asset:connectorSVG(kind,color)}));
  const connectorPose={id:'connectors',label:'Flexible connectors',category:'connectors',age:5,width:848,height:1264,reference:'',parts:connectorParts};
  const referenceBounds={x:0,y:0,width:catalogue.poses.standing.width,height:catalogue.poses.standing.height};
  const create=(age=5)=>({age:Number(age),placed:{},nextId:1,locked:false});
  const defaultPartScale=part=>part.assemblyScale||part.storeScale||1;
  const shapeOf=at=>({baseScale:at?.baseScale??1,widthScale:at?.widthScale??1,heightScale:at?.heightScale??1,angle:at?.angle??0,flipX:at?.flipX??false});

  const normalizeAngle=degrees=>((degrees%360)+360)%360;
  const partCenter=at=>({x:at.x+at.part.width/2,y:at.y+at.part.height/2});
  const isConnector=part=>part.id.startsWith('connector-');
  const layerRank=at=>at.layer??(isConnector(at.part)?0:Number(at.id));
  const placedByLayer=state=>Object.values(state.placed).sort((a,b)=>layerRank(a)-layerRank(b));
  function partBounds(part,at){
    const shape=shapeOf(at),angle=shape.angle*Math.PI/180;
    const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
    const w=part.width*shape.widthScale*shape.baseScale,h=part.height*shape.heightScale*shape.baseScale;
    const width=w*c+h*s,height=w*s+h*c;
    return {x:at.x+part.width/2-width/2,y:at.y+part.height/2-height/2,width,height};
  }

  const rectangleOutline=(a,b)=>[a,{x:b.x,y:a.y},b,{x:a.x,y:b.y}];
  function selectionContains(points,x,y){
    let inside=false;
    for(let i=0,j=points.length-1;i<points.length;j=i++){
      const a=points[i],b=points[j];
      if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)inside=!inside;
    }
    return inside;
  }

  function localPoint(part,at,p){
    const shape=shapeOf(at),angle=shape.angle*Math.PI/180;
    const c=Math.cos(angle),s=Math.sin(angle),dx=p.x-at.x-part.width/2,dy=p.y-at.y-part.height/2;
    return {
      x:(dx*c+dy*s)/(shape.widthScale*shape.baseScale*(shape.flipX?-1:1))+part.width/2,
      y:(-dx*s+dy*c)/(shape.heightScale*shape.baseScale)+part.height/2
    };
  }

  function pointOnBoard(at,point){
    const shape=shapeOf(at),center=partCenter(at),angle=shape.angle*Math.PI/180;
    const x=(point.x-at.part.width/2)*shape.baseScale*shape.widthScale*(shape.flipX?-1:1);
    const y=(point.y-at.part.height/2)*shape.baseScale*shape.heightScale;
    return {x:center.x+x*Math.cos(angle)-y*Math.sin(angle),y:center.y+x*Math.sin(angle)+y*Math.cos(angle)};
  }

  function addPart(state,part,center){
    if(state.locked||!part||![center.x,center.y].every(Number.isFinite))return null;
    const id=String(state.nextId++);
    state.placed[id]={id,part,x:center.x-part.width/2,y:center.y-part.height/2,baseScale:defaultPartScale(part)};
    if(state.frontLayer&&!isConnector(part))state.placed[id].layer=++state.frontLayer;
    return id;
  }

  function movePart(state,id,center){
    const at=state.placed[id];
    if(state.locked||!at||![center.x,center.y].every(Number.isFinite))return false;
    at.x=center.x-at.part.width/2;
    at.y=center.y-at.part.height/2;
    return true;
  }

  function transform(state,id,patch){
    const at=state.placed[id];
    if(state.locked||!at)return false;
    const shape={...shapeOf(at),...patch,baseScale:at.baseScale};
    if(![shape.widthScale,shape.heightScale,shape.angle].every(Number.isFinite))return false;
    shape.widthScale=Math.max(.25,Math.min(4,shape.widthScale));
    shape.heightScale=Math.max(.25,Math.min(4,shape.heightScale));
    shape.angle=((shape.angle%360)+360)%360;
    Object.assign(at,shape);
    if(patch.angle!==undefined)delete at.turnAtFullCircle;
    return true;
  }

  function remove(state,id){if(!state.locked)delete state.placed[id];}

  const designBounds=state=>partsBounds(Object.values(state.placed));
  function partsBounds(parts){
    const boxes=parts.map(at=>partBounds(at.part,at));
    if(!boxes.length)return {...referenceBounds};
    const x=Math.min(...boxes.map(box=>box.x)),y=Math.min(...boxes.map(box=>box.y));
    const right=Math.max(...boxes.map(box=>box.x+box.width)),bottom=Math.max(...boxes.map(box=>box.y+box.height));
    return {x,y,width:right-x,height:bottom-y};
  }

  function lock(state){
    if(state.locked||!Object.keys(state.placed).length)return false;
    state.locked=true;
    return true;
  }
  const core={create,addPart,movePart,remove,transform,designBounds,shapeOf,partBounds,localPoint,lock};
  const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function mount({scene,hint,feedback,complete,onReset}){
    const room=document.createElement('section');room.id='robot-machines-room';room.hidden=true;
    room.setAttribute('aria-label','Machine assembly');
    const paintPresets=window.SaNaPaint.picker();
    room.innerHTML=`<div id="robot-age-note" hidden>The machine assembly trial is ready at age 5. More age groups will be added later.</div>
      <div class="robot-workspace">
        <section class="robot-stores" aria-label="Stores">
          <div class="robot-heading"><h2>Stores</h2><label class="robot-category-label"><span class="robot-sr">Machine collection</span><select id="robot-category" aria-label="Machine collection"><option value="robots">Robots</option><option value="cars">Cars</option><option disabled>Ships — later</option><option disabled>Planes — later</option><option disabled>Rockets — later</option></select></label></div>
          <label class="robot-store-label"><span class="robot-sr">Parts store</span><select id="robot-store" aria-label="Parts store"><option value="parts">Parts</option><option value="connectors">Connectors</option></select></label><label class="robot-variant-label"><span class="robot-sr">Machine model</span><select id="robot-variant" aria-label="Machine model">${Object.values(catalogue.poses).map(p=>`<option value="${p.id}">${p.label}</option>`).join('')}</select></label>
          <div id="robot-parts" aria-label="Loose machine parts"></div>
          <nav class="robot-pages" aria-label="Stores pages"><button id="robot-previous-page" type="button" class="soft-button">Previous</button><output id="robot-page-label">1 / 2</output><button id="robot-next-page" type="button" class="soft-button">Next</button></nav>
        </section>
        <section class="robot-assemble" aria-label="Assemble">
          <div class="robot-toolbar" role="group" aria-label="Assembly tools">
            <h2 class="robot-assembly-heading">Assemble</h2><output id="robot-progress" class="robot-sr" aria-live="polite"></output>
            <div class="robot-tool-group"><button id="robot-look" type="button" class="soft-button" aria-pressed="false">Look</button><label class="robot-select-label">Select <select id="robot-selection-mode" aria-label="Selection shape"><option value="part">Tap part</option><option value="rect">Rectangle</option><option value="free">Free</option></select></label><button id="robot-view-fit" class="soft-button" type="button" aria-label="Fit the current assembly within the canvas" title="Fit assembly to screen">Fit</button><button id="robot-grid" class="soft-button" type="button" aria-pressed="false">Grid</button><button id="robot-done" type="button" class="soft-button" disabled>Done</button></div>
            <div class="robot-tool-group" role="group" aria-label="Zoom and save"><button id="robot-zoom-out" class="soft-button" type="button" aria-label="Zoom out">−</button><button id="robot-zoom-level" class="soft-button" type="button" aria-label="Reset canvas to reference 100 percent">100%</button><button id="robot-zoom-in" class="soft-button" type="button" aria-label="Zoom in">+</button><button id="robot-snapshot" type="button" class="soft-button" disabled aria-label="Save picture" title="Save picture">Save</button></div>
            <div class="robot-tool-group" role="group" aria-label="Selected part editing"><select id="robot-part-axis" aria-label="Part dimension"><option value="both">Both</option><option value="width">Width</option><option value="height">Height</option></select><button id="robot-rotate-left" class="soft-button" type="button" aria-label="Rotate selection counterclockwise 45 degrees">↶</button><button id="robot-rotate-right" class="soft-button" type="button" aria-label="Rotate selection clockwise 45 degrees">↷</button><button id="robot-bring-front" type="button" class="soft-button" aria-label="Bring to Front" title="Bring to Front" disabled>Bring to Front</button><button id="robot-copy" type="button" class="soft-button" disabled>Copy</button><button id="robot-paste" type="button" class="soft-button" disabled>Paste</button><button id="robot-remove" type="button" class="soft-button" aria-label="Remove" title="Remove selected parts" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg><span>Remove</span></button><button id="robot-clear" type="button" class="soft-button" disabled>Clear</button><div class="robot-color-presets" role="group" aria-label="Part color presets">${paintPresets.map(([name,color])=>`<button type="button" class="robot-paint-swatch" data-robot-paint="${color}" style="--robot-paint:${color}" aria-label="${name}" aria-pressed="false" disabled></button>`).join('')}</div><label class="robot-color-label">Color <input id="robot-color" type="color" value="#8c55e9" aria-label="Choose color for selected part"/></label><button id="robot-apply-color" type="button" class="soft-button" title="Apply this color again to the selected part">Apply</button><button id="robot-part-original" class="soft-button" type="button">Original</button><button id="robot-part-mirror" class="soft-button" type="button" aria-label="Mirror selection horizontally" aria-pressed="false" title="Flip the selection left or right">⇄ Mirror</button></div>
            <div id="robot-precision-tools" class="robot-precision-tools" role="group" aria-label="Precision transforms">
              <div id="robot-turn-controls" class="robot-precision-group">
                <button id="robot-turn-minus" type="button" class="soft-button" aria-label="Rotate selection counterclockwise by one degree">−</button>
                <output id="robot-turn-angle" for="robot-turn-slider">Turn 0°</output>
                <input id="robot-turn-slider" type="range" min="0" max="360" step="1" value="0" aria-label="Turn selection from 0 to 360 degrees" disabled>
                <button id="robot-turn-plus" type="button" class="soft-button" aria-label="Rotate selection clockwise by one degree">+</button>
              </div>
              <div id="robot-transform-history" class="robot-precision-group" role="group" aria-label="Transform history">
                <button id="robot-transform-undo" type="button" class="soft-button" aria-label="Undo last Assembly edit">Undo</button>
                <button id="robot-transform-redo" type="button" class="soft-button" aria-label="Redo last Assembly edit">Redo</button>
              </div>
            </div>
          </div>
          <div class="robot-selection-row robot-sr"><output id="robot-selected-label" aria-live="polite">Canvas · zoom</output></div>
          <div class="robot-board-wrap"><svg id="robot-board" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 848 1264" preserveAspectRatio="xMidYMid meet" role="group" tabindex="0" aria-label="Assembly canvas. Tap or drag a part into place; drag empty space to pan."></svg><img id="robot-reference" alt="Completed machine reference" hidden></div>
        </section>
      </div>`;
    scene.after(room);
    const $=name=>room.querySelector('#robot-'+name),svg=$('board'),app=scene.closest('#app');
    const partColor=$('color'),paintButtons=room.querySelectorAll('[data-robot-paint]');
    let state=create(),active=false,selected=null,storePick=null,storeModel=null;
    let page=0,pointer=null,ghost=null,look=false,demoMotion=null,demoActive=false,demoParts=[];
    let shelfPages=[[]],shelfScale=0,buildViewBeforeLook=null;
    let keyboard=false,cursor=null,canvasFrame=0,view=null,pendingLayout=false,grid=false;
    const touches=new Map(),masks=new Map();
    let demoRestore=null,picture=null,groupMode=false,editRevision=0,saveSerial=0,selectionStroke=null,selectedGroupIds=[];
    let clipboard=null,slideTurn=null;
    const bringFront=$('bring-front');
    function activateOnTap(control,activate){
      let press=null,lastTouch=-Infinity;
      control.addEventListener('pointerdown',event=>{
        lastTouch=-Infinity;
        if(event.pointerType==='touch'&&event.isPrimary)press={id:event.pointerId,x:event.clientX,y:event.clientY};
      });
      control.addEventListener('pointercancel',()=>{press=null;});
      control.addEventListener('pointerup',event=>{
        const tap=press;press=null;
        if(!tap||tap.id!==event.pointerId||Math.hypot(event.clientX-tap.x,event.clientY-tap.y)>10)return;
        if(!control.contains(document.elementFromPoint(event.clientX,event.clientY)))return;
        // A touchscreen tap after a selection drag may end without a click.
        lastTouch=performance.now();
        activate();
      });
      control.addEventListener('click',event=>{
        event.preventDefault();
        if(event.detail===0||performance.now()-lastTouch>=500)activate();
      });
    }
    function sizePicker(details,summary,options,heightLimit){
      const rect=summary.getBoundingClientRect(),bounds=room.getBoundingClientRect();
      const below=Math.min(innerHeight,bounds.bottom)-rect.bottom-3;
      const above=rect.top-Math.max(0,bounds.top)-3;
      const opensUp=below<heightLimit&&above>below;
      details.classList.toggle('opens-up',opensUp);
      options.style.maxHeight=Math.max(0,Math.min(heightLimit,opensUp?above:below))+'px';
      const assemble=summary.closest('.robot-assemble');
      if(assemble){
        const pane=assemble.getBoundingClientRect();
        const width=Math.min(pane.width-12,Math.max(rect.width,112));
        options.style.setProperty('--picker-width',width+'px');
        options.style.setProperty('--picker-left',Math.max(4,Math.min(rect.left-pane.left,pane.width-width-6))+'px');
        options.style.setProperty('--picker-top',rect.bottom-pane.top+'px');
        options.style.setProperty('--picker-bottom',pane.bottom-rect.top+'px');
      }
    }
    const menus=Array.from(room.querySelectorAll('select'),select=>{
      const details=document.createElement('details');
      details.className='robot-picker';
      details.id=select.id+'-menu';
      const summary=document.createElement('summary');
      const options=document.createElement('div');
      const label=select.getAttribute('aria-label').split(' · ')[0];
      options.id=select.id+'-options';
      options.className='robot-picker-options';
      options.setAttribute('role','group');
      options.setAttribute('aria-label',label+' choices');
      details.append(summary,options);
      select.hidden=true;
      select.after(details);
      function sync(){
        summary.textContent=select.selectedOptions[0]?.text||label;
        summary.setAttribute('aria-label',label+': '+summary.textContent);
        summary.setAttribute('aria-disabled',String(select.disabled));
      }
      const isSelection=select.id==='robot-selection-mode';
      function showOptions(){
        sizePicker(details,summary,options,select.id==='robot-category'?select.options.length*48+2:180);
        options.replaceChildren(...Array.from(select.options,option=>{
          const button=document.createElement('button');
          button.type='button';
          button.textContent=option.text;
          button.disabled=option.disabled;
          button.setAttribute('aria-current',String(option.selected));
          const chooseOption=()=>{
            if(button.disabled)return;
            select.value=option.value;
            select.dispatchEvent(new Event('change',{bubbles:true}));
            sync();
            details.open=false;
            summary.focus({preventScroll:true});
          };
          if(isSelection)activateOnTap(button,chooseOption);
          else button.addEventListener('click',chooseOption);
          return button;
        }));
      }
      const unavailable=()=>select.disabled||state.locked||demoActive;
      if(isSelection)activateOnTap(summary,()=>{
        if(unavailable())return;
        if(!details.open)showOptions();
        details.open=!details.open;
      });
      else summary.addEventListener('click',event=>{
        if(unavailable()){event.preventDefault();return;}
        if(!details.open)showOptions();
      });
      select.addEventListener('change',()=>queueMicrotask(sync));
      return {details,summary,sync};
    });
    for(const {details,summary} of menus)details.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&details.open){event.stopPropagation();details.open=false;summary.focus();}
    });
    document.addEventListener('click',event=>{
      for(const {details} of menus)if(details.open&&!details.contains(event.target))details.open=false;
    });
    room.addEventListener('scroll',event=>{
      if(!event.target.matches?.('.sana-assemble-scroll'))return;
      for(const {details} of menus)if(details.closest('.robot-toolbar'))details.open=false;
    },true);
    window.addEventListener('resize',()=>{for(const {details} of menus)details.open=false;});
    const pose=()=>storeModel,ready=()=>active&&!!storeModel;
    const modelBounds=()=>({
      x:(referenceBounds.width-pose().width)/2,
      y:(referenceBounds.height-pose().height)/2,
      width:pose().width,height:pose().height
    });
    function referencePart(part,offset=0){
      const bounds=modelBounds();
      return {x:bounds.x+part.x+offset,y:bounds.y+part.y,baseScale:defaultPartScale(part)};
    }
    const shelfOrder=new Map(['head','chest','waist','hip','upper_arm_L','upper_arm_R','forearm_L','forearm_R','hand_L','hand_R','thigh_L','thigh_R','shin_L','shin_R','foot_L','foot_R'].map((id,index)=>[id,index]));
    const shelfIndex=part=>shelfOrder.get(part.id)??shelfOrder.size;
    const pageCapacity=()=>['cars','ships','planes','rockets'].includes(pose()?.category)&&window.matchMedia('(orientation:portrait), (max-height:460px)').matches?2:window.matchMedia('(max-height:650px) and (max-width:360px) and (orientation:portrait)').matches?3:6;
    const pageCount=()=>shelfPages.length;
    function layoutShelf(){
      const shelf=$('parts'),model=pose(),box=shelf.getBoundingClientRect();
      if(!box.width||!box.height)return;
      const style=getComputedStyle(shelf);
      const gap=parseFloat(style.columnGap);
      const gutter=2*parseFloat(style.getPropertyValue('--robot-part-gutter'))+1;
      const labelHeight=parseFloat(style.getPropertyValue('--robot-part-label-height'));
      const cardGap=parseFloat(style.getPropertyValue('--robot-part-row-gap'));
      const reservedHeight=gutter+labelHeight+cardGap;
      const maxWidth=Math.max(...model.parts.map(part=>part.width*defaultPartScale(part)));
      const maxHeight=Math.max(...model.parts.map(part=>part.height*defaultPartScale(part)));
      const maxFrameWidth=Math.max(referenceBounds.width,model.width*1.08);
      const maxFrameHeight=Math.max(referenceBounds.height,model.height*1.08);
      const naturalScale=Math.min(view.width/maxFrameWidth,view.height/maxFrameHeight);
      shelfScale=Math.min(naturalScale,Math.max(1,box.width-gutter)/maxWidth,Math.max(1,box.height-reservedHeight)/maxHeight);
      const capacity=pageCapacity();
      const columns=capacity===2?2:3;
      const twoRowScale=Math.max(1,(box.height-gap)/2-reservedHeight)/maxHeight;
      const rows=capacity>3&&twoRowScale>=shelfScale*.9?2:1;
      if(rows===2)shelfScale=Math.min(shelfScale,twoRowScale);
      const columnWidth=(box.width-gap*(columns-1))/columns;
      const anchor=shelfPages[page]?.[0]?.part;
      const pages=[[]];
      let usedColumns=0,row=1;
      for(const part of [...model.parts].sort((a,b)=>shelfIndex(a)-shelfIndex(b))){
        const width=part.width*defaultPartScale(part)*shelfScale+gutter;
        const span=Math.min(columns,Math.max(1,Math.ceil((width+gap)/(columnWidth+gap))));
        if(usedColumns+span>columns){
          usedColumns=0;
          if(++row>rows){pages.push([]);row=1;}
        }
        pages.at(-1).push({part,span});
        usedColumns+=span;
      }
      shelfPages=pages;
      const anchoredPage=anchor?pages.findIndex(items=>items.some(({part})=>part===anchor)):-1;
      page=anchoredPage>=0?anchoredPage:Math.min(page,pages.length-1);
      shelf.style.setProperty('--robot-shelf-columns',String(columns));
      shelf.style.setProperty('--robot-shelf-rows',String(rows));
      // Calibrate the 100% view and the Store together without resizing stored parts.
      const width=view.width/shelfScale,height=view.height/shelfScale;
      view.basis={x:(referenceBounds.width-width)/2,y:(referenceBounds.height-height)/2,width,height};
    }
    const partCount=()=>Object.keys(state.placed).length;
    const selectedShape=()=>$('selection-mode').value;
    const selectedGroupParts=()=>selectedGroupIds.map(id=>state.placed[id]).filter(Boolean);
    const selectionTargets=()=>selectedGroupParts().length?selectedGroupParts():selectedPart()?[selectedPart()]:[];
    let selectedGroupAngle=0;
    const clearShapeSelection=()=>{selectedGroupIds=[];selectionStroke=null;selectedGroupAngle=0;};
    function layersToRaise(targets){
      if(!targets.length)return [];
      const ordered=placedByLayer(state),selectedLayers=new Set(targets);
      return ordered.slice(-targets.length).every(at=>selectedLayers.has(at))?[]:ordered.filter(at=>selectedLayers.has(at));
    }
    const transformUndo=[],transformRedo=[];
    const transformKeys=['x','y','widthScale','heightScale','angle','flipX','turnAtFullCircle','layer','part','originalAsset'];
    const selectionPose=()=>({key:selectedGroupIds.join(','),angle:selectedGroupAngle});
    const captureTransform=(parts,present=true)=>({
      pose:selectionPose(),parts:parts.map(at=>({at,present,values:transformKeys.map(key=>at[key])}))
    });
    function updateGroupBounds(){
      const parts=selectedGroupParts();
      if(!parts.length||!selectionStroke?.closed)return;
      const boxes=parts.map(at=>partBounds(at.part,at)),pad=8/viewport.scale(view);
      selectionStroke.points=rectangleOutline(
        {x:Math.min(...boxes.map(box=>box.x))-pad,y:Math.min(...boxes.map(box=>box.y))-pad},
        {x:Math.max(...boxes.map(box=>box.x+box.width))+pad,y:Math.max(...boxes.map(box=>box.y+box.height))+pad}
      );
    }
    function recordTransform(before){
      const changes=before.parts.map(({at,present,values})=>({
        at,presence:{before:present,after:state.placed[at.id]===at},
        fields:transformKeys.flatMap((key,i)=>at[key]===values[i]?[]:[{key,before:values[i],after:at[key]}])
      })).filter(({presence,fields})=>presence.before!==presence.after||fields.length);
      const after=selectionPose();
      if(!changes.length&&(before.pose.key!==after.key||before.pose.angle===after.angle))return;
      const previous=transformUndo.at(-1);
      const firstCutoutEdit=previous?.newCutout&&changes.length===1&&changes[0].at===previous.newCutout.at;
      if(firstCutoutEdit){
        // The first edit of a new cutout also owns the split that created it.
        const [change]=changes;
        previous.newCutout.presence.after=change.presence.after;
        previous.newCutout.fields=change.fields;
        previous.after=after;
        delete previous.newCutout;
        transformRedo.length=0;
        return previous;
      }
      const entry={changes,before:before.pose,after};
      transformUndo.push(entry);
      if(transformUndo.length>360)transformUndo.shift();
      transformRedo.length=0;
      return entry;
    }
    function matchesTransform(entry,side){
      if(!entry.changes.length)return entry[side].key===selectionPose().key;
      return entry.changes.every(({at,presence,fields})=>{
        const placed=state.placed[at.id];
        return presence[side]?placed===at&&fields.every(field=>at[field.key]===field[side]):!placed;
      });
    }
    function stepTransformHistory(from,to,current,restore){
      if(!canMoveCanvas()||pointer||look)return;
      while(from.length){
        const entry=from.pop();
        if(!matchesTransform(entry,current))continue;
        recolorRequest++;
        for(const {at,presence,fields} of entry.changes){
          if(presence[restore])state.placed[at.id]=at;
          else delete state.placed[at.id];
          for(const field of fields)at[field.key]=field[restore];
        }
        if((selected&&!state.placed[selected])||selectedGroupIds.some(id=>!state.placed[id]))deselect();
        const pose=entry[restore];
        if(pose.key===selectionPose().key)selectedGroupAngle=pose.angle;
        to.push(entry);
        updateGroupBounds();dirty();renderBoard();
        hint(restore==='before'?'Undid the last Assembly edit.':'Redid the last Assembly edit.');
        return;
      }
      syncButtons();
    }
    function syncPrecisionTools(targets){
      const controlsAvailable=canMoveCanvas()&&!look;
      const editing=controlsAvailable&&!pointer;
      const draft=selectionStroke?.mode==='free'?selectionStroke:null;
      const cutting=selectionStroke?.closed&&selectionStroke.mode!=='group';
      const canUndo=controlsAvailable&&!cutting&&(draft?draft.points.length>0:transformUndo.some(entry=>matchesTransform(entry,'after')));
      const canRedo=controlsAvailable&&!cutting&&(draft?draft.redo.length>0:transformRedo.some(entry=>matchesTransform(entry,'before')));
      const target=targets[0],slider=$('turn-slider');
      const disabled=!editing||!target;
      $('turn-minus').disabled=$('turn-plus').disabled=slider.disabled=disabled;
      const undo=$('transform-undo'),redo=$('transform-redo');
      undo.textContent=draft?'Undo dot':'Undo';redo.textContent=draft?'Redo dot':'Redo';
      undo.setAttribute('aria-label',draft?'Undo last outline dot':'Undo last Assembly edit');
      redo.setAttribute('aria-label',draft?'Redo last outline dot':'Redo last Assembly edit');
      undo.disabled=!editing||!canUndo;redo.disabled=!editing||!canRedo;
      const angle=target?selectionAngle(target):0;
      $('turn-angle').textContent='Turn '+angle+'°';
      if(Number(slider.value)!==angle)slider.value=angle;
      slider.setAttribute('aria-valuetext',angle+' degrees');
    }
    function resizeSelectedGroup(factor){
      const parts=selectedGroupParts();if(!parts.length)return;
      const before=captureTransform(parts);
      const cx=parts.reduce((v,p)=>v+p.x+p.part.width/2,0)/parts.length,cy=parts.reduce((v,p)=>v+p.y+p.part.height/2,0)/parts.length;
      for(const at of parts){const sh=shapeOf(at),nx=Math.max(.25,Math.min(4,sh.widthScale*factor)),ny=Math.max(.25,Math.min(4,sh.heightScale*factor));const actual=Math.min(nx/sh.widthScale,ny/sh.heightScale);at.x=cx+(at.x+at.part.width/2-cx)*actual-at.part.width/2;at.y=cy+(at.y+at.part.height/2-cy)*actual-at.part.height/2;at.widthScale=nx;at.heightScale=ny;}
      recordTransform(before);updateGroupBounds();dirty();render();
    }
    const selectedPart=()=>!groupMode&&!look&&!state.locked&&!demoActive?state.placed[selected]:null;
    const canFinish=()=>ready()&&!state.locked&&!demoActive&&!pointer&&partCount()>0;
    const canSave=()=>ready()&&partCount()>0&&!demoActive&&!pointer&&!picture?.pending;
    const canMoveCanvas=()=>ready()&&!!view&&!state.locked&&!demoActive;
    const dirty=()=>{editRevision++;picture=null;};
    const groupCenter=()=>{const b=designBounds(state);return{x:b.x+b.width/2,y:b.y+b.height/2};};
    function groupTransform(dx=0,dy=0,degrees=0,factor=1){
      if(!groupMode||!canMoveCanvas()||!partCount())return;
      const center=groupCenter(),rad=degrees*Math.PI/180,c=Math.cos(rad),si=Math.sin(rad);
      for(const at of Object.values(state.placed)){
        const px=at.x+at.part.width/2-center.x,py=at.y+at.part.height/2-center.y;
        at.x=center.x+(px*c-py*si)*factor+dx-at.part.width/2;
        at.y=center.y+(px*si+py*c)*factor+dy-at.part.height/2;
        at.angle=((shapeOf(at).angle+degrees)%360+360)%360;
        at.widthScale=Math.max(.25,Math.min(4,shapeOf(at).widthScale*factor));
        at.heightScale=Math.max(.25,Math.min(4,shapeOf(at).heightScale*factor));
      }
      dirty();renderBoard();
    }
    const buildHint=()=>partCount()?'Build your way. Tap Done when you’re ready.':'Pick any part from Stores and place it where you like.';
    function selectionHint(){
      if(selectedShape()==='rect')return 'Drag a rectangle around the artwork you want to select.';
      if(selectedShape()==='free')return 'Tap dots around the artwork, then tap the green dot to close the selection.';
      return buildHint();
    }
    function syncButtons(){
      const at=selectedPart(),targets=selectionTargets();
      svg.dataset.selectionCursor=canMoveCanvas()&&!look&&!groupMode&&!storePick?selectedShape():'';
      bringFront.disabled=!canMoveCanvas()||!!pointer||look||groupMode||!layersToRaise(targets).length;
      const count=partCount();
      $('progress').textContent=state.locked?'Locked':`${count} ${count===1?'part':'parts'}`;
      $('done').disabled=state.locked?false:!canFinish();$('done').textContent=state.locked?'Edit':'Done';$('done').setAttribute('aria-pressed',String(state.locked));$('done').setAttribute('title',state.locked?'Frozen: tap to edit again':'Editing: tap to freeze');$('done').classList.toggle('robot-frozen',state.locked);$('done').classList.toggle('robot-editing',!state.locked);
      $('remove').disabled=!targets.length||!!pointer;
      $('copy').disabled=!targets.length||!!pointer;
      $('paste').disabled=!clipboard||!canMoveCanvas()||groupMode||look||!!pointer;
      partColor.disabled=!targets.length||!!pointer||state.locked;
      $('apply-color').disabled=partColor.disabled;
      paintButtons.forEach(button=>{
        button.disabled=partColor.disabled;
        button.setAttribute('aria-pressed',String(button.dataset.robotPaint===partColor.value));
      });
      $('part-original').disabled=!!pointer||!targets.some(part=>part.originalAsset);
      $('part-mirror').disabled=!targets.length||!!pointer;
      $('part-mirror').setAttribute('aria-pressed',String(targets.length>0&&targets.every(at=>shapeOf(at).flipX)));
      syncPrecisionTools(targets);
      $('clear').disabled=state.locked||!count||demoActive||!!pointer;
      $('snapshot').disabled=!canSave();
      $('snapshot').textContent=picture?.pending?'Preparing…':'Save';$('view-fit').textContent='Fit';$('view-fit').setAttribute('title','Fit current assembly to canvas without changing parts');
      $('category').disabled=$('store').disabled=$('variant').disabled=state.locked||demoActive;
      $('look').disabled=!ready()||state.locked||demoActive;
      const multi=selectedGroupParts().length>0,editable=!!at&&!pointer&&!multi,s=shapeOf(at),axis=$('part-axis').value,scales=axis==='both'?[s.widthScale,s.heightScale]:[axis==='width'?s.widthScale:s.heightScale];
      $('zoom-level').textContent=multi?`${Math.round(shapeOf(selectedGroupParts()[0]).widthScale*100)}%`:at?(axis==='both'&&s.widthScale!==s.heightScale?`${Math.round(s.widthScale*100)}×${Math.round(s.heightScale*100)}%`:`${Math.round(scales[0]*100)}%`):`${Math.round((view?.zoom||1)*100)}%`;
      $('zoom-level').setAttribute('aria-label',targets.length?'Reset selected dimension to 100 percent':'Reset canvas to reference 100 percent');
      const target=multi?`${selectedGroupIds.length} selected parts`:at?`${at.part.name} ${axis==='both'?'size':axis}`:null;$('zoom-in').setAttribute('aria-label',target?`Increase ${target}`:'Zoom in');$('zoom-out').setAttribute('aria-label',target?`Decrease ${target}`:'Zoom out');
      $('selected-label').textContent=multi?`${selectedGroupIds.length} ${selectedGroupIds.length===1?'part':'parts'} · size`:at?`${at.part.name} · size`:'Canvas · zoom';
      const viewControlsDisabled=!canMoveCanvas()||!!pointer;
      $('zoom-in').disabled=viewControlsDisabled||(multi?selectedGroupParts().every(p=>shapeOf(p).widthScale>=4-.000001):at?scales.every(n=>n>=4-.000001):view.zoom>=8);
      $('zoom-out').disabled=viewControlsDisabled||(multi?selectedGroupParts().every(p=>shapeOf(p).widthScale<=.25+.000001):at?scales.every(n=>n<=.25+.000001):view.zoom<=.5);
      $('zoom-level').disabled=viewControlsDisabled;
      $('view-fit').disabled=!ready()||!view||demoActive||!!pointer;
      $('part-axis').disabled=!editable;
      $('rotate-left').disabled=$('rotate-right').disabled=!!pointer||!targets.length;
      for(const menu of menus)menu.sync();
      $('grid').setAttribute('aria-pressed',String(grid));$('grid').disabled=state.locked||demoActive;
    }
    function renderShelf(){
      for(const menu of menus)menu.sync();
      const items=ready()?shelfPages[page]||[]:[];
      $('parts').innerHTML=items.map(({part,span})=>{
        const scale=shelfScale*defaultPartScale(part);
        return `<button type="button" style="grid-column:span ${span}" data-robot-part="${part.id}" aria-label="${esc(part.name)}" aria-pressed="${storePick===part}" ${state.locked||look||groupMode||demoActive?'disabled':''}><div class="robot-part-preview"><img src="${part.asset}" style="width:${part.width*scale}px;height:${part.height*scale}px" alt="" draggable="false"></div><span>${esc(part.name)}</span></button>`;
      }).join('');
      $('page-label').textContent=`${page+1} / ${pageCount()}`;$('previous-page').disabled=state.locked||demoActive||page===0;$('next-page').disabled=state.locked||demoActive||page===pageCount()-1;
    }
    const pieceImage=(part,placed,extra='')=>{const s=shapeOf(placed),cx=placed.x+part.width/2,cy=placed.y+part.height/2;return `<image href="${part.asset}" x="${placed.x}" y="${placed.y}" width="${part.width}" height="${part.height}" transform="translate(${cx} ${cy}) rotate(${s.angle}) scale(${s.baseScale*s.widthScale*(s.flipX?-1:1)} ${s.baseScale*s.heightScale}) translate(${-cx} ${-cy})" preserveAspectRatio="xMidYMid meet" ${extra}/>`;};
    function renderSelection(){
      svg.querySelectorAll('[data-robot-selection],[data-free-selection-marker]').forEach(el=>el.remove());
      const at=selectedPart();
      if(!at||!view||selectionStroke)return;
      const scale=viewport.scale(view);
      if(at.outline){
        const points=at.outline.map(point=>pointOnBoard(at,point));
        svg.insertAdjacentHTML('beforeend',`<polygon data-robot-selection="${at.id}" points="${points.map(({x,y})=>x+','+y).join(' ')}" fill="#ffe887" fill-opacity=".28" stroke="#e43d3d" stroke-width="${2/scale}" stroke-dasharray="${6/scale} ${4/scale}" pointer-events="none" aria-hidden="true"/>`);
        if(at.part.freeOutline)renderFreeDots(points,'data-free-selection-marker');
        return;
      }
      const bounds=partBounds(at.part,at),pad=4/scale;
      svg.insertAdjacentHTML('beforeend',`<rect data-robot-selection="${at.id}" class="robot-selection-outline" x="${bounds.x-pad}" y="${bounds.y-pad}" width="${bounds.width+pad*2}" height="${bounds.height+pad*2}" rx="${3/scale}" fill="none" stroke="#775400" stroke-width="${2/scale}" stroke-dasharray="${5/scale} ${4/scale}" pointer-events="none" aria-hidden="true"/>`);
    }
    function renderStroke(){
      svg.querySelectorAll('[data-selection-stroke]').forEach(el=>el.remove());
      if(!selectionStroke||!selectionStroke.points.length||!view)return;
      const pts=selectionStroke.points,first=pts[0],last=pts[pts.length-1],mode=selectionStroke.mode;
      let markup='';
      if(mode==='rect')markup=`<rect x="${Math.min(first.x,last.x)}" y="${Math.min(first.y,last.y)}" width="${Math.abs(last.x-first.x)}" height="${Math.abs(last.y-first.y)}"`;
      else markup=`<path d="M${pts.map(p=>`${p.x},${p.y}`).join(' L')}${selectionStroke.closed?' Z':''}"`;
      svg.insertAdjacentHTML('beforeend',markup+` data-selection-stroke="" fill="none" fill-opacity=".24" stroke="#e43d3d" stroke-width="${3/viewport.scale(view)}" stroke-dasharray="${8/viewport.scale(view)} ${5/viewport.scale(view)}" pointer-events="none"/>`);
      if(mode==='free')renderFreeDots(pts,'data-selection-stroke');
    }
    function renderFreeDots(points,attribute){
      const scale=viewport.scale(view);
      svg.insertAdjacentHTML('beforeend',points.map((p,i)=>`<circle ${attribute}="" cx="${p.x}" cy="${p.y}" r="${(i===0?8:5)/scale}" fill="${i===0?'#19b968':'#e43d3d'}" stroke="white" stroke-width="${2/scale}" pointer-events="none" aria-hidden="true"/>`).join(''));
    }
    function partsUnderStroke(points,ordered){
      const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
      const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
      return ordered.filter(at=>{
        const box=partBounds(at.part,at);
        return box.x<right&&box.x+box.width>left&&box.y<bottom&&box.y+box.height>top;
      });
    }
    function traceCutoutPath(ctx,points){
      ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);
      for(const point of points.slice(1))ctx.lineTo(point.x,point.y);
      ctx.closePath();
    }
    async function decodeImage(asset){
      const source=new Image();source.src=asset;await source.decode();return source;
    }
    function partImageContext(at,source){
      const canvas=document.createElement('canvas');canvas.width=source.naturalWidth;canvas.height=source.naturalHeight;
      const ctx=canvas.getContext('2d',{willReadFrequently:true}),part=at.part,shape=shapeOf(at),center=partCenter(at);
      ctx.scale(canvas.width/part.width,canvas.height/part.height);
      ctx.translate(part.width/2,part.height/2);
      ctx.scale(1/(shape.baseScale*shape.widthScale*(shape.flipX?-1:1)),1/(shape.baseScale*shape.heightScale));
      ctx.rotate(-shape.angle*Math.PI/180);ctx.translate(-center.x,-center.y);
      return ctx;
    }
    function hasArtwork(ctx){
      const pixels=ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height).data;
      for(let i=3;i<pixels.length;i+=4)if(pixels[i])return true;
      return false;
    }
    function outsideCutoutPath(at,source,points){
      const ctx=partImageContext(at,source);
      traceCutoutPath(ctx,points);
      ctx.resetTransform();ctx.drawImage(source,0,0);
      ctx.globalCompositeOperation='destination-out';ctx.fill();
      return ctx;
    }
    async function splitCutoutPart(at,points){
      const source=await decodeImage(at.part.asset),inside=partImageContext(at,source);
      traceCutoutPath(inside,points);inside.resetTransform();inside.clip();inside.drawImage(source,0,0);
      if(!hasArtwork(inside))return null;
      const outside=outsideCutoutPath(at,source,points);
      const remainder=hasArtwork(outside)?{...at.part,asset:outside.canvas.toDataURL('image/png')}:null;
      const originalAsset=remainder&&at.originalAsset?outsideCutoutPath(at,await decodeImage(at.originalAsset),points).canvas.toDataURL('image/png'):undefined;
      return {at,source,remainder,originalAsset};
    }
    function cutoutAsset(parts,points,bounds){
      const canvas=document.createElement('canvas'),scale=Math.min(1,2048/Math.max(bounds.width,bounds.height));
      canvas.width=Math.max(1,Math.ceil(bounds.width*scale));canvas.height=Math.max(1,Math.ceil(bounds.height*scale));
      const ctx=canvas.getContext('2d');ctx.scale(canvas.width/bounds.width,canvas.height/bounds.height);
      ctx.translate(-bounds.x,-bounds.y);traceCutoutPath(ctx,points);ctx.clip();
      for(const {at,source} of parts){
        const shape=shapeOf(at),center=partCenter(at),part=at.part;
        ctx.save();ctx.translate(center.x,center.y);ctx.rotate(shape.angle*Math.PI/180);
        ctx.scale(shape.baseScale*shape.widthScale*(shape.flipX?-1:1),shape.baseScale*shape.heightScale);
        ctx.drawImage(source,-part.width/2,-part.height/2,part.width,part.height);ctx.restore();
      }
      return canvas.toDataURL('image/png');
    }
    async function closeCutout(points){
      const stroke=selectionStroke,revision=editRevision;
      const rectangular=stroke.mode==='rect';
      function cutoutFailed(message){
        if(rectangular)deselect();
        else{stroke.closed=false;renderStroke();syncButtons();}
        hint(message);
      }
      const xs=points.map(p=>p.x),ys=points.map(p=>p.y),x=Math.floor(Math.min(...xs)),y=Math.floor(Math.min(...ys));
      const width=Math.ceil(Math.max(...xs))-x,height=Math.ceil(Math.max(...ys))-y;
      if(width<=0||height<=0){cutoutFailed('Outline some artwork to cut it out.');return;}
      stroke.closed=true;renderStroke();syncButtons();
      try{
        const candidates=partsUnderStroke(points,placedByLayer(state));
        const parts=(await Promise.all(candidates.map(at=>splitCutoutPart(at,points)))).filter(Boolean);
        if(selectionStroke!==stroke||!active)return;
        if(editRevision!==revision||!canMoveCanvas()||look||pointer){deselect(true);return;}
        if(!parts.length){
          cutoutFailed(rectangular?'Drag a rectangle over visible artwork.':'Add dots around visible artwork, then tap the green dot.');
          return;
        }
        if(parts.every(({remainder})=>!remainder)){
          // Keep original layers editable when the outline fully encloses them.
          selectedGroupIds=parts.map(({at})=>at.id);
          selectedGroupAngle=0;
          selectionStroke={mode:'group',points,closed:true};
          renderBoard();
          hint('Selection ready. Drag inside to move it or tap outside to clear.');
          return;
        }
        const asset=cutoutAsset(parts,points,{x,y,width,height});
        const before=captureTransform(parts.map(({at})=>at));
        const name=rectangular?'Rectangle cutout':'Free selection';
        const part={id:'cutout-'+state.nextId,name,asset,width,height,assemblyScale:1,freeOutline:!rectangular};
        const id=addPart(state,part,{x:x+width/2,y:y+height/2});
        const cutout=state.placed[id];
        cutout.outline=points.map(p=>({x:p.x-x,y:p.y-y}));
        for(const {at,remainder,originalAsset} of parts){
          if(remainder){Object.assign(at,{part:remainder,originalAsset});warmMask(remainder);}
          else remove(state,at.id);
        }
        warmMask(part);
        before.parts.push(...captureTransform([cutout],false).parts);
        clearShapeSelection();
        choose(part,id);
        const entry=recordTransform(before);
        entry.newCutout=entry.changes.find(change=>change.at===cutout);
        dirty();renderBoard();
        hint('Cutout ready. Drag or turn it. Undo restores the original pieces.');
      }catch{
        if(selectionStroke===stroke&&active)cutoutFailed('The outline could not be cut out. Try again.');
      }
    }
    function renderGrid(){svg.querySelector('[data-robot-grid]')?.remove();if(!grid||!view)return;const b=viewport.rect(view),step=100,lines=[];for(let x=Math.ceil(b.x/step)*step;x<=b.x+b.width;x+=step)lines.push(`M${x} ${b.y}v${b.height}`);for(let y=Math.ceil(b.y/step)*step;y<=b.y+b.height;y+=step)lines.push(`M${b.x} ${y}h${b.width}`);svg.insertAdjacentHTML('afterbegin',`<path data-robot-grid="" d="${lines.join(' ')}" fill="none" stroke="#88a885" stroke-width="1" vector-effect="non-scaling-stroke" opacity=".6" pointer-events="none"/>`);}
    function renderBoard(){
      svg.dataset.assembly=JSON.stringify(state.placed);
      svg.dataset.canvasBounds=JSON.stringify(view?viewport.rect(view):referenceBounds);
      svg.innerHTML=demoActive?'':look&&pose()?pose().parts.map(part=>pieceImage(part,referencePart(part),`data-robot-reference-part="${part.id}" pointer-events="none" aria-hidden="true"`)).join(''):placedByLayer(state).map(at=>pieceImage(at.part,at,`data-robot-placed="${at.id}" class="${selected===at.id?'robot-selected':''}" aria-label="${esc(at.part.name)}"`)).join('');
      renderGrid();renderStroke();
      const at=selectedPart(),preview=storePick||at?.part;
      if(keyboard&&preview&&!look){
        const position={...(at||{baseScale:defaultPartScale(preview)}),x:cursor.x-preview.width/2,y:cursor.y-preview.height/2};
        svg.insertAdjacentHTML('beforeend',pieceImage(preview,position,'data-robot-keyboard-preview="" opacity=".5" style="pointer-events:none" aria-hidden="true"'));
      }
      if(demoActive)svg.insertAdjacentHTML('beforeend',demoParts.map(part=>pieceImage(part,referencePart(part),'class="robot-demo-piece" pointer-events="none" aria-hidden="true"')).join(''));
      renderSelection();syncButtons();
    }
    function render(){renderShelf();renderBoard();}
    function renderView(){
      if(!view||!pose())return;
      const bounds=viewport.rect(view),scale=viewport.scale(view),ref=$('reference');
      svg.setAttribute('viewBox',`${bounds.x} ${bounds.y} ${bounds.width} ${bounds.height}`);
      svg.dataset.canvasBounds=JSON.stringify(bounds);
      svg.dataset.view=JSON.stringify({...bounds,zoom:view.zoom,centerX:view.centerX,centerY:view.centerY});
      ref.style.left=((referenceBounds.width-pose().width)/2-bounds.x)*scale+'px';
      ref.style.top=((referenceBounds.height-pose().height)/2-bounds.y)*scale+'px';
      ref.style.width=pose().width*scale+'px';
      ref.style.height=pose().height*scale+'px';
      renderGrid();renderSelection();syncButtons();
    }
    function fitCanvas(){
      canvasFrame=0;if(!ready()||svg.hidden)return;
      const rect=svg.getBoundingClientRect();if(!rect.width||!rect.height)return;
      if(pointer){pendingLayout=true;return;}
      if(!view)view=viewport.create(referenceBounds,rect.width,rect.height);
      else viewport.resize(view,rect.width,rect.height);
      layoutShelf();renderShelf();
      pendingLayout=false;renderView();
      return true;
    }
    const canvasSizes=new ResizeObserver(()=>{cancelAnimationFrame(canvasFrame);canvasFrame=requestAnimationFrame(fitCanvas);});
    canvasSizes.observe(room.querySelector('.robot-board-wrap'));
    canvasSizes.observe($('parts'));
    function setLook(value){
      if(value&&!look&&view){
        deselect();
        buildViewBeforeLook={...view,basis:{...view.basis}};
        viewport.reset(view);
      }else if(!value&&look&&buildViewBeforeLook){
        if(view)view=buildViewBeforeLook;
        buildViewBeforeLook=null;
      }
      look=value;$('reference').hidden=true;svg.hidden=false;
      $('look').textContent=value?'Build':'Look';$('look').setAttribute('aria-label',value?'Back to build':'Look');$('look').setAttribute('aria-pressed',String(value));
      if(!fitCanvas())renderShelf();
      renderBoard();
    }
    function stopGesture(){
      const old=pointer;pointer=null;
      if(old?.transformStart)recordTransform(old.transformStart);
      if(old?.owner&&Number.isInteger(old.id)&&old.owner.hasPointerCapture?.(old.id))old.owner.releasePointerCapture(old.id);
      for(const [id,touch]of touches)if(touch.owner?.hasPointerCapture?.(id))touch.owner.releasePointerCapture(id);
      touches.clear();ghost?.remove();ghost=null;delete svg.dataset.dragging;if(active)syncButtons();
      if(pendingLayout)requestAnimationFrame(fitCanvas);
    }
    function cancel(){
      const drawing=pointer?.kind==='selection';
      stopGesture();if(storePick||drawing)deselect(true);
      demoMotion?.stop();demoMotion=null;demoActive=false;demoParts=[];
      if(demoRestore){
        const saved=demoRestore;demoRestore=null;
        view=saved.view;page=saved.page;
        if(saved.look)setLook(true);
        else {renderShelf();renderView();}
      }
      document.getElementById('show-me')?.setAttribute('aria-pressed','false');
      if(active)renderBoard();
    }
    function cancelPointer(event){
      const pendingTap=event?.type==='pointercancel'&&event.currentTarget===svg&&pointer?.placeOnTap&&!pointer.moved;
      const drawing=pointer?.kind==='selection';
      keyboard=false;stopGesture();
      if(drawing||(storePick&&!pendingTap))deselect(true);
      if(active)renderBoard();
    }
    function choose(part,id=null){
      if(!canMoveCanvas()||look||groupMode||!part)return;
      if(selected!==id)$('part-axis').value='both';
      if(selectionStroke)clearShapeSelection();
      selected=id;
      storePick=id===null?part:null;
      keyboard=false;
      svg.querySelector('[data-robot-keyboard-preview]')?.remove();
      for(const button of $('parts').querySelectorAll('[data-robot-part]'))button.setAttribute('aria-pressed',String(storePick?.id===button.dataset.robotPart));
      for(const node of svg.querySelectorAll('[data-robot-placed]'))node.classList.toggle('robot-selected',node.dataset.robotPlaced===id);
      const at=state.placed[id];
      cursor=at?{x:at.x+part.width/2,y:at.y+part.height/2}:{x:view.centerX,y:view.centerY};
      renderStroke();renderSelection();syncButtons();
      hint(at?`${part.name} selected. Tap outside to clear.`:`Place ${part.name} anywhere in Assemble.`);
    }
    function deselect(announce=false){
      selected=null;storePick=null;keyboard=false;
      clearShapeSelection();
      renderStroke();
      svg.querySelector('[data-robot-keyboard-preview]')?.remove();
      $('part-axis').value='both';
      for(const button of $('parts').querySelectorAll('[data-robot-part]'))button.setAttribute('aria-pressed','false');
      for(const node of svg.querySelectorAll('.robot-selected'))node.classList.remove('robot-selected');
      renderSelection();syncButtons();
      if(announce&&!state.locked)hint(selectionHint());
    }
    function point(x,y){const matrix=svg.getScreenCTM();return matrix?new DOMPoint(x,y).matrixTransform(matrix.inverse()):null;}
    function placeSelected(p){
      if(!canMoveCanvas()||look||!p||groupMode)return;
      if(storePick){
        const id=addPart(state,storePick,p);
        if(!id)return;
        selected=id;
        storePick=null;
        recordTransform(captureTransform([state.placed[id]],false));
        feedback();
      }else{
        const at=selectedPart();if(!at)return;
        const before=captureTransform([at]);
        if(!movePart(state,at.id,p))return;
        recordTransform(before);
      }
      keyboard=false;
      cursor=p;dirty();
      render();hint(buildHint());
    }
    function makeGhost(part,x,y){
      ghost=document.createElement('img');ghost.className='robot-drag-ghost';ghost.src=part.asset;ghost.alt='';ghost.draggable=false;
      const scale=viewport.scale(view),s=shapeOf(state.placed[pointer.placedId]||{baseScale:defaultPartScale(part)});ghost.style.width=`${part.width*scale}px`;ghost.style.height=`${part.height*scale}px`;ghost.style.transform=`translate(-50%,-50%) rotate(${s.angle}deg) scale(${s.baseScale*s.widthScale*(s.flipX?-1:1)},${s.baseScale*s.heightScale})`;document.body.append(ghost);moveGhost(x,y);
    }
    function moveGhost(x,y){if(ghost){const m=svg.getScreenCTM(),dx=(pointer?.offsetX||0),dy=(pointer?.offsetY||0);ghost.style.left=(x-dx*m.a-dy*m.c)+'px';ghost.style.top=(y-dx*m.b-dy*m.d)+'px';}}
    function clientInside(x,y){const r=svg.getBoundingClientRect();return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;}
    function warmMask(part){
      if(masks.has(part.asset))return;
      masks.set(part.asset,null);const image=new Image();image.src=part.asset;
      image.decode().then(()=>{const c=document.createElement('canvas');c.width=image.naturalWidth;c.height=image.naturalHeight;const ctx=c.getContext('2d');ctx.drawImage(image,0,0);masks.set(part.asset,{alpha:ctx.getImageData(0,0,c.width,c.height).data,width:c.width,height:c.height});}).catch(()=>{masks.delete(part.asset);});
    }
    function pickPart(p,type){
      const tolerance=(type==='touch'?22:2)/viewport.scale(view);let nearest=null,distance=tolerance;
      for(const at of placedByLayer(state).reverse()){
        const part=at.part,{x,y}=localPoint(part,at,p),shape=shapeOf(at),mask=masks.get(part.asset),inside=x>=0&&x<part.width&&y>=0&&y<part.height;
        if(inside&&(!mask||mask.alpha[(Math.floor(y/part.height*mask.height)*mask.width+Math.floor(x/part.width*mask.width))*4+3]>96))return at;
        const scaleX=shape.widthScale*shape.baseScale,scaleY=shape.heightScale*shape.baseScale;
        if(!mask||Math.hypot(Math.max(0,-x,x-part.width)*scaleX,Math.max(0,-y,y-part.height)*scaleY)>tolerance)continue;
        const sx=part.width/mask.width,sy=part.height/mask.height,tx=distance/scaleX,ty=distance/scaleY,left=Math.max(0,Math.floor((x-tx)/sx)),right=Math.min(mask.width-1,Math.ceil((x+tx)/sx)),top=Math.max(0,Math.floor((y-ty)/sy)),bottom=Math.min(mask.height-1,Math.ceil((y+ty)/sy));
        for(let row=top;row<=bottom;row++)for(let col=left;col<=right;col++)if(mask.alpha[(row*mask.width+col)*4+3]>96){const dx=Math.max(0,col*sx-x,x-(col+1)*sx)*scaleX,dy=Math.max(0,row*sy-y,y-(row+1)*sy)*scaleY,d=Math.hypot(dx,dy);if(d<distance){distance=d;nearest=at;}}
      }
      return nearest;
    }
    function startPinch(){
      const points=[...touches.values()];if(points.length<2)return;
      ghost?.remove();ghost=null;delete svg.dataset.dragging;
      pointer={kind:'pinch',owner:svg,originView:{zoom:view.zoom,centerX:view.centerX,centerY:view.centerY},originMid:{x:(points[0].x+points[1].x)/2,y:(points[0].y+points[1].y)/2},originDistance:Math.hypot(points[0].x-points[1].x,points[0].y-points[1].y)};
      deselect(true);
      for(const [id,touch]of touches){touch.owner=svg;svg.setPointerCapture(id);}renderBoard();
    }
    function down(event){
      if(!canMoveCanvas()||event.button>0)return;
      const mode=selectedShape();
      const inSelectionMode=event.currentTarget===svg&&mode!=='part'&&!groupMode&&!look&&!storePick;
      if(inSelectionMode&&pointer)return;
      const p=point(event.clientX,event.clientY);if(!p)return;
      const currentPart=inSelectionMode?selectedPart():null;
      const selectedRectanglePart=mode==='rect'&&currentPart&&!currentPart.outline&&pickPart(p,event.pointerType)===currentPart?currentPart:null;
      let cutoutPart=null;
      if(currentPart?.outline){
        const local=localPoint(currentPart.part,currentPart,p);
        if(selectionContains(currentPart.outline,local.x,local.y))cutoutPart=currentPart;
        else if(mode==='free'){deselect(true);event.preventDefault();return;}
      }
      if(inSelectionMode&&!cutoutPart&&!selectedRectanglePart){
        const group=selectionStroke?.mode==='group'?selectionStroke:null;
        const dragSelection=group&&selectionContains(group.points,p.x,p.y);
        if(selectionStroke?.closed&&!group){event.preventDefault();return;}
        if(dragSelection||mode==='rect'){
          const allowPartTap=!!dragSelection||!group&&!currentPart?.outline;
          if(!dragSelection)deselect(true);
          pointer={
            kind:dragSelection?'selection-group':'selection',allowPartTap,
            transformStart:dragSelection?captureTransform(selectedGroupParts()):null,
            id:event.pointerId,owner:svg,startX:event.clientX,startY:event.clientY,
            lastX:event.clientX,lastY:event.clientY,moved:false,type:event.pointerType,start:p
          };
          if(event.isTrusted)svg.setPointerCapture(event.pointerId);
        }else if(group){
          deselect(true);
        }else{
          if(!selectionStroke){deselect();selectionStroke={mode:'free',points:[],redo:[],closed:false};}
          const {points,redo}=selectionStroke,start=points[0];
          if(points.length>=3&&Math.hypot(p.x-start.x,p.y-start.y)<14/viewport.scale(view)){
            closeCutout(points.slice());
          }else{
            points.push(p);redo.length=0;renderStroke();syncButtons();
            hint('Add dots around the artwork. Tap the green dot to close and cut.');
          }
        }
        event.preventDefault();return;
      }
      if(groupMode&&!event.target.closest('[data-robot-part]')){pointer={kind:'group',id:event.pointerId,owner:svg,startX:event.clientX,startY:event.clientY,lastX:event.clientX,lastY:event.clientY,moved:false,type:event.pointerType};if(event.isTrusted)svg.setPointerCapture(event.pointerId);event.preventDefault();return;}
      const source=event.target.closest('[data-robot-part]'),owner=source||svg;
      if(source&&(look||source.disabled||pointer))return;
      if(event.pointerType==='touch')touches.set(event.pointerId,{x:event.clientX,y:event.clientY,owner});
      if(touches.size>=2&&[...touches.values()].every(p=>clientInside(p.x,p.y))){startPinch();event.preventDefault();return;}
      if(pointer)return;
      const pending=!look&&!source&&storePick;
      const previous=!look&&!source&&!pending?(cutoutPart||selectedRectanglePart||pickPart(p,event.pointerType)):null;
      const picked=source?pose().parts.find(part=>part.id===source.dataset.robotPart):pending||previous?.part;
      if(picked){
        choose(picked,previous?.id);
        pointer={kind:'piece',part:picked,placedId:previous?.id,source:!!source,placeOnTap:!!pending,
          offsetX:previous?p.x-previous.x-picked.width/2:0,
          offsetY:previous?p.y-previous.y-picked.height/2:0};
      }
      else{deselect(true);pointer={kind:'pan',offsetX:0,offsetY:0};}
      Object.assign(pointer,{id:event.pointerId,owner,startX:event.clientX,startY:event.clientY,lastX:event.clientX,lastY:event.clientY,moved:false,type:event.pointerType});
      if(event.isTrusted)owner.setPointerCapture(event.pointerId);syncButtons();event.preventDefault();
    }
    function move(event){
      if(!canMoveCanvas())return;
      const touch=touches.get(event.pointerId);if(touch){touch.x=event.clientX;touch.y=event.clientY;}
      if(pointer?.kind==='pinch'){
        const points=[...touches.values()];if(points.length<2)return;const mid={x:(points[0].x+points[1].x)/2,y:(points[0].y+points[1].y)/2},distance=Math.hypot(points[0].x-points[1].x,points[0].y-points[1].y),r=svg.getBoundingClientRect();
        Object.assign(view,pointer.originView);if(pointer.originDistance>0)viewport.zoomAt(view,distance/pointer.originDistance,{x:pointer.originMid.x-r.left,y:pointer.originMid.y-r.top});viewport.pan(view,mid.x-pointer.originMid.x,mid.y-pointer.originMid.y);renderView();event.preventDefault();return;
      }
      if(!pointer||pointer.id!==event.pointerId)return;
      if(Math.hypot(event.clientX-pointer.startX,event.clientY-pointer.startY)>(pointer.type==='touch'?4:2))pointer.moved=true;
      if(pointer.kind==='selection'){
        const p=point(event.clientX,event.clientY);
        if(pointer.moved&&p){
          selectionStroke={mode:'rect',points:[pointer.start,p],closed:false};
          renderStroke();
        }
        event.preventDefault();return;
      }
      if(!pointer.moved)return;
      if(pointer.kind==='selection-group'){
        const before=point(pointer.lastX,pointer.lastY),after=point(event.clientX,event.clientY);
        if(before&&after){const dx=after.x-before.x,dy=after.y-before.y;for(const at of selectedGroupParts()){at.x+=dx;at.y+=dy;}for(const pt of selectionStroke.points){pt.x+=dx;pt.y+=dy;}dirty();renderBoard();}
      }
      else if(pointer.kind==='group'){const before=point(pointer.lastX,pointer.lastY),after=point(event.clientX,event.clientY);if(before&&after)groupTransform(after.x-before.x,after.y-before.y);}
      else if(pointer.kind==='pan'){viewport.pan(view,event.clientX-pointer.lastX,event.clientY-pointer.lastY);renderView();}
      else{
        if(!ghost){makeGhost(pointer.part,event.clientX,event.clientY);svg.dataset.dragging='true';}
        else moveGhost(event.clientX,event.clientY);
      }
      pointer.lastX=event.clientX;pointer.lastY=event.clientY;
      event.preventDefault();
    }
    function up(event){
      if(!canMoveCanvas())return;
      if(pointer?.kind==='pinch'){
        touches.delete(event.pointerId);if(svg.hasPointerCapture(event.pointerId))svg.releasePointerCapture(event.pointerId);
        if(touches.size){const [id,p]=[...touches][0];pointer={kind:'pan',id,owner:svg,startX:p.x,startY:p.y,lastX:p.x,lastY:p.y,moved:true};}else stopGesture();return;
      }
      if(!pointer||pointer.id!==event.pointerId)return;
      if(pointer.kind==='selection'||(pointer.kind==='selection-group'&&!pointer.moved)){
        const {moved,start,allowPartTap}=pointer;
        const end=point(event.clientX,event.clientY);
        stopGesture();
        if(!moved){
          const hit=allowPartTap&&end&&clientInside(event.clientX,event.clientY)?pickPart(end,event.pointerType):null;
          if(hit)choose(hit.part,hit.id);
          else deselect(true);
          return;
        }
        if(!end||start.x===end.x||start.y===end.y){deselect(true);return;}
        selectionStroke={mode:'rect',points:[start,end],closed:false};
        closeCutout(rectangleOutline(start,end));
        return;
      }
      const drag=pointer,inside=clientInside(event.clientX,event.clientY),r=svg.getBoundingClientRect();
      const p=!inside&&drag.kind==='piece'&&!drag.source?point(Math.max(r.left+2,Math.min(r.right-2,event.clientX)),Math.max(r.top+2,Math.min(r.bottom-2,event.clientY))):point(event.clientX,event.clientY);stopGesture();
      if(drag.source&&drag.moved&&!inside){deselect(true);return;}
      if(p&&drag.kind==='piece'&&(drag.moved||drag.placeOnTap)&&(!drag.source||inside)){
        placeSelected({x:p.x-drag.offsetX,y:p.y-drag.offsetY});
      }
      syncButtons();
    }
    document.addEventListener('pointerdown',event=>{
      if(!active||event.button!==0||pointer||!(selectionStroke||selectedPart())||event.composedPath().includes(svg))return;
      if(!event.target.closest('button,summary,select,input,label'))deselect(true);
    });
    $('parts').addEventListener('pointerdown',down);svg.addEventListener('pointerdown',down);
    for(const owner of [$('parts'),svg]){
      owner.addEventListener('pointermove',move);owner.addEventListener('pointerup',up);owner.addEventListener('pointercancel',cancelPointer);owner.addEventListener('lostpointercapture',event=>{if(pointer?.kind!=='pinch'&&pointer?.id===event.pointerId&&!pointer.owner.hasPointerCapture(event.pointerId))cancelPointer();});
    }
    svg.addEventListener('click',event=>{
      // WebKit can cancel the pointer sequence before dispatching a valid board tap.
      if(event.isTrusted&&event.detail>0&&storePick&&!pointer)placeSelected(point(event.clientX,event.clientY));
    });
    $('parts').addEventListener('click',event=>{
      const button=event.target.closest('[data-robot-part]');
      if(button&&event.detail===0)choose(pose()?.parts.find(part=>part.id===button.dataset.robotPart));
    });
    function resizeSelected(factor){const s=shapeOf(selectedPart()),axis=$('part-axis').value;editPart({...(axis!=='height'?{widthScale:s.widthScale*factor}:{}),...(axis!=='width'?{heightScale:s.heightScale*factor}:{})});}
    function zoom(factor){
      if(!canMoveCanvas())return;
      stopGesture();
      if(selectedGroupParts().length)resizeSelectedGroup(factor);else if(groupMode)groupTransform(0,0,0,factor);else if(selectedPart())resizeSelected(factor);
      else{viewport.zoomAt(view,factor);renderView();}
    }
    function zoomStep(delta){
      if(!canMoveCanvas())return;
      const parts=selectedGroupParts();
      if(parts.length){const n=shapeOf(parts[0]).widthScale;resizeSelectedGroup(Math.max(.25,Math.min(4,n+delta))/n);}
      else if(selectedPart()){const at=selectedPart(),axis=$('part-axis').value,sh=shapeOf(at),patch={};if(axis!=='height')patch.widthScale=Math.max(.25,Math.min(4,sh.widthScale+delta));if(axis!=='width')patch.heightScale=Math.max(.25,Math.min(4,sh.heightScale+delta));editPart(patch);}
      else{const target=Math.max(.5,Math.min(8,view.zoom+delta));viewport.zoomAt(view,target/view.zoom);renderView();}
      syncButtons();
    }
    $('zoom-in').addEventListener('click',()=>zoomStep(.05));$('zoom-out').addEventListener('click',()=>zoomStep(-.05));
    $('view-fit').addEventListener('click',()=>{
      if(!ready()||!view||demoActive||pointer)return;
      stopGesture();groupMode=false;clearShapeSelection();$('selection-mode').value='part';viewport.fit(view,look||!partCount()?modelBounds():designBounds(state));renderView();render();hint('Assembly fitted to screen. Tap any part to continue editing.');
    });
    $('zoom-level').addEventListener('click',()=>{
      if(!canMoveCanvas())return;
      stopGesture();
      if(selectedGroupParts().length){const first=selectedGroupParts()[0];resizeSelectedGroup(1/Math.max(.25,shapeOf(first).widthScale));}
      else if(selectedPart()){
        const axis=$('part-axis').value;
        editPart({...(axis!=='height'?{widthScale:1}:{}),...(axis!=='width'?{heightScale:1}:{})});
      }else{viewport.reset(view);renderView();}
    });
    svg.addEventListener('wheel',event=>{
      if(!ready())return;
      if(state.locked){event.preventDefault();return;}
      if(!canMoveCanvas()||pointer)return;
      event.preventDefault();
      deselect(true);
      const r=svg.getBoundingClientRect();
      if(event.ctrlKey)viewport.zoomAt(view,Math.exp(-event.deltaY*.002),{x:event.clientX-r.left,y:event.clientY-r.top});
      else viewport.pan(view,-event.deltaX,-event.deltaY);
      renderView();
    },{passive:false});
    svg.addEventListener('keydown',event=>{
      if(!ready())return;
      const panSteps={ArrowLeft:[40,0],ArrowRight:[-40,0],ArrowUp:[0,40],ArrowDown:[0,-40]};
      if(state.locked){if(panSteps[event.key])event.preventDefault();return;}
      if(!canMoveCanvas())return;
      if(selectedGroupParts().length&&panSteps[event.key]&&!look&&!pointer){
        event.preventDefault();
        const parts=selectedGroupParts(),before=captureTransform(parts),[dx,dy]=panSteps[event.key];
        const step=viewport.scale(view);
        for(const at of parts){at.x-=dx/step/4;at.y-=dy/step/4;}
        recordTransform(before);updateGroupBounds();dirty();renderBoard();return;
      }
      if((!selected&&!storePick||look)&&panSteps[event.key]){event.preventDefault();viewport.pan(view,...panSteps[event.key]);renderView();return;}
      if(look||(!selected&&!storePick))return;
      const steps={ArrowLeft:[-32,0],ArrowRight:[32,0],ArrowUp:[0,-32],ArrowDown:[0,32]};
      if(steps[event.key]){event.preventDefault();keyboard=true;const b=viewport.rect(view);cursor.x=Math.max(b.x,Math.min(b.x+b.width,cursor.x+steps[event.key][0]));cursor.y=Math.max(b.y,Math.min(b.y+b.height,cursor.y+steps[event.key][1]));renderBoard();}
      else if(event.key==='Enter'||event.key===' '){event.preventDefault();placeSelected(cursor);}
    });
    for(const [id,delta] of [['previous-page',-1],['next-page',1]])$(id).addEventListener('click',()=>{if(state.locked)return;stopGesture();page=Math.max(0,Math.min(pageCount()-1,page+delta));renderShelf();});
    $('look').addEventListener('click',()=>{
      if(state.locked)return;
      stopGesture();
      setLook(!look);
      hint(look?'Reference picture. Tap Build to return to your design.':buildHint());
    });
    $('part-axis').addEventListener('change',syncButtons);
    function editPart(patch){
      const at=selectedPart();if(!at)return;
      stopGesture();
      const before=captureTransform([at]);
      if(transform(state,at.id,patch)){recordTransform(before);dirty();render();renderView();hint(buildHint());}
    }
    function selectionCenter(parts){
      const centers=parts.map(partCenter);
      return {x:centers.reduce((sum,p)=>sum+p.x,0)/centers.length,y:centers.reduce((sum,p)=>sum+p.y,0)/centers.length};
    }
    function positionPart(at,x,y){at.x=x-at.part.width/2;at.y=y-at.part.height/2;}
    function finishTransform(before){
      recordTransform(before);updateGroupBounds();dirty();renderBoard();
    }
    function selectionAngle(target){
      if(selectedGroupIds.length>1)return selectedGroupAngle;
      const angle=normalizeAngle(Math.round(shapeOf(target).angle));
      return angle===0&&target?.turnAtFullCircle?360:angle;
    }
    function setSelectionAngle(targets,next){
      const step=normalizeAngle(next-selectionAngle(targets[0]));
      if(step){
        const center=selectionCenter(targets),radians=step*Math.PI/180;
        const c=Math.cos(radians),s=Math.sin(radians);
        for(const at of targets){
          if(targets.length>1){
            const p=partCenter(at),dx=p.x-center.x,dy=p.y-center.y;
            positionPart(at,center.x+c*dx-s*dy,center.y+s*dx+c*dy);
          }
          at.angle=normalizeAngle(shapeOf(at).angle+step);
          at.turnAtFullCircle=undefined;
        }
      }
      if(targets.length>1)selectedGroupAngle=next;
      else targets[0].turnAtFullCircle=next===360?true:undefined;
    }
    function turnSelection(step){
      const targets=selectionTargets();
      if(!targets.length||!canMoveCanvas()||pointer)return;
      const before=captureTransform(targets),current=selectionAngle(targets[0]);
      const next=current+step;
      setSelectionAngle(targets,next===360?360:current===360&&step===1?0:normalizeAngle(next));
      finishTransform(before);
    }
    const turnSlider=$('turn-slider');
    function finishSliderTurn(){
      if(!slideTurn)return;
      const before=slideTurn;
      slideTurn=null;
      finishTransform(before);
    }
    turnSlider.addEventListener('input',()=>{
      const targets=selectionTargets();
      if(turnSlider.disabled||!targets.length)return;
      slideTurn??=captureTransform(targets);
      setSelectionAngle(targets,Number(turnSlider.value));
      updateGroupBounds();dirty();renderBoard();
    });
    for(const event of ['change','blur','pointercancel'])turnSlider.addEventListener(event,finishSliderTurn);
    document.addEventListener('pointerdown',event=>{
      if(slideTurn&&event.target!==turnSlider)finishSliderTurn();
    },true);
    // Tap and keyboard activation use the normal click path. A held pointer
    // repeats that same one-degree edit and consumes the release click.
    for(const [id,step] of [['turn-minus',-1],['turn-plus',1]]){
      const button=$(id);
      let heldPointer=null,timer=0,repeated=false;
      function stop(event){
        if(event?.pointerId!=null&&event.pointerId!==heldPointer)return;
        clearTimeout(timer);timer=0;heldPointer=null;
      }
      function repeat(){
        if(heldPointer===null||button.disabled){stop();return;}
        repeated=true;turnSelection(step);
        timer=setTimeout(repeat,80);
      }
      button.addEventListener('pointerdown',event=>{
        if(!event.isPrimary||event.button!==0||button.disabled)return;
        stop();repeated=false;heldPointer=event.pointerId;
        button.setPointerCapture(event.pointerId);
        timer=setTimeout(repeat,350);
      });
      for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,stop);
      button.addEventListener('contextmenu',event=>event.preventDefault());
      window.addEventListener('blur',()=>stop());
      window.addEventListener('pagehide',()=>stop());
      document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
      button.addEventListener('click',event=>{
        if(repeated&&event.detail>0){repeated=false;return;}
        turnSelection(step);
      });
      button.title='Tap for 1°. Hold to keep turning.';
    }
    function stepAssemblyHistory(redo){
      if(selectionStroke?.mode==='rect'&&selectionStroke.closed)return;
      const draft=selectionStroke?.mode==='free'?selectionStroke:null;
      if(!draft){
        if(redo)stepTransformHistory(transformRedo,transformUndo,'before','after');
        else stepTransformHistory(transformUndo,transformRedo,'after','before');
        return;
      }
      if(pointer||!canMoveCanvas()||look||draft.closed)return;
      const from=redo?draft.redo:draft.points,to=redo?draft.points:draft.redo;
      if(!from.length)return;
      to.push(from.pop());
      renderStroke();syncButtons();
      hint(redo?'Outline dot restored.':'Last outline dot removed.');
    }
    activateOnTap($('transform-undo'),()=>stepAssemblyHistory(false));
    activateOnTap($('transform-redo'),()=>stepAssemblyHistory(true));
    activateOnTap($('part-mirror'),()=>{
      const group=selectedGroupParts();
      if(!group.length){
        const at=selectedPart();if(!at)return;
        editPart({flipX:!shapeOf(at).flipX});
        hint('Selected part mirrored in place.');return;
      }
      if(!canMoveCanvas()||pointer)return;
      const before=captureTransform(group);
      const bounds=partsBounds(group);
      const mirrorX=bounds.x+bounds.width/2;
      for(const at of group){
        const shape=shapeOf(at);
        if(group.length>1){
          const center=partCenter(at);
          // Reflect around the shared vertical axis, including each part's rotation.
          positionPart(at,2*mirrorX-center.x,center.y);
          at.angle=normalizeAngle(-shape.angle);
        }
        at.flipX=!shape.flipX;
      }
      if(group.length>1&&selectedGroupAngle!==360)selectedGroupAngle=normalizeAngle(-selectedGroupAngle);
      finishTransform(before);
      hint(group.length>1?'Selection mirrored as one assembly.':'Selected part mirrored in place.');
    });
    activateOnTap($('rotate-left'),()=>turnSelection(-45));
    activateOnTap($('rotate-right'),()=>turnSelection(45));
    $('part-original').addEventListener('click',()=>{
      const targets=selectionTargets().filter(at=>at.originalAsset);
      if(pointer||!targets.length)return;
      recolorRequest++;
      const before=captureTransform(targets);
      for(const at of targets){
        at.part={...at.part,asset:at.originalAsset};
        delete at.originalAsset;
        warmMask(at.part);
      }
      finishTransform(before);hint('Original colors restored.');
    });
    let recolorRequest=0;
    async function recolorPart(at,color,request){
      const original=at.originalAsset||at.part.asset,source=new Image();source.src=original;
      try{await source.decode();}catch{return false;}
      const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(at.part.width));canvas.height=Math.max(1,Math.round(at.part.height));
      const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(source,0,0,canvas.width,canvas.height);
      let pixels;try{pixels=ctx.getImageData(0,0,canvas.width,canvas.height);}catch{return false;}
      const d=pixels.data,hist=new Array(24).fill(0);
      const hue=(r,g,b)=>{const max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min;if(!delta)return 0;let h=max===r?((g-b)/delta)%6:max===g?(b-r)/delta+2:(r-g)/delta+4;return (h*60+360)%360;};
      for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b);if(d[i+3]<170||mx-mn<35||mx<60)continue;hist[Math.floor(hue(r,g,b)/15)%24]++;}
      const family=hist.indexOf(Math.max(...hist));if(!hist[family])return false;
      const target=[1,3,5].map(n=>parseInt(color.slice(n,n+2),16));
      let changed=0;
      for(let i=0;i<d.length;i+=4){if(d[i+3]<170)continue;
        const r=d[i],g=d[i+1],b=d[i+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b),sat=mx-mn;
        if(sat<35||mx<60)continue;
        const bucket=Math.floor(hue(r,g,b)/15)%24,dist=Math.min((bucket-family+24)%24,(family-bucket+24)%24);
        if(dist>2)continue;
        // Recolor vivid painted surfaces strongly; retain light/shadow variation and metallic neutral details.
        const light=Math.max(.43,Math.min(1.22,(mx+mn)/2/155));const mix=Math.min(.99,Math.max(.94,sat/Math.max(mx,1)));
        for(let c=0;c<3;c++)d[i+c]=Math.round(Math.min(255,Math.max(0,target[c]*light))*mix+d[i+c]*(1-mix));changed++;
      }
      if(!changed||request!==recolorRequest||state.locked||state.placed[at.id]!==at)return false;
      ctx.putImageData(pixels,0,0);
      return {at,originalAsset:original,part:{...at.part,asset:canvas.toDataURL('image/png')}};
    }
    const recolorSelection=async color=>{
      const targets=selectionTargets(),request=++recolorRequest;if(!targets.length)return;
      const results=await Promise.all(targets.map(at=>recolorPart(at,color,request)));
      if(request!==recolorRequest||state.locked)return;
      const changes=results.filter(change=>change&&state.placed[change.at.id]===change.at);
      if(!changes.length){hint('No eligible colored surface found. Try a different part or selection.');return;}
      const before=captureTransform(changes.map(({at})=>at));
      for(const {at,originalAsset,part} of changes)Object.assign(at,{originalAsset,part});
      finishTransform(before);
      hint(`${changes.length} selected part(s) recolored. Painted surfaces match the chosen color; details preserved.`);
    };
    partColor.addEventListener('input',()=>{
      if(state.locked)return;
      recolorSelection(partColor.value);
      syncButtons();
    });
    paintButtons.forEach(button=>button.addEventListener('click',()=>{
      partColor.value=button.dataset.robotPaint;
      partColor.dispatchEvent(new Event('input'));
    }));
    $('apply-color').addEventListener('click',()=>{if(!state.locked)recolorSelection($('color').value);});
    $('selection-mode').addEventListener('change',()=>{
      stopGesture();deselect();
      hint(selectedShape()==='part'?'Tap a part to select it. Tap outside to clear.':selectionHint());
    });
    function bringSelectionToFront(){
      if(!canMoveCanvas()||pointer||look||groupMode)return;
      const targets=layersToRaise(selectionTargets());
      if(!targets.length)return;
      const before=captureTransform(targets);
      raiseParts(targets);
      finishTransform(before);
      hint(targets.length===1?targets[0].part.name+' moved to the front.':'Selected parts moved to the front.');
    }
    function raiseParts(parts){
      state.frontLayer=Math.max(state.frontLayer??0,state.nextId-1);
      for(const at of parts)at.layer=++state.frontLayer;
    }
    activateOnTap(bringFront,bringSelectionToFront);
    activateOnTap($('copy'),()=>{
      const targets=selectionTargets();
      if(!canMoveCanvas()||pointer||look||!targets.length)return;
      const selectedParts=new Set(targets);
      const parts=placedByLayer(state).filter(at=>selectedParts.has(at)).map(at=>({...at}));
      clipboard={parts,bounds:partsBounds(parts),angle:selectedGroupAngle};
      syncButtons();
      hint(parts.length===1?'Copied one piece. Tap Paste to add an independent copy.':`Copied ${parts.length} parts together. Tap Paste to add the group.`);
    });
    activateOnTap($('paste'),()=>{
      if(!clipboard||!canMoveCanvas()||pointer||groupMode||look)return;
      const {parts,bounds,angle}=clipboard,visible=viewport.rect(view);
      const targets=selectionTargets(),reference=targets.length?partsBounds(targets):visible;
      const anchorX=reference.x+reference.width/2,anchorY=reference.y+reference.height/2;
      const offsetX=Math.max(bounds.width*.8,95),offsetY=targets.length?Math.max(bounds.height*.3,35):0;
      const marginX=Math.min(visible.width,bounds.width)/2,marginY=Math.min(visible.height,bounds.height)/2;
      const fitX=x=>Math.max(visible.x+marginX,Math.min(visible.x+visible.width-marginX,x));
      const x=fitX(anchorX+offsetX*(targets.length?1:.5));
      const alternate=fitX(anchorX-offsetX);
      const destX=targets.length&&Math.abs(x-anchorX)<Math.abs(alternate-anchorX)?alternate:x;
      const destY=Math.max(visible.y+marginY,Math.min(visible.y+visible.height-marginY,anchorY+offsetY));
      const dx=destX-bounds.x-bounds.width/2,dy=destY-bounds.y-bounds.height/2;
      const copies=parts.map(original=>{
        const center=partCenter(original);
        const id=addPart(state,original.part,{x:center.x+dx,y:center.y+dy});
        const at=state.placed[id];
        Object.assign(at,shapeOf(original),{turnAtFullCircle:original.turnAtFullCircle,originalAsset:original.originalAsset,outline:original.outline});
        return at;
      });
      storePick=null;keyboard=false;clearShapeSelection();
      $('part-axis').value='both';
      if(copies.length===1){
        selected=copies[0].id;
        $('selection-mode').value=copies[0].outline?(copies[0].part.freeOutline?'free':'rect'):'part';
        cursor=partCenter(copies[0]);
      }else{
        raiseParts(copies);
        selected=null;selectedGroupIds=copies.map(at=>at.id);selectedGroupAngle=angle;
        selectionStroke={mode:'group',points:[],closed:true};
        if(selectedShape()==='part')$('selection-mode').value='rect';
        updateGroupBounds();
      }
      recordTransform(captureTransform(copies,false));
      dirty();render();hint(copies.length===1?'Pasted. Drag or resize this copy independently.':`Pasted ${copies.length} parts together. Drag the selection to move them.`);
    });
    $('grid').addEventListener('click',()=>{if(state.locked)return;grid=!grid;renderGrid();syncButtons();});
    function reset(keepHistory=false){
      cancel();onReset();recolorRequest++;
      if(keepHistory)state.placed={};
      else{transformUndo.length=transformRedo.length=0;state=create(state.age);}
      clipboard=null;clearShapeSelection();dirty();groupMode=false;view=null;buildViewBeforeLook=null;shelfPages=[[]];selected=null;storePick=null;page=0;keyboard=false;cursor=null;
      $('part-axis').value='both';
      setLook(false);
      updateReference();
    }
    function updateReference(){
      if(!pose()){
        $('reference').removeAttribute('src');
        $('reference').alt='Completed machine reference';
        return;
      }
      if(pose().reference)$('reference').src=pose().reference;
      else $('reference').removeAttribute('src');
      $('reference').alt=`${pose().label} reference`;
      pose().parts.forEach(warmMask);
    }
    $('variant').addEventListener('change',()=>{
      if(state.locked||demoActive){$('variant').value=pose()?.id||'';return;}
      const next=$('store').value==='connectors'?connectorPose:catalogue.poses[$('variant').value];
      if(!next||(next!==connectorPose&&!availableModels.includes(next)))return;
      cancel();
      deselect();
      storeModel=next;
      page=0;
      updateReference();
      setLook(false);
      hint(`Pick a ${pose().label.toLowerCase()} part. ${buildHint()}`);
    });
    const allModels=Object.values(catalogue.poses);
    let availableModels=[];
    const specialIds=['shiny-bot-combo','dino-space-rover','robot-leg','pink-armored-robot'];
    const regularModels=category=>availableModels.filter(item=>(item.category||'robots')===category&&!specialIds.includes(item.id));
    function refreshStoreOptions(){
      const store=$('store');
      if(state.age!==5){
        store.innerHTML='<option value="parts">Parts</option><option value="connectors" disabled>Connectors — later</option>';
        return;
      }
      store.innerHTML='<option value="parts">Parts</option><option value="connectors">Connectors</option>'+($('category').value==='robots'?specialIds.filter(id=>availableModels.includes(catalogue.poses[id])).map(id=>'<option value="'+esc(id)+'">'+esc(catalogue.poses[id].label)+'</option>').join(''):'');
    }
    function selectStore(preferred){
      const key=$('store').value,variant=$('variant');
      variant.closest('.robot-variant-label').hidden=key==='robot-leg'||key==='pink-armored-robot';
      const models=key==='connectors'?[connectorPose]:specialIds.includes(key)?[catalogue.poses[key]]:regularModels($('category').value);
      storeModel=models.find(item=>item.id===preferred)||models[0]||null;
      variant.innerHTML=models.length?models.map(item=>'<option value="'+esc(item.id)+'">'+esc(item.label)+'</option>').join(''):'<option value="" disabled>No models yet</option>';
      variant.value=storeModel?.id||'';
    }
    function configureAge(age){
      const category=$('category'),variant=$('variant');
      $('store').closest('.robot-store-label').hidden=Number(age)!==5;
      $('store-menu').open=false;
      availableModels=allModels.filter(item=>(item.age??5)===Number(age));
      const previous=storeModel&&availableModels.includes(storeModel)?storeModel:state.age===5&&storeModel===connectorPose?storeModel:null;
      category.innerHTML=['robots','cars','ships','planes','rockets'].map(key=>{
        const present=availableModels.some(item=>(item.category||'robots')===key);
        return '<option value="'+key+'" '+(present||key==='robots'?'':'disabled')+'>'+key[0].toUpperCase()+key.slice(1)+(present||key==='robots'?'':' — later')+'</option>';
      }).join('');
      category.value=previous?.category==='connectors'?'robots':previous?.category||availableModels[0]?.category||'robots';
      category.disabled=false;
      $('store').disabled=false;
      variant.disabled=false;
      refreshStoreOptions();$('store').value=previous?.id==='connectors'?'connectors':specialIds.includes(previous?.id)?previous.id:'parts';
      selectStore(previous?.id);
    }
    $('store').addEventListener('change',()=>{
      if(state.locked||demoActive)return;
      cancel();deselect();page=0;selectStore();
      updateReference();setLook(false);hint('Choose a part from this store.');
    });
    $('category').addEventListener('change',()=>{
      if(state.locked||demoActive)return;
      cancel();deselect();page=0;refreshStoreOptions();$('store').value='parts';selectStore();
      updateReference();setLook(false);hint(buildHint());
    });
    $('clear').addEventListener('click',()=>{
      if(state.locked||demoActive||pointer)return;
      const before=captureTransform(Object.values(state.placed));
      reset(true);
      recordTransform(before);syncButtons();hint(buildHint());
    });
    $('remove').addEventListener('click',()=>{
      const targets=selectionTargets();
      if(pointer||!targets.length)return;
      const before=captureTransform(targets);
      for(const at of targets)remove(state,at.id);
      recordTransform(before);dirty();deselect();render();
      hint(targets.length===1?'Removed one part. Tap Undo to restore it.':'Removed selected parts. Tap Undo to restore them.');
    });
    $('done').addEventListener('click',()=>{
      if(state.locked){state.locked=false;picture=null;groupMode=false;clearShapeSelection();stopGesture();$('selection-mode').value='part';render();hint('Edit mode. Tap any part to move, rotate, resize or recolor it.');return;}
      if(!canFinish()||!lock(state))return;
      stopGesture();deselect();if(look)setLook(false);else render();
      hint('Frozen posture. Save now, or tap Edit to change it.');
    });
    async function preparePicture(){
      const finishedDesign=state,revision=editRevision;
      const result={pending:true,blob:null,revision};
      picture=result;
      syncButtons();
      try{
        const bounds=designBounds(finishedDesign),padding=12;
        const width=bounds.width+2*padding,height=bounds.height+2*padding;
        const scale=Math.min(1,3072/Math.max(width,height));
        const canvas=document.createElement('canvas');
        canvas.width=Math.ceil(width*scale);canvas.height=Math.ceil(height*scale);
        const ctx=canvas.getContext('2d');
        ctx.scale(scale,scale);
        const images=new Map();
        const pieces=placedByLayer(finishedDesign);
        for(const {part} of pieces)if(!images.has(part.asset)){
          const image=new Image();image.src=part.asset;
          images.set(part.asset,image);
        }
        await Promise.all([...images.values()].map(image=>image.decode()));
        if(!active||state!==finishedDesign||revision!==editRevision)return;
        for(const at of pieces){
          const {part}=at,shape=shapeOf(at);
          ctx.save();
          ctx.translate(at.x+part.width/2-bounds.x+padding,at.y+part.height/2-bounds.y+padding);
          ctx.rotate(shape.angle*Math.PI/180);
          ctx.scale(shape.widthScale*shape.baseScale*(shape.flipX?-1:1),shape.heightScale*shape.baseScale);
          ctx.drawImage(images.get(part.asset),-part.width/2,-part.height/2,part.width,part.height);
          ctx.restore();
        }
        result.blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
        if(!result.blob)throw Error('Picture unavailable');
        if(active&&state===finishedDesign&&revision===editRevision)hint('Picture ready to save.');
      }catch{
        if(active&&state===finishedDesign&&revision===editRevision)hint('Picture could not be prepared. Try Save again.');
      }finally{
        result.pending=false;
        if(active&&state===finishedDesign)syncButtons();
      }
    }
    $('snapshot').addEventListener('click',async()=>{
      if(!canSave())return;
      if(!picture?.blob||picture.revision!==editRevision)await preparePicture();
      if(!picture?.blob||picture.revision!==editRevision)return;
      if(window.SaNaTour?.isSample){window.SaNaTour.previewExport(picture.blob);return;}
      // Use the Save tap itself to start the download on touch browsers.
      const url=URL.createObjectURL(picture.blob);
      const link=document.createElement('a');
      link.href=url;link.download=`SaNa-Machine-Design-v2.26-${++saveSerial}.png`;
      document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
      hint('Picture sent to your device’s downloads.');
    });
    async function demo(){
      if(!ready()||state.locked||!view)return;
      if(demoActive){cancel();hint(buildHint());return;}
      stopGesture();
      const wasLooking=look;
      setLook(false);
      demoRestore={view:{...view,basis:{...view.basis}},page,look:wasLooking};
      viewport.reset(view);
      demoActive=true;demoParts=[];
      const motion=window.SaNaDemoMotion.start('assembly');
      demoMotion=motion;
      document.getElementById('show-me').setAttribute('aria-pressed','true');
      renderView();renderBoard();

      const preferred=['chest','head','upper_arm_L'].map(id=>pose().parts.find(part=>part.id===id)).filter(Boolean);
      const sample=[...new Set([...preferred,...pose().parts])].slice(0,3);
      for(const part of sample){
        if(motion.signal.aborted)return;
        const partPage=shelfPages.findIndex(items=>items.some(item=>item.part===part));
        if(partPage<0)continue;
        page=partPage;renderShelf();
        const source=$('parts').querySelector('[data-robot-part="'+part.id+'"] img');
        if(!source)continue;
        svg.insertAdjacentHTML('beforeend',pieceImage(part,referencePart(part),'data-demo-landing="" visibility="hidden" aria-hidden="true"'));
        const landing=svg.querySelector('[data-demo-landing]');
        const from=source.getBoundingClientRect(),to=landing.getBoundingClientRect();
        const sprite=source.cloneNode();
        sprite.removeAttribute('style');
        hint('Demo: pick up '+part.name.toLowerCase()+' in Stores.');
        const flight=motion.carry(sprite,from,to);
        source.style.visibility='hidden';
        if(!await motion.pause(550))return;
        hint('Demo: slide '+part.name.toLowerCase()+' into Assemble.');
        if(!await flight.slide())return;
        demoParts.push(part);flight.remove();
        renderBoard();
        hint('Demo: release '+part.name.toLowerCase()+' to place it.');
        if(!await motion.pause(750))return;
      }
      hint('Demo: fit more parts together to finish the model.');
      if(await motion.pause(1400)){cancel();hint(buildHint());}
    }
    function start(age){
      look=false;
      cancel();active=true;groupMode=false;app?.classList.add('robot-active');state=create(age);configureAge(age);room.hidden=false;
      $('age-note').hidden=true;room.querySelector('.robot-workspace').hidden=false;reset();
      if(ready())hint(buildHint());
      else hint('More models are coming for this age.');
    }
    function leave(){cancel();active=false;room.hidden=true;app?.classList.remove('robot-active');}
    window.addEventListener('blur',cancel);window.addEventListener('pagehide',cancel);window.addEventListener('orientationchange',cancelPointer);
    window.addEventListener('resize',()=>{if(active){if(demoActive)cancel();fitCanvas();}});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();});
    window.addEventListener('keydown',event=>{if(active&&event.key==='Escape'){cancel();deselect();setLook(false);}});
    function tourLanding(id){
      if(!window.SaNaTour?.isSample||!view||!pose())return null;
      const part=pose().parts.find(part=>part.id===id);
      if(!part)return null;
      const to=referencePart(part);
      const matrix=svg.getScreenCTM();
      if(!matrix)return null;
      return new DOMPoint(to.x+part.width/2,to.y+part.height/2).matrixTransform(matrix);
    }
    return {start,leave,cancel,demo,reset,tourLanding};
  }
  return {catalogue,core,mount};
});


