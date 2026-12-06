(() => {
  'use strict';

  const app = document.getElementById('app');
  const cover = document.getElementById('frame');
  const studio = document.getElementById('studio-tool-picker');
  if (window.frameElement || (!app && !cover && !studio)) return;

  const source = app || cover || document.body;
  const encoder = new TextEncoder();
  const printIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M6 9V3h12v6M6 18H3V9h18v9h-3"/><path d="M6 14h12v7H6zM17 11.5h1"/></svg>';
  const dialog = document.createElement('dialog');
  dialog.id = 'screen-export-dialog';
  dialog.setAttribute('aria-labelledby', 'screen-export-title');
  dialog.innerHTML = '<header><h2 id="screen-export-title">Print or save this screen</h2><form method="dialog"><button aria-label="Close print and save">Close</button></form></header>'
    + '<p class="screen-export-status" role="status"></p><img class="screen-export-preview" alt="Preview of the current screen" hidden>'
    + '<button type="button" data-export="print" disabled>Print</button>'
    + '<div class="screen-export-formats" role="group" aria-label="Download file format">'
    + ['JPEG', 'PNG', 'SVG', 'PDF'].map(format => '<button type="button" data-export="' + format.toLowerCase() + '" disabled>' + format + '</button>').join('')
    + '</div>';
  document.body.append(dialog);

  const status = dialog.querySelector('.screen-export-status');
  const preview = dialog.querySelector('.screen-export-preview');
  const actions = [...dialog.querySelectorAll('[data-export]')];
  let generation = 0;
  let snapshot = null;
  let previewUrl = '';
  let fileBase = '';

  function addTrigger(host, name, before = null) {
    if (!host) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'screen-export-trigger ' + name;
    button.setAttribute('aria-label', 'Print or save this screen');
    button.setAttribute('aria-haspopup', 'dialog');
    button.title = 'Print or save this screen';
    button.innerHTML = printIcon + '<span>Print / Save</span>';
    button.addEventListener('click', open);
    host.insertBefore(button, before);
  }
  if (app) {
    addTrigger(app.querySelector('.topbar'), 'screen-export-home', app.querySelector('.topbar #fullscreen'));
    addTrigger(app.querySelector('#game-mid-controls'), 'screen-export-game');
    addTrigger(app, 'screen-export-full');
  } else if (cover) {
    addTrigger(cover.querySelector('.release-tools'), 'screen-export-cover');
  } else {
    addTrigger(studio.closest('.studio-tool-row'), 'screen-export-studio');
  }

  function enableActions(enabled) {
    for (const button of actions) button.disabled = !enabled;
  }

  function clearPreview() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = '';
    preview.hidden = true;
    preview.removeAttribute('src');
  }

  function canvasBlob(canvas, type, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(Error('Could not create the file')), type, quality);
    });
  }

  function previewBlob(canvas) {
    const scale = Math.min(1, 760 / canvas.width, 400 / canvas.height);
    if (scale === 1) return canvasBlob(canvas, 'image/png');
    const thumbnail = document.createElement('canvas');
    thumbnail.width = Math.max(1, Math.round(canvas.width * scale));
    thumbnail.height = Math.max(1, Math.round(canvas.height * scale));
    thumbnail.getContext('2d').drawImage(canvas, 0, 0, thumbnail.width, thumbnail.height);
    return canvasBlob(thumbnail, 'image/png');
  }

  function screenFilename() {
    const title = app?.querySelector('#book-title:not([hidden])')?.textContent
      || (studio ? 'Creative Studio' : app ? 'Games' : 'Welcome');
    const slug = title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return 'sana-' + (slug || 'screen') + (app?.classList.contains('immersive') || document.fullscreenElement ? '-fullscreen' : '');
  }

  function cookiePatterns() {
    const visible = new Set();
    if (!app?.hasAttribute('data-cookie-room')) return visible;
    for (const node of app.querySelectorAll('#cookie-room [fill^="url(#cookie-art-"]')) {
      const fill = node.getAttribute('fill');
      visible.add(fill.slice(5, fill.indexOf(')')));
    }
    if (visible.size) visible.add('cookie-baked-texture');
    return visible;
  }

  function includeNode(node, patterns) {
    if (node.nodeType !== Node.ELEMENT_NODE) return true;
    if (node.matches('script, link, noscript')) return false;
    if (node.id === 'cookie-art-patterns') return patterns.size > 0;
    if (node.parentElement?.id === 'cookie-art-patterns') return patterns.has(node.id);
    if (node.namespaceURI === 'http://www.w3.org/2000/svg') return true;
    return node.ownerDocument.defaultView.getComputedStyle(node).display !== 'none';
  }

  function shareLargeBackgrounds(clone) {
    const byImage = new Map();
    for (const node of [clone, ...clone.querySelectorAll('[style]')]) {
      const image = node.style.backgroundImage;
      if (!image || image.length < 32768 || !image.includes('data:image/')) continue;
      if (!byImage.has(image)) byImage.set(image, []);
      byImage.get(image).push(node);
    }
    let index = 0;
    for (const [image, nodes] of byImage) {
      if (nodes.length < 2) continue;
      const property = '--sana-export-image-' + ++index;
      clone.style.setProperty(property, image);
      for (const node of nodes) {
        const priority = node.style.getPropertyPriority('background-image');
        node.style.setProperty('background-image', 'var(' + property + ')', priority);
      }
    }
  }

  async function capture() {
    const bounds = source.getBoundingClientRect();
    const width = Math.ceil(bounds.width);
    const height = Math.ceil(bounds.height);
    const cropped = {
      left: Math.max(0, -bounds.left),
      top: Math.max(0, -bounds.top),
      right: Math.min(width, window.innerWidth - bounds.left),
      bottom: Math.min(height, window.innerHeight - bounds.top)
    };
    const scale = Math.min(2, Math.sqrt(8000000 / (width * height)));
    const patterns = cookiePatterns();
    const canvas = await window.modernScreenshot.domToCanvas(source, {
      width, height, scale, font: false, timeout: 12000, backgroundColor: '#fff',
      filter: node => includeNode(node, patterns),
      onEmbedNode: shareLargeBackgrounds,
      features: { restoreScrollPosition: true },
      fetch: { requestInit: { cache: 'force-cache' } },
      style: { position: 'relative', inset: 'auto', margin: '0', transform: 'none', boxSizing: 'border-box' }
    });
    const x = Math.round(cropped.left * canvas.width / width);
    const y = Math.round(cropped.top * canvas.height / height);
    const right = Math.min(canvas.width, Math.round(cropped.right * canvas.width / width));
    const bottom = Math.min(canvas.height, Math.round(cropped.bottom * canvas.height / height));
    if (!x && !y && right === canvas.width && bottom === canvas.height) return canvas;
    const clipped = document.createElement('canvas');
    clipped.width = Math.max(1, right - x);
    clipped.height = Math.max(1, bottom - y);
    clipped.getContext('2d').drawImage(canvas, -x, -y);
    return clipped;
  }

  async function open() {
    const run = ++generation;
    fileBase = screenFilename();
    snapshot = null;
    clearPreview();
    enableActions(false);
    status.textContent = 'Preparing your screen…';
    (document.fullscreenElement || document.body).append(dialog);
    dialog.showModal();
    app?.setAttribute('data-screen-export-open', '');
    try {
      const canvas = await capture();
      const blob = await previewBlob(canvas);
      if (run !== generation || !dialog.open) return;
      snapshot = canvas;
      previewUrl = URL.createObjectURL(blob);
      preview.src = previewUrl;
      preview.hidden = false;
      status.textContent = 'Print this view or choose a file format.';
      enableActions(true);
    } catch (error) {
      console.warn('Screen capture:', error);
      if (run === generation && dialog.open) status.textContent = 'The screen could not be captured. Close this window and try again.';
    }
  }

  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    generation++;
    snapshot = null;
    clearPreview();
    app?.removeAttribute('data-screen-export-open');
  });
  document.addEventListener('keydown', event => {
    if (!dialog.open || event.key !== 'Escape') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    dialog.close();
  }, true);

  function save(blob, extension, basename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = basename + '.' + extension;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function saveSvg(canvas) {
    const {width, height} = canvas;
    const picture = canvas.toDataURL('image/png');
    return new Blob([
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '">'
      + '<title>SaNa screen</title><image width="' + width + '" height="' + height + '" href="' + picture + '"/></svg>'
    ], {type: 'image/svg+xml'});
  }

  // One A4 page with a JPEG image stream. Offsets are calculated in bytes for the PDF cross-reference.
  async function savePdf(canvas) {
    const image = new Uint8Array(await (await canvasBlob(canvas, 'image/jpeg', .94)).arrayBuffer());
    const {width, height} = canvas;
    const [pageWidth, pageHeight] = width >= height ? [841.89, 595.28] : [595.28, 841.89];
    const scale = Math.min((pageWidth - 56) / width, (pageHeight - 56) / height);
    const w = width * scale, h = height * scale;
    const command = 'q\n' + [w, 0, 0, h, (pageWidth - w) / 2, (pageHeight - h) / 2].map(n => n.toFixed(3)).join(' ')
      + ' cm\n/Screen Do\nQ\n';
    const objects = [
      ['<< /Type /Catalog /Pages 2 0 R >>'],
      ['<< /Type /Pages /Kids [3 0 R] /Count 1 >>'],
      ['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pageWidth + ' ' + pageHeight + '] /Resources << /XObject << /Screen 4 0 R >> >> /Contents 5 0 R >>'],
      ['<< /Type /XObject /Subtype /Image /Width ' + width + ' /Height ' + height + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + image.length + ' >>\nstream\n', image, '\nendstream'],
      ['<< /Length ' + encoder.encode(command).length + ' >>\nstream\n', command, 'endstream']
    ];
    const bytes = [];
    const offsets = [];
    let length = 0;
    function write(value) {
      const part = typeof value === 'string' ? encoder.encode(value) : value;
      bytes.push(part);
      length += part.length;
    }
    write('%PDF-1.4\n');
    for (const [index, object] of objects.entries()) {
      offsets.push(length);
      write((index + 1) + ' 0 obj\n');
      object.forEach(write);
      write('\nendobj\n');
    }
    const xref = length;
    write('xref\n0 ' + (objects.length + 1) + '\n0000000000 65535 f \n');
    for (const offset of offsets) write(String(offset).padStart(10, '0') + ' 00000 n \n');
    write('trailer\n<< /Size ' + (objects.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    return new Blob(bytes, {type: 'application/pdf'});
  }

  async function print(canvas) {
    const frame = document.createElement('iframe');
    frame.title = 'Printable SaNa screen';
    frame.className = 'screen-export-print-frame';
    frame.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none';
    frame.tabIndex = -1;
    const [orientation, width, height] = canvas.width >= canvas.height ? ['landscape', 277, 190] : ['portrait', 190, 277];
    frame.srcdoc = '<!doctype html><title>SaNa screen</title><style>@page{size:A4 ' + orientation + ';margin:10mm}'
      + 'body{margin:0}img{display:block;width:' + width + 'mm;height:' + height + 'mm;object-fit:contain}</style>'
      + '<img alt="SaNa screen" src="' + canvas.toDataURL('image/png') + '">';
    const ready = new Promise(resolve => frame.addEventListener('load', resolve, {once: true}));
    document.body.append(frame);
    try {
      await ready;
      await frame.contentDocument.images[0].decode();
      const view = frame.contentWindow;
      view.addEventListener('afterprint', () => frame.remove(), {once: true});
      view.focus();
      view.print();
      setTimeout(() => frame.remove(), 60000);
    } catch (error) {
      frame.remove();
      throw error;
    }
  }

  dialog.addEventListener('click', async event => {
    const button = event.target.closest('[data-export]');
    if (!button || !snapshot || button.disabled) return;
    const canvas = snapshot;
    const format = button.dataset.export;
    const run = generation;
    const basename = fileBase;
    enableActions(false);
    try {
      if (format === 'print') {
        await print(canvas);
      } else {
        const blob = format === 'svg' ? saveSvg(canvas)
          : format === 'pdf' ? await savePdf(canvas)
          : await canvasBlob(canvas, 'image/' + format, .94);
        if (generation === run) save(blob, format, basename);
      }
      if (generation === run) status.textContent = format === 'print' ? 'Print preview opened.' : format.toUpperCase() + ' download started.';
    } catch (error) {
      console.warn('Screen export:', error);
      if (generation === run) status.textContent = 'That export could not be opened. Try again.';
    } finally {
      if (generation === run) enableActions(true);
    }
  });
})();
