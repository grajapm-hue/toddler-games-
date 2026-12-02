(() => {
  'use strict';

  function raster(width, height) {
    const image = document.createElement('canvas');
    image.width = Math.max(1, Math.round(width));
    image.height = Math.max(1, Math.round(height));
    return image;
  }

  function projection(item) {
    const yaw = item.yaw * Math.PI / 180;
    const pitch = item.pitch * Math.PI / 180;
    const scale = item.scale * 1400 / (1400 - item.depth);
    const visibleCos = angle => {
      const cos = Math.cos(angle);
      return Math.sign(cos) * Math.max(.08, Math.abs(cos));
    };
    return new DOMMatrix([
      visibleCos(yaw) * scale, Math.sin(pitch) * Math.sin(yaw) * scale,
      0, visibleCos(pitch) * scale, item.x, item.y
    ]);
  }

  function trace(context, polygon) {
    context.beginPath();
    context.moveTo(polygon[0].x, polygon[0].y);
    for (const point of polygon.slice(1)) context.lineTo(point.x, point.y);
    context.closePath();
  }

  function polygonArea(points) {
    return Math.abs(points.reduce((sum, point, index) => {
      const next = points[(index + 1) % points.length];
      return sum + point.x * next.y - next.x * point.y;
    }, 0)) / 2;
  }

  function hasPixels(context) {
    const { width, height } = context.canvas;
    const data = context.getImageData(0, 0, width, height).data;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i]) return true;
    }
    return false;
  }

  function fitToStage(item, width, height, previousWidth, previousHeight) {
    const fit = Math.min(width / previousWidth, height / previousHeight);
    return {
      ...item,
      x: (width - previousWidth * fit) / 2 + item.x * fit,
      y: (height - previousHeight * fit) / 2 + item.y * fit,
      width: item.width * fit,
      height: item.height * fit
    };
  }

  class StudioObjects {
    constructor(canvas, outline) {
      this.canvas = canvas;
      this.outline = outline;
      this.context = canvas.getContext('2d');
      this.items = [];
      this.selected = null;
      this.nextId = 1;
    }

    get active() {
      return this.items.find(item => item.id === this.selected);
    }

    resize(width, height, dpr) {
      if (this.width && (this.width !== width || this.height !== height) && this.items.length) {
        this.items = this.items.map(item => fitToStage(item, width, height, this.width, this.height));
      }
      this.width = width;
      this.height = height;
      this.dpr = dpr;
      this.canvas.width = Math.round(width * dpr);
      this.canvas.height = Math.round(height * dpr);
      this.render();
    }

    restore(items, selected, width, height) {
      this.items = width === this.width && height === this.height
        ? items : items.map(item => fitToStage(item, this.width, this.height, width, height));
      this.select(this.items.some(item => item.id === selected) ? selected : this.items.at(-1)?.id);
    }

    add(image, x, y, width, height, kind) {
      const id = this.nextId++;
      const item = { id, image, x, y, width, height, kind, scale: 1, yaw: 0, pitch: 0, depth: 0 };
      this.items = [...this.items, item];
      this.select(id);
      return item;
    }

    addPhoto(image) {
      const pixels = Math.min(1, 1500 / Math.max(image.naturalWidth, image.naturalHeight));
      const source = raster(image.naturalWidth * pixels, image.naturalHeight * pixels);
      source.getContext('2d').drawImage(image, 0, 0, source.width, source.height);
      const fit = Math.min(this.width * .76 / source.width, this.height * .76 / source.height);
      const width = source.width * fit, height = source.height * fit;
      const offset = (this.items.length % 5) * 20;
      const x = Math.min(this.width - width / 2, this.width / 2 + offset);
      const y = Math.min(this.height - height / 2, this.height / 2 + offset);
      this.add(source, x, y, width, height, 'Photo');
      this.render();
      return { x: x - width / 2, y: y - height / 2, w: width, h: height };
    }

    select(id) {
      this.selected = id ?? null;
      this.renderOutline();
    }

    change(properties) {
      const active = this.active;
      if (!active || Object.keys(properties).every(key => properties[key] === active[key])) return;
      this.items = this.items.map(item => item === active ? { ...item, ...properties } : item);
      this.render();
    }

    removeActive() {
      this.items = this.items.filter(item => item.id !== this.selected);
      this.select(this.items.at(-1)?.id);
      this.render();
    }

    clear() {
      if (!this.items.length) return;
      this.items = [];
      this.select(null);
      this.render();
    }

    hit(point) {
      let withinBounds;
      for (const item of this.items.toReversed()) {
        const local = projection(item).inverse().transformPoint(point);
        const x = local.x / item.width + .5;
        const y = local.y / item.height + .5;
        if (x < 0 || y < 0 || x >= 1 || y >= 1) continue;
        withinBounds ??= item;
        const image = item.image;
        const pixel = image.getContext('2d').getImageData(
          Math.floor(x * image.width), Math.floor(y * image.height), 1, 1
        );
        if (pixel.data[3] > 4) return item;
      }
      return withinBounds;
    }

    renderOutline() {
      const active = this.active;
      this.outline.hidden = !active;
      if (!active) return;
      this.outline.style.width = active.width + 'px';
      this.outline.style.height = active.height + 'px';
      this.outline.style.transform = projection(active) + ' translate(-50%, -50%)';
    }

    render() {
      const { context: ctx, dpr } = this;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, this.width, this.height);
      for (const item of this.items) {
        ctx.save();
        const { a, b, c, d, e, f } = projection(item);
        ctx.transform(a, b, c, d, e, f);
        ctx.drawImage(item.image, -item.width / 2, -item.height / 2, item.width, item.height);
        ctx.restore();
      }
      this.renderOutline();
    }

    confirmCuts(polygons, ink, inkContext) {
      // Give a smaller outline first claim on shared pixels, including areas drawn
      // inside a larger outline. Add the pieces in the order the player outlined them.
      const selections = polygons.map((polygon, index) => ({ polygon, index, area: polygonArea(polygon) }));
      selections.sort((a, b) => a.area - b.area);
      const pieces = [];
      for (const { polygon, index } of selections) {
        const piece = this.cutRegion(polygon, ink, inkContext);
        if (!piece) continue;
        pieces.push({ ...piece, index });
        this.render();
      }
      pieces.sort((a, b) => a.index - b.index);
      for (const { image, x, y, width, height } of pieces) {
        this.add(image, x, y, width, height, 'Cutout');
      }
      this.render();
      return pieces.length;
    }

    cutRegion(polygon, ink, inkContext) {
      const left = Math.floor(Math.min(...polygon.map(point => point.x)));
      const top = Math.floor(Math.min(...polygon.map(point => point.y)));
      const right = Math.ceil(Math.max(...polygon.map(point => point.x)));
      const bottom = Math.ceil(Math.max(...polygon.map(point => point.y)));
      const width = right - left, height = bottom - top;
      if (width < 2 || height < 2) return false;

      // Sample the visible region with its exact outline at the current stage resolution.
      const dpr = Math.min(this.dpr, 1600 / Math.max(width, height));
      const image = raster(width * dpr, height * dpr);
      const context = image.getContext('2d', { willReadFrequently: true });
      context.scale(dpr, dpr);
      context.translate(-left, -top);
      trace(context, polygon);
      context.clip();
      context.drawImage(this.canvas, 0, 0, this.width, this.height);
      context.drawImage(ink, 0, 0, this.width, this.height);
      if (!hasPixels(context)) return false;

      inkContext.save();
      inkContext.globalCompositeOperation = 'destination-out';
      trace(inkContext, polygon);
      inkContext.fill();
      inkContext.restore();

      const remaining = [];
      for (const item of this.items) {
        const transform = projection(item);
        const corners = [
          { x: -item.width / 2, y: -item.height / 2 }, { x: item.width / 2, y: -item.height / 2 },
          { x: item.width / 2, y: item.height / 2 }, { x: -item.width / 2, y: item.height / 2 }
        ].map(point => transform.transformPoint(point));
        if (corners.every(point => point.x < left) || corners.every(point => point.x > right) ||
            corners.every(point => point.y < top) || corners.every(point => point.y > bottom)) {
          remaining.push(item);
          continue;
        }
        // Map the cut back into each object's own pixels. Preserve its placement and angles.
        const rest = raster(item.image.width, item.image.height);
        const restContext = rest.getContext('2d', { willReadFrequently: true });
        restContext.drawImage(item.image, 0, 0);
        const scaleX = rest.width / item.width, scaleY = rest.height / item.height;
        restContext.setTransform(scaleX, 0, 0, scaleY, rest.width / 2, rest.height / 2);
        const { a, b, c, d, e, f } = transform.inverse();
        restContext.transform(a, b, c, d, e, f);
        restContext.globalCompositeOperation = 'destination-out';
        trace(restContext, polygon);
        restContext.fill();
        if (hasPixels(restContext)) remaining.push({ ...item, image: rest });
      }
      this.items = remaining;
      return { image, x: left + width / 2, y: top + height / 2, width, height };
    }
  }

  window.SaNaStudioObjects = StudioObjects;
})();

