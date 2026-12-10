(() => {
  'use strict';

  const presets = {pen:1,small:8,medium:19,large:40};
  const stops = Object.values(presets);
  const penWidth = 1.25;

  function interpolate(size, widths) {
    const upper = size <= presets.small ? 1 : size <= presets.medium ? 2 : 3;
    const lower = upper - 1;
    const fraction = (size - stops[lower]) / (stops[upper] - stops[lower]);
    return widths[lower] + fraction * (widths[upper] - widths[lower]);
  }

  function mount(group, onSelect) {
    const input = group.querySelector('input[type="range"]');
    const output = group.querySelector('output');
    const pen = group.querySelector('[data-pen]');
    const minimum = Number(input.min);

    function set(size) {
      input.value = size;
      const current = input.valueAsNumber;
      output.value = current;
      output.style.setProperty('--brush-sample', Math.min(7, 1 + (current - minimum) * .16) + 'px');
      pen.setAttribute('aria-pressed', String(current === minimum));
      return current;
    }

    set(input.valueAsNumber);
    input.addEventListener('input', () => onSelect(input.valueAsNumber, false));
    pen.addEventListener('click', () => onSelect(minimum, true));

    return {
      set,
      disable(disabled) { input.disabled = pen.disabled = disabled; }
    };
  }

  window.SaNaBrushSize = {mount,interpolate,presets,penWidth};
})();
