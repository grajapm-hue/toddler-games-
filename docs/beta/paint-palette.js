(() => {
  'use strict';

  const colors = Object.freeze({
    Red: '#ff334b', Green: '#18d956', Blue: '#1685ff', Yellow: '#ffff00',
    Mint: '#00e6c1', Pink: '#ff2496', Gold: '#ffc000', Purple: '#a43fff',
    Coral: '#ff6956', Orange: '#ff8200', Turquoise: '#00d6d9',
    Brown: '#a45124', Grey: '#a6aeb8', Navy: '#143a8e', Ink: '#405f76',
    Black: '#111111', White: '#ffffff'
  });

  const primary = ['Red', 'Green', 'Blue', 'Yellow'];
  const picker = (extras = []) => [...primary, ...extras].map(name => [name, colors[name]]);
  const rainbow = ['Red', 'Gold', 'Green', 'Mint', 'Blue', 'Purple', 'Pink'];
  const step = 360 / rainbow.length;
  const stops = rainbow.map((name, index) => `${colors[name]} ${index * step}deg ${(index + 1) * step}deg`);
  window.SaNaPaint = Object.freeze({ colors, picker, rainbowSwatch: `conic-gradient(${stops.join(',')})` });
})();
