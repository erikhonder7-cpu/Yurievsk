(function () {
  'use strict';

  const DATA = window.YURIEVSK_MAP_DATA;
  const MAP_SIZE = DATA.meta.size; // 1024
  const PX_PER_KM = MAP_SIZE / DATA.meta.kmSpan; // ~85.333 px/km
  const STORAGE_KEY = 'yurievsk_oko_geo_custom_pins_v1';
  const GRID_LETTERS = ['А', 'Б', 'В', 'Г', 'Д', 'Е', 'Ж', 'З'];

  const state = {
    scale: 1,
    minScale: 0.55,
    maxScale: 4.5,
    tx: 0,
    ty: 0,
    mode: 'sat', // 'sat' | 'oko'
    layers: {
      markers: true,
      districts: true,
      el: false,
      underground: false,
      transport: true,
      grid: true,
    },
    activeCategories: new Set(Object.keys(DATA.categories)),
    activeTab: 'locations', // 'locations' | 'districts' | 'custom'
    searchQuery: '',
    selectedId: null,
    selectedType: null, // 'location' | 'district'
    tool: null, // null | 'ruler' | 'add-pin'
    rulerPoints: [],
    customPins: loadCustomPins(),
    pendingPinCoords: null,
    editingPinId: null,
  };

  // DOM ссылки
  const el = {
    stage: document.getElementById('map-stage'),
    viewport: document.getElementById('map-viewport'),
    world: document.getElementById('map-world'),
    svg: document.getElementById('map-svg'),
    markersLayer: document.getElementById('markers-layer'),
    sidebar: document.getElementById('sidebar'),
    sidebarToggle: document.getElementById('btn-sidebar-toggle'),
    searchInput: document.getElementById('search-input'),
    clearSearch: document.getElementById('btn-clear-search'),
    catFilters: document.getElementById('category-filters'),
    catalogList: document.getElementById('catalog-list'),
    catalogCount: document.getElementById('catalog-count'),
    customIo: document.getElementById('custom-io'),
    dossier: document.getElementById('dossier'),
    dossierBadge: document.getElementById('dossier-badge'),
    dossierTitle: document.getElementById('dossier-title'),
    dossierBody: document.getElementById('dossier-body'),
    closeDossier: document.getElementById('btn-close-dossier'),
    modeSat: document.getElementById('mode-sat'),
    modeOko: document.getElementById('mode-oko'),
    btnRuler: document.getElementById('btn-ruler'),
    btnAddPin: document.getElementById('btn-add-pin'),
    btnHelp: document.getElementById('btn-help'),
    toolBanner: document.getElementById('tool-banner'),
    toolBannerText: document.getElementById('tool-banner-text'),
    btnToolClear: document.getElementById('btn-tool-clear'),
    btnToolDone: document.getElementById('btn-tool-done'),
    scaleLine: document.getElementById('scale-line'),
    scaleLabel: document.getElementById('scale-label'),
    teleGrid: document.getElementById('tele-grid'),
    teleCoords: document.getElementById('tele-coords'),
    teleEl: document.getElementById('tele-el'),
    teleMara: document.getElementById('tele-mara'),
    teleDistrict: document.getElementById('tele-district'),
    pinDialog: document.getElementById('pin-dialog'),
    pinDialogTitle: document.getElementById('pin-dialog-title'),
    pinForm: document.getElementById('pin-form'),
    pinCoordsLabel: document.getElementById('pin-coords-label'),
    pinName: document.getElementById('pin-name'),
    pinCat: document.getElementById('pin-cat'),
    pinEl: document.getElementById('pin-el'),
    pinControl: document.getElementById('pin-control'),
    pinNotes: document.getElementById('pin-notes'),
    helpDialog: document.getElementById('help-dialog'),
    announcer: document.getElementById('live-announcer'),
  };

  function announce(msg) {
    el.announcer.textContent = '';
    requestAnimationFrame(() => {
      el.announcer.textContent = msg;
    });
  }

  function loadCustomPins() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCustomPins() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.customPins));
    } catch {
      // Игнорируем ограничения приватного режима
    }
  }

  function allLocations() {
    return [...DATA.locations, ...state.customPins];
  }

  // === МАТЕМАТИКА КАРТЫ И ШКАЛЫ ХЛ ===
  function fitToViewport() {
    const rect = el.viewport.getBoundingClientRect();
    const s = Math.min(rect.width / MAP_SIZE, rect.height / MAP_SIZE) * 0.96;
    state.scale = clamp(s, state.minScale, 2.2);
    state.tx = (rect.width - MAP_SIZE * state.scale) / 2;
    state.ty = (rect.height - MAP_SIZE * state.scale) / 2;
    applyTransform();
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function screenToMap(clientX, clientY) {
    const rect = el.viewport.getBoundingClientRect();
    const x = (clientX - rect.left - state.tx) / state.scale;
    const y = (clientY - rect.top - state.ty) / state.scale;
    return [x, y];
  }

  function centerOn(mx, my, targetScale) {
    const rect = el.viewport.getBoundingClientRect();
    const dossierOffset = (!el.dossier.hidden && rect.width > 980) ? 180 : 0;
    const nextScale = targetScale ? clamp(targetScale, state.minScale, state.maxScale) : state.scale;
    state.scale = nextScale;
    state.tx = (rect.width - dossierOffset) / 2 - mx * state.scale;
    state.ty = rect.height / 2 - my * state.scale;
    applyTransform();
  }

  function zoomAround(factor, clientX, clientY) {
    const rect = el.viewport.getBoundingClientRect();
    const cx = clientX ?? (rect.left + rect.width / 2);
    const cy = clientY ?? (rect.top + rect.height / 2);
    const [mx, my] = screenToMap(cx, cy);
    const nextScale = clamp(state.scale * factor, state.minScale, state.maxScale);
    state.scale = nextScale;
    state.tx = (cx - rect.left) - mx * state.scale;
    state.ty = (cy - rect.top) - my * state.scale;
    applyTransform();
  }

  function applyTransform() {
    el.world.style.transform = `translate3d(${state.tx}px, ${state.ty}px, 0) scale(${state.scale})`;
    // Стабильный размер иконок при масштабировании (ограничиваем слишком сильное раздувание)
    const inv = clamp(1 / Math.pow(state.scale, 0.78), 0.34, 1.35);
    el.markersLayer.style.setProperty('--inv-scale', inv.toFixed(3));
    updateScaleBar();
    updateLabelVisibility();
  }

  function updateScaleBar() {
    // Выбираем красивую длину масштабного отрезка (0.25, 0.5, 1, 2 км)
    const candidates = [0.25, 0.5, 1, 2, 3];
    let bestKm = 1;
    for (const km of candidates) {
      const px = km * PX_PER_KM * state.scale;
      if (px >= 58 && px <= 155) {
        bestKm = km;
        break;
      }
      if (px < 58) bestKm = km;
    }
    const widthPx = Math.round(bestKm * PX_PER_KM * state.scale);
    el.scaleLine.style.width = `${clamp(widthPx, 42, 170)}px`;
    el.scaleLabel.textContent = bestKm < 1 ? `${bestKm * 1000} м` : `${bestKm} км`;
  }

  function updateLabelVisibility() {
    el.svg.classList.toggle('hide-bridge-labels', state.scale < 1.15);
    const pins = el.markersLayer.querySelectorAll('.map-pin');
    for (const pin of pins) {
      const prio = Number(pin.dataset.priority || 2);
      const show = prio === 1 || (prio === 2 && state.scale >= 1.22) || (prio >= 3 && state.scale >= 1.7);
      pin.classList.toggle('label-hidden', !show);
    }
  }

  function calcElAt(x, y) {
    let val = 1.35; // Базовый фон «Юрьевского истончения»
    for (const src of DATA.elSources) {
      const dx = x - src.x;
      const dy = y - src.y;
      const dist = Math.hypot(dx, dy);
      if (dist < src.radius * 2.2) {
        const influence = Math.exp(-(dist * dist) / (2 * (src.radius * 0.58) ** 2));
        if (src.damper) {
          val += src.peak * influence;
        } else {
          val = Math.max(val, 1.35 + (src.peak - 1.35) * influence);
        }
      }
    }
    return clamp(val, 0.3, 10.2);
  }

  function elClassFor(val) {
    if (val >= 8.5) return 'el-red';
    if (val >= 5.5) return 'el-orange';
    if (val >= 3.0) return 'el-yellow';
    return 'el-green';
  }

  function pointInPolygon(x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i];
      const [xj, yj] = poly[j];
      const intersect = ((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function findDistrictAt(x, y) {
    for (const d of DATA.districts) {
      if (pointInPolygon(x, y, d.polygon)) return d;
    }
    return null;
  }

  function gridCodeAt(x, y) {
    const col = clamp(Math.floor((x / MAP_SIZE) * 8), 0, 7);
    const row = clamp(Math.floor((y / MAP_SIZE) * 8), 0, 7);
    return `${GRID_LETTERS[col]}-${row + 1}`;
  }

  function distKm(p1, p2) {
    return Math.hypot(p1[0] - p2[0], p1[1] - p2[1]) / PX_PER_KM;
  }

  // === ОТРИСОВКА SVG-СЛОЁВ ===
  const SVG_NS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs = {}, text = null) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, String(v));
    }
    if (text !== null) node.textContent = text;
    return node;
  }

  function renderSvgLayers() {
    const svg = el.svg;
    svg.innerHTML = '';

    const defs = svgEl('defs');
    // Радиальные градиенты для слоя фона ЕЛ
    DATA.elSources.forEach((src, i) => {
      const rg = svgEl('radialGradient', { id: `el-grad-${i}` });
      rg.appendChild(svgEl('stop', { offset: '0%', 'stop-color': src.color, 'stop-opacity': src.damper ? '0.45' : '0.62' }));
      rg.appendChild(svgEl('stop', { offset: '55%', 'stop-color': src.color, 'stop-opacity': src.damper ? '0.18' : '0.25' }));
      rg.appendChild(svgEl('stop', { offset: '100%', 'stop-color': src.color, 'stop-opacity': '0' }));
      defs.appendChild(rg);
    });
    svg.appendChild(defs);

    // 1. Слой фона ЕЛ (Шкала ХЛ)
    if (state.layers.el || state.mode === 'oko') {
      const gEl = svgEl('g', { class: 'layer-el' });
      DATA.elSources.forEach((src, i) => {
        gEl.appendChild(svgEl('circle', {
          cx: src.x, cy: src.y, r: src.radius * 1.45,
          fill: `url(#el-grad-${i})`,
        }));
        gEl.appendChild(svgEl('circle', {
          cx: src.x, cy: src.y, r: src.radius * 0.65,
          fill: 'none', stroke: src.color, 'stroke-width': 1.2,
          'stroke-dasharray': src.damper ? '6 4' : '3 3',
          'stroke-opacity': 0.72,
        }));
      });
      svg.appendChild(gEl);
    }

    // 2. Слой районов
    if (state.layers.districts) {
      const gDist = svgEl('g', { class: 'layer-districts' });
      for (const d of DATA.districts) {
        const isSel = state.selectedType === 'district' && state.selectedId === d.id;
        const pts = d.polygon.map((p) => p.join(',')).join(' ');
        const poly = svgEl('polygon', {
          points: pts,
          fill: d.color,
          'fill-opacity': isSel ? 0.28 : 0.1,
          stroke: isSel ? '#e2a43b' : d.color,
          'stroke-width': isSel ? 2.6 : 1.4,
          'stroke-opacity': isSel ? 0.98 : 0.62,
          'stroke-dasharray': d.id === 'd-mara' ? 'none' : '7 4',
          class: 'district-hit',
        });
        poly.addEventListener('click', (e) => {
          if (state.tool) return;
          e.stopPropagation();
          selectDistrict(d.id, false);
        });
        gDist.appendChild(poly);

        gDist.appendChild(svgEl('text', {
          x: d.labelPos[0], y: d.labelPos[1],
          class: 'map-label-district',
        }, d.shortName));
      }
      svg.appendChild(gDist);
    }

    // 3. Подпись реки Оки
    const gRiver = svgEl('g', { class: 'layer-river' });
    gRiver.appendChild(svgEl('text', { x: 458, y: 145, class: 'map-label-river', transform: 'rotate(24 458 145)' }, 'р. ОКА'));
    gRiver.appendChild(svgEl('text', { x: 678, y: 805, class: 'map-label-river', transform: 'rotate(66 678 805)' }, 'р. ОКА'));
    svg.appendChild(gRiver);

    // 4. Транспорт и мосты
    if (state.layers.transport) {
      const gTr = svgEl('g', { class: 'layer-transport' });
      // Железная дорога
      const railPts = DATA.routes.railway.points.map((p) => p.join(',')).join(' ');
      gTr.appendChild(svgEl('polyline', {
        points: railPts, fill: 'none', stroke: '#101418', 'stroke-width': 4, 'stroke-opacity': 0.75,
      }));
      gTr.appendChild(svgEl('polyline', {
        points: railPts, fill: 'none', stroke: DATA.routes.railway.color, 'stroke-width': 1.8, 'stroke-dasharray': '7 5', 'stroke-opacity': 0.85,
      }));

      // Ведомственная дорога на Базу «Мара»
      const maraPts = DATA.routes.maraRoad.points.map((p) => p.join(',')).join(' ');
      gTr.appendChild(svgEl('polyline', {
        points: maraPts, fill: 'none', stroke: '#0c161d', 'stroke-width': 4.4, 'stroke-opacity': 0.78,
      }));
      gTr.appendChild(svgEl('polyline', {
        points: maraPts, fill: 'none', stroke: DATA.routes.maraRoad.color, 'stroke-width': 2.1, 'stroke-opacity': 0.88,
      }));

      // Трамвай №4 (маршрут Лекса)
      const tramPts = DATA.routes.tram.points.map((p) => p.join(',')).join(' ');
      gTr.appendChild(svgEl('polyline', {
        points: tramPts, fill: 'none', stroke: '#16120a', 'stroke-width': 4.2, 'stroke-opacity': 0.78,
      }));
      gTr.appendChild(svgEl('polyline', {
        points: tramPts, fill: 'none', stroke: DATA.routes.tram.color, 'stroke-width': 2, 'stroke-dasharray': '5 3', 'stroke-opacity': 0.92,
      }));

      // 5 мостов через Оку
      for (const br of DATA.bridges) {
        gTr.appendChild(svgEl('line', {
          x1: br.p1[0], y1: br.p1[1], x2: br.p2[0], y2: br.p2[1],
          stroke: '#0d1115', 'stroke-width': 6.5, 'stroke-linecap': 'round',
        }));
        gTr.appendChild(svgEl('line', {
          x1: br.p1[0], y1: br.p1[1], x2: br.p2[0], y2: br.p2[1],
          stroke: '#f0f4f8', 'stroke-width': 2.8, 'stroke-linecap': 'round',
        }));
        const mx = (br.p1[0] + br.p2[0]) / 2;
        const my = (br.p1[1] + br.p2[1]) / 2 - 7;
        gTr.appendChild(svgEl('text', { x: mx, y: my, class: 'map-label-bridge' }, br.name.replace(/\s*\([^)]*\)/, '')));
      }
      svg.appendChild(gTr);
    }

    // 5. Подземный слой (Нижний Город)
    if (state.layers.underground) {
      const gUg = svgEl('g', { class: 'layer-underground' });
      for (const path of DATA.undergroundPaths) {
        const pts = path.points.map((p) => p.join(',')).join(' ');
        gUg.appendChild(svgEl('polyline', {
          points: pts, fill: 'none', stroke: '#120d1f', 'stroke-width': 5.5, 'stroke-opacity': 0.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
        }));
        gUg.appendChild(svgEl('polyline', {
          points: pts, fill: 'none', stroke: path.color, 'stroke-width': 2.5,
          'stroke-dasharray': path.dashed ? '6 4' : 'none',
          'stroke-linecap': 'round', 'stroke-linejoin': 'round',
        }));
      }
      svg.appendChild(gUg);
    }

    // 6. Координатная сетка А–З / 1–8
    if (state.layers.grid) {
      const gGrid = svgEl('g', { class: 'layer-grid' });
      const step = MAP_SIZE / 8;
      for (let i = 1; i < 8; i++) {
        const pos = i * step;
        gGrid.appendChild(svgEl('line', { x1: pos, y1: 0, x2: pos, y2: MAP_SIZE, stroke: 'rgba(230,234,238,0.16)', 'stroke-width': 1 }));
        gGrid.appendChild(svgEl('line', { x1: 0, y1: pos, x2: MAP_SIZE, y2: pos, stroke: 'rgba(230,234,238,0.16)', 'stroke-width': 1 }));
      }
      for (let i = 0; i < 8; i++) {
        const mid = i * step + step / 2;
        gGrid.appendChild(svgEl('text', { x: mid, y: 16, class: 'map-label-grid', 'text-anchor': 'middle' }, GRID_LETTERS[i]));
        gGrid.appendChild(svgEl('text', { x: 10, y: mid + 4, class: 'map-label-grid' }, String(i + 1)));
      }
      svg.appendChild(gGrid);
    }

    // 7. Линейка расстояний
    if (state.rulerPoints.length > 0) {
      const gRuler = svgEl('g', { class: 'layer-ruler' });
      if (state.rulerPoints.length > 1) {
        const pts = state.rulerPoints.map((p) => p.join(',')).join(' ');
        gRuler.appendChild(svgEl('polyline', { points: pts, fill: 'none', stroke: '#101418', 'stroke-width': 4.8 }));
        gRuler.appendChild(svgEl('polyline', { points: pts, fill: 'none', stroke: '#e2a43b', 'stroke-width': 2.4, 'stroke-dasharray': '7 4' }));
      }
      state.rulerPoints.forEach((p, idx) => {
        gRuler.appendChild(svgEl('circle', { cx: p[0], cy: p[1], r: 5, fill: '#e2a43b', stroke: '#121518', 'stroke-width': 2 }));
        if (idx > 0) {
          const prev = state.rulerPoints[idx - 1];
          const segKm = distKm(prev, p);
          const mx = (prev[0] + p[0]) / 2;
          const my = (prev[1] + p[1]) / 2 - 8;
          gRuler.appendChild(svgEl('text', { x: mx, y: my, class: 'map-label-bridge' }, `${segKm.toFixed(2)} км`));
        }
      });
      svg.appendChild(gRuler);
    }
  }

  // === ОТРИСОВКА МАРКЕРОВ ===
  function markerSvg(shape, color, isCustom) {
    const inner = {
      diamond: `<polygon class="pin-ring" points="12,2 22,12 12,22 2,12" fill="${color}" stroke="#0d1115" stroke-width="2.2"/>`,
      hex: `<polygon class="pin-ring" points="12,2 21,7 21,17 12,22 3,17 3,7" fill="${color}" stroke="#0d1115" stroke-width="2.2"/>`,
      triangle: `<polygon class="pin-ring" points="12,2 22,20 2,20" fill="${color}" stroke="#0d1115" stroke-width="2.2"/>`,
      circle: `<circle class="pin-ring" cx="12" cy="12" r="9" fill="${color}" stroke="#0d1115" stroke-width="2.2"/>`,
      square: `<rect class="pin-ring" x="3.5" y="3.5" width="17" height="17" rx="2" fill="${color}" stroke="#0d1115" stroke-width="2.2"/>`,
    }[shape] || `<circle class="pin-ring" cx="12" cy="12" r="9" fill="${color}" stroke="#0d1115" stroke-width="2.2"/>`;

    const dot = isCustom
      ? `<circle cx="12" cy="12" r="3.4" fill="#131619" stroke="#e2a43b" stroke-width="1.5"/>`
      : `<circle cx="12" cy="12" r="2.6" fill="#131619"/>`;

    return `<svg class="pin-icon" aria-hidden="true" viewBox="0 0 24 24">${inner}${dot}</svg>`;
  }

  function isLocationVisible(loc) {
    if (!state.layers.markers) return false;
    if (loc.category === 'underground' && !state.layers.underground && !loc.custom) {
      return false;
    }
    if (!state.activeCategories.has(loc.category)) return false;
    if (state.searchQuery) {
      const q = state.searchQuery.toLowerCase();
      const hay = `${loc.name} ${loc.short || ''} ${loc.summary || ''} ${loc.details || ''} ${(loc.tags || []).join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }

  function renderMarkers() {
    el.markersLayer.innerHTML = '';
    const locs = allLocations();
    for (const loc of locs) {
      if (!isLocationVisible(loc)) continue;
      const cat = DATA.categories[loc.category] || DATA.categories.city;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'map-pin';
      if (state.selectedType === 'location' && state.selectedId === loc.id) {
        btn.classList.add('is-selected');
      }
      btn.style.left = `${loc.x}px`;
      btn.style.top = `${loc.y}px`;
      btn.dataset.id = loc.id;
      btn.dataset.priority = String(loc.custom ? 1 : (loc.priority || 2));
      btn.setAttribute('aria-label', `${loc.name} (${cat.label})`);
      btn.innerHTML = `${markerSvg(cat.shape, cat.color, !!loc.custom)}<span class="pin-label">${escapeHtml(loc.short || loc.name)}</span>`;

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (state.tool === 'ruler') {
          state.rulerPoints.push([loc.x, loc.y]);
          updateToolBanner();
          renderSvgLayers();
          return;
        }
        if (state.tool === 'add-pin') {
          openPinDialog([loc.x, loc.y], null);
          return;
        }
        selectLocation(loc.id, false);
      });
      el.markersLayer.appendChild(btn);
    }
    updateLabelVisibility();
  }

  // === КАТАЛОГ И ФИЛЬТРЫ ===
  function renderCategoryFilters() {
    el.catFilters.innerHTML = '';
    for (const cat of Object.values(DATA.categories)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cat-chip';
      btn.style.setProperty('--chip-color', cat.color);
      btn.setAttribute('aria-pressed', String(state.activeCategories.has(cat.id)));
      btn.innerHTML = `<span class="cat-dot" aria-hidden="true"></span><span>${escapeHtml(cat.label)}</span>`;
      btn.addEventListener('click', () => {
        if (state.activeCategories.has(cat.id)) {
          state.activeCategories.delete(cat.id);
        } else {
          state.activeCategories.add(cat.id);
          if (cat.id === 'underground' && !state.layers.underground) {
            state.layers.underground = true;
            document.getElementById('layer-underground').checked = true;
          }
        }
        renderCategoryFilters();
        renderAll();
      });
      el.catFilters.appendChild(btn);
    }
  }

  function renderCatalog() {
    el.catalogList.innerHTML = '';
    el.customIo.hidden = state.activeTab !== 'custom';
    const q = state.searchQuery.toLowerCase();

    if (state.activeTab === 'districts') {
      const items = DATA.districts.filter((d) => !q || `${d.name} ${d.control} ${d.economy} ${d.hazards}`.toLowerCase().includes(q));
      el.catalogCount.textContent = String(items.length);
      if (!items.length) {
        el.catalogList.innerHTML = '<li class="empty-note">Районы по запросу не найдены.</li>';
        return;
      }
      for (const d of items) {
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'catalog-item-btn' + (state.selectedType === 'district' && state.selectedId === d.id ? ' is-selected' : '');
        btn.innerHTML = `
          <span class="item-swatch" style="background:${d.color}" aria-hidden="true"></span>
          <span class="item-main">
            <span class="item-title">${escapeHtml(d.name)}</span>
            <span class="item-meta">${escapeHtml(d.avgEl)} · ${escapeHtml(d.control)}</span>
          </span>`;
        btn.addEventListener('click', () => {
          if (!state.layers.districts) {
            state.layers.districts = true;
            document.getElementById('layer-districts').checked = true;
          }
          selectDistrict(d.id, true);
          closeMobileSidebar();
        });
        li.appendChild(btn);
        el.catalogList.appendChild(li);
      }
      return;
    }

    const pool = state.activeTab === 'custom' ? state.customPins : DATA.locations;
    const items = pool.filter((loc) => {
      if (state.activeTab === 'locations' && !state.activeCategories.has(loc.category)) return false;
      if (q) {
        const hay = `${loc.name} ${loc.short || ''} ${loc.summary || ''} ${loc.details || ''} ${(loc.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    el.catalogCount.textContent = String(items.length);
    if (!items.length) {
      el.catalogList.innerHTML = state.activeTab === 'custom'
        ? '<li class="empty-note">Своих меток пока нет. Нажмите «Метка» сверху, затем кликните в любую точку карты.</li>'
        : '<li class="empty-note">Локации не найдены.</li>';
      return;
    }

    for (const loc of items) {
      const cat = DATA.categories[loc.category] || DATA.categories.city;
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'catalog-item-btn' + (state.selectedType === 'location' && state.selectedId === loc.id ? ' is-selected' : '');
      btn.innerHTML = `
        <span class="item-swatch" style="background:${cat.color}" aria-hidden="true"></span>
        <span class="item-main">
          <span class="item-title">${escapeHtml(loc.name)}</span>
          <span class="item-meta">${escapeHtml(loc.el || '')} · Кв. ${gridCodeAt(loc.x, loc.y)}</span>
        </span>`;
      btn.addEventListener('click', () => {
        if (loc.category === 'underground' && !state.layers.underground) {
          state.layers.underground = true;
          document.getElementById('layer-underground').checked = true;
        }
        if (!state.layers.markers) {
          state.layers.markers = true;
          document.getElementById('layer-markers').checked = true;
        }
        selectLocation(loc.id, true);
        closeMobileSidebar();
      });
      li.appendChild(btn);
      el.catalogList.appendChild(li);
    }
  }

  // === ДОСЬЕ ОБЪЕКТА / РАЙОНА ===
  function selectLocation(id, shouldCenter) {
    const loc = allLocations().find((x) => x.id === id);
    if (!loc) return;
    state.selectedId = id;
    state.selectedType = 'location';
    const cat = DATA.categories[loc.category] || DATA.categories.city;
    const dist = DATA.districts.find((d) => d.id === loc.district) || findDistrictAt(loc.x, loc.y);
    const kmToMara = distKm([loc.x, loc.y], DATA.meta.hqCoord);

    el.dossierBadge.textContent = loc.custom ? `Авторская метка · ${cat.label}` : cat.label;
    el.dossierBadge.style.borderColor = cat.color;
    el.dossierBadge.style.color = cat.color;
    el.dossierTitle.textContent = loc.name;

    const tagsHtml = (loc.tags && loc.tags.length)
      ? `<div class="tag-row">${loc.tags.map((t) => `<span class="tag-pill">${escapeHtml(t)}</span>`).join('')}</div>`
      : '';

    const customActions = loc.custom
      ? `<div class="dossier-actions">
           <button type="button" id="btn-edit-pin" class="btn-secondary">Редактировать</button>
           <button type="button" id="btn-delete-pin" class="btn-danger">Удалить</button>
         </div>`
      : '';

    el.dossierBody.innerHTML = `
      ${loc.summary ? `<p class="dossier-summary">${escapeHtml(loc.summary)}</p>` : ''}
      <div class="dossier-stats">
        <div class="stat-box">
          <span class="stat-label">Уровень фона (Шкала ХЛ)</span>
          <span class="stat-val mono">${escapeHtml(loc.el || `${calcElAt(loc.x, loc.y).toFixed(1)} ЕЛ`)}</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">Квадрат · до «Мары»</span>
          <span class="stat-val mono">${gridCodeAt(loc.x, loc.y)} · ${kmToMara.toFixed(1)} км</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">Контроль / сторона</span>
          <span class="stat-val">${escapeHtml(loc.control || 'Не указано')}</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">Район</span>
          <span class="stat-val">${escapeHtml(dist ? dist.name : 'Пригород Юрьевска')}</span>
        </div>
      </div>
      ${loc.details ? `<div class="dossier-block"><h3>Оперативная сводка</h3><p>${escapeHtml(loc.details)}</p></div>` : ''}
      ${tagsHtml}
      ${customActions}
    `;

    if (loc.custom) {
      document.getElementById('btn-edit-pin').addEventListener('click', () => openPinDialog([loc.x, loc.y], loc));
      document.getElementById('btn-delete-pin').addEventListener('click', () => {
        state.customPins = state.customPins.filter((p) => p.id !== loc.id);
        saveCustomPins();
        closeDossier();
        renderAll();
        announce(`Метка «${loc.name}» удалена.`);
      });
    }

    el.dossier.hidden = false;
    el.stage.classList.add('has-dossier');
    renderAll();
    if (shouldCenter) centerOn(loc.x, loc.y, Math.max(state.scale, 1.85));
    announce(`Выбрана локация: ${loc.name}`);
  }

  function selectDistrict(id, shouldCenter) {
    const d = DATA.districts.find((x) => x.id === id);
    if (!d) return;
    state.selectedId = id;
    state.selectedType = 'district';

    const localPoints = allLocations().filter((l) => l.district === d.id);

    el.dossierBadge.textContent = 'Городской район';
    el.dossierBadge.style.borderColor = d.color;
    el.dossierBadge.style.color = d.color;
    el.dossierTitle.textContent = d.name;

    const listHtml = localPoints.length
      ? `<div class="dossier-block"><h3>Ключевые объекты района (${localPoints.length})</h3>
           <div class="tag-row">${localPoints.map((l) => `<button type="button" class="mini-btn" data-jump-loc="${l.id}">${escapeHtml(l.short || l.name)}</button>`).join('')}</div>
         </div>`
      : '';

    el.dossierBody.innerHTML = `
      <div class="dossier-stats">
        <div class="stat-box">
          <span class="stat-label">Средний фон ЕЛ</span>
          <span class="stat-val mono">${escapeHtml(d.avgEl)}</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">Контроль</span>
          <span class="stat-val">${escapeHtml(d.control)}</span>
        </div>
      </div>
      <div class="dossier-block"><h3>Планировка и экономика</h3><p>${escapeHtml(d.economy)}</p></div>
      <div class="dossier-block"><h3>Атмосфера и быт</h3><p>${escapeHtml(d.atmosphere)}</p></div>
      <div class="dossier-block"><h3>Аномальные риски</h3><p>${escapeHtml(d.hazards)}</p></div>
      ${listHtml}
    `;

    el.dossierBody.querySelectorAll('[data-jump-loc]').forEach((b) => {
      b.addEventListener('click', () => selectLocation(b.dataset.jumpLoc, true));
    });

    el.dossier.hidden = false;
    el.stage.classList.add('has-dossier');
    renderAll();
    if (shouldCenter) centerOn(d.labelPos[0], d.labelPos[1], Math.max(state.scale, 1.45));
    announce(`Выбран район: ${d.name}`);
  }

  function closeDossier() {
    state.selectedId = null;
    state.selectedType = null;
    el.dossier.hidden = true;
    el.stage.classList.remove('has-dossier');
    renderAll();
  }

  // === ИНСТРУМЕНТЫ (ЛИНЕЙКА И СВОИ МЕТКИ) ===
  function setTool(nextTool) {
    state.tool = state.tool === nextTool ? null : nextTool;
    el.btnRuler.setAttribute('aria-pressed', String(state.tool === 'ruler'));
    el.btnAddPin.setAttribute('aria-pressed', String(state.tool === 'add-pin'));
    el.viewport.classList.toggle('is-crosshair', state.tool !== null);

    if (state.tool !== 'ruler') {
      state.rulerPoints = [];
    }
    updateToolBanner();
    renderSvgLayers();
  }

  function updateToolBanner() {
    if (!state.tool) {
      el.toolBanner.hidden = true;
      return;
    }
    el.toolBanner.hidden = false;
    if (state.tool === 'add-pin') {
      el.btnToolClear.hidden = true;
      el.toolBannerText.textContent = 'Кликните в любую точку карты, чтобы поставить свою метку.';
      return;
    }
    if (state.tool === 'ruler') {
      el.btnToolClear.hidden = state.rulerPoints.length === 0;
      if (state.rulerPoints.length < 2) {
        el.toolBannerText.textContent = state.rulerPoints.length === 0
          ? 'Линейка: кликните начальную точку маршрута на карте.'
          : 'Кликните следующую точку маршрута (можно ставить цепочку).';
      } else {
        let totalKm = 0;
        for (let i = 1; i < state.rulerPoints.length; i++) {
          totalKm += distKm(state.rulerPoints[i - 1], state.rulerPoints[i]);
        }
        const walkMin = Math.round((totalKm / 5) * 60);
        const carMin = Math.max(1, Math.round((totalKm / 50) * 60));
        const heliMin = Math.max(1, Math.round((totalKm / 220) * 60));
        el.toolBannerText.textContent = `Дистанция: ${totalKm.toFixed(2)} км · пешком ~${walkMin} мин · «Щит» ~${carMin} мин · Ми-8 ~${heliMin} мин`;
      }
    }
  }

  function openPinDialog(coords, existingPin = null) {
    state.pendingPinCoords = coords;
    state.editingPinId = existingPin ? existingPin.id : null;
    el.pinDialogTitle.textContent = existingPin ? 'Редактировать метку' : 'Новая авторская метка';
    el.pinCoordsLabel.textContent = `Кв. ${gridCodeAt(coords[0], coords[1])} (${Math.round(coords[0])}, ${Math.round(coords[1])})`;
    el.pinName.value = existingPin ? existingPin.name : '';
    el.pinCat.value = existingPin ? existingPin.category : 'city';
    el.pinEl.value = existingPin ? (existingPin.el || '') : `${calcElAt(coords[0], coords[1]).toFixed(1)} ЕЛ`;
    el.pinControl.value = existingPin ? (existingPin.control || '') : '';
    el.pinNotes.value = existingPin ? (existingPin.details || '') : '';
    el.pinDialog.showModal();
  }

  // === PAN & ZOOM (Pointer Events + Wheel) ===
  let isPointerDown = false;
  let pointerMoved = false;
  let activePointers = new Map();
  let lastPinchDist = null;
  let dragStartX = 0;
  let dragStartY = 0;
  let startTx = 0;
  let startTy = 0;

  el.viewport.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (e.target.closest('.map-pin')) return;
    el.viewport.setPointerCapture(e.pointerId);
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.size === 1) {
      isPointerDown = true;
      pointerMoved = false;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      startTx = state.tx;
      startTy = state.ty;
      el.viewport.classList.add('is-dragging');
    } else if (activePointers.size === 2) {
      const pts = [...activePointers.values()];
      lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  });

  el.viewport.addEventListener('pointermove', (e) => {
    // Живая телеметрия «Око-16» под курсором
    const [mx, my] = screenToMap(e.clientX, e.clientY);
    if (mx >= 0 && mx <= MAP_SIZE && my >= 0 && my <= MAP_SIZE) {
      const elVal = calcElAt(mx, my);
      el.teleGrid.textContent = gridCodeAt(mx, my);
      el.teleCoords.textContent = `${(mx / PX_PER_KM).toFixed(2)}, ${(my / PX_PER_KM).toFixed(2)} км`;
      el.teleEl.textContent = `${elVal.toFixed(1)} ЕЛ`;
      el.teleEl.className = `mono ${elClassFor(elVal)}`;
      el.teleMara.textContent = `${distKm([mx, my], DATA.meta.hqCoord).toFixed(1)} км`;
      const dist = findDistrictAt(mx, my);
      el.teleDistrict.textContent = dist ? dist.shortName : 'Лесной пояс / область';
    }

    if (!activePointers.has(e.pointerId)) return;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.size === 2) {
      const pts = [...activePointers.values()];
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastPinchDist && d > 0) {
        const cx = (pts[0].x + pts[1].x) / 2;
        const cy = (pts[0].y + pts[1].y) / 2;
        zoomAround(d / lastPinchDist, cx, cy);
      }
      lastPinchDist = d;
      pointerMoved = true;
      return;
    }

    if (!isPointerDown) return;
    const dx = e.clientX - dragStartX;
    const dy = e.clientY - dragStartY;
    if (Math.hypot(dx, dy) > 4) pointerMoved = true;
    state.tx = startTx + dx;
    state.ty = startTy + dy;
    applyTransform();
  });

  function endPointer(e) {
    if (activePointers.has(e.pointerId)) {
      activePointers.delete(e.pointerId);
    }
    if (activePointers.size < 2) lastPinchDist = null;
    if (activePointers.size === 0) {
      const wasClick = isPointerDown && !pointerMoved;
      isPointerDown = false;
      el.viewport.classList.remove('is-dragging');
      if (wasClick) {
        handleMapClick(e.clientX, e.clientY);
      }
    }
  }

  el.viewport.addEventListener('pointerup', endPointer);
  el.viewport.addEventListener('pointercancel', endPointer);

  el.viewport.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.16 : 1 / 1.16;
    zoomAround(factor, e.clientX, e.clientY);
  }, { passive: false });

  function handleMapClick(clientX, clientY) {
    const [mx, my] = screenToMap(clientX, clientY);
    if (mx < 0 || mx > MAP_SIZE || my < 0 || my > MAP_SIZE) return;

    if (state.tool === 'ruler') {
      state.rulerPoints.push([mx, my]);
      updateToolBanner();
      renderSvgLayers();
      return;
    }
    if (state.tool === 'add-pin') {
      openPinDialog([mx, my], null);
      return;
    }
  }

  // === ОБРАБОТЧИКИ ИНТЕРФЕЙСА ===
  function setMode(mode) {
    state.mode = mode;
    document.body.classList.toggle('mode-oko', mode === 'oko');
    el.modeSat.classList.toggle('is-active', mode === 'sat');
    el.modeOko.classList.toggle('is-active', mode === 'oko');
    el.modeSat.setAttribute('aria-pressed', String(mode === 'sat'));
    el.modeOko.setAttribute('aria-pressed', String(mode === 'oko'));
    if (mode === 'oko') {
      state.layers.el = true;
      document.getElementById('layer-el').checked = true;
    }
    renderSvgLayers();
    announce(mode === 'oko' ? 'Включён режим анализатора Око-16.' : 'Включён спутниковый режим.');
  }

  el.modeSat.addEventListener('click', () => setMode('sat'));
  el.modeOko.addEventListener('click', () => setMode('oko'));
  el.btnRuler.addEventListener('click', () => setTool('ruler'));
  el.btnAddPin.addEventListener('click', () => setTool('add-pin'));
  el.btnHelp.addEventListener('click', () => el.helpDialog.showModal());
  el.closeDossier.addEventListener('click', closeDossier);

  el.btnToolClear.addEventListener('click', () => {
    state.rulerPoints = [];
    updateToolBanner();
    renderSvgLayers();
  });
  el.btnToolDone.addEventListener('click', () => setTool(null));

  document.getElementById('btn-zoom-in').addEventListener('click', () => zoomAround(1.28));
  document.getElementById('btn-zoom-out').addEventListener('click', () => zoomAround(1 / 1.28));
  document.getElementById('btn-zoom-reset').addEventListener('click', fitToViewport);

  // Переключатели слоёв
  for (const key of Object.keys(state.layers)) {
    const cb = document.getElementById(`layer-${key}`);
    cb.addEventListener('change', () => {
      state.layers[key] = cb.checked;
      renderAll();
    });
  }

  // Поиск
  el.searchInput.addEventListener('input', () => {
    state.searchQuery = el.searchInput.value.trim();
    el.clearSearch.hidden = !state.searchQuery;
    renderMarkers();
    renderCatalog();
  });

  el.clearSearch.addEventListener('click', () => {
    el.searchInput.value = '';
    state.searchQuery = '';
    el.clearSearch.hidden = true;
    renderMarkers();
    renderCatalog();
    el.searchInput.focus();
  });

  // Вкладки каталога
  for (const tab of ['locations', 'districts', 'custom']) {
    const btn = document.getElementById(`tab-${tab}`);
    btn.addEventListener('click', () => {
      state.activeTab = tab;
      for (const t of ['locations', 'districts', 'custom']) {
        const tb = document.getElementById(`tab-${t}`);
        tb.classList.toggle('is-active', t === tab);
        tb.setAttribute('aria-selected', String(t === tab));
      }
      renderCatalog();
    });
  }

  // Сохранение авторской метки
  el.pinForm.addEventListener('submit', (e) => {
    if (e.submitter && e.submitter.value !== 'save') return;
    const name = el.pinName.value.trim();
    if (!name || !state.pendingPinCoords) return;

    const pinData = {
      id: state.editingPinId || `custom-${Date.now()}`,
      name,
      short: name.length > 22 ? `${name.slice(0, 21)}…` : name,
      category: el.pinCat.value,
      x: Math.round(state.pendingPinCoords[0]),
      y: Math.round(state.pendingPinCoords[1]),
      el: el.pinEl.value.trim() || `${calcElAt(state.pendingPinCoords[0], state.pendingPinCoords[1]).toFixed(1)} ЕЛ`,
      control: el.pinControl.value.trim() || 'Авторская заметка',
      details: el.pinNotes.value.trim(),
      tags: ['Авторская метка'],
      priority: 1,
      custom: true,
    };

    if (state.editingPinId) {
      state.customPins = state.customPins.map((p) => (p.id === state.editingPinId ? pinData : p));
    } else {
      state.customPins.push(pinData);
    }
    saveCustomPins();
    state.activeCategories.add(pinData.category);
    state.layers.markers = true;
    document.getElementById('layer-markers').checked = true;
    setTool(null);
    renderCategoryFilters();
    selectLocation(pinData.id, false);
    announce(`Метка «${name}» сохранена.`);
  });

  document.getElementById('btn-pin-cancel').addEventListener('click', () => el.pinDialog.close('cancel'));
  document.getElementById('btn-pin-cancel-x').addEventListener('click', () => el.pinDialog.close('cancel'));

  // Экспорт и импорт пользовательских меток
  document.getElementById('btn-export-pins').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state.customPins, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'yurievsk-custom-pins.json';
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById('import-pins-file').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (Array.isArray(parsed)) {
        const valid = parsed.filter((p) => p && typeof p.name === 'string' && Number.isFinite(p.x) && Number.isFinite(p.y));
        const byId = new Map(state.customPins.map((p) => [p.id, p]));
        for (const p of valid) {
          byId.set(p.id || `custom-${Math.random().toString(36).slice(2)}`, { ...p, custom: true, priority: 1 });
        }
        state.customPins = [...byId.values()];
        saveCustomPins();
        renderAll();
        announce(`Импортировано меток: ${valid.length}`);
      }
    } catch {
      announce('Не удалось прочитать JSON-файл меток.');
    }
    e.target.value = '';
  });

  // Мобильная боковая панель
  function closeMobileSidebar() {
    el.sidebar.classList.remove('is-open');
    el.sidebarToggle.setAttribute('aria-expanded', 'false');
  }
  el.sidebarToggle.addEventListener('click', () => {
    const open = el.sidebar.classList.toggle('is-open');
    el.sidebarToggle.setAttribute('aria-expanded', String(open));
  });

  // Fallback light-dismiss для <dialog closedby="any"> (Safari)
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e, dialog); });
      dialog.addEventListener('pointerup', (e) => { if (pressedOutside && outside(e, dialog)) dialog.close(); });
    }
  }

  // Горячие клавиши
  document.addEventListener('keydown', (e) => {
    if (e.target.matches('input, textarea, select') || el.pinDialog.open || el.helpDialog.open) return;
    if (e.key === '+' || e.key === '=') { zoomAround(1.25); }
    else if (e.key === '-') { zoomAround(1 / 1.25); }
    else if (e.key === '0') { fitToViewport(); }
    else if (e.key === 'Escape') {
      if (state.tool) setTool(null);
      else if (!el.dossier.hidden) closeDossier();
    } else if (e.code === 'KeyM') {
      setMode(state.mode === 'oko' ? 'sat' : 'oko');
    } else if (e.code === 'KeyR') {
      setTool('ruler');
    } else if (e.code === 'KeyU') {
      state.layers.underground = !state.layers.underground;
      document.getElementById('layer-underground').checked = state.layers.underground;
      renderAll();
    } else if (e.code === 'KeyG') {
      state.layers.grid = !state.layers.grid;
      document.getElementById('layer-grid').checked = state.layers.grid;
      renderSvgLayers();
    }
  });

  function escapeHtml(str) {
    return String(str ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function renderAll() {
    renderSvgLayers();
    renderMarkers();
    renderCatalog();
  }

  // Инициализация
  renderCategoryFilters();
  renderAll();
  fitToViewport();
  window.addEventListener('resize', () => {
    updateScaleBar();
  });
})();
