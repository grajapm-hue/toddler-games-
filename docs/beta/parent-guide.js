(() => {
  'use strict';

  const app = document.getElementById('app');
  const studioToolbar = document.getElementById('toolbar');
  if (!app && (!studioToolbar || window.parent !== window)) return;

  const root = app || document.body;
  const preview = (selector, options = {}) => ({selector, ...options});
  const options = selector => preview(selector, {options: true});
  const studioTours = app
    ? [preview('#show-me',{parent:true}),preview('[data-studio-tour]',{parent:true,hidden:true})]
    : [options('#studio-demo-topic'),'#studio-demo-start'];
  const sample = (selector, limit = 3) => preview(selector, {limit});
  const required = selector => preview(selector, {hidden: true});
  const art = selector => preview(selector, {art: true, limit: 1});
  const boardMenu = ['#white-board-guide-trigger',preview('#white-board-guide',{hidden:true,menu:'#white-board-guide-trigger'})];
  const boardCharacters = sample('[data-board-guide]',5);
  const practiceHelp = ['Letter Practice', ['#neuro-free',options('#neuro-create-mode')],
    'Open Free Create and choose Letter Practice. Pick Blank Board, Uppercase, Lowercase, Numbers or Signs. Then tap a character thumbnail to load the same guide on both boards.'];
  const neuroDemoHelp = ['Watch the two hands', required('#show-me'),
    'Tap Demo to see the selected activity. Tap the board or press Escape to return to play.'];
  const boardCategory = name => required('#white-board-guide-menu [data-category="'+name+'"]');

  const shared = [
    ['Age 2, 3, 4 and 5', required('[data-age-option]'), 'Choose the age in the header. Changing age starts a fresh round with that age’s pictures and challenges.'],
    ['Demo', required('#show-me'), 'Watch a full practice round and see the hand use the game’s controls. Tap anywhere to stop and return to your own game.'],
    ['New', required('#again'), 'Start a fresh round in the current game or mode.'],
    ['Back, Games and Front', required('#game-back,#game-home,#game-front'), 'Back and Front move through the games and modes. Games returns to the game chooser.'],
    ['Play settings', required('#play-settings > summary'), 'Open Sound & vibration for the separate sound, background music and touch feedback controls.'],
    ['Game sound', required('#sound'), 'Turn game sounds and the Demo voice on or off.'],
    ['Background music', required('#music-toggle'), 'Use Music to turn the background track on or off. It can play while game sounds are off.'],
    ['Touch feedback', required('#vibration-toggle'), 'Turn touch vibration on or off where the device supports it.'],
    ['Fit playroom and Normal view', '#fit-playroom', 'Tap Fit playroom for more space to play. Tap Normal view in the bottom-right corner or press Escape to return.'],
    ['Home and SaNa', required('#home,.brand'), 'Return to the SaNa welcome screen.'],
    ['Update app', required('#update-app'), 'Check for an app update. The number shows the release running on this device.'],
    ['Print / Save', '.screen-export-trigger', 'Tap the printer to preview the playroom. Choose JPEG, PNG, SVG or PDF, enter a name, then tap Download. To print, edit the name and tap Print.']
  ];

  const rooms = {
    home: {
      title: 'Choose a game',
      intro: 'Pick a game picture. Open How to Play again in the game you choose.',
      play: [
        ['Choose a game picture', '[data-activity]', 'Tap one of these pictures to open its game.'],
        ['See more games', '#first-games,#more-games', 'More games shows the next page. Back to first game returns to the first six games.']
      ],
      tools: [
        ['Page arrows', '#previous-games,#next-games', 'Use the arrows, swipe the game row, or tap More games to browse.'],
        ['Choose age', '#age-range', 'Choose an age on the game shelf. Book 10 shows Follow Mother Duck at Age 2, Puppy Parade at Age 3, New game coming soon at Age 4, and Jump and Move at Age 5.']
      ]
    },
    drag: {
      title: 'Shape Picnic', intro: 'Match each shape to its pocket.',
      play: [
        ['Pick a shape', art('[data-piece]'), 'Drag a shape, or tap it once to pick it up.'],
        ['Match the pocket', art('[data-target]'), 'Release over the matching shadow, or tap the shadow after picking the shape.'],
        ['Watch your matches', sample('#item-progress-strip .item-chip'), 'The picture row ticks as shapes fit. Finish the set to get more shapes.']
      ],
      tools: [['Picture row', sample('#item-progress-strip .item-chip'), 'See which shapes have been matched in this set.']]
    },
    bubbles: {
      title: 'Bubble Garden', intro: 'Tap a bubble or sweep through it to pop it.',
      play: [
        ['Pop a bubble', art('[data-balloon-visual]'), 'Tap or swipe over a moving bubble. Missed items come around again.'],
        ['Follow the picture row', sample('#item-progress-strip .item-chip'), 'Plain shows recent pops. The other modes track the items you’ve collected.']
      ],
      tools: [
        ['Plain, numbers, letters and shapes', '[data-bubble-mode]', 'Choose free popping or collect numbers, letters or shapes. A mode change starts its collection.'],
        ['Full collection', '#bubble-full-set', 'When this tab is shown, switch between the current set and the full bubble collection.'],
        ['Speed', '[data-bubble-speed]', 'Slow, Medium and High set how fast the bubbles travel.'],
        ['Size', '[data-bubble-size]', 'Small, Medium and Large change the size of the bubbles.']
      ]
    },
    slide: {
      title: 'Peek-a-boo Friends', intro: 'Find the friend hiding behind the door.',
      play: [
        ['Open the door', art('[data-cave-door]'), 'Slide right to reveal the friend.'],
        ['Close and continue', art('[data-slide-door-action]'), 'Slide left to close the door. After a short pause the next friend is ready.']
      ],
      tools: [
        ['SaNa eye tab', art('[data-slide-peek]'), 'Tap the eye to open or close the door.'],
        ['Picture row', sample('#item-progress-strip .item-chip'), 'See the friends in this set and which ones you’ve found.']
      ]
    },
    clean: {
      title: 'Little Art Studio · Brush Clean', intro: 'Rub the muddy spots to wash the picture.',
      play: [['Choose a picture', sample('[data-brush-choice]:not(.white-board-choice)'), 'Tap a picture, then drag over the mud. Clean pictures receive a tick.']]
    },
    paint: {
      title: 'Little Art Studio · Finger Paint', intro: 'Choose a color and draw inside the picture.',
      play: [['Choose a picture', sample('[data-brush-choice]:not(.white-board-choice)'), 'Tap a picture and move your finger or pointer inside its outline to paint.']]
    },
    board: {
      title: 'Little Art Studio · White Board',
      intro: 'Use Blank Board to draw or open a practice page for a letter, number or sign.',
      play: [
        ['Choose a board', boardMenu, 'Blank Board lets you write anywhere. Uppercase, Lowercase, Numbers and Signs open guided practice. Each age has its own set.'],
        ['Draw or trace', [sample('[data-board-guide][aria-pressed="true"]',1),art('#white-board-template')], 'Pick a character to see its gray outline. Follow the numbered strokes and arrows. The guide keeps ink within the character. On Blank Board, choose Pen and drag anywhere to practise handwriting.'],
        ['Watch the current board', '#show-me', 'Tap Demo to watch drawing, erasing and tracing on a practice board. Tap anywhere to stop.']
      ],
      tools: [
        ['Uppercase and Lowercase', [boardCategory('upper'),boardCategory('lower'),'#white-board-example-image','#white-board-example[data-kind="letter"] figcaption'], 'Choose a letter tab. For example, uppercase A and lowercase a have their own tracing pages. The example picture gives a word for the letter.'],
        ['Numbers and apple examples', [boardCategory('numbers'),'#white-board-example[data-kind="quantity"] figcaption',sample('#white-board-quantity span',6)], 'Choose Numbers and a number tab. The apples beside the number show how many it stands for. Count them before tracing the number.'],
        ['Signs, Dot and Division', [boardCategory('signs'),sample('[data-board-guide]:is([data-board-guide="●"],[data-board-guide="÷"],[data-board-guide="+"])',3),'#white-board-sign-name,#white-board-sign-example'], 'Choose Signs for the current age. Read the name and example on the left. Trace the sign on the right. Tap inside Dot. For Division, trace the bar and tap once above and once below it.'],
        ['Direction marks', [required('#white-board-directions'),art('#white-board-order')], 'Turn numbered start marks and arrows on or off where they appear. Follow the directions to trace letters, numbers and signs with strokes.'],
        ['Eraser on a guide', '#erase-paint', 'Rub over your ink to remove it. The gray outline stays ready for tracing. Tap a color or Rainbow to draw again.'],
        ['Undo and Redo', '#white-board-undo,#white-board-redo', 'Undo removes your last mark, erasure or clear action. Redo reapplies it. Each practice page has its own ink and history while you play.'],
        ['Clear board', '#white-board-clear', 'Clear the current page’s ink. The guide and its example stay. Use Undo to bring the ink back.'],
        ['Board color and grid', '#white-board-background button', 'Choose pure White or Black. Toggle Grid separately for either background. Demo shows how Grid stays on when you change the board color.'],
        ['Touch feedback', '#white-board-haptics', 'Turn touch feedback on or off for supported devices.'],
        ['New on White Board', '#again', 'New clears the ink from the active page. The selected guide stays, and Undo can restore the ink.'],
        ['White Board Demo', '#show-me', 'The tour shows free drawing, erasing, board controls and the letter, number and sign practice pages. Your marks and history stay ready to continue.'],
        ['Creative Studio', required('#white-board-studio-toggle'), 'Open Creative Studio to draw, add a photo, make a cutout or inspect it in 2.5D. Tap Creative Studio again to return to White Board.']
      ]
    },
    elephants: {
      title: 'Elephant Splash Trail',
      intro: 'Lead Mother Elephant, Father Elephant, and three calves through the jungle clearing.',
      play: [
        ['Lead the calves', '#elephant-trail-field', 'Drag either parent and the calves follow their path. Press 1 for Mother, 2 for Father, or Space to gather. Use the arrow keys to walk.'],
        ['Roll the log or ball', '#elephant-trail-field', 'Tap the log to roll it and watch the calves climb over one at a time. Drag the woven ball and the calves follow. Let go and they roam. Press L for the log or B for the ball.'],
        ['Mud and waterfall', '#elephant-trail-field', 'Tap the mud to watch the calves wallow and leave tracks. Tap the waterfall to rinse them and watch them walk back clean. Press M for mud or W for the waterfall.'],
        ['Pick fruit from the trees', '#elephant-trail-field', 'Tap a coconut, banana, or apple tree. Each calf reaches up and eats a different fruit. Picked fruit grows back. Press C for coconut, N for banana, or F for apple.'],
        ['Ponds and shade', '#elephant-trail-field', 'Tap a pond to invite the calves. Touch and slide a calf in water to aim its trunk spray. Tap the shade tree to rest. Press P or O for a pond, or R for rest.'],
        ['Watch the wildlife', '#elephant-trail-field', 'Look for fish, a fishing crane, bees and butterflies. Tap a bird to see it fly and return to its branch. Tap a treetop monkey to send it leaping. At the waterfall, monkeys and a frog hop from rock to rock. The zebra, deer, horse, and bison run away when Mother or Father Elephant approaches. They return to drink while both adults are away from the bank.']
      ],
      tools: [['Start again', required('#again'), 'New brings the clean herd back to their starting spots.']]
    },
    puppies: {
      title: 'Puppy Parade',
      intro: 'Explore the farm with Mama and her five Shih Tzu puppies.',
      play: [
        ['Gather and lead', '#puppy-parade-field', 'Touch Mama and the puppies line up behind her. Drag Mama or hold an arrow key to lead the litter. Press Space to gather.'],
        ['Follow the food trail', '#puppy-parade-field', 'Tap any food plate. Mama and each puppy have their own plate, and they eat together before visiting the pool. The six plates refill after a meal. Press F to feed.'],
        ['Play fetch', '#puppy-parade-field', 'Drag a colored ball and the five puppies follow it. Let go to leave the ball there and let the dogs roam. Tap a ball to roll it for one puppy. Tap a bone-shaped treat to send a puppy to fetch and eat it. Press B for a ball or E for a treat.'],
        ['Try the tunnel', '#puppy-parade-field', 'Tap either colored opening. Watch the dogs go into that opening, walk through the covered bend, and come out the other side. Press T for a tunnel.'],
        ['Swim or drink together', '#puppy-parade-field', 'Drag Mama through the shallow pool and the puppies follow her into the water. Tap the pool or water bowl to bring everyone to the edge for a drink. Press W for the pool.'],
        ['Sleep together', '#puppy-parade-field', 'Tap the big bed and Mama and all five puppies curl up together. Tap it again to wake them. Press S for the bed.'],
        ['Rest or come out', '#puppy-parade-field', 'Lead Mama to the big puppy home or tap either door to let them rest. Tap the home again to call them out. Press K for the puppy home.']
      ],
      tools: [['Start again', required('#again'), 'New lets the puppies start their farm visit again.']]
    },
    ducks: {
      title: 'Follow Mother Duck',
      intro: 'Watch Mother Duck and her six ducklings walk, peck at insects in the grass, and set off again.',
      play: [
        ['Send a bird flying', '#duck-pond-field', 'Tap a bird on a branch. It flies around the farm, swoops close, then returns to its branch.'],
        ['Make a duck hop', '#duck-pond-field', 'Tap any duck to make it hop forward. A duck that lands in the pond makes a splash.'],
        ['Gather the ducklings', '#duck-pond-field', 'Touch Mother Duck and the ducklings join her one by one. Press Space to gather them with a keyboard.'],
        ['Lead the ducklings', '#duck-pond-field', 'Drag Mother Duck or hold the arrow keys. The ducklings follow her path. Lead them through the pond to see them splash, or pause to let them look for insects.']
      ],
      tools: [
        ['Start again', required('#again'), 'New sends the ducks back out to explore.']
      ]
    },
    jump: {
      title: 'Jump and Move · Monkey Climb',
      intro: 'Start on flat ground and go uphill to 30 trees. Level 3 heads downhill, and a fresh banana hunt starts after 45 trees. Walking or jumping past a tree counts toward the level, even if you leave its bananas.',
      play: [
        ['Move SaNa', [], 'Hold SaNa with your finger or mouse and drag. Release to set SaNa down. Tap or click a spot on the ground to walk there.'],
        ['Climb a tree', [], 'Tap or click a banana tree to walk over and climb. With a keyboard, move with Left and Right. Hold Up near a tree to climb, or Down to climb back down.'],
        ['Pick and eat', '[data-monkey-bananas]', 'SaNa grabs the bananas when a hand reaches the bunch, then eats them at the top. Watch the tree count when SaNa reaches the top and the banana count after eating.'],
        ['Jump to the next tree', [], 'After SaNa finishes eating, press Up or double-click or double-tap the playfield to jump. The downhill camera shows the next tree and its bananas. On the ground, Up also hops when you are away from a tree.'],
        ['Complete a level', '[data-monkey-crossed]', 'The current level starts with an empty circle. It fills in after you cross 15, 30, or 45 trees. Starting a new hunt clears the level indicators.'],
        ['Reach the Forest Pool', '[data-monkey-crossed]', 'At 15, 30, and 45 trees, choose Play Forest Pool, choose Skip Pool, or tap outside the medal card to keep going. At the pool, SaNa drinks at the shore, rests on the rock, then catches and releases a butterfly. Tap the shore, hold the rock, or touch a butterfly to guide SaNa. The Food Trail opens automatically.'],
        ['Complete the Food Trail', '[data-forest-food-count]', 'SaNa eats the visible foods one by one. Tap or hold a food to choose it next. After the last bite, SaNa jumps back into the banana hunt and climbs the next tree. After 45 trees, SaNa starts the new hunt on flat ground.'],
        ['Use the keyboard', [], 'In the Forest Pool and Food Trail, press Left or Right to choose a spot. Press Up, Enter, or Space to use it. The number pad arrows also work.'],
        ['Watch a demo', required('#show-me'), 'From the canopy, choose Full Tour to see all three checkpoints and the pool, or Forest Pool Demo to go straight to the pool. The demo returns to your game when it finishes.']
      ],
      tools: [
        ['Start a fresh climb', required('#again'), 'New returns SaNa to the first banana tree and resets the adventure scores.'],
        ['Play settings', '#play-settings > summary', 'Open Sound & vibration to adjust sound, background music and touch feedback.']
      ]
    },
    neuro: {
      title: 'Little Hands Neuro Gym',
      intro: 'Trace trails, match pictures and colors, make glowing art, or practice writing with both hands.',
      play: [
        ['Follow a carved trail', '.neuro-start-label,.neuro-finish-label', 'Match the Start label to the dot and the Finish label to the star. Follow the groove between them to fill it with color. Across the divider, each finger stays on its starting side until it lifts.'],
        ['Trace together or opposite', options('#neuro-mode'), 'Parallel Trails starts in the same direction. Opposite Trails starts on different ends. Pick Carved Trails to explore shapes, steps and spirals. From age 2 to age 5, each age adds about 20% more tracing distance. Look for long return runs, separate lanes, or open spirals. The grooves get narrower as the trails get longer.'],
        ['Match pictures, shapes and colors', options('#neuro-mode'), 'Tap the same item on both boards in Picture Pairs or Glossy Shapes. Glossy Shapes uses the eight Glossy Blocks categories. Tap New for more items in the same category. In Color Ladder, use the highlighted middle rung to pick a color on each side. The color choices grow from three to six on Level 1 and four to seven on Levels 2 and 3 across ages 2 to 5. Each age also adds more items or rungs. Tap together or one side at a time.'],
        practiceHelp,
        neuroDemoHelp
      ],
      tools: [
        ['Exercise thumbnails and Free Create', ['#neuro-exercises','#neuro-free','.neuro-thumb'], 'Tap an exercise thumbnail to open it. Swipe the row or use Back and Next to see more. Free Create opens two independent drawing boards. Switching tabs keeps your work.'],
        practiceHelp,
        ['Writing categories and thumbnails', ['#neuro-writing-category-trigger',preview('#neuro-room[data-mode=letters] #neuro-writing-category',{hidden:true,menu:'#neuro-writing-category-trigger'}),sample('[data-character]',5)],
          'Choose an age-matched character. Both hands can follow its numbered strokes at once. Blank Board lets you write and draw anywhere.'],
        ['Writing background', '#neuro-writing-options .writing-background button', 'Choose White or Black. Turn Grid on or off with either board color.'],
        ['Writing brush, Eraser and Directions', ['#neuro-writing-size,[data-writing-width]','#neuro-writing-eraser','#neuro-writing-directions'],
          'Slide Brush to change thickness. Tap Pen at any time for the thinnest writing stroke. Eraser removes marks. Directions toggles the numbers and arrows on a tracing guide.'],
        ['Choose colors on either board', sample('.neuro-color-row button',5), 'Tap a color on either board. Swipe the color row sideways if needed.'],
        ['Biometric Beam Scan, Dot Beam and Line Beam', options('.neuro-beams'), 'In Free Create, drag the Biometric Beam Scan ring to paint a glowing halo. Dot Beam fans light out from the first dot. For Line Beam, draw one path, lift, then draw another to spread light between them. Both boards can draw at once.'],
        ['Brush, Paint and Erase', sample('[data-free-tool]',3), 'Brush makes a glowing line. Paint lays down color without the glow. Erase removes marks, and Undo brings them back. Choose a tool separately on each board.'],
        ['Free Drawing tool size', sample('.neuro-free-sizes :is(input,[data-pen])',4), 'Slide Brush to choose a width. Tap Pen for the thinnest paint stroke. Each board has its own setting.'],
        ['Set Left or Set Right', ['.neuro-set','.neuro-spin','.neuro-tilt','.neuro-flat'], 'Set either drawing to freeze it. Tap Spin or Tilt, or drag sideways or up and down to turn it. Each side turns independently. Tap 0° to straighten it or Edit to draw again.'],
        ['Undo, Redo and Clear', ['#neuro-undo','#neuro-redo','.neuro-lane-clear',required('#again')], 'In Free Create, each board has its own Undo, Redo and Clear. New beside Demo clears both boards. Use the Undo at the top to restore the two drawings together. In tracing activities, Undo removes the last stroke and New restarts the exercise.']
      ]
    },
    studio: {
      title: 'Little Art Studio · Creative Studio',
      intro: 'Add photos or draw, then turn individual pieces in 2.5D.',
      play: [
        ['Choose a tool set', [preview('#white-board-studio-tools',{parent:true,options:true}),options('#studio-tool-picker')], 'Open Tools beside Creative Studio. Light Beams has the glowing brushes. Move & Turn lets you select, move, resize and turn photos or drawings.'],
        ['Draw or add a picture', '#rainbowBtn,#addPhotoBtn', 'Choose a brush color and drag to draw. In Move & Turn, tap the picture button to choose your own picture.'],
        ['Select and confirm areas', ['#dotCutBtn','#rectCutBtn','#freeCutBtn','#finishCutBtn','#nextAreaBtn'], 'Outline a photo, drawing, or both. Tap Confirm Selection in the toolbar to turn the outlines into individual pieces. Tap Next Area to outline more.'],
        ['Turn one item', '#item-select,#rotY,#rotX,#doneBtn', 'Choose an item, then use Spin Y or Tilt X. In Done, tap a different piece and drag to turn it. Tap Edit to move or resize again.'],
        ['Make a light bridge on a touchscreen', required('#beam-bridge'), 'Tap Two-Finger Beam. Put two fingers on the board together, hold one still, and move the other.'],
        ['Spread light from a dot', '#beam-dot', 'Tap where you want a dot. Trace a line, curve, or circle by hand and lift to keep the beam. Tap a different spot to start a new dot.'],
        ['Spread light between two paths', '#beam-line', 'Draw a first path and lift. Draw a second path to connect them with light. Lift to keep the ribbon, then draw again to start a fresh pair.'],
        ['Watch a practice demo', studioTours, app
          ? 'Tap Demo beside New and choose Full tour or a topic. Tap anywhere to return to your artwork.'
          : 'Choose Full tour or a topic, then tap Demo. Tap anywhere to return to your artwork.']
      ],
      tools: [
        ['Solid colors and Rainbow', '.color-btn,#rainbowBtn', 'Choose one of the color dots for a solid stroke. Rainbow changes the color along the stroke. Choose a color again to return to solid ink.'],
        ['Brush width', [preview('#studio-header-pen,#studio-header-brush-size,#studio-header-brush-value',{parent:true}),'#studio-pen,#brushSize,#sizeVal'], app
          ? 'Tap Pen for a fine writing stroke. Use the Brush slider for other sizes. In Fit playroom, these controls are in the drawing toolbar.'
          : 'Tap Pen for a fine writing stroke, or move the Brush slider to change the width.'],
        ['Eraser', '#eraserBtn', 'Tap Eraser, then rub the area to remove. Choose a color or Rainbow to draw again.'],
        ['Drawing history', '#undoBtn,#redoBtn', 'Undo and Redo step through drawing, photo, background and angle changes. In Dot Cut mode, these buttons become Undo dot and Redo dot.'],
        ['Background', '#bgWhiteBtn,#bgBlackBtn,#bgGridBtn', 'Choose White, Black or Grid. Black makes the beam easier to see, and Grid gives you lines to draw against.'],
        ['Choose your own picture', '#addPhotoBtn', 'Tap the picture button to choose your own picture. You can choose several pictures, and each one becomes its own item.'],
        ['Green start and red cut points', '#dotCutBtn', 'Tap Dot Cut. Tap once for the green start, then tap around the picture to place red points. Use Undo dot and Redo dot to adjust the outline.'],
        ['Rectangle Cut', '#rectCutBtn', 'Drag from one corner of the area to the other. You can draw several rectangles before confirming.'],
        ['Free Select', '#freeCutBtn', 'Hold and drag around a photo or drawing. Lift to keep that outline. Draw more outlines or confirm the selection.'],
        ['Keep Outline, Confirm Selection and Next Area', [required('#keepCutBtn'),'#finishCutBtn','#nextAreaBtn',required('#cancelCutBtn')], 'Keep Outline or the green start dot finishes a Dot Cut outline. Confirm Selection saves the numbered outlines as separate pieces and unlocks Spin, Tilt and Size. Next Area starts another selection. Cancel clears the pending outlines.'],
        ['Move and Size', '#item-move,#item-select,#item-size', 'In Edit, tap Select / Move and drag a confirmed piece to place it. Choose an item from the list when pieces overlap. Move the Size slider to make that item larger or smaller.'],
        ['All Cutouts and All Artwork', '#item-select,#item-move,#item-size,#rotY,#rotX', 'Choose All Cutouts to work with the cutouts, or All Artwork to include photos and loose ink. Drag anywhere on the drawing board to move the selection, or drag in Done to turn it. Size, Spin Y and Tilt X use a shared center.'],
        ['Exit selection', '#item-exit', 'Click or tap Exit to clear the current selection and leave the artwork in place. Tap empty board space to clear an individual selection. Choose another piece or use Next Area.'],
        ['Spin Y slider', '#rotY,#yVal', 'Move Spin Y to rotate the object left or right. The degrees update as you move it.'],
        ['Tilt X slider', '#rotX,#xVal', 'Move Tilt X to tip the object up or down. The degrees update as you move it.'],
        ['Done and Edit', '#doneBtn', 'Tap Done to lock drawing. In Move & Turn, drag to spin or tilt the artwork while it is locked. The button changes to Edit. Tap Edit to draw again.'],
        ['Two-finger twist and depth', '#doneBtn,#centerBtn', 'In Move & Turn, tap Done, then twist two fingers to spin. Spread or pinch them to adjust depth. Tap 0° to center the angles and depth.'],
        ['Biometric Beam', '#scannerBtn', 'Drag with a finger or mouse to draw a glow. Choose a solid color or Rainbow.'],
        ['Two-Finger Beam', required('#beam-bridge'), 'On a touchscreen with multi-touch, tap this button and start anywhere on the board. Put two fingers down together. Hold one in place and slide the other to spread the light bridge. The bridge follows your fingers directly.'],
        ['Beam Dot', '#beam-dot', 'Tap or click anywhere to place a dot in your chosen color. Trace your own shape around it. Lift your finger or release the mouse button to keep the beam. Tap a new spot to start another dot.'],
        ['Beam Line', '#beam-line', 'Draw the first path and lift to keep it. Draw a second path to spread light between the two paths. Lift to keep the ribbon. Your next drag starts a new pair.'],
        ['Switch between Beam Dot and Beam Line', ['#beam-dot,#beam-line','#doneBtn'], 'Tap the beam tool you want. Your finished beams stay when you switch. You can return to an unfinished line and draw its second path. Tap Done to lock the whole drawing.'],
        ['Add Dot', required('#beam-add'), 'After placing your first dot, tap Add Dot and choose another spot. Repeat for more dots, then trace one shape to spread light from them all. Lift to keep the result.'],
        ['Laptop beam shortcut', '#beam-dot', 'With Biometric Beam on, hold Ctrl (Command on Mac) and click to start a new dot. Drag to trace a shape, then release the mouse button to keep the light.'],
        ['Clear Cut', '#clearCutBtn', 'Remove Item clears the selected photo or piece. Undo brings it back.'],
        ['Clear All', '#clearAllBtn', 'Clear the board and all items, and reset the angles. Undo returns to the previous history entry.'],
        ['Save PNG', '#saveBtn', 'Export the board with all photos and cutouts at their displayed sizes, positions and angles.'],
        ['Demo topics', studioTours, 'Draw & erase shows background, brush, eraser and history. Photo, cut & turn shows photos and a hand-drawn mark, the selection tools, and how to turn an individual piece, all cutouts or the whole artwork. Light Beam shows a glowing stroke, the Two-Finger Beam gesture, a hand-traced circle, multiple dots, making independent beams by lifting, switching between beam tools, and Done and Edit.'],
        ['New in Creative Studio', ['#studio-new',preview('#again',{parent:true})], 'New clears the board and all items. Use Undo to bring back the previous work.'],
        ['Back to White Board', {selector:'#white-board-studio-toggle',parent:true}, 'Tap Creative Studio again in the White Board toolbar to return.']
      ]
    },
    apples: {
      title: 'Counting Adventures · Apples', intro: 'Move apples from the tree into the basket.',
      play: [['Move one apple', [art('[data-count-fruit]'),art('[data-count-drop="basket"]')], 'Drag an apple to the basket. Continue until you reach the target total.']],
      tools: [['Count and progress', sample('#item-progress-strip .item-chip'), 'The goal is the total in the basket. The apples already collected count toward the next total.']]
    },
    carrots: {
      title: 'Counting Adventures · Carrots', intro: 'Feed the rabbit one carrot at a time.',
      play: [['Move one carrot', [art('[data-count-fruit]'),art('[data-count-drop="rabbit"]')], 'Drag carrots from the garden to the rabbit until you reach the target total.']],
      tools: [['Count and progress', sample('#item-progress-strip .item-chip'), 'The goal is the total fed to the rabbit, including the carrots already collected.']]
    },
    train: {
      title: 'Counting Adventures · Number Train', intro: 'Find the carriage with the number SaNa asks for.',
      play: [['Choose a carriage', [art('[data-count-choice]'),art('[data-train-engine]')], 'Tap the matching carriage. Wait briefly for the next number or carriage group.']],
      tools: [['Number row', sample('#item-progress-strip .item-chip'), 'A tick records a number you’ve found.']]
    },
    abacus: {
      title: 'Counting Adventures · Abacus', intro: 'Slide beads in either direction to count and subtract.',
      play: [
        ['Slide a bead or group', art('[data-bead-row]'), 'Drag along a row. Beads push their neighbors as you slide them.'],
        ['Read the two sides', [art('[data-abacus-left]'),art('[data-abacus-right]')], 'Each row has ten beads. The ends show how many beads are on each side.']
      ],
      tools: [
        ['Count monitor', [art('[data-color-label]'),art('[data-abacus-total]'),sample('#item-progress-strip .item-chip')], 'The row colors, number words, sums and total update as you move beads.'],
        ['Abacus and Cookie Counting', options('#count-room-picker'), 'Switch between the abacus and the cookie-matching game.']
      ]
    },
    cookies: {
      title: 'Counting Adventures · Cookie Counting', intro: 'Match the holes in a cookie to the same number.',
      play: [
        ['Count, then match', [sample('[data-cookie-value]',2),sample('[data-cookie-spot]',2)], 'Drag a cookie onto the numbered pocket, or tap the cookie and then the pocket.'],
        ['Watch one match', '#show-me', 'Tap Demo beside New to watch the counting rooms. Cookies slide into their matching numbers and the practice score counts up.']
      ],
      tools: [
        ['Cookie Counting Demo', '#show-me', 'The practice round shows cookie shapes, matching holes to numbers, and the next batches. Tap anywhere to return to your own score and matches.'],
        ['Cookie shapes', '[data-cookie-shape]', 'Pick the shape of the cookies. The holes still give the number to match.'],
        ['Score and Next batch', ['#cookie-score',required('[data-cookie-next]')], 'Check your match count. Next batch appears when the current batch is complete.'],
        ['Abacus and Cookie Counting', options('#count-room-picker'), 'Switch between the cookie-matching game and the abacus.']
      ]
    },
    puzzle: {
      title: 'Picture Puzzle', intro: 'Fit the jigsaw pieces together to make a picture. The grid size follows the selected age.',
      play: [
        ['Choose a picture', ['#puzzle-default','#puzzle-upload',sample('#puzzle-gallery [data-puzzle-choice]')], 'Tap the picture button to choose your own picture. You can choose several photos. Tap a thumbnail to play it, or tap SaNa for the built-in picture.'],
        ['Fit each piece', [sample('[data-puzzle-tile]:not([hidden])',2),sample('[data-puzzle-target]',2)], 'Match the tabs and slots. Drag a piece into its pocket, or tap the piece and then its matching pocket.']
      ],
      tools: [
        ['SaNa, your pictures and thumbnails', ['#puzzle-default','#puzzle-upload',sample('#puzzle-gallery [data-puzzle-choice]')], 'Switch between the built-in puzzle and photos from your device. Scroll the thumbnail row for more.'],
        ['Look and Play', '#puzzle-preview', 'Look shows the full picture. Tap Play to return to the pieces.'],
        ['Numbers', '#puzzle-numbers', 'Show or hide matching numbers on the pieces and pockets.'],
        ['Grid and Placed', '#puzzle-grid-label,#puzzle-placed', 'Ages 2–5 use grids from 2×2 to 5×5. Placed shows how many pieces have been fitted.'],
        ['Again', '#puzzle-again', 'Reshuffle the current picture and return its pieces to the tray.'],
        ['Remove', required('#puzzle-remove'), 'Remove an added photo from the game. If the thumbnails show ×, tap the one to remove or choose Cancel. The built-in SaNa picture stays.']
      ]
    },
    glossy: {
      title: 'Glossy Blocks', intro: 'Choose pieces from Stores and build with them on the Assemble board.',
      play: [
        ['See all Assemble tools', '[aria-label="More Assemble tools"]', 'Swipe sideways on the tool row, or tap the arrows, to reach more tools.'],
        ['Choose a collection', '#glossy-category-toggle', 'Open Blocks to choose a collection. Use Previous and Next to see more pieces.'],
        ['Place and move pieces', preview('[data-glossy-item]',{art:true,limit:3}), 'Drag from Stores to Assemble, or tap a block and then its destination. Select a placed piece to move or edit it.']
      ],
      tools: [
        ['Blocks', ['#glossy-category-toggle',preview('#glossy-category',{hidden:true,menu:'#glossy-category-toggle'})], 'Open the Blocks menu to switch to another collection.'],
        ['Count, Previous and Next', '#glossy-inventory,#glossy-store-prev,#glossy-store-page-label,#glossy-store-next', 'Browse the shelf. The count shows how many pieces are in the current collection.'],
        ['Look', '#glossy-look', 'When available, Look shows the completed reference. Back to build returns to your pieces.'],
        ['Colour', ['#glossy-colour-toggle',required('#glossy-colour'),required('[data-glossy-colour]')], 'Pick a swatch or custom color for a selected block or for the next block you place.'],
        ['Size', ['#glossy-size-toggle',preview('#glossy-axis',{hidden:true,options:true}),required('#glossy-decrease,#glossy-increase')], 'Select a piece and open Size. Choose Both, Width or Height and use − or + to change it.'],
        ['Rotate and Flip', '#glossy-rotate-left,#glossy-rotate-right,#glossy-flip', 'Rotate the selected block by 45° in either direction, or mirror it left to right.'],
        ['Grid and block count', '#glossy-grid,#glossy-count', 'Turn the grid on to snap pieces into cells, or off for free placement. The count shows the blocks in Assemble.'],
        ['Remove and Clear', '#glossy-remove,#glossy-clear', 'Remove the selected piece or clear the board to start a fresh build.'],
        ['Done, Edit and Save', '#glossy-finish,#glossy-snapshot', 'Finish the design, return to editing, or save a picture of the build.']
      ]
    },
    machines: {
      title: 'Kids Assemble Exploring', intro: 'Choose a model and fit its pieces together on the Assemble board.',
      play: [
        ['See all Assemble tools', '[aria-label="More Assemble tools"]', 'Swipe sideways on the tool row, or tap the arrows, to reach more tools.'],
        ['Choose a model', '#robot-category,#robot-store,#robot-variant', 'Choose a category and model from Stores. Use Parts or Connectors when that picker appears.'],
        ['Place parts', sample('[data-robot-part]'), 'Drag pieces from the shelf to Assemble, or tap a shelf piece and then its destination. Look shows how the model fits together.'],
        ['Watch parts slide from Stores', '#show-me', 'Tap Demo to watch the finger slide parts from Stores into Assemble. The tour continues through the editing tools. Tap anywhere to return to your design.'],
        ['Select a piece or an area', options('#robot-selection-mode'), 'Tap part selects a piece. For Rectangle, drag a box. For Free, tap points and close the outline at the first dot. Drag inside either shape to move what it covers.']
      ],
      tools: [
        ['Stores and model', [options('#robot-category'),options('#robot-store'),options('#robot-variant')], 'Choose a category, which parts to show, and a model. The choices change with age and category.'],
        ['Shelf pages', '#robot-previous-page,#robot-page-label,#robot-next-page', 'Use Previous and Next to browse the available parts.'],
        ['Look and Build', '#robot-look', 'See the assembled reference and return to your own build.'],
        ['Tap part, Rectangle and Free', options('#robot-selection-mode'), 'Tap one whole part, drag a rectangle, or close a free outline at its first dot. Both area shapes select what they cover, including a portion of a part.'],
        ['Move and pan', options('#robot-selection-mode'), 'Drag inside a closed outline to move its contents. Tap outside to clear it. In Tap part, drag a piece to move it or empty space to pan.'],
        ['Copy, Paste, Remove and Clear', '#robot-copy,#robot-paste,#robot-remove,#robot-clear', 'Copy a part or outlined area, then Paste a duplicate. Remove deletes the selection. Clear empties the build. Undo can bring the cleared pieces back.'],
        ['Color, Apply and Original', '#robot-color,#robot-apply-color,#robot-part-original', 'Choose and apply a color to the selection. Original restores its original appearance.'],
        ['Bring to Front and Mirror', '#robot-bring-front,#robot-part-mirror', 'Move the selected part in front of other pieces, or flip the selection left to right.'],
        ['45° turns and precise Turn', '#robot-rotate-left,#robot-rotate-right,#robot-turn-minus,#robot-turn-slider,#robot-turn-plus', 'Use ↶ or ↷ for 45° turns, tap − or + beside Turn for 1° steps, or drag Turn from 0° to 360°.'],
        ['Undo and Redo', '#robot-transform-undo,#robot-transform-redo', 'Undo or redo transforms. Undoing the first move or turn of a cut restores the uncut artwork. While drawing a Free outline, these buttons step through its points.'],
        ['Size and zoom', [options('#robot-part-axis'),'#robot-zoom-out,#robot-zoom-level,#robot-zoom-in'], 'With a selection, − and + resize it. For one part choose Both, Width or Height. With no selection they zoom the board. The percentage button resets size or zoom.'],
        ['Fit and Grid', '#robot-view-fit,#robot-grid', 'Fit brings the design into view. Grid shows or hides the guide lines.'],
        ['Done, Edit and Save', '#robot-done,#robot-snapshot', 'Done locks the build. Edit lets you adjust its pieces again. Save exports a picture.']
      ]
    }
  };

  const brushTools = [
    ['Brush size', '#brush-size,[data-brush-size]', 'Slide Brush to choose the thickness. Tap Pen to jump to the thinnest setting.'],
    ['Colors and Rainbow', '[data-paint],#white-board-rainbow', 'Choose a color for your brush. Rainbow changes the colors along a White Board stroke.'],
    ['Eraser', '#erase-paint', 'Erase ink or paint by rubbing over it. Select a color to start painting again.']
  ];
  const pictureTools = [
    ['Brush Clean and Finger Paint', '#clean-mode,#paint-mode', 'Brush Clean washes the picture. Finger Paint lets you color it.'],
    ['Picture thumbnails', sample('[data-brush-choice]:not(.white-board-choice)'), 'Tap a thumbnail to switch pictures. A tick shows a finished picture.'],
    ['White Board', '.white-board-choice', 'Tap White Board to draw, trace, or open Creative Studio.']
  ];

  function currentRoom() {
    if (!app || app.hasAttribute('data-creative-studio')) return 'studio';
    const {view, age} = app.dataset;
    if (view === 'brush') {
      if (app.hasAttribute('data-white-board')) return 'board';
      return document.getElementById('paint-mode').getAttribute('aria-pressed') === 'true' ? 'paint' : 'clean';
    }
    if (view === 'abacus') {
      if (app.hasAttribute('data-cookie-room')) return 'cookies';
      return ({2:'apples',3:'carrots',4:'train'})[age] || 'abacus';
    }
    return rooms[view] ? view : 'home';
  }


  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function makeTrigger(id) {
    const button = element('button', 'guide-trigger');
    button.id = id;
    button.type = 'button';
    button.setAttribute('aria-haspopup','dialog');
    button.setAttribute('aria-controls','guide-panel');
    button.setAttribute('aria-expanded','false');
    const caret = element('span','','▾');
    caret.setAttribute('aria-hidden','true');
    button.append(element('span','','How to Play'),caret);
    return button;
  }

  const trigger = makeTrigger('how-to-play');
  if (app) {
    document.getElementById('update-app').after(trigger);
    if (!document.getElementById('age-range')) {
      // An older cached Play page may still expect the informational badge.
      const ageRange = element('span','','Age 2 to 5');
      ageRange.id = 'age-range';
      trigger.after(ageRange);
    }
  } else {
    studioToolbar.append(trigger);
  }

  const shade = element('div');
  shade.id = 'parent-guide';
  shade.hidden = true;
  shade.innerHTML = `
    <section id="guide-panel" role="dialog" aria-modal="true" aria-labelledby="guide-title" tabindex="-1">
      <header class="guide-header">
        <h2 id="guide-title"></h2>
        <button type="button" id="guide-close" aria-label="Close How to Play">Close <span aria-hidden="true">×</span></button>
      </header>
      <div class="guide-tabs" role="tablist" aria-label="How to Play sections"></div>
    </section>`;
  root.append(shade);
  const panel = shade.querySelector('#guide-panel');
  const title = shade.querySelector('#guide-title');
  const closeButton = shade.querySelector('#guide-close');
  const tablist = shade.querySelector('.guide-tabs');
  const tabs = [];

  for (const [key,label] of [['play','Play'],['tools','Controls'],['shared','Game buttons']]) {
    if (key === 'shared' && !app) continue;
    const tab = element('button','',label);
    const page = element('div','guide-page');
    tab.type = 'button';
    tab.id = 'guide-tab-' + key;
    tab.setAttribute('role','tab');
    tab.setAttribute('aria-controls','guide-page-' + key);
    page.id = 'guide-page-' + key;
    page.setAttribute('role','tabpanel');
    page.setAttribute('aria-labelledby',tab.id);
    page.tabIndex = 0;
    tabs.push({key,tab,page});
    tablist.append(tab);
    panel.append(page);
    tab.addEventListener('click',() => activate(key));
  }

  function activate(key) {
    for (const section of tabs) {
      const active = section.key === key;
      section.tab.setAttribute('aria-selected',String(active));
      section.tab.tabIndex = active ? 0 : -1;
      section.page.hidden = !active;
      if (active) section.page.scrollTop = 0;
    }
  }

  function controlName(source) {
    const text = source.innerText?.trim() || source.textContent.trim();
    const label = source.getAttribute('aria-label') || source.getAttribute('title') || source.alt || '';
    return (text || label).replace(/\s+/g,' ');
  }

  let pictureCount = 0;
  function artwork(source) {
    const svg = source.matches('svg') ? source : source.querySelector('svg');
    const image = source.matches('img') ? source : source.querySelector('img');
    if (image && !svg) {
      const photo = element('img','guide-art');
      photo.src = image.currentSrc || image.src;
      photo.alt = '';
      return photo;
    }
    if (!svg && !source.ownerSVGElement) return null;
    const visual = (svg || source).cloneNode(true);
    let picture = visual;
    if (!svg) {
      const bounds = source.getBBox();
      if (!bounds.width || !bounds.height) return null;
      const padding = Math.max(bounds.width,bounds.height) * .035;
      picture = document.createElementNS('http://www.w3.org/2000/svg','svg');
      picture.setAttribute('viewBox',[bounds.x-padding,bounds.y-padding,bounds.width+2*padding,bounds.height+2*padding].join(' '));
      visual.removeAttribute('transform');
      picture.append(visual);
    }
    if (source.matches('#white-board-template,#white-board-order')) {
      const originals = [...source.querySelectorAll('path,circle,text')];
      [...picture.querySelectorAll('path,circle,text')].forEach((node,index)=>{
        const style = getComputedStyle(originals[index]);
        for (const property of ['fill','stroke','stroke-width','stroke-dasharray','stroke-linecap','font-size']) {
          node.style.setProperty(property,style.getPropertyValue(property));
        }
      });
    }
    const nodes = [picture,...picture.querySelectorAll('*')];
    const ids = new Map();
    const prefix = 'guide-art-' + ++pictureCount + '-';
    for (const node of nodes) {
      if (node.id) ids.set(node.id,prefix + node.id);
    }
    for (const node of nodes) {
      for (const {name,value} of [...node.attributes]) {
        if (name === 'id') node.setAttribute(name,ids.get(value));
        else if (/^(data-|aria-|on)/.test(name) || ['class','role','tabindex','focusable'].includes(name)) node.removeAttribute(name);
        else if ((name === 'href' || name === 'xlink:href') && ids.has(value.slice(1))) node.setAttribute(name,'#' + ids.get(value.slice(1)));
        else if (value.includes('url(#')) node.setAttribute(name,value.replace(/url\(#([^)]*)\)/g,(match,id) => ids.has(id) ? 'url(#' + ids.get(id) + ')' : match));
      }
    }
    picture.classList.add('guide-art');
    picture.setAttribute('aria-hidden','true');
    return picture;
  }

  function displayControl(source) {
    return source.matches('select') && source.nextElementSibling?.matches('.robot-picker')
      ? source.nextElementSibling.querySelector('summary') : source;
  }

  function copyStyle(chip,source) {
    const style = source.ownerDocument.defaultView.getComputedStyle(displayControl(source));
    for (const property of ['background-color','background-image','border-color','color']) {
      const value = style.getPropertyValue(property);
      if (value && value !== 'rgba(0, 0, 0, 0)' && value !== 'none') chip.style.setProperty(property,value);
    }
  }

  function visual(source,spec) {
    const chip = element('span','guide-chip');
    chip.dataset.guideSource = source.id ? '#' + source.id : spec.selector;
    copyStyle(chip,source);
    const name = controlName(source);
    if (source.matches('.neuro-color-row button')) {
      const swatch = element('span','guide-neuro-swatch');
      swatch.setAttribute('aria-hidden','true');
      const color = source.querySelector('.neuro-swatch');
      Object.assign(swatch.style,{
        display:'inline-block',width:'12px',height:'12px',borderRadius:'2px',
        background:color.style.background,border:'1px solid #42596e'
      });
      chip.append(swatch,element('span','',name));
      return chip;
    }
    if (source.matches('input[type="color"],button[data-color],[data-paint],[data-glossy-colour]')) {
      const color = source.matches('input') ? source.value : source.dataset.color || source.dataset.paint || source.dataset.glossyColour;
      if (color && CSS.supports('color',color)) chip.style.backgroundColor = color;
      chip.classList.add('guide-swatch');
      chip.title = source.getAttribute('aria-label') || source.title || color || name;
      chip.setAttribute('role','img');
      chip.setAttribute('aria-label',chip.title || 'Color swatch');
      return chip;
    }
    if (source.matches('input[type="range"]')) {
      const name = source.labels?.[0]?.textContent.trim().replace(/:$/,'') || 'Turn';
      const slider = element('span','guide-range');
      const fraction = (Number(source.value)-Number(source.min))/(Number(source.max)-Number(source.min));
      slider.style.setProperty('--guide-value',(fraction*100) + '%');
      chip.append(element('span','',name),slider);
      return chip;
    }
    if (source.matches('select')) {
      const selected = source.selectedOptions[0]?.textContent.trim();
      const labels = [...source.options].map(option => option.textContent.trim());
      const hasVisibleTrigger = spec.menu && source.ownerDocument.querySelector(spec.menu)?.getClientRects().length;
      if (!hasVisibleTrigger) chip.append(element('span','',selected || name),element('span','','▾'));
      if (spec.menu || spec.options) chip.append(element('small','guide-menu-options',labels.join(' · ')));
      return chip;
    }
    if (source.matches('[data-puzzle-tile],[data-puzzle-target]')) {
      const tile = element('span','guide-puzzle-tile');
      const piece = source.querySelector('.puzzle-piece-art').cloneNode(true);
      tile.dataset.filled = source.dataset.filled ?? 'true';
      tile.append(piece,element('span','',name));
      chip.append(tile);
      return chip;
    }
    if (source.matches('#white-board-example-image,#white-board-quantity span') || source.querySelector('.cookie-shape-image')) {
      const picture = element('span','guide-picture-tile');
      const original = source.querySelector('.cookie-shape-image') || source;
      const style = getComputedStyle(original);
      Object.assign(picture.style,{
        backgroundImage:style.backgroundImage,
        backgroundPosition:style.backgroundPosition,
        backgroundSize:style.backgroundSize
      });
      chip.append(picture);
      if (name) chip.append(element('span','',name));
      return chip;
    }
    const picture = artwork(source);
    if (picture) {
      chip.append(picture);
      if (spec.art || source.matches('[data-activity],[data-robot-part],[data-brush-choice],.item-chip')) chip.classList.add('guide-photo');
    }
    const label = source.matches('[data-activity]') ? source.getAttribute('aria-label')?.split(':')[0] : name;
    if (label && (!spec.art || !picture)) chip.append(element('span','',label));
    if (spec.art && picture && label) chip.title = label;
    return chip.hasChildNodes() ? chip : null;
  }

  function addRow(list,row,sourceDocument,onlyVisible) {
    const [heading,sources,text] = row;
    const visuals = element('div','guide-visuals');
    const matches = new Set();
    for (const target of [].concat(sources)) {
      const spec = typeof target === 'string' ? {selector:target} : target;
      const doc = spec.parent ? document : sourceDocument;
      const nodes = [...(doc?.querySelectorAll(spec.selector) || [])].filter(node =>
        !shade.contains(node) && (spec.hidden || displayControl(node).getClientRects().length)
      ).slice(0,spec.limit);
      for (const node of nodes) {
        if (matches.has(node)) continue;
        matches.add(node);
        const example = visual(node,spec);
        if (example) visuals.append(example);
      }
    }
    if (!visuals.childElementCount && onlyVisible) return;
    const item = element('li','guide-row');
    const words = element('div','guide-copy');
    words.append(element('h3','',heading),element('p','',text));
    if (visuals.childElementCount) item.append(visuals);
    item.append(words);
    list.append(item);
  }

  function fill(page,rows,source,{intro,onlyVisible = false} = {}) {
    page.replaceChildren();
    if (intro) page.append(element('p','guide-intro',intro));
    const list = element('ul','guide-list');
    rows.forEach(row => addRow(list,row,source,onlyVisible));
    page.append(list);
  }

  function build() {
    const key = currentRoom();
    const guide = rooms[key];
    const frame = app?.querySelector('#white-board-studio');
    const source = key === 'studio' && frame ? frame.contentDocument : document;
    shade.dataset.guideFor = key;
    title.textContent = 'How to Play · ' + guide.title;
    let tools = guide.tools || [];
    if (key === 'board') tools = [
      ...brushTools.filter(([heading]) => heading !== 'Eraser'),
      ['White Board','.white-board-choice','Tap White Board again to return to the painting pictures.'],
      ...tools
    ];
    if (key === 'clean' || key === 'paint') tools = [...pictureTools,...brushTools];
    if (key === 'studio' && !app) tools = tools.filter(([,spec]) => !spec.parent);
    if (key !== 'home' && key !== 'studio') tools = tools.concat([
      ['Difficulty','[data-level]','Choose Easy, Medium or Challenge where the game shows difficulty buttons.'],
      ['Progress','#game-results','Check what you’ve completed in this round.'],
      ['Retry art','#game-art-retry','Load the current game picture again when it fails to open.']
    ]);
    let play = guide.play, intro = guide.intro;
    if (key === 'neuro') {
      const mode = app.querySelector('#neuro-room').dataset.mode;
      if (mode === 'letters') {
        title.textContent += ' · Letter Practice';
        intro = 'Practice writing letters, numbers and signs with both hands.';
        play = [
          practiceHelp,
          ['Trace the numbered guides', [sample('[data-character]',5),art('.neuro-guide')],
            'Start at the numbered dots and follow the arrows. Your ink follows the center of each stroke as you trace it. Lift between strokes. In Blank Board, draw or write anywhere.'],
          neuroDemoHelp
        ];
      } else if (mode === 'free') {
        title.textContent += ' · Free Drawing';
        intro = 'Make a different drawing with each hand, then turn each drawing independently.';
        play = [
          ['Choose a tool and size', [sample('[data-free-tool]',3),options('.neuro-beams'),sample('.neuro-free-sizes :is(input,[data-pen])',4)], 'Use the left or right end of the top toolbar to choose Brush, Paint, Erase or a beam. Slide Brush to change thickness, or tap Pen. Draw with one finger on each side.'],
          ['Turn either drawing', ['.neuro-set','.neuro-turn button'], 'Tap Set Left or Set Right, then drag to turn the drawing. Tap Edit to draw again.'],
          practiceHelp,
          neuroDemoHelp
        ];
      }
    }
    fill(tabs[0].page,play,source,{intro});
    if(['ducks','puppies','elephants'].includes(key)){
      const demo=element('button','soft-button secondary guide-habitat-demo','Watch Demo');
      demo.type='button';
      demo.addEventListener('click',()=>{close();const control=app.querySelector('#show-me');control.focus({preventScroll:true});control.click();});
      const help=element('p','guide-intro','Watch a practice round. Tap the playfield or press Escape to get back to your game.');
      const list=tabs[0].page.querySelector('.guide-list');
      list.before(demo,help);
    }
    fill(tabs[1].page,tools,source,{onlyVisible:key !== 'studio'});
    if (app) {
      let gameButtons = shared;
      if (key === 'home') gameButtons = shared.slice(5);
      fill(tabs[2].page,gameButtons,document,{onlyVisible:true});
    }
    activate('play');
  }

  let opener = trigger;
  let held = [];
  function close() {
    if (shade.hidden) return;
    shade.hidden = true;
    for (const [node,inert] of held) node.inert = inert;
    held = [];
    opener.setAttribute('aria-expanded','false');
    opener.focus({preventScroll:true});
  }

  function open(event) {
    opener = event.currentTarget;
    root.dispatchEvent(new Event('sana-guide-open'));
    build();
    held = [...root.children].filter(node => node !== shade).map(node => [node,node.inert]);
    for (const [node] of held) node.inert = true;
    shade.hidden = false;
    opener.setAttribute('aria-expanded','true');
    panel.focus({preventScroll:true});
  }

  trigger.addEventListener('click',open);
  closeButton.addEventListener('click',close);
  shade.addEventListener('click',event => {
    if (event.target === shade) close();
  });
  document.addEventListener('keydown',event => {
    if (shade.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopImmediatePropagation();
      close();
    } else if (event.key === 'Tab') {
      const focusable = [closeButton,...panel.querySelectorAll('[aria-selected="true"],.guide-page:not([hidden])')];
      const index = focusable.indexOf(document.activeElement);
      const next = event.shiftKey ? (index <= 0 ? focusable.length-1 : index-1) : (index+1)%focusable.length;
      event.preventDefault();
      event.stopImmediatePropagation();
      focusable[next].focus({preventScroll:true});
    } else if (tablist.contains(document.activeElement) && ['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) {
      const index = tabs.findIndex(({tab}) => tab === document.activeElement);
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length-1 :
        (index+tabs.length+(event.key === 'ArrowLeft' ? -1 : 1))%tabs.length;
      event.preventDefault();
      event.stopImmediatePropagation();
      activate(tabs[next].key);
      tabs[next].tab.focus();
    }
  },true);

  if (app) {
    new MutationObserver(close).observe(app,{attributes:true,attributeFilter:['data-view','data-age','data-white-board','data-creative-studio','data-cookie-room']});
    app.addEventListener('load',event => {
      if (!shade.hidden && event.target.id === 'white-board-studio' && currentRoom() === 'studio') {
        const active = tabs.find(({tab}) => tab.getAttribute('aria-selected') === 'true').key;
        build();
        activate(active);
      }
    },true);
  }
})();
