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
  function star(point,scale = 1) {
    return Array.from({length:10}, (_, index) => {
      const angle = index * Math.PI / 5 - Math.PI / 2;
      const radius = (index % 2 ? 2.6 : 5.5)*scale;
      return (point.x + Math.cos(angle) * radius) + ',' + (point.y + Math.sin(angle) * radius);
    }).join(' ');
  }


  const artwork = './game-book-art/v347/neuro-gym/';
  const trailArtwork = './game-book-art/v350/neuro-gym/';
  const themes = [
    ['Apple Orchard','apple','M 49 15 C 20 24 22 34 52 43 S 82 66 44 79'],
    ['Choo-Choo Tracks','train','M 50 15 V 80'],
    ['Duck Puddle Taps','duck','M 60 15 Q 34 29 60 43 T 60 79'],
    ['Frog Pond Hops','frog','M 40 15 Q 23 23 62 32 T 42 46 T 64 63 T 43 79'],
    ['Ice Cream Scoops','scoop','M 48 15 C 82 24 78 39 48 49 S 29 74 52 79'],
    ['Construction Trail','construction','M 32 15 C 88 17 81 44 53 48 S 11 71 65 79'],
    ['Octopus Swirls','octopus','M 48 15 C 82 16 93 41 61 39 C 33 37 40 61 71 57 C 89 56 88 78 50 80'],
    ['Robot Repair','robot','M 32 16 H 71 Q 78 16 78 24 V 37 Q 78 45 71 45 H 41 Q 34 45 34 53 V 72 Q 34 80 42 80 H 72']
  ];
  const carved = [
    ['Spiral Groove','M 80 57 C 81 82 47 89 27 73 C 9 58 16 29 36 21 C 55 12 77 25 75 43 C 75 58 57 68 45 59 C 35 51 41 38 51 39'],
    ['Nested Turns','M 22 83 V 27 Q 22 18 31 18 H 79 Q 87 18 87 26 Q 87 34 79 34 H 43 Q 37 34 37 40 V 74 Q 37 82 45 82 Q 53 82 53 74 V 54 Q 53 48 59 48 H 76 Q 84 48 84 56 Q 84 64 76 64 H 68 V 78']
  ];
  const carvedBook = [
    ...Object.values(books).flatMap((book,index) => book.map(([name,left,right]) =>
      [name,paths[left],paths[right ?? left],true,null,index >= 2])),
    ...carved.map(([name,path]) => [name,path,path,true,null,true])
  ];
  const grooveWidths = [10,6.8,5.7,4.8];
  const ageGrowth = age => 1.2**(age-2);
  const ageCount = (base,age) => Math.max(base+age-2,Math.round(base*ageGrowth(age)));

  const diagonal = Math.PI / 7;
  const vertical = Math.PI / 2;
  const trailStyles = {
    sail:['round',-.35], rainbow:['round',0], stripe:['round',-diagonal], creek:['round',.18],
    rocket:['round',vertical], hill:['zig',.12], bowl:['round',-.2], bend:['step',vertical],
    sunny:['round',diagonal], ripple:['round',-.12], swoop:['round',-diagonal], zig:['zig',0],
    gate:['step',vertical], coil:['spiral',-.9], winding:['round',0], heart:['round',.29],
    cloud:['round',-.25], rectangular:['step',.05], glider:['zig',-.2], flower:['scallop',0],
    octagon:['step',diagonal], bubble:['spiral',.9], steps:['step',-diagonal], double:['lobes',0],
    quick:['round',.22], shell:['spiral',-.1], spark:['zig',.12], corners:['step',0],
    bow:['round',vertical-.2], loop:['lobes',-.22], updown:['round',vertical+.24],
    kite:['zig',vertical], beach:['round',-.13], apple:['round',.17], train:['step',vertical],
    duck:['round',diagonal], frog:['zig',vertical-.17], scoop:['round',-.31],
    construction:['step',.19], octopus:['spiral',1.45], robot:['step',vertical+.12],
    'Spiral Groove':['spiral',-1.6], 'Nested Turns':['nested',0]
  };
  const styleByPath = new Map([
    ...Object.entries(paths), ...themes.map(([,key,path]) => [key,path]), ...carved
  ].map(([name,path]) => [path,trailStyles[name]]));

  function returnRuns(style,passes,pitch,run) {
    const left = -run/2, right = run/2;
    const commands = [['M',left,0]];
    for (let lane=0;lane<passes;lane++) {
      const y = lane*pitch, direction = lane%2 ? -1 : 1;
      const x = direction === 1 ? right : left;
      commands.push(['L',x,y]);
      if (lane === passes-1) break;
      if (style === 'step') {
        const radius = pitch*.29, outside = x+direction*radius;
        commands.push(['Q',outside,y,outside,y+radius],['L',outside,y+pitch-radius],
          ['Q',outside,y+pitch,x,y+pitch]);
      } else {
        const outside = x+direction*pitch*2/3;
        commands.push(['C',outside,y,outside,y+pitch,x,y+pitch]);
      }
    }
    return commands;
  }

  function openSpiral(turns) {
    // Keep an open center and a constant amount of space between complete turns.
    const end = turns*2*Math.PI, steps = Math.ceil(end*9);
    return Array.from({length:steps+1},(_,i) => {
      const angle = end*(1-i/steps), radius = 8+angle*3.2;
      return [i ? 'L' : 'M',radius*Math.cos(angle),radius*Math.sin(angle)];
    });
  }

  function zigzagRuns(passes) {
    const points = Array.from({length:passes+1},(_,i) => [(i%2 ? 1 : -1)*24,i*29]);
    const nearer = (point,neighbor) => point.map((value,i) => value*.84+neighbor[i]*.16);
    const commands = [['M',...points[0]]];
    for (let i=1;i<passes;i++) {
      const point = points[i];
      commands.push(['L',...nearer(point,points[i-1])],['Q',...point,...nearer(point,points[i+1])]);
    }
    commands.push(['L',...points.at(-1)]);
    return commands;
  }

  function nestedTurns(passes) {
    const pitch = 16, far = 29+(passes-1)*pitch;
    const points = [[0,0]];
    for (let lane=0;lane<passes;lane++) {
      const inset = lane*pitch;
      if (lane%2) points.push([far-inset,inset],[0,inset]);
      else points.push([far-inset,inset],[far-inset,far]);
      if (lane === passes-1) break;
      if (lane%2) points.push([0,inset+pitch]);
      else points.push([far-inset-pitch,far]);
    }
    const stepToward = (point,next) => {
      const dx = next[0]-point[0], dy = next[1]-point[1];
      const trim = 5/Math.hypot(dx,dy);
      return [point[0]+dx*trim,point[1]+dy*trim];
    };
    const commands = [['M',...points[0]]];
    for (let i=1;i<points.length-1;i++) {
      const point = points[i];
      commands.push(['L',...stepToward(point,points[i-1])],['Q',...point,...stepToward(point,points[i+1])]);
    }
    commands.push(['L',...points.at(-1)]);
    return commands;
  }

  function stackedLoops(count) {
    // An opening on the side of each oval keeps the exit clear of the incoming run.
    const commands = [['M',24,-19]];
    for (let i=0;i<count;i++) {
      const y = i*82;
      commands.push(['C',10,y-30,-26,y-29,-28,y-6],['C',-30,y+16,-1,y+31,24,y+19]);
      if (i < count-1) commands.push(['C',46,y+8,46,y+74,24,y+63]);
    }
    return commands;
  }

  function scallopedPeak(humps) {
    const steps = humps*16;
    return Array.from({length:steps+1},(_,i) => {
      const t = i/steps, angle = Math.PI*(1+t);
      const radius = 31+5.6*Math.sin(t*humps*2*Math.PI)*Math.sin(t*Math.PI);
      return [i ? 'L' : 'M',radius*Math.cos(angle),1.25*radius*Math.sin(angle)];
    });
  }

  function calibratedTrail(probe,commands,angle,target) {
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const points = commands.map(([command,...coordinates]) => {
      const rotated = [];
      for (let i=0;i<coordinates.length;i+=2) {
        const x = coordinates[i], y = coordinates[i+1];
        rotated.push(x*cos-y*sin,x*sin+y*cos);
      }
      return [command,rotated];
    });
    const render = (scale,x,y) => points.map(([command,coordinates]) => command+' '+
      coordinates.map((value,i) => (value*scale+(i%2 ? y : x)).toFixed(3)).join(' ')).join(' ');
    probe.setAttribute('d',render(1,0,0));
    const scale = target/probe.getTotalLength(), box = probe.getBBox();
    return render(scale,50-scale*(box.x+box.width/2),50-scale*(box.y+box.height/2));
  }

  function olderTrail(probe,style,angle,age,target) {
    const passes = 2+Math.floor(Math.max(0,target-49)/79);
    if (style === 'spiral') return calibratedTrail(probe,openSpiral(1.05+(age-2)*.21),angle,target);
    if (style === 'nested') {
      return calibratedTrail(probe,nestedTurns(3+Math.floor(Math.max(0,target-265)/135)),angle,target);
    }
    if (style === 'lobes') {
      return calibratedTrail(probe,stackedLoops(target < 282 ? 2 : 3),angle,target);
    }
    if (style === 'scallop') return calibratedTrail(probe,scallopedPeak(age+1),angle,target);
    const pitch = Math.min(24,78/(passes-1),target*.24);
    const run = (target-1.48*pitch*(passes-1))/passes;
    const commands = style === 'zig' ? zigzagRuns(Math.max(3,Math.floor(target/71)+1)) :
      returnRuns(style,passes,pitch,run);
    return calibratedTrail(probe,commands,angle,target);
  }

  // Open the ends of the older loops and tight figures, preserving their age-2 distance.
  const openBaselines = new Map([
    [paths.heart,'M 29 73 C 8 53 12 20 32 19 C 40 19 46 27 50 34 C 56 24 66 16 76 21 C 96 30 86 63 68 75'],
    [paths.glider,'M 15 83 L 42 17 Q 45 12 50 18 L 86 55 Q 90 61 84 64 L 54 80'],
    [paths.bubble,'M 29 80 C 7 60 17 20 48 20 C 83 19 92 61 67 74 Q 62 77 54 77'],
    [paths.kite,'M 50 16 L 82 41 L 52 74 L 20 41 L 30 32'],
[paths.spark,'M 50 13 Q 53 13 61 34 L 84 39 Q 88 40 85 44 L 69 60 L 72 77 Q 73 83 67 81 L 50 71 L 32 81 Q 27 83 28 77 L 31 60 L 15 44 Q 12 40 18 39 L 35 36'],
[paths.beach,'M 18 64 Q 31 31 46 58 T 78 47 L 88 22']
  ]);
  const reworkedBaselines = new Set([paths.zig,paths.double,paths.flower,paths.shell,paths.corners,paths.bow,
    paths.loop,themes[3][2],carved[0][1],carved[1][1]]);

  function trailSeries(probe,original) {
    probe.setAttribute('d',original);
    const length = probe.getTotalLength();
    const [style,angle] = styleByPath.get(original);
    const sketch = openBaselines.get(original);
    let base = original;
    if (sketch) {
      const commands = sketch.split(/ (?=[MLQC])/).map(segment => {
        const [type,...coordinates] = segment.split(' ');
        return [type,...coordinates.map(Number)];
      });
      base = calibratedTrail(probe,commands,0,length);
    } else if (reworkedBaselines.has(original)) {
      base = olderTrail(probe,style,angle,2,length);
    }
    const paths = [base,...[3,4,5].map(age => olderTrail(probe,style,angle,age,length*ageGrowth(age)))];
    const boxes = paths.map(path => {
      probe.setAttribute('d',path);
      return probe.getBBox();
    });
    const x = Math.min(...boxes.map(box => box.x)), y = Math.min(...boxes.map(box => box.y));
    const right = Math.max(...boxes.map(box => box.x+box.width)), bottom = Math.max(...boxes.map(box => box.y+box.height));
    // Sharing the frame keeps the distance increase visible at the same scale on every age setting.
    return {paths,bounds:{x,y,width:right-x,height:bottom-y}};
  }

  function trailFrame(bounds,margin,mirror = false) {
    const x = mirror ? 100-bounds.x-bounds.width : bounds.x;
    return {x:x-margin,y:bounds.y-margin,width:bounds.width+2*margin,height:bounds.height+2*margin};
  }

  const viewBoxFor = frame => Object.values(frame).join(' ');
  const { colors: paintColors, picker, rainbowSwatch } = window.SaNaPaint;
  const palette = [['Rainbow','rainbow'], ...picker(['Mint','Pink','Gold','Purple'])];
  const ocean = ['Starfish','Crab','Seahorse','Sea Urchin','Stingray','Pufferfish','Squid','Sea Turtle'];
  const matchingThemes = [
    ['Ocean Friends',...ocean],
    ['Orchard','apple','scoop','frog','duck','octopus','train','robot','construction'],
    ['Pond Friends','frog','duck','octopus','apple','scoop','robot','train','construction','Sea Turtle'],
    ['Toy Workshop','robot','train','construction','octopus','duck','frog','scoop','apple','blue-train','dump-truck']
  ];
  const glossyBlocks = window.SaNaGlossyBlocks.core;
  const shapeCategories = ['mixed','numbers','letters','animals','fruits','vegetables','utensils','transports'];
  const shapePairThemes = glossyBlocks.categories.filter(({id}) => shapeCategories.includes(id))
    .map(({name,id}) => [name,id]);
  const shapePairBase = 5;

  const shapePaintOrder = ['Red','Gold','Green','Blue','Purple','Mint','Pink','Gold','Blue'];
  const shapePaint = new Map(glossyBlocks.items('mixed',5).map(({id},index) =>
    [id,paintColors[shapePaintOrder[index%shapePaintOrder.length]]]));

  let shapeFinishSequence = 0;

  function addShapeShine(image,color) {
    const faces = image.querySelectorAll('[data-glossy-shape] > [fill]:not([fill="none"],[data-glossy-hit])');
    if (!faces.length) return;
    const id = 'neuro-shape-finish-'+(++shapeFinishSequence);
    const defs = svg('defs',{});
    const body = svg('radialGradient',{id:id+'-body',cx:'34%',cy:'24%',r:'86%'});
    const highlight = svg('radialGradient',{id:id+'-shine',cx:'31%',cy:'20%',r:'24%'});
    body.append(svg('stop',{offset:0,'stop-color':'color-mix(in srgb,'+color+' 68%,white)'}),
      svg('stop',{offset:'.36','stop-color':color}),
      svg('stop',{offset:'.83','stop-color':'color-mix(in srgb,'+color+' 82%,black)'}),
      svg('stop',{offset:1,'stop-color':'color-mix(in srgb,'+color+' 92%,black)'}));
    highlight.append(svg('stop',{offset:0,'stop-color':'#fff','stop-opacity':'.8'}),
      svg('stop',{offset:'.38','stop-color':'#fff','stop-opacity':'.28'}),
      svg('stop',{offset:1,'stop-color':'#fff','stop-opacity':0}));
    defs.append(body,highlight);
    image.prepend(defs);
    for (const face of faces) {
      face.setAttribute('fill','url(#'+id+'-body)');
      face.setAttribute('stroke','color-mix(in srgb,'+color+' 76%,black)');
      const sheen = face.cloneNode(false);
      sheen.setAttribute('fill','url(#'+id+'-shine)');
      sheen.setAttribute('stroke','none');
      face.after(sheen);
    }
  }

  function glossyPairTile(item) {
    const image = svg('svg',{viewBox:'0 0 180 180',class:'neuro-glossy-art','aria-hidden':'true',focusable:'false'});
    const color = shapePaint.get(item.id);
    image.innerHTML = glossyBlocks.tile(color ? {...item,color} : item,'neuro-pairs');
    if (color) addShapeShine(image,color);
    return image;
  }

  const ladderColors = ['Blue','Gold','Green','Red','Purple','Pink','Mint']
    .map(name => palette.find(([color]) => color === name));
  const pictureVariants = {
    'blue-train':['train','Blue Train'],
    'dump-truck':['construction','Dump Truck']
  };
  const matchLabels = Object.fromEntries([
    ...themes.map(([name,key]) => [key,name]),...ocean.map(name => [name,name]),
    ...Object.entries(pictureVariants).map(([key,[,name]]) => [key,name])
  ]);
  const spriteIndexes = new Map(themes.map(([,key],index) => [key,index]));
  function decorate(element,pack,key,side) {
    const oceanIndex = ocean.indexOf(key);
    if (oceanIndex !== -1) {
      element.style.setProperty('--sprite-art','url('+artwork+'ocean-characters.webp)');
      element.style.setProperty('--sprite-size','400% 200%');
      element.style.setProperty('--sprite-column',(oceanIndex%4)*100/3+'%');
      element.style.setProperty('--sprite-row',oceanIndex<4 ? '0%' : '100%');
      return;
    }
    if (pictureVariants[key]) {
      pack = 'together';
      key = pictureVariants[key][0];
    }
    element.style.setProperty('--sprite-art','url('+trailArtwork+pack+'-characters.webp)');
    element.style.setProperty('--sprite-column',spriteIndexes.get(key)*100/(themes.length-1)+'%');
    element.style.setProperty('--sprite-row',side ? '100%' : '0%');
  }
  const clamp = (n,low,high) => Math.max(low,Math.min(n,high));
  const modes = [
    ['trace','Carved Trails'], ['together','Parallel Trails'], ['opposite','Opposite Trails'],
    ['match','Picture Pairs'], ['shapes','Glossy Shapes'], ['ladder','Color Ladder']
  ];
  const freeBrushTools = [
    ['pen','Brush','Drag to draw with the glow brush.','You made a glowing drawing!'],
    ['paint','Paint','Drag to paint with a smooth stroke.','You added a painted stroke!'],
    ['erase','Erase','Rub over the marks you want to remove.']
  ];
  const beamTools = [
    ['biometric','Biometric Beam Scan','Drag the scan ring to leave a glowing trail.','You drew a glowing scan trail!'],
    ['dot','Dot Beam','Touch to place a dot. Keep dragging to fan light out from it.','You spread light from a dot!'],
    ['line','Line Beam','Draw a line and lift. Draw a second path to spread light between them.','You joined two paths with light!']
  ];
  const drawingTools = [...freeBrushTools,...beamTools];
  const defaultFrame = {x:0,y:0,width:100,height:100};
  const exerciseArrow = direction => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
    (direction < 0 ? 'M15 5 8 12l7 7' : 'm9 5 7 7-7 7') + '"/></svg>';
  const endpointChips =
    '<span class="neuro-start-label"><svg viewBox="0 0 16 16" aria-hidden="true"><circle class="neuro-start" cx="8" cy="8" r="5.6"/></svg>Start</span>' +
    '<span class="neuro-finish-label"><svg viewBox="0 0 16 16" aria-hidden="true"><polygon class="neuro-finish" points="' + star({x:8,y:8}) + '"/></svg>Finish</span>';

  const blankCreation = () => ({
    freeUndo:[], freeRedo:[], freeStrokes:[], thankedTools:new Set(),
    activeBeam:null, frozen:false, spin:0, tilt:0
  });

  function mount({scene, hint:showHint, feedback, speak, celebrate, demoState, practiceGroups}) {
    const room = document.createElement('section');
    room.id = 'neuro-room';
    room.hidden = true;
    room.setAttribute('aria-label','Little Hands Neuro Gym');
    room.innerHTML =
      '<div class="neuro-tools" role="group" aria-label="Neuro Gym tools">' +
        '<div class="neuro-main-tools">' +
        '<div class="neuro-tabs" role="group" aria-label="Neuro Gym boards">' +
          '<button id="neuro-exercises" type="button" aria-pressed="true" aria-controls="neuro-boards">Exercises</button>' +
          '<button id="neuro-free" type="button" aria-pressed="false" aria-controls="neuro-boards">Free Create</button>' +
        '</div>' +
        '<select id="neuro-mode" aria-label="Activity type"></select>' +
        '<select id="neuro-create-mode" aria-label="Free Create activity" hidden>' +
          '<option value="free">Free Drawing</option><option value="letters">Letter Practice</option></select>' +
        '<div id="neuro-writing-options" hidden>' +
          '<select id="neuro-writing-category" aria-label="Letter Practice category">' +
            '<option value="">Blank Board</option><option value="upper">Uppercase</option>' +
            '<option value="lower">Lowercase</option><option value="numbers">Numbers</option><option value="signs">Signs</option></select>' +
          '<div class="writing-background" role="group" aria-label="Board background">' +
            '<button type="button" data-writing-paper="white" aria-pressed="false">White</button>' +
            '<button type="button" data-writing-paper="black" aria-pressed="true">Black</button>' +
            '<button type="button" data-writing-grid aria-pressed="false">Grid</button></div>' +
          '<button id="neuro-writing-directions" type="button" aria-pressed="true" hidden>Directions</button>' +
          '<div class="neuro-writing-brushes" role="group" aria-label="Writing brush">' +
            '<button type="button" data-writing-width="pen" aria-label="Pen (ultra-thin)" title="Ultra-thin pen" aria-pressed="false">Pen</button>' +
            '<button type="button" data-writing-width="small" aria-pressed="false">Small</button>' +
            '<button type="button" data-writing-width="medium" aria-pressed="true">Medium</button>' +
            '<button type="button" data-writing-width="large" aria-pressed="false">Large</button>' +
            '<button id="neuro-writing-eraser" type="button" aria-pressed="false">Eraser</button></div>' +
        '</div>' +
        '<div class="neuro-edit-group"><button id="neuro-undo" class="soft-button" type="button" aria-label="Undo last drawing" disabled>Undo</button>' +
        '<button id="neuro-redo" class="soft-button" type="button" aria-label="Redo drawing edit" hidden disabled>Redo</button></div>' +
        '</div>' +
      '</div>' +
      '<div class="neuro-pages" role="group" aria-label="Choose an exercise">' +
        '<button id="neuro-previous" class="soft-button" type="button" aria-label="Previous exercise" title="Previous exercise">' +
          exerciseArrow(-1) + '<span>Back</span></button>' +
        '<div id="neuro-exercise" role="group" aria-label="Exercise thumbnails"></div>' +
        '<button id="neuro-next" class="soft-button" type="button" aria-label="Next exercise" title="Next exercise">' +
          '<span>Next</span>' + exerciseArrow(1) + '</button></div>' +
      '<div id="neuro-writing-thumbnails" class="neuro-pages" role="group" aria-label="Practice thumbnails" hidden></div>' +
      '<div class="neuro-pair" id="neuro-boards">' +
        '<section class="neuro-lane" data-neuro-lane="left" aria-label="Left hand drawing board"></section>' +
        '<div class="neuro-divider"><div class="neuro-steps" hidden></div></div>' +
        '<section class="neuro-lane" data-neuro-lane="right" aria-label="Right hand drawing board"></section>' +
      '</div>';
    scene.before(room);
    const $ = id => room.querySelector('#neuro-' + id);
    const picker = $('exercise'), category=$('writing-category'), writingOptions=$('writing-options');
    const thumbnails=$('writing-thumbnails'), directions=$('writing-directions'), eraser=$('writing-eraser');
    const writing=window.SaNaWriting, categoryPicker=writing.categoryPicker(category,'Letter Practice');
    const practiceSurface=$('boards');
    writing.surfaceControls(writingOptions,practiceSurface,'black');
    category.hidden=Boolean(categoryPicker.trigger);
    if(categoryPicker.trigger)categoryPicker.trigger.hidden=false;
    let selectedGuide='', practiceAge, guideChoices=[], showDirections=true, writingSize='medium', erasing=false;
    const sizeButtons=[...writingOptions.querySelectorAll('[data-writing-width]')];
    sizeButtons.forEach(button=>button.addEventListener('click',()=>{
      writingSize=button.dataset.writingWidth;
      for(const item of sizeButtons)item.setAttribute('aria-pressed',String(item===button));
    }));
    const pageButtons = picker.parentElement;
    const companion = document.getElementById('hint').parentElement;
    const steps = room.querySelector('.neuro-steps');
    const renderer = window.SaNaStudioBeams;
    const contacts = new Map(), history = [], selectedExercises = new Map();
    let freeEditOrder = 0;
    const shapeOffsets = new Map();
    const probeSvg = svg('svg',{width:0,height:0,'aria-hidden':'true',class:'neuro-path-probe'});
    const probe = svg('path',{});
    probeSvg.append(probe);
    room.append(probeSvg);
    const trailCache = new Map();
    const lanes = [...room.querySelectorAll('.neuro-lane')].map((element, index) => {
      const side = index ? 'Right' : 'Left';
      element.innerHTML =
        '<header class="neuro-lane-tools"><strong class="neuro-hand" role="status"></strong>' +
          '<div class="neuro-color-row" role="group" aria-label="' + side + ' brush colors"></div>' +
          '<div class="neuro-drawing-tools" data-drawing-side="' + side.toLowerCase() + '" role="group" aria-label="' + side + ' Free Drawing controls">' +
            '<div class="neuro-free-tools" role="group" aria-label="' + side + ' drawing tools">' +
              freeBrushTools.map(([value,label])=>'<button type="button" data-free-tool="'+value+'" aria-pressed="false">'+label+'</button>').join('') +
            '</div>' +
            '<select class="neuro-beams" aria-label="' + side + ' beam tool"></select>' +
            '<div class="neuro-free-sizes" role="group" aria-label="' + side + ' brush size">' +
              '<span class="neuro-size-label" aria-hidden="true">Size</span>' +
              '<button type="button" data-free-size="pen" aria-label="Pen (ultra-thin)" title="Ultra-thin pen" aria-pressed="false">Pen</button>' +
              '<button type="button" data-free-size="thin" aria-pressed="false">Thin</button>' +
              '<button type="button" data-free-size="medium" aria-pressed="false">Medium</button>' +
              '<button type="button" data-free-size="normal" aria-pressed="true">Normal</button>' +
            '</div></div>' +
          '<button class="neuro-set" type="button" aria-pressed="false"></button>' +
          '<div class="neuro-turn" role="group" aria-label="' + side + ' spin and tilt controls">' +
            '<button class="neuro-spin" type="button" aria-label="Spin ' + side.toLowerCase() + ' drawing">Spin</button>' +
            '<button class="neuro-tilt" type="button" aria-label="Tilt ' + side.toLowerCase() + ' drawing">Tilt</button>' +
            '<button class="neuro-flat" type="button" aria-label="Reset ' + side.toLowerCase() + ' spin and tilt">0°</button>' +
          '</div><div class="neuro-lane-edits" role="group" aria-label="' + side + ' drawing edits">' +
            '<button class="neuro-lane-undo" type="button" aria-label="Undo ' + side + '" disabled>Undo</button>' +
            '<button class="neuro-lane-redo" type="button" aria-label="Redo ' + side + '" disabled>Redo</button>' +
            '<button class="neuro-lane-clear" type="button" aria-label="Clear ' + side + '" disabled>Clear</button>' +
          '</div></header>' +
        '<div class="neuro-key" role="group" aria-label="' + side + ' trail markers" hidden>' + endpointChips + '</div>' +
        '<div class="neuro-field"><span class="neuro-motif neuro-sprite" aria-hidden="true" hidden></span>' +
        '<div class="neuro-board writing-surface"><canvas class="neuro-ink" aria-hidden="true"></canvas>' +
          '<figure class="neuro-writing-example" hidden><div class="writing-example-image" role="img"></div>' +
          '<div class="writing-quantity" aria-hidden="true"></div><figcaption></figcaption></figure>' +
          '<span class="neuro-scan-tip" aria-hidden="true" hidden></span>' +
          '<canvas class="neuro-sample" aria-hidden="true"></canvas>' +
          '<div class="neuro-callouts" aria-hidden="true" hidden>' + endpointChips + '</div>' +
          '<div class="neuro-targets" hidden></div></div></div>';
      const find = name => element.querySelector('.neuro-' + name);
      const board = find('board'), ink = find('ink'), sample = find('sample');
      const guide = svg('svg',{viewBox:'0 0 100 100',class:'neuro-guide','aria-hidden':'true'});
      const markers = svg('svg',{viewBox:'0 0 100 100','aria-hidden':'true'});
      const guideArt=svg('g',{class:'neuro-writing-art'}), guideOrder=svg('g',{class:'neuro-writing-order'});
      board.insertBefore(guide,ink);
      board.insertBefore(markers,find('targets'));
      const colorRow = find('color-row');
      const colorChoices = palette.map(([name,value],i) => {
        const button = document.createElement('button'), swatch = document.createElement('i');
        button.type = 'button';
        button.dataset.color = value;
        button.setAttribute('aria-pressed',String(i === 0));
        swatch.className = 'neuro-swatch';
        swatch.setAttribute('aria-hidden','true');
        swatch.style.background = value === 'rainbow' ? rainbowSwatch : value;
        button.append(swatch,document.createTextNode(name));
        return button;
      });
      colorRow.replaceChildren(...colorChoices);
      const beams=find('beams');
      const beamPlaceholder=new Option('Beam tools','');
      beamPlaceholder.disabled=true;
      beams.replaceChildren(beamPlaceholder,...beamTools.map(([value,name])=>new Option(name,value)));
      beams.value='biometric';
      const lane = {
        index, side, element, board, ink, sample, guide, markers, colorChoices, paintColor:'rainbow', badge:find('hand'),
        beams, freeTool:'biometric', freeSize:'normal',
        freeToolButtons:[...find('free-tools').querySelectorAll('button')],
        freeSizeButtons:[...find('free-sizes').querySelectorAll('button')],
        drawingTools:find('drawing-tools'),
        set:find('set'), spinButton:find('spin'), tiltButton:find('tilt'), flat:find('flat'),
        motif:find('motif'), field:find('field'), key:find('key'), callouts:find('callouts'),
        targets:find('targets'), scanTip:find('scan-tip'),
        undo:find('lane-undo'), redo:find('lane-redo'), clear:find('lane-clear'),
        progress:0, strokes:[], geometry:[], creationBoards:new Map(), ...blankCreation(),
        guideArt,guideOrder,example:find('writing-example')
      };
      element.style.setProperty('--lane-color', colors[index]);
      colorRow.addEventListener('click',event => {
        const choice = event.target.closest('button');
        if (!choice || choice.disabled || lane.paintColor === choice.dataset.color) return;
        lane.paintColor = choice.dataset.color;
        if(mode==='letters'){erasing=false;eraser.setAttribute('aria-pressed','false');}
        for (const button of colorChoices) button.setAttribute('aria-pressed',String(button === choice));
        lane.activeBeam = null;
      });
      return lane;
    });
    const mainTools=room.querySelector('.neuro-main-tools');
    mainTools.before(lanes[0].drawingTools);
    mainTools.after(lanes[1].drawingTools);
    let age = 2, exercise = 0, mode = 'trace', demo = null, pairGame = null, exerciseRound = null, currentExercises = [];
    let creationMode = 'free', creationPage = 'free';
    const creating = () => mode === 'free' || mode === 'letters';
    $('mode').replaceChildren(...modes.map(([value,label]) => new Option(label,value)));
    const tracing = () => ['trace','together','opposite'].includes(mode);
    const tapping = () => mode === 'match' || mode === 'shapes' || mode === 'ladder';
    const shapeRoundKey = () => age+':'+exercise;
    const pairWord = () => mode === 'shapes' ? 'item' : 'picture';

    function hint(words) {
      showHint(words);
      companion.removeAttribute('data-neuro-praise');
    }

    function praise(words, completed = false) {
      hint(words);
      companion.setAttribute('data-neuro-praise','');
      speak(words);
      if (completed) celebrate();
    }

    function trailForAge(path) {
      if (!trailCache.has(path)) trailCache.set(path,trailSeries(probe,path));
      const series = trailCache.get(path);
      return {path:series.paths[age-2],bounds:series.bounds};
    }

    function selectCreationPage(key) {
      if (key===creationPage) return;
      clearContacts();
      for (const lane of lanes) {
        lane.creationBoards.set(creationPage,{...captureFreeBoard(lane),freeUndo:lane.freeUndo,freeRedo:lane.freeRedo});
        Object.assign(lane,lane.creationBoards.get(key) ?? blankCreation());
      }
      creationPage=key;
    }

    function syncPracticeOptions() {
      if (practiceAge===age && thumbnails.dataset.category===category.value) return;
      const group=practiceGroups(age).find(item=>item.value===category.value);
      guideChoices=group?.choices ?? [];
      if (!guideChoices.some(([value])=>value===selectedGuide)) selectedGuide=guideChoices[0]?.[0] ?? '';
      thumbnails.dataset.category=category.value;
      thumbnails.replaceChildren(...guideChoices.map(([value,label])=>{
        const button=document.createElement('button');
        button.type='button';
        button.className='brush-thumb neuro-writing-thumb';
        button.dataset.character=value;
        button.textContent=value;
        button.setAttribute('aria-label',label);
        return button;
      }));
      thumbnails.scrollLeft=0;
      practiceAge=age;
    }

    const writingSampleStep = .75;
    const writingWidths = {small:6.5,medium:9.5,large:12};
    const penWidth = 1.25;
    const freeSizeScales = {pen:.2,thin:.42,medium:.7,normal:1};

    function sampleWritingStrokes(strokes,step) {
      return strokes.map(({stroke,x}) => {
        if(typeof stroke!=='string')return [{x:x+stroke[0],y:stroke[1]}];
        probe.setAttribute('d',stroke);
        const length=probe.getTotalLength(), segments=Math.max(1,Math.ceil(length/step));
        return Array.from({length:segments+1},(_,index) => {
          const point=probe.getPointAtLength(length*index/segments);
          return {x:x+point.x,y:point.y};
        });
      });
    }

    function writingFit(lane) {
      const fit=boardFit(lane.guide,lane.writingFrame);
      const board=lane.board.getBoundingClientRect(), guide=lane.guide.getBoundingClientRect();
      fit.x+=guide.left-board.left;
      fit.y+=guide.top-board.top;
      return fit;
    }

    function writingGuide(lane) {
      const {guideArt,guideOrder,guide,example}=lane;
      guide.replaceChildren(guideArt,guideOrder);
      lane.writingRoutes=sampleWritingStrokes(writing.renderGuide(selectedGuide,guideArt,guideOrder),writingSampleStep);
      writing.renderExample(selectedGuide,example,example.firstElementChild,example.children[1]);
      const sign=category.value==='signs' && selectedGuide;
      if (sign) {
        example.hidden=false;
        example.dataset.kind='sign';
        example.querySelector('figcaption').textContent=guideChoices.find(([value])=>value===sign)[1];
      }
      lane.board.toggleAttribute('data-writing-example',!example.hidden);
      if (selectedGuide) {
        const {x,y,width,height}=guideArt.getBBox();
        lane.writingFrame={x:x-10,y:y-10,width:width+20,height:height+20};
        guide.setAttribute('viewBox',viewBoxFor(lane.writingFrame));
      }
      guideOrder.style.display=showDirections?'':'none';
      lane.writingShapes=[...guideArt.querySelectorAll('.guide-interior,circle')];
      positionWritingInk(lane);
    }

    function positionWritingInk(lane) {
      const {board,ink,guideArt}=lane;
      const {width,height,left,top}=board.getBoundingClientRect();
      if(!selectedGuide||mode!=='letters'||!width||!height){
        ink.style.removeProperty('mask-image');
        return;
      }
      const matrix=guideArt.getScreenCTM();
      if(!matrix)return;
      const mask=svg('svg',{viewBox:'0 0 '+width+' '+height});
      const inside=svg('g',{transform:'matrix('+[matrix.a,matrix.b,matrix.c,matrix.d,matrix.e-left,matrix.f-top].join(' ')+')'});
      for(const shape of lane.writingShapes){
        const copy=shape.cloneNode();
        if(copy.localName==='circle')copy.setAttribute('fill','white');
        else{
          copy.setAttribute('fill','none');
          copy.setAttribute('stroke','white');
          copy.setAttribute('stroke-width','13');
          copy.setAttribute('stroke-linecap','round');
          copy.setAttribute('stroke-linejoin','round');
        }
        inside.append(copy);
      }
      mask.append(inside);
      ink.style.maskImage='url("data:image/svg+xml,'+encodeURIComponent(new XMLSerializer().serializeToString(mask))+'")';
    }

    function canTouchWritingGuide(lane,event) {
      if(mode!=='letters'||!selectedGuide)return true;
      return lane.writingShapes.some(shape=>{
        const matrix=shape.getScreenCTM();
        if(!matrix)return false;
        const local=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
        return shape.localName==='circle'?shape.isPointInFill(local):shape.isPointInStroke(local);
      });
    }

    function nearestWritingPoint(route,point,center,reach) {
      const first=center===undefined?0:Math.max(0,center-reach);
      const last=center===undefined?route.length-1:Math.min(route.length-1,center+reach);
      let index=first, distance=Infinity;
      for(let i=first;i<=last;i++){
        const candidate=Math.hypot(point.x-route[i].x,point.y-route[i].y);
        if(candidate<distance){index=i;distance=candidate;}
      }
      return {index,distance};
    }

    function drawWritingSegment(canvas,stroke,previous,next,fit) {
      const end=pointOnBoard(fit,next);
      const start=previous?pointOnBoard(fit,previous):{x:end.x+.05,y:end.y};
      drawSegment(canvas,start,end,stroke,fit.scale);
    }

    function appendWritingPoint(lane,stroke,point,fit) {
      drawWritingSegment(lane.ink,stroke,stroke.points.at(-1),point,fit);
      stroke.points.push(point);
    }

    function followWritingGuide(contact,point,previous,finishTap=false) {
      const {lane,stroke}=contact, fit=writingFit(lane);
      if(!fit.scale)return;
      const local={x:(point.x-fit.x)/fit.scale,y:(point.y-fit.y)/fit.scale};
      contact.writingStart ??= local;
      const origin=contact.writingStart, tolerance=age===2?7.5:6.7;
      const travel=previous?Math.hypot(point.x-previous.x,point.y-previous.y)/fit.scale:0;
      if(!contact.writingRoute){
        const fromStart=Math.hypot(local.x-origin.x,local.y-origin.y);
        if(!finishTap&&fromStart<1.15)return;
        const reach=Math.ceil((Math.min(18,fromStart)+3)/writingSampleStep);
        let best;
        for(const route of lane.writingRoutes){
          const entry=nearestWritingPoint(route,origin);
          if(entry.distance>tolerance)continue;
          const next=nearestWritingPoint(route,local,entry.index,reach);
          if(next.distance>tolerance || (!finishTap&&next.index===entry.index&&route.length>1))continue;
          const score=next.distance+entry.distance*.3;
          if(!best||score<best.score)best={route,entry,next,score};
        }
        if(!best)return;
        contact.writingRoute=best.route;
        contact.writingIndex=best.entry.index;
        appendWritingPoint(lane,stroke,best.route[best.entry.index],fit);
        if(finishTap)return;
        extendWritingTrace(contact,best.next.index,fit);
        return;
      }
      const reach=Math.ceil((Math.min(18,travel)+4)/writingSampleStep);
      const next=nearestWritingPoint(contact.writingRoute,local,contact.writingIndex,reach);
      if(next.distance<=tolerance)extendWritingTrace(contact,next.index,fit);
    }

    function extendWritingTrace(contact,index,fit) {
      const {lane,stroke,writingRoute,writingIndex}=contact;
      const direction=Math.sign(index-writingIndex);
      if(!direction||(contact.writingDirection&&direction!==contact.writingDirection))return;
      contact.writingDirection=direction;
      for(let i=writingIndex;i!==index;){
        i+=direction;
        appendWritingPoint(lane,stroke,writingRoute[i],fit);
      }
      contact.writingIndex=index;
    }

    function updatePracticeGuides() {
      for(const button of thumbnails.children){
        const active=button.dataset.character===selectedGuide;
        button.setAttribute('aria-pressed',String(active));
        button.classList.toggle('current',active);
      }
      directions.hidden=!selectedGuide;
      directions.setAttribute('aria-pressed',String(showDirections));
      thumbnails.hidden=!guideChoices.length;
      lanes.forEach(writingGuide);
    }

    function showPracticePage(value) {
      stopDemo(false);
      selectedGuide=value;
      selectCreationPage('letters:'+age+':'+value);
      updatePracticeGuides();
      resize();
      lanes.forEach(redraw);
      updateEditControls();
      instructions();
    }

    function exercises() {
      if (mode === 'trace') return carvedBook;
      if (mode === 'together' || mode === 'opposite') {
        return themes.map(([label,key,path]) => [
          label,path,path,mode === 'opposite',key
        ]);
      }
      if (mode === 'match') return matchingThemes;
      if (mode === 'shapes') return shapePairThemes;
      if (mode === 'ladder') return [['Level 1'],['Level 2'],['Level 3']];
      return [];
    }

    function exerciseThumbnail(entry,index) {
      const [label,path] = entry;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'brush-thumb neuro-thumb';
      button.dataset.exercise = index;
      button.title = label;
      const title = document.createElement('span');
      title.textContent = label;
      if (tracing()) {
        const trail = trailForAge(path);
        const preview = svg('svg',{viewBox:viewBoxFor(trailFrame(trail.bounds,5)),class:'neuro-trail-preview','aria-hidden':'true'});
        preview.append(svg('path',{d:trail.path}));
        button.append(preview);
      } else if (mode === 'match') {
        const picture = document.createElement('i');
        picture.className = 'neuro-sprite';
        picture.setAttribute('aria-hidden','true');
        decorate(picture,'opposite',entry[1],0);
        button.append(picture);
      } else if (mode === 'shapes') {
        button.append(glossyPairTile(glossyBlocks.items(entry[1],age)[0]));
      } else {
        const colors = document.createElement('i');
        colors.className = 'neuro-thumb-colors';
        colors.style.background = rainbowSwatch;
        colors.setAttribute('aria-hidden','true');
        button.append(colors);
      }
      button.append(title);
      return button;
    }

    function selectThumbnail(index) {
      for (const [i,button] of [...picker.children].entries()) {
        button.setAttribute('aria-pressed',String(i === index));
        button.classList.toggle('current',i === index);
      }
      const button = picker.children[index];
      if (!button) return;
      const tab = button.getBoundingClientRect(), strip = picker.getBoundingClientRect();
      if (tab.left < strip.left) picker.scrollLeft -= strip.left-tab.left;
      else if (tab.right > strip.right) picker.scrollLeft += tab.right-strip.right;
    }

    function boardFit(canvas, frame = defaultFrame) {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const scale = Math.min(w/frame.width,h/frame.height);
      return {scale,x:(w-frame.width*scale)/2-frame.x*scale,y:(h-frame.height*scale)/2-frame.y*scale};
    }

    function pointOnBoard(fit, point) {
      return {x:fit.x+point.x*fit.scale,y:fit.y+point.y*fit.scale};
    }

    function clearCanvas(canvas) {
      canvas.getContext('2d').clearRect(0,0,canvas.clientWidth,canvas.clientHeight);
    }

    function makeBrush(lane) {
      const hue = lane.index ? 320 : 165;
      return {startHue:hue,hue,distance:0,rainbow:lane.paintColor === 'rainbow',color:lane.paintColor,
        sizeScale:freeSizeScales[lane.freeSize],fine:lane.freeSize==='pen'};
    }

    function freeBrushWidth(canvas,brush) {
      return brush.fine ? penWidth : clamp(canvas.clientWidth*.034,5,13)*brush.sizeScale;
    }

    function drawSegment(canvas, from, to, brush, guideScale = 0) {
      const ctx = canvas.getContext('2d');
      const width = brush.writingSize==='pen' ? penWidth : guideScale ? guideScale * brush.width : freeBrushWidth(canvas,brush);
      if (!width) return;
      if (!guideScale) {
        if (brush.rainbow) brush.hue = renderer.rainbowStroke(ctx,from.x,from.y,to.x,to.y,width,brush.hue,true);
        else renderer.solidStroke(ctx,from.x,from.y,to.x,to.y,width,brush.color,true);
        return;
      }
      const colorAt = offset => 'hsl(' + ((brush.startHue + (brush.distance + offset) * 2.8) % 360) + ' 90% 49%)';
      const distance = Math.hypot(to.x-from.x,to.y-from.y);
      let fill = brush.color;
      if (brush.rainbow) {
        fill = ctx.createLinearGradient(from.x,from.y,to.x,to.y);
        fill.addColorStop(0,colorAt(0));
        fill.addColorStop(1,colorAt(distance));
      }
      renderer.solidStroke(ctx,from.x,from.y,to.x,to.y,width,fill,false);
      ctx.globalAlpha = .68;
      renderer.solidStroke(ctx,from.x,from.y-width*.13,to.x,to.y-width*.13,width*.25,'#ffffff',false);
      ctx.globalAlpha = 1;
      brush.distance += distance;
    }

    function paintRoute(canvas,lane,from,to,brush) {
      const fit = boardFit(canvas,lane.frame);
      if (!fit.scale) return;
      for (let i = from + 1; i <= to; i++) {
        drawSegment(canvas,pointOnBoard(fit,lane.geometry[i-1]),pointOnBoard(fit,lane.geometry[i]),brush,fit.scale);
      }
    }

    function normalPoint(canvas, point) {
      return {x:point.x * canvas.clientWidth,y:point.y * canvas.clientHeight};
    }

    function paintRadiation(ctx, point, radius, operation) {
      const {x,y} = point, hue = operation.hue % 360;
      const tint = alpha => operation.rainbow
        ? 'hsl('+hue+' 95% 54% / '+alpha+')'
        : operation.color + Math.round(255*alpha).toString(16).padStart(2,'0');
      const light = ctx.createRadialGradient(x,y,0,x,y,radius);
      light.addColorStop(0,tint(.36));
      light.addColorStop(.52,tint(.14));
      light.addColorStop(1,tint(0));
      ctx.fillStyle = light;
      ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
    }

    function paintFreeSegment(canvas,operation,previous,next,index) {
      const from = previous || {x:next.x+.05,y:next.y};
      const ctx = canvas.getContext('2d');
      const writing=operation.tool==='writing';
      if(writing||operation.tool==='paint'||operation.erasing){
        const width=writing
          ? operation.writingSize==='pen' ? penWidth : clamp(Math.min(canvas.clientWidth,canvas.clientHeight)*.028,3,9)*
            ({small:.55,medium:1,large:1.7}[operation.writingSize] ?? 1)
          : freeBrushWidth(canvas,operation);
        if(operation.erasing){
          ctx.save();
          ctx.globalCompositeOperation='destination-out';
          renderer.solidStroke(ctx,from.x,from.y,next.x,next.y,width*1.5,'#000',false);
          ctx.restore();
        }else if(operation.rainbow) operation.hue=renderer.rainbowStroke(ctx,from.x,from.y,next.x,next.y,width,operation.hue,false);
        else renderer.solidStroke(ctx,from.x,from.y,next.x,next.y,width,operation.color,false);
        return;
      }
      if (operation.tool === 'biometric') {
        const radius = clamp(canvas.clientWidth*.087,12,29) * operation.sizeScale;
        const distance = Math.hypot(next.x-from.x,next.y-from.y);
        const samples = Math.max(1,Math.ceil(distance/(radius*.6)));
        for (let i=1;i<=samples;i++) {
          paintRadiation(ctx,{x:from.x+(next.x-from.x)*i/samples,y:from.y+(next.y-from.y)*i/samples},radius,operation);
        }
      }
      drawSegment(canvas,from,next,operation);
      const reference = operation.reference;
      if (!reference?.length) return;
      if (operation.tool === 'dot') {
        const origin = normalPoint(canvas,reference[0]);
        if (!index) { paintRadiation(ctx,origin,15*operation.sizeScale,operation); return; }
        const samples = Math.max(1,Math.ceil(Math.hypot(next.x-from.x,next.y-from.y)/5));
        for (let i=1;i<=samples;i++) {
          renderer.bridge(ctx,origin,{x:from.x+(next.x-from.x)*i/samples,y:from.y+(next.y-from.y)*i/samples},operation.hue,operation.color,operation.rainbow,2*operation.sizeScale);
        }
      } else {
        const origin = normalPoint(canvas,reference[Math.min(index,reference.length-1)]);
        renderer.bridge(ctx,origin,next,operation.hue,operation.color,operation.rainbow,2*operation.sizeScale);
      }
    }

    function redraw(lane) {
      clearCanvas(lane.ink);
      if (tracing()) {
        for (const stroke of lane.strokes) paintRoute(lane.ink,lane,stroke.from,stroke.to,{...stroke.brush,distance:0});
      } else if (creating()) {
        for (const stroke of lane.freeStrokes) {
          const operation = {...stroke,hue:stroke.startHue,distance:0};
          if(stroke.fitted){
            const fit=writingFit(lane);
            stroke.points.forEach((point,index) => drawWritingSegment(lane.ink,operation,stroke.points[index-1],point,fit));
            stroke.distance=operation.distance;
            continue;
          }
          let previous = null;
          stroke.points.forEach((point,index) => {
            if (!point) { previous = null; return; }
            const next = normalPoint(lane.ink,point);
            paintFreeSegment(lane.ink,operation,previous,next,index);
            previous = next;
          });
        }
      }
    }

    function layoutMotif(lane) {
      if (lane.motif.hidden) {
        delete lane.field.dataset.motif;
        return;
      }
      const {clientWidth:w,clientHeight:h} = lane.field;
      const frame = lane.frame;
      // Use spare room beside a wide board or beneath a tall board.
      const beside = Math.floor(Math.min(h*.79,w*.29));
      const below = Math.floor(Math.min(w*.82,h*.28));
      const score = (width,height,art) =>
        frame.width*frame.height*Math.min(width/frame.width,height/frame.height)**2 + art*art;
      const fitsBeside = score(w-beside,h,beside) >= score(w,h-below,below);
      lane.field.dataset.motif = fitsBeside ? 'beside' : 'below';
      lane.field.style.setProperty('--motif-size',(fitsBeside ? beside : below)+'px');
    }

    function layoutTargets(lane) {
      if (lane.targets.hidden || !lane.targets.childElementCount) return;
      const {clientWidth:w,clientHeight:h} = lane.board, count = lane.targets.childElementCount;
      const gap = clamp(Math.floor(Math.min(w,h)*.029),5,16);
      const minLabelWidth = mode === 'ladder' ? 58 : 0;
      let columns = 1, tile = 0, tileWidth = 0;
      for (let n=1;n<=count;n++) {
        const rows = Math.ceil(count/n);
        const maxWidth = Math.floor((w-gap*(n+1))/n);
        const side = Math.floor(Math.min(maxWidth,(h-gap*(rows+1))/rows));
        const width = Math.min(maxWidth,Math.max(side,minLabelWidth));
        const fitsLabel = width >= minLabelWidth, currentFitsLabel = tileWidth >= minLabelWidth;
        if (fitsLabel && !currentFitsLabel || fitsLabel === currentFitsLabel && side > tile) {
          columns = n; tile = side; tileWidth = width;
        }
      }
      lane.targets.style.setProperty('--target-gap',gap+'px');
      lane.targets.style.setProperty('--target-size',tile+'px');
      lane.targets.style.setProperty('--target-tile-width',tileWidth+'px');
      lane.targets.style.setProperty('--target-width',columns*tileWidth+(columns-1)*gap+'px');
    }

    function layoutCallouts(lane) {
      if (lane.callouts.hidden || !lane.geometry.length) return;
      const {clientWidth:w,clientHeight:h} = lane.board, fit = boardFit(lane.ink,lane.frame);
      if (!fit.scale) return;
      const points = lane.geometry.map(point => pointOnBoard(fit,point));
      const pins = [points[0],points.at(-1)];
      const edge = (lane.grooveWidth/2+4.5*lane.relief+.5)*fit.scale+2;
      const markers = [4.1,5.5].map(radius => (radius*lane.markerScale+.6)*fit.scale+2);
      const overlapsPoint = (rect,point,radius) => {
        const x = Math.max(rect.x-point.x,0,point.x-rect.x-rect.w);
        const y = Math.max(rect.y-point.y,0,point.y-rect.y-rect.h);
        return x*x+y*y < radius*radius;
      };
      const chips = [...lane.callouts.children];
      const choices = chips.map((chip,index) => {
        const {offsetWidth:width,offsetHeight:height} = chip, pin = pins[index];
        const baseGap = Math.max(edge,markers[index])+5;
        const candidates = [];
        for (const extra of [0,7,16,30,48,70]) {
          for (const [dx,dy] of [[-1,0],[1,0],[0,1],[0,-1],[-1,1],[1,1],[-1,-1],[1,-1]]) {
            const distance = baseGap+extra;
            const x = clamp(pin.x-width/2+dx*(distance+width/2),3,Math.max(3,w-width-3));
            const y = clamp(pin.y-height/2+dy*(distance+height/2),3,Math.max(3,h-height-3));
            const rect = {x,y,w:width,h:height,
              distance:Math.hypot(pin.x-x-width/2,pin.y-y-height/2)};
            if (x+width>w-2 || y+height>h-2 ||
                pins.some((marker,i) => overlapsPoint(rect,marker,markers[i])) ||
                points.some(point => overlapsPoint(rect,point,edge))) continue;
            candidates.push(rect);
          }
        }
        return candidates.sort((a,b) => a.distance-b.distance);
      });
      let pair = null, minDistance = Infinity;
      for (const a of choices[0]) {
        for (const b of choices[1]) {
          const sum = a.distance+b.distance;
          if (sum >= minDistance) break;
          if (a.x+a.w+4 <= b.x || b.x+b.w+4 <= a.x || a.y+a.h+4 <= b.y || b.y+b.h+4 <= a.y) {
            pair = [a,b];
            minDistance = sum;
          }
        }
      }
      // The key above the board covers compact cards with no clear pair of callout positions.
      chips.forEach((chip,i) => {
        chip.toggleAttribute('data-positioned',!!pair);
        if (pair) {
          chip.style.left = pair[i].x+'px';
          chip.style.top = pair[i].y+'px';
        }
      });
    }

    function resize() {
      if (room.hidden) return;
      for (const lane of lanes) {
        layoutMotif(lane);
        layoutTargets(lane);
        layoutCallouts(lane);
        if(mode==='letters')positionWritingInk(lane);
        let changed = false;
        for (const canvas of [lane.ink,lane.sample]) {
          const scale = Math.min(window.devicePixelRatio || 1,2);
          const width = Math.round(canvas.clientWidth * scale), height = Math.round(canvas.clientHeight * scale);
          if (!width || !height || (canvas.width === width && canvas.height === height && canvas.dataset.ready)) continue;
          canvas.width = width;
          canvas.height = height;
          canvas.getContext('2d').setTransform(scale,0,0,scale,0,0);
          canvas.dataset.ready = 'true';
          changed = true;
        }
        if (changed) {
          for (const contact of contacts.values()) {
            if (contact.lane !== lane) continue;
            if (contact.stroke?.points && !contact.stroke.fitted && contact.last) contact.stroke.points.push(null);
            contact.last = null;
          }
          redraw(lane);
        }
      }
    }

    function buildGuide(lane,trail,mirror,reverse,innerWidth) {
      const {path,bounds} = trail;
      const paint = 'neuro-track-paint-'+lane.index;
      const defs = svg('defs',{});
      const gradient = svg('linearGradient',{id:paint,gradientUnits:'userSpaceOnUse',
        x1:bounds.x,y1:bounds.y,x2:bounds.x+bounds.width,y2:bounds.y+bounds.height});
      for (const [offset,tone] of [['0%','light'],['55%','mid'],['100%','deep']]) {
        gradient.append(svg('stop',{offset,class:'neuro-paint-'+tone}));
      }
      defs.append(gradient);
      const route = svg('path',{d:path,class:'neuro-route','stroke-width':innerWidth,stroke:'url(#'+paint+')'});
      const group = svg('g',{transform:mirror ? 'translate(100 0) scale(-1 1)' : ''});
      const relief = Math.max(.56,innerWidth/grooveWidths[0]);
      lane.relief = relief;
      for (const [style,extra,dy] of [['shadow',3.6,.65],['rim',3.2,0],['wall',2,-.38],['inset',.95,.22]]) {
        group.append(svg('path',{d:path,class:'neuro-route-'+style,'stroke-width':innerWidth+relief*extra,transform:'translate(0 '+relief*dy+')'}));
      }
      group.append(route,svg('path',{d:path,class:'neuro-dashes'}));
      lane.guide.replaceChildren(defs,group);
      lane.frame = trailFrame(bounds,grooveWidths[0]/2+5,mirror);
      const viewBox = viewBoxFor(lane.frame);
      lane.guide.setAttribute('viewBox',viewBox);
      lane.markers.setAttribute('viewBox',viewBox);
      const length = route.getTotalLength(), samples = Math.ceil(length / .75);
      lane.geometry = Array.from({length:samples+1},(_,i) => {
        const p = route.getPointAtLength(length * (reverse ? samples-i : i) / samples);
        return {x:mirror ? 100-p.x : p.x,y:p.y};
      });
      lane.grooveWidth = innerWidth;
      lane.route = route;
      const first = lane.geometry[0], last = lane.geometry.at(-1);
      const markerScale = Math.sqrt(innerWidth/grooveWidths[0]);
      lane.markerScale = markerScale;
      const start = svg('circle',{cx:first.x,cy:first.y,r:4.1*markerScale,class:'neuro-start'});
      const finish = svg('polygon',{points:star(last,markerScale),class:'neuro-finish'});
      lane.marker = svg('circle',{r:2.55,class:'neuro-waypoint'});
      lane.markers.replaceChildren(start,finish,lane.marker);
    }

    function updateBadge(lane) {
      const done = tracing() && lane.progress >= lane.geometry.length-1;
      lane.element.toggleAttribute('data-complete',done);
      lane.badge.textContent = lane.side + (done ? ' ✓' : '');
      const waypoint = lane.geometry[lane.progress];
      if (!tracing() || !waypoint) return;
      lane.marker.setAttribute('cx',waypoint.x);
      lane.marker.setAttribute('cy',waypoint.y);
      lane.marker.setAttribute('visibility',done || lane.progress === 0 ? 'hidden' : 'visible');
    }

    function instructions() {
      if (tracing()) {
        const finished = lanes.filter(lane => lane.element.hasAttribute('data-complete')).length;
        hint(finished === 2 ? 'Both trails reached Finish!' : finished ? 'One star lit up! Try the other side.' :
          mode === 'opposite' ? 'Trace from Start to Finish in opposite directions.' : 'Follow each carved trail from Start to Finish.');
      }
      else if (mode === 'ladder') hint(pairGame.done ? 'You climbed the whole Color Ladder!' : 'Match the two colors shown on the next rung.');
      else if (tapping()) hint(pairGame.done ? 'All '+pairWord()+'s matched!' : 'Find the same '+pairWord()+' on both sides. Tap the pair!');
      else if (mode === 'letters') {
        if (selectedGuide) hint('Trace '+guideChoices.find(([value])=>value===selectedGuide)[1]+' with both hands.');
        else hint('Write or draw with both hands. Choose a category to practice.');
      } else hint('Draw with both hands. Set either board to spin or tilt it.');
    }

    function finishContact(id,contact,comment = false) {
      contacts.delete(id);
      const {lane,stroke} = contact;
      lane.scanTip.hidden = true;
      if (!stroke) return;
      if (stroke.points) {
        if(stroke.fitted&&!stroke.points.length){
          if(comment&&contact.last)followWritingGuide(contact,contact.last,null,true);
          if(!stroke.points.length){lane.freeStrokes.pop();return;}
        }
        if (stroke.tool === 'line') lane.activeBeam = stroke.reference ? null : stroke.points.filter(Boolean);
        recordFreeEdit(lane,{stroke,beamBefore:contact.beamBefore,beamAfter:lane.activeBeam});
      } else {
        if (stroke.to <= stroke.from) {
          lane.strokes.pop();
          return;
        }
        history.push(contact);
      }
      updateEditControls();
      if (comment && !stroke.erasing && (stroke.fitted ? stroke.points.length > 0 : stroke.points?.filter(Boolean).length > 1) && !lane.thankedTools.has(stroke.tool) &&
          (stroke.tool !== 'line' || stroke.reference)) {
        lane.thankedTools.add(stroke.tool);
        praise(stroke.fitted ? 'You followed the guide with your '+lane.side.toLowerCase()+' hand!' :
          stroke.tool === 'writing' ? 'Look at the marks you made with your '+lane.side.toLowerCase()+' hand!' :
          drawingTools.find(([value]) => value === stroke.tool)[3]);
      }
    }

    function clearContacts(side) {
      for (const [id,contact] of contacts) {
        if (side && side !== contact.lane) continue;
        finishContact(id,contact);
        if (contact.lane.board.hasPointerCapture(id)) contact.lane.board.releasePointerCapture(id);
      }
    }

    function pendingFreeEdit(lane,redo = false) {
      const edit = (redo ? lane.freeRedo : lane.freeUndo).at(-1);
      return edit && (edit.beforeClear || !lane.frozen) ? edit : null;
    }

    function updateEditControls() {
      const free = creating();
      $('undo').disabled = free ? !lanes.some(lane => pendingFreeEdit(lane)) : !tracing() || !history.length;
      $('redo').disabled = !free || !lanes.some(lane => pendingFreeEdit(lane,true));
      for (const lane of lanes) {
        lane.undo.disabled = !pendingFreeEdit(lane);
        lane.redo.disabled = !pendingFreeEdit(lane,true);
        lane.clear.disabled = !lane.freeStrokes.length && !lane.frozen;
      }
    }

    function updateTurn(lane) {
      const frozen = mode === 'free' && lane.frozen;
      lane.ink.style.transform = frozen ? 'perspective(660px) rotateY('+lane.spin+'deg) rotateX('+lane.tilt+'deg)' : '';
      lane.element.toggleAttribute('data-frozen',frozen);
      lane.set.setAttribute('aria-pressed',String(lane.frozen));
      lane.set.textContent = (lane.frozen ? 'Edit ' : 'Set ') + lane.side;
      lane.beams.disabled=lane.frozen;
      for(const button of [...lane.freeToolButtons,...lane.freeSizeButtons])button.disabled=lane.frozen;
      for (const color of lane.colorChoices) color.disabled = frozen;
      lane.spinButton.disabled = lane.tiltButton.disabled = !lane.frozen;
      lane.flat.disabled = !lane.frozen || (!lane.spin && !lane.tilt);
    }

    function resetFree(lane) {
      lane.freeStrokes.length = 0;
      lane.thankedTools.clear();
      lane.activeBeam = null;
      lane.spin = lane.tilt = 0;
      lane.frozen = false;
      updateTurn(lane);
    }

    function recordFreeEdit(lane,edit,order = ++freeEditOrder) {
      lane.freeUndo.push({...edit,order});
      lane.freeRedo.length = 0;
    }

    function captureFreeBoard(lane) {
      const {spin,tilt,frozen,activeBeam} = lane;
      return {spin,tilt,frozen,activeBeam,freeStrokes:lane.freeStrokes.slice(),thankedTools:new Set(lane.thankedTools)};
    }

    function clearFreeBoards(boards) {
      if (!creating() || [...contacts.values()].some(contact => boards.includes(contact.lane))) return;
      const order = ++freeEditOrder;
      for (const lane of boards) {
        if (!lane.freeStrokes.length && !lane.frozen) continue;
        recordFreeEdit(lane,{beforeClear:captureFreeBoard(lane)},order);
        resetFree(lane);
        redraw(lane);
      }
      updateEditControls();
      instructions();
    }

    function changeFreeHistory(boards,redo = false) {
      if (!creating() || [...contacts.values()].some(contact => boards.includes(contact.lane))) return;
      const latest = Math.max(...boards.map(lane => pendingFreeEdit(lane,redo)?.order ?? -1));
      if (latest < 0) return;
      // New groups the clears for both boards. Individual edits keep their own order.
      const order = ++freeEditOrder;
      for (const lane of boards) {
        if (pendingFreeEdit(lane,redo)?.order !== latest) continue;
        const from = redo ? lane.freeRedo : lane.freeUndo;
        const to = redo ? lane.freeUndo : lane.freeRedo;
        const edit = from.pop();
        if (edit.beforeClear) {
          if (redo) {
            edit.beforeClear = captureFreeBoard(lane);
            resetFree(lane);
          } else {
            const state = edit.beforeClear;
            Object.assign(lane,state,{freeStrokes:state.freeStrokes.slice(),thankedTools:new Set(state.thankedTools)});
            updateTurn(lane);
          }
        } else if (redo) {
          lane.freeStrokes.push(edit.stroke);
          lane.activeBeam = edit.beamAfter;
        } else {
          lane.freeStrokes.pop();
          lane.activeBeam = edit.beamBefore;
        }
        to.push({...edit,order});
        redraw(lane);
      }
      updateEditControls();
      instructions();
    }

    function setExercise(index,resetCreation = false,savedRound = null) {
      stopDemo(false);
      clearContacts();
      exercise = index;
      selectedExercises.set(age+':'+mode,index);
      selectThumbnail(index);
      $('previous').disabled = index === 0;
      $('next').disabled = index >= currentExercises.length-1;
      history.length = 0;
      pairGame = null;
      for (const lane of lanes) {
        lane.progress = 0;
        lane.strokes.length = 0;
        lane.geometry = [];
        lane.guide.replaceChildren();
        lane.example.hidden=true;
        lane.ink.style.removeProperty('mask-image');
        lane.board.removeAttribute('data-writing-example');
        lane.markers.replaceChildren();
        lane.motif.hidden = true;
        lane.key.hidden = !tracing();
        lane.callouts.hidden = !tracing();
        lane.targets.hidden = !tapping();
        if (resetCreation) {
          lane.freeUndo.length = lane.freeRedo.length = 0;
          resetFree(lane);
        }
        if (tracing()) {
          const [,left,right,mirror,motif,detailed] = currentExercises[index];
          const width = grooveWidths[age-2]*(detailed ? .75 : 1);
          buildGuide(lane,trailForAge(lane.index ? right : left),mirror && lane.index === 1,
            mode === 'opposite' && lane.index === 1,width);
          if (motif) {
            decorate(lane.motif,mode,motif,lane.index);
            lane.motif.hidden = false;
          }
        }
        updateBadge(lane);
      }
      if (mode === 'letters') updatePracticeGuides();
      if (tapping()) setupPairs();
      if (savedRound) {
        history.push(...savedRound.history);
        lanes.forEach((lane,i) => {
          lane.progress = savedRound.lanes[i].progress;
          lane.strokes.push(...savedRound.lanes[i].strokes);
          updateBadge(lane);
        });
        if (savedRound.pairGame) {
          pairGame = savedRound.pairGame;
          renderPairs();
        }
      }
      steps.hidden = mode !== 'ladder';
      lanes.forEach(updateTurn);
      resize();
      lanes.forEach(redraw);
      updateEditControls();
      instructions();
    }

    function chooseMode(nextMode,resetCreation = false,savedRound = null) {
      if(nextMode==='letters'){
        syncPracticeOptions();
        selectCreationPage('letters:'+age+':'+selectedGuide);
      }else if(nextMode==='free')selectCreationPage('free');
      if(nextMode==='free'||nextMode==='letters')creationMode=nextMode;
      mode = nextMode;
      room.dataset.mode = mode;
      const free = creating();
      room.toggleAttribute('data-creating',free);
      $('create-mode').hidden = !free;
      $('create-mode').value = creationMode;
      writingOptions.hidden=mode!=='letters';
      if(mode!=='letters'){
        thumbnails.hidden=true;
        if(categoryPicker.menu?.matches(':popover-open'))categoryPicker.menu.hidePopover();
      }
      categoryPicker.sync();
      $('free').setAttribute('aria-pressed',String(free));
      $('exercises').setAttribute('aria-pressed',String(!free));
      $('mode').hidden = free;
      $('redo').hidden = !free;
      if (!free) $('mode').value = mode;
      currentExercises = exercises();
      pageButtons.hidden = !currentExercises.length;
      picker.replaceChildren(...currentExercises.map(exerciseThumbnail));
      picker.scrollLeft = 0;
      const index = savedRound?.exercise ?? selectedExercises.get(age+':'+mode) ?? 0;
      setExercise(clamp(index,0,Math.max(0,currentExercises.length-1)),resetCreation,savedRound);
    }

    function start(nextAge,nextPairSet = false) {
      nextAge = [2,3,4,5].includes(nextAge) ? nextAge : 2;
      const ageChanged = nextAge !== age, restarting = !room.hidden || ageChanged;
      if (ageChanged) exerciseRound = null;
      room.hidden = false;
      age = nextAge;
      if (nextPairSet && !ageChanged && creating()) {
        stopDemo(false);
        clearContacts();
        clearFreeBoards(lanes);
        return;
      }
      if (nextPairSet && !ageChanged && mode === 'shapes') {
        const stock = glossyBlocks.items(shapePairThemes[exercise][1],age);
        const nextOffset = (shapeOffsets.get(shapeRoundKey()) ?? 0)+ageCount(shapePairBase,age);
        shapeOffsets.set(shapeRoundKey(),nextOffset%stock.length);
      }
      chooseMode(mode,restarting && mode === 'free');
    }

    function leave() {
      stopDemo(false);
      clearContacts();
      companion.removeAttribute('data-neuro-praise');
      room.hidden = true;
    }

    $('free').addEventListener('click',() => {
      if (creating()) return;
      clearContacts();
      exerciseRound = {
        mode,exercise,pairGame,history:history.slice(),
        lanes:lanes.map(lane => ({progress:lane.progress,strokes:lane.strokes.slice()}))
      };
      chooseMode(creationMode);
    });
    $('exercises').addEventListener('click',() => {
      if (!creating()) return;
      chooseMode(exerciseRound?.mode ?? $('mode').value,false,exerciseRound);
      exerciseRound = null;
    });

    function advanceTrail(contact, point) {
      const {lane,stroke} = contact;
      const fit = boardFit(lane.ink,lane.frame);
      if (!fit.scale) return;
      const x = (point.x-fit.x)/fit.scale, y = (point.y-fit.y)/fit.scale;
      const tolerance = Math.max(lane.grooveWidth * (age === 2 ? .93 : .8),3.7);
      const current = lane.progress, end = lane.geometry.length-1;
      let nearest = current, distance = Infinity;
      const first = contact.engaged ? current : Math.max(0,current-12);
      const last = contact.engaged ? Math.min(end,current+Math.ceil(tolerance/.75)+3) : current;
      for (let i = first; i <= last; i++) {
        const p = lane.geometry[i], d = Math.hypot(x-p.x,y-p.y);
        if (d < distance) { distance = d; nearest = i; }
      }
      if (distance > tolerance) {
        contact.engaged = false;
        return;
      }
      contact.engaged = true;
      if (nearest <= current) return;
      if (end-nearest <= 1) nearest = end;
      paintRoute(lane.ink,lane,current,nearest,stroke.brush);
      lane.progress = stroke.to = nearest;
      updateBadge(lane);
      if (nearest !== end) return;
      if (lanes.every(side => side.progress === side.geometry.length-1)) {
        praise('Hooray! You reached Finish on both trails!',true);
      } else praise('You lit the '+lane.side.toLowerCase()+' star. Try the other trail!');
    }

    function applyPointer(contact,event) {
      const {lane,stroke} = contact, box = lane.board.getBoundingClientRect();
      // Keep pointer ownership and the input bounds independent of art transforms.
      if (event.clientX < box.left || event.clientX >= box.right || event.clientY < box.top || event.clientY >= box.bottom || (!stroke?.fitted && !canTouchWritingGuide(lane,event))) {
        if (contact.last && stroke?.points && !stroke.fitted) stroke.points.push(null);
        contact.engaged = false;
        contact.last = null;
        lane.scanTip.hidden = true;
        return;
      }
      const point = {x:event.clientX-box.left,y:event.clientY-box.top};
      const previous = contact.last;
      if (previous && Math.hypot(point.x-previous.x,point.y-previous.y) < .75) return;
      if (!stroke) {
        if (previous) {
          lane.spin = (lane.spin+(point.x-previous.x)*.75)%360;
          lane.tilt = clamp(lane.tilt-(point.y-previous.y)*.75,-65,65);
          updateTurn(lane);
        }
      } else if (stroke.fitted) {
        followWritingGuide(contact,point,previous);
      } else if (stroke.points) {
        stroke.points.push({x:point.x/box.width,y:point.y/box.height});
        paintFreeSegment(lane.ink,stroke,previous,point,stroke.points.length-1);
        if (stroke.tool === 'biometric') {
          lane.scanTip.style.left = point.x+'px';
          lane.scanTip.style.top = point.y+'px';
          lane.scanTip.style.color = stroke.rainbow ? 'hsl('+stroke.hue+' 95% 55%)' : stroke.color;
          lane.scanTip.hidden = false;
        }
      } else {
        const step = clamp(boardFit(lane.ink,lane.frame).scale*1.4,1.2,8);
        const samples = previous ? Math.max(1,Math.ceil(Math.hypot(point.x-previous.x,point.y-previous.y)/step)) : 1;
        for (let i = 1; i <= samples; i++) {
          const start = previous || point;
          advanceTrail(contact,{x:start.x+(point.x-start.x)*i/samples,y:start.y+(point.y-start.y)*i/samples});
        }
      }
      contact.last = point;
    }

    for (const lane of lanes) {
      lane.undo.addEventListener('click',() => changeFreeHistory([lane]));
      lane.redo.addEventListener('click',() => changeFreeHistory([lane],true));
      lane.clear.addEventListener('click',() => clearFreeBoards([lane]));
      lane.set.addEventListener('click',() => {
        clearContacts(lane);
        lane.frozen = !lane.frozen;
        lane.activeBeam = null;
        if (!lane.frozen) lane.spin = lane.tilt = 0;
        updateTurn(lane);
        updateEditControls();
        if (lane.frozen && lane.freeStrokes.length) praise('You set the '+lane.side.toLowerCase()+' drawing. Try Spin or Tilt.');
        else hint(lane.frozen ? lane.side+' board set. Drag to turn it.' : lane.side+' board ready to draw.');
      });
      lane.spinButton.addEventListener('click',() => {
        lane.spin = (lane.spin+45)%360;
        updateTurn(lane);
      });
      lane.tiltButton.addEventListener('click',() => {
        lane.tilt = lane.tilt >= 45 ? -45 : Math.min(45,lane.tilt+15);
        updateTurn(lane);
      });
      lane.flat.addEventListener('click',() => {
        lane.spin = lane.tilt = 0;
        updateTurn(lane);
      });
      const chooseTool=value=>{
        lane.freeTool=value;
        lane.activeBeam=null;
        lane.beams.value=beamTools.some(([id])=>id===value)?value:'';
        for(const button of lane.freeToolButtons){
          button.setAttribute('aria-pressed',String(button.dataset.freeTool===value));
        }
        hint(drawingTools.find(([id])=>id===value)[2]);
      };
      lane.beams.addEventListener('change',()=>chooseTool(lane.beams.value));
      for(const button of lane.freeToolButtons)button.addEventListener('click',()=>chooseTool(button.dataset.freeTool));
      for(const button of lane.freeSizeButtons)button.addEventListener('click',()=>{
        lane.freeSize=button.dataset.freeSize;
        if(lane.freeSize==='pen')chooseTool('paint');
        for(const choice of lane.freeSizeButtons)choice.setAttribute('aria-pressed',String(choice===button));
      });
      lane.board.addEventListener('pointerdown',event => {
        if (demo || tapping() || event.button !== 0 || [...contacts.values()].some(contact => contact.lane === lane)) return;
        if(!canTouchWritingGuide(lane,event))return;
        event.preventDefault();
        const contact = {lane,stroke:null,last:null,engaged:false,beamBefore:lane.activeBeam};
        if (tracing()) {
          if (lane.progress === lane.geometry.length-1) return;
          const brush = {...makeBrush(lane),width:lane.grooveWidth*.72};
          lane.strokes.push(contact.stroke = {from:lane.progress,to:lane.progress,brush});
        } else if (!lane.frozen) {
          const tool = mode === 'letters' ? 'writing' : lane.freeTool, box = lane.board.getBoundingClientRect();
          const anchor = {x:(event.clientX-box.left)/box.width,y:(event.clientY-box.top)/box.height};
          const reference = tool === 'line' ? lane.activeBeam : tool === 'dot' ? [anchor] : null;
          lane.freeStrokes.push(contact.stroke = {...makeBrush(lane),tool,reference,points:[],
            writingSize,erasing:tool==='erase'||(tool==='writing'&&erasing),
            fitted:tool==='writing'&&Boolean(selectedGuide)&&!erasing,width:writingWidths[writingSize]});
        }
        contacts.set(event.pointerId,contact);
        try { lane.board.setPointerCapture(event.pointerId); } catch { /* Synthetic pointers may lack active capture. */ }
        applyPointer(contact,event);
        feedback();
      });
      lane.board.addEventListener('pointermove',event => {
        const contact = contacts.get(event.pointerId);
        if (contact?.lane !== lane) return;
        const samples = event.getCoalescedEvents?.();
        for (const sample of samples?.length ? samples : [event]) applyPointer(contact,sample);
      });
      for (const type of ['pointerup','pointercancel','lostpointercapture']) {
        lane.board.addEventListener(type,event => {
          const contact = contacts.get(event.pointerId);
          if (contact?.lane !== lane) return;
          if (type==='pointerup'&&contact.stroke?.fitted)applyPointer(contact,event);
          finishContact(event.pointerId,contact,type==='pointerup');
        });
      }
      updateTurn(lane);
    }


    function setupPairs() {
      const [label,...pictures] = currentExercises[exercise];
      const isLadder = mode === 'ladder', isShapes = mode === 'shapes';
      const count = ageCount(isShapes ? shapePairBase : 3+exercise,age);
      const items = new Map();
      if (isShapes) {
        const stock = glossyBlocks.items(pictures[0],age), offset = shapeOffsets.get(shapeRoundKey()) ?? 0;
        for (let i=0;i<Math.min(count,stock.length);i++) {
          const item = stock[(offset+i)%stock.length];
          items.set(item.id,item);
        }
      }
      const colorCount = age+1+Number(exercise > 0);
      const colors = isLadder ? ladderColors.slice(0,colorCount) : [];
      const keys = isLadder ? colors.map(([,value]) => value) : isShapes ? [...items.keys()] : pictures.slice(0,count);
      const names = isLadder ? Object.fromEntries(colors.map(([name,value]) => [value,name])) :
        isShapes ? Object.fromEntries([...items].map(([key,item]) => [key,item.name])) : matchLabels;
      const orders = [keys.slice(),keys.map((_,index) => keys[(index+(exercise || 1))%keys.length]).reverse()];
      if (orders[0].some((key,index) => orders[1][index] === key)) orders[1] = keys.slice(1).concat(keys[0]);
      pairGame = {
        complete:new Set(), choice:[null,null], done:false, row:0, names, keys,
        rows:Array.from({length:isLadder ? count : 0},(_,i) => [
          keys[i%keys.length],
          orders[1][(i+1+Math.floor(i/keys.length))%keys.length]
        ])
      };
      for (const lane of lanes) {
        lane.targets.setAttribute('aria-label',lane.side+' '+(isLadder ? 'colors' : label+' '+pairWord()+'s'));
        lane.targets.replaceChildren(...orders[lane.index].map(key => {
          const button = document.createElement('button');
          button.type = 'button';
          button.dataset.target = key;
          button.setAttribute('aria-label',lane.side+' '+names[key]);
          button.setAttribute('aria-pressed','false');
          if (isLadder) {
            button.style.setProperty('--target-color',key);
            const swatch = document.createElement('i');
            swatch.setAttribute('aria-hidden','true');
            const word = document.createElement('span');
            word.textContent = names[key];
            button.append(swatch,word);
          } else if (isShapes) {
            button.append(glossyPairTile(items.get(key)));
          } else {
            const image = document.createElement('span');
            image.className = 'neuro-sprite';
            image.setAttribute('aria-hidden','true');
            decorate(image,'opposite',key,0);
            button.append(image);
          }
          // Pointerdown supports two simultaneous touches. Native keyboard clicks still work.
          button.addEventListener('pointerdown',event => {
            if (event.button === 0) selectPair(lane.index,key);
          });
          button.addEventListener('click',event => {
            if (event.detail === 0) selectPair(lane.index,key);
          });
          return button;
        }));
      }
      renderPairs();
    }

    function renderPairs() {
      for (const lane of lanes) {
        for (const button of lane.targets.children) {
          const key = button.dataset.target;
          button.disabled = pairGame.done || pairGame.complete.has(key);
          button.toggleAttribute('data-matched',pairGame.complete.has(key));
          button.setAttribute('aria-pressed',String(pairGame.choice[lane.index] === key));
        }
      }
      steps.replaceChildren();
      if (mode !== 'ladder') return;
      pairGame.rows.forEach((row,index) => {
        const rung = document.createElement('div');
        rung.className = 'neuro-rung';
        rung.setAttribute('aria-label','Step '+(index+1)+', '+row.map(key => pairGame.names[key]).join(' and '));
        rung.toggleAttribute('data-current',pairGame.row === index);
        rung.toggleAttribute('data-passed',pairGame.row > index);
        for (const key of row) {
          const chip = document.createElement('i');
          chip.style.backgroundColor = key;
          chip.setAttribute('aria-hidden','true');
          rung.append(chip);
        }
        steps.append(rung);
      });
    }

    function selectPair(index,key) {
      if (demo || !pairGame || pairGame.done || pairGame.complete.has(key)) return;
      const game = pairGame;
      if (mode === 'ladder' && game.rows[game.row][index] !== key) {
        game.choice[index] = null;
        hint('Look at the highlighted rung and try that color.');
        renderPairs();
        return;
      }
      game.choice[index] = key;
      feedback();
      const [left,right] = game.choice;
      if (left && right && (mode === 'ladder' || left === right)) {
        if (mode === 'ladder') game.done = ++game.row === game.rows.length;
        else {
          game.complete.add(left);
          game.done = game.complete.size === game.keys.length;
        }
        game.choice = [null,null];
        if (game.done) praise(mode === 'ladder' ? 'Hooray! You climbed the whole Color Ladder!' : 'Hooray! You matched every '+pairWord()+'!',true);
        else {
          feedback();
          praise(mode === 'ladder' ? 'You matched both colors. Try the next rung!' : 'You found the '+game.names[left].toLowerCase()+' pair!');
        }
      } else if (left && right) hint('Try the matching '+pairWord()+' on the other side.');
      renderPairs();
    }

    $('mode').addEventListener('change',() => chooseMode($('mode').value));
    $('create-mode').addEventListener('change',() => chooseMode($('create-mode').value));
    category.addEventListener('change',()=>{
      selectedGuide='';
      categoryPicker.sync();
      syncPracticeOptions();
      showPracticePage(selectedGuide);
    });
    thumbnails.addEventListener('click',event=>{
      const choice=event.target.closest('[data-character]');
      if(choice)showPracticePage(choice.dataset.character);
    });
    directions.addEventListener('click',()=>{
      showDirections=!showDirections;
      directions.setAttribute('aria-pressed',String(showDirections));
      for(const lane of lanes)lane.guideOrder.style.display=showDirections?'':'none';
    });
    eraser.addEventListener('click',()=>{
      erasing=!erasing;
      eraser.setAttribute('aria-pressed',String(erasing));
    });
    $('previous').addEventListener('click',() => setExercise(exercise-1));
    $('next').addEventListener('click',() => setExercise(exercise+1));
    picker.addEventListener('click',event => {
      const thumbnail = event.target.closest('[data-exercise]');
      if (thumbnail) setExercise(Number(thumbnail.dataset.exercise));
    });
    $('undo').addEventListener('click',() => {
      if (creating()) { changeFreeHistory(lanes); return; }
      if (contacts.size) return;
      const item = history.pop();
      if (!item) return;
      const {lane,stroke} = item;
      lane.strokes.pop();
      lane.progress = stroke.from;
      updateBadge(lane);
      redraw(lane);
      updateEditControls();
      instructions();
    });
    $('redo').addEventListener('click',() => changeFreeHistory(lanes,true));

    function stopDemo(restoreHint = true) {
      if (!demo) return;
      demo.stop();
      demo = null;
      room.removeAttribute('data-demonstrating');
      for (const lane of lanes) {
        clearCanvas(lane.sample);
        lane.sample.style.transform = '';
        lane.set.removeAttribute('data-demo-target');
        for(const button of lane.freeToolButtons)button.removeAttribute('data-demo-target');
        for (const button of lane.targets.children) button.removeAttribute('data-demo-target');
      }
      demoState(false);
      if (restoreHint) instructions();
    }

    async function showWritingDemo(motion) {
      const guided=Boolean(selectedGuide);
      const strokes=guided?lanes[0].writingRoutes:sampleWritingStrokes(writing.tracingStrokes('A'),2);
      const position=(lane,point)=>pointOnBoard(guided?writingFit(lane):
        boardFit(lane.sample,{x:-42,y:-47,width:84,height:94}),point);
      const screen = (lane,point) => {
        const box = lane.board.getBoundingClientRect();
        const {x,y} = position(lane,point);
        return {x:box.left+x,y:box.top+y};
      };
      const brushes = lanes.map(lane => ({...makeBrush(lane),tool:'writing',width:writingWidths[writingSize],writingSize}));
      const hands = [motion.point,motion.addPointer(screen(lanes[1],strokes[0][0]))];
      hint(selectedGuide ? 'Demo: follow the numbered strokes on both boards. Lift between strokes.' :
        'Demo: write on both blank boards. Choose a category and thumbnail to see a tracing guide.');
      for (const stroke of strokes) {
        lanes.forEach((lane,i) => hands[i](screen(lane,stroke[0])));
        motion.press(screen(lanes[0],stroke[0]));
        if (!await motion.pause(150)) return false;
        let drawn = 0;
        if (!await motion.animate(Math.max(170,stroke.length*(guided?7:18)),progress => {
          const end = Math.floor(progress*(stroke.length-1));
          for (; drawn <= end; drawn++) {
            for (const lane of lanes) {
              const previous = stroke[drawn-1];
              if(guided)drawWritingSegment(lane.sample,brushes[lane.index],previous,stroke[drawn],writingFit(lane));
              else paintFreeSegment(lane.sample,brushes[lane.index],previous?position(lane,previous):null,position(lane,stroke[drawn]),drawn);
            }
          }
          lanes.forEach((lane,i) => hands[i](screen(lane,stroke[end])));
        })) return false;
      }
      return true;
    }

    async function showFreePaintDemo(motion,hands) {
      const position=(lane,x,y)=>({x:lane.sample.clientWidth*x,y:lane.sample.clientHeight*y});
      const screen=(lane,point)=>{
        const box=lane.board.getBoundingClientRect();
        return {x:box.left+point.x,y:box.top+point.y};
      };
      const draw=async (erasing)=>{
        const brushes=lanes.map(lane=>({
          ...makeBrush(lane),tool:erasing?'erase':lane.index?'paint':'pen',erasing
        }));
        const start=lanes.map(lane=>erasing?position(lane,.5,.15):position(lane,.27,.24));
        const end=lanes.map(lane=>erasing?position(lane,.5,.35):position(lane,.73,.24));
        const previous=start.slice();
        lanes.forEach((lane,i)=>hands[i](screen(lane,start[i])));
        motion.press(screen(lanes[0],start[0]));
        return motion.animate(850,progress=>lanes.forEach((lane,i)=>{
          const next={x:start[i].x+(end[i].x-start[i].x)*progress,y:start[i].y+(end[i].y-start[i].y)*progress};
          paintFreeSegment(lane.sample,brushes[i],previous[i],next,0);
          previous[i]=next;
          hands[i](screen(lane,next));
        }));
      };
      const highlightTools=erasing=>{
        for(const lane of lanes){
          const tool=erasing?'erase':lane.index?'paint':'pen';
          for(const button of lane.freeToolButtons)button.toggleAttribute('data-demo-target',button.dataset.freeTool===tool);
        }
      };
      highlightTools(false);
      hint('Demo: tap Brush for a glow or Paint for a solid stroke. Tap Thin, Medium or Normal on either board.');
      if(!await motion.pause(950)||!await draw(false))return false;
      highlightTools(true);
      hint('Demo: tap Erase and rub over a mark. Undo can bring it back.');
      if(!await motion.pause(750)||!await draw(true))return false;
      for(const lane of lanes)for(const button of lane.freeToolButtons)button.removeAttribute('data-demo-target');
      return motion.pause(400);
    }

    async function playDemo() {
      if (demo) { stopDemo(); return; }
      clearContacts();
      resize();
      room.setAttribute('data-demonstrating','');
      demoState(true);
      const motion = demo = window.SaNaDemoMotion.start('neuro-gym');
      const screenCenter = window.SaNaDemoMotion.center;
      if (tapping()) {
        const key = pairGame.keys.find(key => !pairGame.complete.has(key)) ?? pairGame.keys[0];
        const shown = mode === 'ladder' ? pairGame.rows[Math.min(pairGame.row,pairGame.rows.length-1)] : [key,key];
        const buttons = lanes.map((lane,index) => [...lane.targets.children].find(button => button.dataset.target === shown[index]));
        hint(mode === 'ladder' ? 'Demo: tap the two colors on the highlighted rung.' : 'Demo: tap two matching '+pairWord()+'s.');
        const rightHand = motion.addPointer(screenCenter(buttons[1]));
        motion.press(screenCenter(buttons[0]));
        if (!await motion.pause(650)) return;
        buttons.forEach(button => button.setAttribute('data-demo-target',''));
        rightHand(screenCenter(buttons[1]));
      } else if (mode === 'letters') {
        if (!await showWritingDemo(motion)) return;
      } else {
        const guided = tracing();
        const samplePoints = guided ? lanes.map(lane => lane.geometry) : lanes.map((lane,index) =>
          Array.from({length:81},(_,i) => {
            const angle = i*Math.PI/40, radius = 23 + Math.sin(angle*3)*4;
            return {x:50+Math.cos(angle)*radius,y:56+Math.sin(angle)*radius*(index ? .85 : 1)};
          })
        );
        const screenPoint = (lane,p) => {
          const box = lane.board.getBoundingClientRect();
          return {x:box.left+p.x,y:box.top+p.y};
        };
        const sampleFit = lane => boardFit(lane.sample,guided ? lane.frame : defaultFrame);
        const position = (lane,index) => pointOnBoard(sampleFit(lane),samplePoints[lane.index][index]);
        const hands = [motion.point,motion.addPointer(screenPoint(lanes[1],position(lanes[1],0)))];
        const brushes = lanes.map(lane => {
          const anchor = pointOnBoard(sampleFit(lane),{x:50,y:56});
          return {
            ...makeBrush(lane),width:lane.grooveWidth*.72,tool:lane.index ? 'dot' : 'biometric',
            reference:lane.index ? [{x:anchor.x/lane.sample.clientWidth,y:anchor.y/lane.sample.clientHeight}] : null
          };
        });
        hint(guided ? 'Demo: start at both dots and follow the trails.' : 'Demo: scan a glow on the left and fan light from a dot on the right.');
        motion.press(screenPoint(lanes[0],position(lanes[0],0)));
        if (!await motion.pause(500)) return;
        const drawn = [0,0];
        if (!await motion.animate(guided ? 3500 : 2400,progress => {
          for (const lane of lanes) {
            const i = lane.index, last = Math.round(progress*(samplePoints[i].length-1));
            for (let j = drawn[i]+1; j <= last; j++) {
              const end = position(lane,j);
              if (guided) drawSegment(lane.sample,position(lane,j-1),end,brushes[i],sampleFit(lane).scale);
              else paintFreeSegment(lane.sample,brushes[i],position(lane,j-1),end,j);
            }
            drawn[i] = last;
            hands[i](screenPoint(lane,position(lane,last)));
          }
        })) return;
        if (!guided) {
          if (!await showFreePaintDemo(motion,hands)) return;
          hint('Demo: Set Left and Set Right freeze each board for turning.');
          lanes.forEach((lane,i) => {
            lane.set.setAttribute('data-demo-target','');
            hands[i](screenCenter(lane.set));
          });
          if (!await motion.pause(650)) return;
          hint('Demo: drag to turn, or use Spin and Tilt on each side.');
          if (!await motion.animate(850,progress => lanes.forEach((lane,i) => {
            const x = i ? -1 : 1, p = progress*25;
            lane.sample.style.transform = 'perspective(660px) rotateY('+p*x+'deg) rotateX('+p+'deg)';
            const c = screenCenter(lane.board);
            hands[i]({x:c.x+p*x,y:c.y+p});
          }))) return;
        } else hint('Demo: both fingers reached their stars. Now try it!');
      }
      if (await motion.pause(1300)) stopDemo();
    }

    document.addEventListener('click',event => {
      if (!demo || !event.isTrusted) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      stopDemo();
    },true);
    document.addEventListener('keydown',event => {
      if (!demo || event.key !== 'Escape') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      stopDemo();
    },true);
    const observer = new ResizeObserver(resize);
    for (const lane of lanes) {
      observer.observe(lane.field);
      observer.observe(lane.board);
    }
    return {start,leave,playDemo,stopDemo:()=>stopDemo(false)};
  }
  window.SaNaNeuroGym = {mount};
})();

