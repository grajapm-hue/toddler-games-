(() => {
  'use strict';

  // The overlay uses viewport coordinates so a drag can cross separate play areas.
  function start(name) {
    const controller = new AbortController();
    const {signal} = controller;
    const layer = document.createElement('div');
    layer.dataset.demoMotion = name;
    layer.setAttribute('aria-hidden', 'true');
    layer.style.cssText = 'position:fixed;inset:0;z-index:120;pointer-events:none;overflow:hidden';
    const hand = document.createElement('span');
    hand.innerHTML = '<svg viewBox="-12 -3 43 55" width="30" height="39"><path fill="#ffd0a1" stroke="#543d29" stroke-width="2.8" stroke-linejoin="round" d="M-5 27V6Q-5 0 0 0Q5 0 5 6V23L9 19Q12 17 16 20L25 27Q29 30 27 36L22 48H5L-10 34Q-14 29-10 25Q-7 23-5 27Z"/></svg>';
    hand.style.cssText = 'position:absolute;left:0;top:0;z-index:1;filter:drop-shadow(0 1px 2px white)';
    layer.append(hand);
    document.body.append(layer);

    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function stop() {
      if (signal.aborted) return;
      controller.abort();
      layer.remove();
    }
    function place(pointer,{x,y}) {
      pointer.style.transform = 'translate(' + (x-8) + 'px,' + (y-2) + 'px)';
    }
    function point(position) {
      place(hand,position);
    }
    function press(position) {
      point(position);
      const ring=document.createElement('i');
      ring.dataset.demoTap='';
      ring.style.cssText='position:absolute;width:26px;height:26px;border:3px solid #ffe084;border-radius:50%;box-shadow:0 0 0 1px #276a57';
      ring.style.left=(position.x-13)+'px';
      ring.style.top=(position.y-13)+'px';
      layer.prepend(ring);
      const pulse=ring.animate([{opacity:1,transform:'scale(.55)'},{opacity:0,transform:'scale(1.35)'}],{duration:400});
      pulse.finished.then(()=>ring.remove(),()=>ring.remove());
    }
    function addPointer(position) {
      const pointer = hand.cloneNode(true);
      layer.append(pointer);
      place(pointer,position);
      return next => place(pointer,next);
    }
    function pause(ms) {
      if (signal.aborted) return Promise.resolve(false);
      return new Promise(resolve => {
        const cancel = () => { clearTimeout(timer); resolve(false); };
        const timer = setTimeout(() => {
          signal.removeEventListener('abort',cancel);
          resolve(true);
        },ms);
        signal.addEventListener('abort',cancel,{once:true});
      });
    }
    function animate(duration, update) {
      if (signal.aborted) return Promise.resolve(false);
      if (reduced) {
        update(1);
        return pause(240);
      }
      return new Promise(resolve => {
        let frame;
        let begin;
        const cancel = () => { cancelAnimationFrame(frame); resolve(false); };
        function tick(time) {
          begin ??= time;
          const t = Math.min(1,(time-begin)/duration);
          update(t);
          if (t < 1) frame = requestAnimationFrame(tick);
          else {
            signal.removeEventListener('abort',cancel);
            resolve(true);
          }
        }
        signal.addEventListener('abort',cancel,{once:true});
        frame = requestAnimationFrame(tick);
      });
    }
    function carry(sprite,from,to) {
      sprite.dataset.demoCarry = '';
      Object.assign(sprite.style,{position:'absolute',display:'block',maxWidth:'none',margin:'0',objectFit:'contain'});
      layer.prepend(sprite);
      function paint(t) {
        const blend = key => from[key]+(to[key]-from[key])*t;
        const left=blend('left'),top=blend('top'),width=blend('width'),height=blend('height');
        Object.assign(sprite.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
        point({x:left+width/2,y:top+height/2});
      }
      paint(0);
      return {
        slide:() => animate(950,t => paint(t*t*(3-2*t))),
        remove:() => sprite.remove()
      };
    }
    return {signal,stop,point,press,addPointer,pause,animate,carry};
  }

  function center(node) {
    const {left,top,width,height} = node.getBoundingClientRect();
    return {x:left+width/2,y:top+height/2};
  }
  window.SaNaDemoMotion = {start,center};
})();
