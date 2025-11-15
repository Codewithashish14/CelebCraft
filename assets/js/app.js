console.log('app.js loaded');

document.addEventListener('DOMContentLoaded', () => {
  // DOM refs
  const stage = document.getElementById('stage');
  const stageWrap = document.querySelector('.stage-wrap');
  const thumbs = document.getElementById('thumbs');
  const paginator = document.getElementById('paginator');
  const panelTitle = document.getElementById('panelTitle');
  const txtContent = document.getElementById('txtContent');
  const fontFamily = document.getElementById('fontFamily');
  const fontSize = document.getElementById('fontSize');
  const sizeVal = document.getElementById('sizeVal');
  const fontColor = document.getElementById('fontColor');
  const addTextBtn = document.getElementById('addText');
  const removeTextBtn = document.getElementById('removeText');
  const prevBtn = document.getElementById('prev');
  const nextBtn = document.getElementById('next');
  const saveBtn = document.getElementById('saveBtn');
  const downloadBtn = document.getElementById('downloadBtn');
  const backBtn = document.getElementById('backBtn');

  if (!stage || !stageWrap) {
    console.error('stage or stageWrap missing');
    return;
  }

  // slides use CSS gradients so no external files required
  const slidesData = [
    {
      bg: 'linear-gradient(#f7df86, #b6e07a)', // warm yellow -> green
      texts: [
        { id: 'd1', text: 'We invite you and your familys\ngracious presence and blessing', x: 60, y: 70, size: 28, color: '#3b2c26', font: 'Cinzel, serif', }
      ]
    },
    {
      bg: 'linear-gradient(#ffd7d7, #ffdfe5)', // pink
      texts: [
        { id: 'd2', text: 'Wedding Details\nDate • Venue', x: 60, y: 120, size: 26, color: '#3b2c26', font: 'Cinzel, serif' }
      ]
    },
    {
      bg: 'linear-gradient(#dfe7ff, #e9d9ff)', // purple-blue
      texts: [
        { id: 'd3', text: 'Sujata Pradhan\nweds\nAtul Kashyap', x: 60, y: 140, size: 26, color: '#3b2c26', font: 'Cinzel, serif' }
      ]
    }
  ];

  let current = 0;
  let activeText = null;

  // helpers
  function escapeHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function rgbToHex(rgb) {
    if (!rgb) return '#000000';
    const m = (rgb + '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (!m) return rgb;
    return '#' + [1, 2, 3].map(i => parseInt(m[i]).toString(16).padStart(2, '0')).join('');
  }

  // create slides and UI
  function createSlides() {
    // clear containers
    stage.innerHTML = '';
    if (thumbs) thumbs.innerHTML = '';
    if (paginator) paginator.innerHTML = '';

    slidesData.forEach((s, idx) => {
      // slide element (uses background)
      const slide = document.createElement('div');
      slide.className = 'slide';
      slide.dataset.index = idx;
      slide.style.background = s.bg;
      slide.style.backgroundSize = 'cover';
      slide.style.backgroundPosition = 'center';
      stage.appendChild(slide);

      // thumbnail (small div)
      if (thumbs) {
        const th = document.createElement('div');
        th.className = 'thumb';
        th.style.background = s.bg;
        th.addEventListener('click', () => goTo(idx));
        thumbs.appendChild(th);
      }

      // paginator dot
      if (paginator) {
        const dot = document.createElement('div');
        dot.className = 'dot';
        dot.addEventListener('click', () => goTo(idx));
        paginator.appendChild(dot);
      }
    });

    render();
    setTimeout(positionArrows, 80);
  }

  function render() {
    document.querySelectorAll('.slide').forEach(sl => {
      const si = Number(sl.dataset.index);
      sl.classList.toggle('active', si === current);
      // remove existing text box DOM nodes and recreate from slidesData
      Array.from(sl.querySelectorAll('.text-box')).forEach(n => n.remove());
      (slidesData[si].texts || []).forEach(t => createTextNode(sl, si, t));
    });
    updatePaginator();
    updateThumbs();
    updatePanelTitle();
    setTimeout(positionArrows, 60);
  }

  function updateThumbs() {
    if (!thumbs) return;
    Array.from(thumbs.children).forEach((c, i) => c.classList.toggle('active', i === current));
  }
  function updatePaginator() {
    if (!paginator) return;
    Array.from(paginator.children).forEach((c, i) => c.classList.toggle('active', i === current));
  }
  function updatePanelTitle() {
    if (panelTitle) panelTitle.textContent = 'Blessing ' + (current + 1);
  }

  function goTo(idx) {
    current = idx;
    deselectAll();
    if (txtContent) txtContent.value = '';
    render();
  }

  // create a text box DOM element + interactions
  function createTextNode(slideEl, slideIndex, t) {
    const box = document.createElement('div');
    box.className = 'text-box';
    box.style.left = (t.x ?? 40) + 'px';
    box.style.top = (t.y ?? 40) + 'px';
    box.style.fontSize = (t.size ?? 24) + 'px';
    box.style.color = t.color ?? '#3b2c26';
    box.style.fontFamily = t.font ?? 'Cinzel, serif';
    box.dataset.id = t.id;
    box.innerHTML = `<div class="text-inner">${escapeHtml(t.text || 'New Text').replace(/\n/g, '\n')}</div><div class="handle">↘</div>`;

    slideEl.appendChild(box);

    // dragging (bounded to slideEl)
    let dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
    const onPointerDown = (e) => {
      if (e.target.classList.contains('handle')) return; // don't start drag if pressing handle
      e.preventDefault();
      dragging = true;
      try { box.setPointerCapture(e.pointerId); } catch (_) { }
      sx = e.clientX; sy = e.clientY;
      ox = parseFloat(box.style.left) || 0; oy = parseFloat(box.style.top) || 0;
    };
    const onPointerMove = (e) => {
      if (!dragging) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      let nx = ox + dx, ny = oy + dy;
      const rect = slideEl.getBoundingClientRect();
      const boxRect = box.getBoundingClientRect();
      nx = Math.max(0, Math.min(nx, rect.width - boxRect.width));
      ny = Math.max(0, Math.min(ny, rect.height - boxRect.height));
      box.style.left = nx + 'px';
      box.style.top = ny + 'px';
    };
    const onPointerUp = (e) => {
      if (!dragging) return;
      dragging = false;
      try { box.releasePointerCapture(e.pointerId); } catch (_) { }
      saveBoxPosition(slideIndex, box);
    };
    box.addEventListener('pointerdown', onPointerDown);
    box.addEventListener('pointermove', onPointerMove);
    box.addEventListener('pointerup', onPointerUp);
    box.addEventListener('pointercancel', onPointerUp);

    // resize via handle (adjust font-size)
    const handle = box.querySelector('.handle');
    if (handle) {
      let resizing = false, startFS = 0, startY = 0;
      const handleDown = (e) => {
        e.stopPropagation();
        resizing = true;
        startFS = parseFloat(window.getComputedStyle(box).fontSize);
        startY = e.clientY;
        try { handle.setPointerCapture(e.pointerId); } catch (_) { }
      };
      const handleMove = (e) => {
        if (!resizing) return;
        const dy = startY - e.clientY;
        const newFS = Math.max(8, startFS + dy * 0.15);
        box.style.fontSize = newFS + 'px';
      };
      const handleUp = (e) => {
        if (!resizing) return;
        resizing = false;
        try { handle.releasePointerCapture(e.pointerId); } catch (_) { }
        saveBoxPosition(slideIndex, box);
      };
      handle.addEventListener('pointerdown', handleDown);
      handle.addEventListener('pointermove', handleMove);
      handle.addEventListener('pointerup', handleUp);
      handle.addEventListener('pointercancel', handleUp);
    }

    // select on click
    box.addEventListener('click', (e) => {
      e.stopPropagation();
      selectBox(box, slideIndex, t.id);
    });

    // double-click to remove with confirmation
    box.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      if (confirm('Delete this text box?')) {
        slidesData[slideIndex].texts = (slidesData[slideIndex].texts || []).filter(x => x.id !== t.id);
        box.remove();
        deselectAll();
      }
    });

    return box;
  }

  function saveBoxPosition(slideIndex, box) {
    try {
      const id = box.dataset.id;
      const t = (slidesData[slideIndex].texts || []).find(x => x.id === id);
      if (!t) return;
      t.x = parseFloat(box.style.left) || 0;
      t.y = parseFloat(box.style.top) || 0;
      t.size = parseFloat(window.getComputedStyle(box).fontSize) || 24;
      t.text = box.querySelector('.text-inner') ? box.querySelector('.text-inner').innerText : t.text;
      t.color = window.getComputedStyle(box).color;
      t.font = window.getComputedStyle(box).fontFamily;
    } catch (ex) { console.error('saveBoxPosition error', ex); }
  }

  function selectBox(box, slideIndex, id) {
    document.querySelectorAll('.text-box').forEach(b => b.classList.remove('selected'));
    box.classList.add('selected');
    activeText = { el: box, slideIndex, id };
    const t = (slidesData[slideIndex].texts || []).find(x => x.id === id);
    if (!t) return;
    if (txtContent) txtContent.value = t.text;
    if (fontFamily) fontFamily.value = t.font || 'Cinzel, serif';
    if (fontSize) { fontSize.value = Math.round(t.size || 24); if (sizeVal) sizeVal.textContent = Math.round(t.size || 24); }
    if (fontColor) fontColor.value = rgbToHex(t.color || '#3b2c26');
  }

  function deselectAll() {
    document.querySelectorAll('.text-box').forEach(b => b.classList.remove('selected'));
    activeText = null;
  }

  // add text to active slide only
  function addTextToCurrent() {
    const id = 't' + Date.now() + Math.floor(Math.random() * 1000);
    const t = { id, text: 'New Text', x: 40, y: 40, size: 24, color: '#3b2c26', font: 'Cinzel, serif' };
    slidesData[current].texts = slidesData[current].texts || [];
    slidesData[current].texts.push(t);
    render();
    setTimeout(() => {
      const slideEl = document.querySelector('.slide.active');
      const box = slideEl ? slideEl.querySelector(`[data-id="${id}"]`) : null;
      if (box) selectBox(box, current, id);
    }, 40);
  }
  if (addTextBtn) addTextBtn.addEventListener('click', addTextToCurrent);

  // delete selected text
  function deleteSelectedText() {
    if (!activeText) {
      alert('Select a text box first to remove it.');
      return;
    }
    const idx = activeText.slideIndex;
    slidesData[idx].texts = (slidesData[idx].texts || []).filter(t => t.id !== activeText.id);
    render();
    deselectAll();
    if (txtContent) txtContent.value = '';
  }
  if (removeTextBtn) removeTextBtn.addEventListener('click', deleteSelectedText);

  // editor bindings
  if (txtContent) txtContent.addEventListener('input', (e) => {
    if (!activeText) return;
    const v = e.target.value;
    const t = (slidesData[activeText.slideIndex].texts || []).find(x => x.id === activeText.id);
    if (!t) return;
    t.text = v;
    if (activeText.el) activeText.el.querySelector('.text-inner').innerText = v;
  });

  if (fontFamily) fontFamily.addEventListener('change', (e) => {
    if (!activeText) return;
    const v = e.target.value;
    const t = (slidesData[activeText.slideIndex].texts || []).find(x => x.id === activeText.id);
    if (!t) return;
    t.font = v;
    if (activeText.el) activeText.el.style.fontFamily = v;
  });

  if (fontSize) fontSize.addEventListener('input', (e) => {
    const v = e.target.value;
    if (sizeVal) sizeVal.textContent = v;
    if (!activeText) return;
    const t = (slidesData[activeText.slideIndex].texts || []).find(x => x.id === activeText.id);
    if (!t) return;
    t.size = Number(v);
    if (activeText.el) activeText.el.style.fontSize = v + 'px';
  });

  if (fontColor) fontColor.addEventListener('input', (e) => {
    const v = e.target.value;
    if (!activeText) return;
    const t = (slidesData[activeText.slideIndex].texts || []).find(x => x.id === activeText.id);
    if (!t) return;
    t.color = v;
    if (activeText.el) activeText.el.style.color = v;
  });

  // navigation
  if (prevBtn) prevBtn.addEventListener('click', () => goTo((current - 1 + slidesData.length) % slidesData.length));
  if (nextBtn) nextBtn.addEventListener('click', () => goTo((current + 1) % slidesData.length));

  // save - logs JSON to console
  if (saveBtn) saveBtn.addEventListener('click', () => {
    try {
      console.log('Project JSON:', JSON.stringify(slidesData, null, 2));
      alert('Project saved to console (copy JSON from console).');
    } catch (e) {
      console.error('save error', e);
      alert('Save failed: ' + e.message);
    }
  });

  // download snapshot of active slide
  if (downloadBtn) downloadBtn.addEventListener('click', () => {
    try {
      const activeSlide = document.querySelector('.slide.active');
      const html = `<!doctype html><html><head><meta charset="utf-8"><title>Snapshot</title></head><body>${activeSlide ? activeSlide.innerHTML : ''}</body></html>`;
      const blob = new Blob([html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'snapshot.html';
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
      alert('Downloaded snapshot of active slide.');
    } catch (e) {
      console.error('download error', e);
      alert('Download failed: ' + e.message);
    }
  });

  if (backBtn) backBtn.addEventListener('click', () => { alert('Back pressed'); });

  // deselect on click outside editor/thumbs
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.text-box') && !e.target.closest('.editor-card') && !e.target.closest('.thumb')) {
      deselectAll();
    }
  });

  // prevent image drag (not used here, but safe)
  document.querySelectorAll('.thumb').forEach(el => el.addEventListener('dragstart', e => e.preventDefault()));

  // enable pointer events for swipe handling
  stage.style.touchAction = 'none';

  // stage swipe (ignores gestures that start inside text-box)
  (function addStageSwipe() {
    let swiping = false, sx = 0, sy = 0, startedInsideText = false, moved = false;
    stage.addEventListener('pointerdown', (e) => {
      startedInsideText = !!e.target.closest('.text-box');
      swiping = true; sx = e.clientX; sy = e.clientY; moved = false;
      try { stage.setPointerCapture(e.pointerId); } catch (_) { }
    });
    stage.addEventListener('pointermove', (e) => {
      if (!swiping) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) moved = true;
    });
    stage.addEventListener('pointerup', (e) => {
      if (!swiping) return;
      swiping = false;
      try { stage.releasePointerCapture(e.pointerId); } catch (_) { }
      if (startedInsideText) return; // ignore swipe if started inside text interaction
      if (!moved) return;
      const dx = e.clientX - sx;
      if (dx < -40) goTo((current + 1) % slidesData.length);
      else if (dx > 40) goTo((current - 1 + slidesData.length) % slidesData.length);
    });
    stage.addEventListener('pointercancel', () => { swiping = false; });
  })();

  // position arrows relative to stage-wrap so they stay aligned when page resizes/scrolls
  function positionArrows() {
    try {
      if (!prevBtn || !nextBtn) return;
      const stageRect = stage.getBoundingClientRect();
      const wrapRect = stageWrap.getBoundingClientRect();
      const leftForPrev = stageRect.left - wrapRect.left - prevBtn.offsetWidth - 12;
      prevBtn.style.left = leftForPrev + 'px';
      prevBtn.style.top = (stageRect.top - wrapRect.top + stageRect.height / 2 - prevBtn.offsetHeight / 2) + 'px';

      const leftForNext = stageRect.right - wrapRect.left + 12;
      nextBtn.style.left = leftForNext + 'px';
      nextBtn.style.top = (stageRect.top - wrapRect.top + stageRect.height / 2 - nextBtn.offsetHeight / 2) + 'px';
    } catch (e) {
      console.warn('positionArrows error', e);
    }
  }
  window.addEventListener('resize', () => setTimeout(positionArrows, 60));
  window.addEventListener('scroll', () => setTimeout(positionArrows, 40));

  // keyboard delete/backspace to remove selected text (but don't delete while typing in editor)
  document.addEventListener('keydown', (e) => {
    const activeEl = document.activeElement;
    const isTyping = activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.isContentEditable);
    if (!activeText) return;
    if (isTyping && !activeEl.classList.contains('text-inner')) return;
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      deleteSelectedTextShortcut();
    }
  });

  function deleteSelectedTextShortcut() {
    if (!activeText) {
      alert('Select a text box first to remove it.');
      return;
    }
    if (!confirm('Delete selected text box?')) return;
    slidesData[activeText.slideIndex].texts = (slidesData[activeText.slideIndex].texts || []).filter(t => t.id !== activeText.id);
    render();
    deselectAll();
    if (txtContent) txtContent.value = '';
  }

  if (removeTextBtn) removeTextBtn.addEventListener('click', deleteSelectedTextShortcut);

  // initial creation
  createSlides();
  setTimeout(positionArrows, 120);
});
