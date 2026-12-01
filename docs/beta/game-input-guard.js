(() => {
  'use strict';

  // Each game and demo document handles its own browser defaults.
  for (const type of ['contextmenu', 'selectstart', 'dragstart']) {
    window.addEventListener(type, event => event.preventDefault(), true);
  }

  function blockSecondaryAction(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  const primaryPointers = new Set();
  window.addEventListener('pointerdown', event => {
    if (event.button > 0) {
      primaryPointers.delete(event.pointerId);
      blockSecondaryAction(event);
    } else {
      primaryPointers.add(event.pointerId);
    }
  }, true);
  window.addEventListener('pointerup', event => {
    // A multi-button mouse gesture can end on a different button from the one that began it.
    const startedWithPrimary = primaryPointers.delete(event.pointerId);
    if (event.button > 0 && !startedWithPrimary) blockSecondaryAction(event);
  }, true);
  window.addEventListener('pointercancel', event => primaryPointers.delete(event.pointerId), true);
  for (const type of ['mousedown', 'mouseup', 'click', 'dblclick']) {
    window.addEventListener(type, event => {
      if (event.button > 0) blockSecondaryAction(event);
    }, true);
  }
  window.addEventListener('auxclick', blockSecondaryAction, true);
})();
