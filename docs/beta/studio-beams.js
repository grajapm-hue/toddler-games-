(() => {
  'use strict';

  function rainbowStroke(target, x1, y1, x2, y2, brushSize, rainbowHue, glow) {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.max(Math.ceil(dist / 3), 1);

    target.save();
    target.lineCap = 'round';
    target.lineJoin = 'round';
    target.lineWidth = brushSize * 1.45;
    target.globalAlpha = 0.24;
    const grad = target.createLinearGradient(x1, y1, x2, y2);
    grad.addColorStop(0, `hsl(${rainbowHue % 360}, 95%, 52%)`);
    grad.addColorStop(0.5, `hsl(${(rainbowHue + 90) % 360}, 95%, 52%)`);
    grad.addColorStop(1, `hsl(${(rainbowHue + 180) % 360}, 95%, 52%)`);
    target.strokeStyle = grad;
    if (glow) {
      target.shadowColor = `hsl(${rainbowHue % 360}, 95%, 55%)`;
      target.shadowBlur = 12;
    }
    target.beginPath();
    target.moveTo(x1, y1);
    target.lineTo(x2, y2);
    target.stroke();
    target.restore();

    for (let i = 0; i < steps; i++) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const sx1 = x1 + (x2 - x1) * t0;
      const sy1 = y1 + (y2 - y1) * t0;
      const sx2 = x1 + (x2 - x1) * t1;
      const sy2 = y1 + (y2 - y1) * t1;

      rainbowHue = (rainbowHue + 5) % 360;
      const segColor = `hsl(${rainbowHue}, 95%, 50%)`;
      target.save();
      target.beginPath();
      target.moveTo(sx1, sy1);
      target.lineTo(sx2, sy2);
      target.lineCap = 'round';
      target.lineJoin = 'round';
      target.lineWidth = brushSize;
      target.strokeStyle = segColor;
      if (glow) {
        target.shadowColor = segColor;
        target.shadowBlur = 12;
      }
      target.stroke();
      target.restore();
    }
    return rainbowHue;
  }

  function solidStroke(target, x1, y1, x2, y2, brushSize, color, glow) {
    target.save();
    target.beginPath();
    target.moveTo(x1, y1);
    target.lineTo(x2, y2);
    target.lineCap = 'round';
    target.lineJoin = 'round';
    target.lineWidth = brushSize;
    target.strokeStyle = color;

    if (glow) {
      target.shadowColor = color === '#111111' ? '#06b6d4' : color;
      target.shadowBlur = 14;
    }
    target.stroke();
    target.restore();
  }

  function bridge(target, start, end, hue, color, rainbow, width = 2) {
    target.save();
    target.beginPath();
    target.moveTo(start.x, start.y);
    target.lineTo(end.x, end.y);
    target.strokeStyle = rainbow
      ? `hsla(${hue % 360}, 95%, 52%, 0.4)`
      : (color === '#ffffff' ? 'rgba(255,255,255,0.4)' : `${color}55`);
    target.lineWidth = width;
    target.stroke();
    target.restore();
  }

  window.SaNaStudioBeams = { rainbowStroke, solidStroke, bridge };
})();
