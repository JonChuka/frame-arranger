// Frame Arranger – main thread
figma.showUI(__html__, { width: 320, height: 500, themeColors: true });

const getSel = () => figma.currentPage.selection.filter(n => 'width' in n && n.type !== 'SLICE');

function sendInfo() {
  const s = getSel();
  const same = s.length > 0 && s.every(n => n.parent === s[0].parent);
  const p = same ? s[0].parent : null;
  const auto = !!(p && p.layoutMode && p.layoutMode !== 'NONE');
  figma.ui.postMessage({ type: 'sel', count: s.length, same, auto });
}
figma.on('selectionchange', sendInfo);

const collator = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });

function sortNodes(list, key, desc) {
  const cmp = {
    name: (a, b) => collator(a.name, b.name),
    width: (a, b) => a.width - b.width,
    height: (a, b) => a.height - b.height,
    area: (a, b) => a.width * a.height - b.width * b.height,
    // reading order: top to bottom, left to right (rows tolerate small offsets)
    position: (a, b) => {
      const tol = Math.min(a.height, b.height) / 2;
      return Math.abs(a.y - b.y) > tol ? a.y - b.y : a.x - b.x;
    },
    // current order as shown in the layers panel (top first)
    layer: (a, b) => a.parent.children.indexOf(b) - a.parent.children.indexOf(a)
  }[key] || (() => 0);
  const out = list.slice().sort(cmp);
  return desc ? out.reverse() : out;
}

function arrangeGrid(list, cols, gap) {
  const n = list.length;
  cols = Math.min(cols > 0 ? cols : Math.ceil(Math.sqrt(n)), n);
  const rows = Math.ceil(n / cols);
  const ox = Math.min(...list.map(x => x.x)), oy = Math.min(...list.map(x => x.y));
  const cw = Array(cols).fill(0), rh = Array(rows).fill(0);
  list.forEach((x, i) => {
    const c = i % cols, r = Math.floor(i / cols);
    cw[c] = Math.max(cw[c], x.width);
    rh[r] = Math.max(rh[r], x.height);
  });
  const cx = [], ry = [];
  let ax = ox; cw.forEach(w => { cx.push(ax); ax += w + gap; });
  let ay = oy; rh.forEach(h => { ry.push(ay); ay += h + gap; });
  list.forEach((x, i) => { x.x = cx[i % cols]; x.y = ry[Math.floor(i / cols)]; });
}

function reorderLayers(list) {
  // list[0] should end up at the TOP of the layers panel (= highest child index)
  const p = list[0].parent;
  const ch = p.children.slice();
  const slots = list.map(n => ch.indexOf(n)).sort((a, b) => a - b);
  const order = ch.slice();
  slots.slice().reverse().forEach((slot, k) => { order[slot] = list[k]; });
  for (let i = slots[0]; i <= slots[slots.length - 1]; i++) p.insertChild(i, order[i]);
}

figma.ui.onmessage = async m => {
  if (m.type === 'ready') {
    const o = await figma.clientStorage.getAsync('opts');
    figma.ui.postMessage({ type: 'opts', o });
    sendInfo();
  }
  if (m.type === 'save') figma.clientStorage.setAsync('opts', m.o);
  if (m.type === 'apply') {
    const o = m.o, s = getSel();
    if (s.length < 2) return figma.notify('Select at least two layers');
    if (!s.every(n => n.parent === s[0].parent)) return figma.notify('Select layers that share the same parent');
    const list = sortNodes(s, o.sort, o.desc);
    try {
      if (o.grid) {
        const p = s[0].parent;
        if (p.layoutMode && p.layoutMode !== 'NONE') figma.notify('Parent uses auto layout: skipped canvas grid');
        else arrangeGrid(list, o.cols, o.gap);
      }
      if (o.reorder) reorderLayers(list);
      figma.commitUndo();
      figma.viewport.scrollAndZoomIntoView(s);
      figma.notify(`Arranged ${s.length} layers`);
    } catch (e) {
      figma.notify('Could not arrange: ' + e.message, { error: true });
    }
  }
};
