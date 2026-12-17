(function () {
  'use strict';

  const DATA = window.YURIEVSK_MAP_DATA;
  const MAP_SIZE = DATA.meta.size;
  const PX_PER_KM = MAP_SIZE / DATA.meta.kmSpan;
  const STORAGE_KEY = 'yurievsk_oko_geo_custom_pins_v1';
  const GRID_LETTERS = ['А', 'Б', 'В', 'Г', 'Д', 'Е', 'Ж', 'З'];

  const state = {
    theme: 'newworld', // 'newworld' | 'google' | 'oko'
    layers: {
      markers: true,
      districts: true,
      el: false,
      underground: false,
      transport: true,
      grid: true,
    },
    activeCategories: new Set(Object.keys(DATA.categories)),
    activeTab: 'locations',
    searchQuery: '',
    selectedId: null,
    selectedType: null,
    tool: null, // null | 'ruler' | 'add-pin'
    rulerPoints: [],
    customPins: loadCustomPins(),
    pendingPinCoords: null,
    editingPinId: null,
  };

  const el = {
    stage: document.getElementById('map-stage'),
    canvasHost: document.getElementById('map-canvas-host'),
    districtLabelsLayer: document.getElementById('district-labels-layer'),
    bridgeLabelsLayer: document.getElementById('bridge-labels-layer'),
    rulerLabelsLayer: document.getElementById('ruler-labels-layer'),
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
    modeNW: document.getElementById('mode-newworld'),
    modeGoogle: document.getElementById('mode-google'),
    modeOko: document.getElementById('mode-oko'),
    btnRuler: document.getElementById('btn-ruler'),
    btnAddPin: document.getElementById('btn-add-pin'),
    btnHelp: document.getElementById('btn-help'),
    btnCompass: document.getElementById('btn-compass'),
    compassNeedle: document.getElementById('compass-needle'),
    btnCam3d: document.getElementById('btn-cam-3d'),
    btnCam2d: document.getElementById('btn-cam-2d'),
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
    requestAnimationFrame(() => { el.announcer.textContent = msg; });
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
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
    } catch {}
  }

  function allLocations() {
    return [...DATA.locations, ...state.customPins];
  }

  function calcElAt(x, y) {
    let val = 1.35;
    for (const src of DATA.elSources) {
      const dist = Math.hypot(x - src.x, y - src.y);
      if (dist < src.radius * 2.2) {
        const influence = Math.exp(-(dist * dist) / (2 * (src.radius * 0.58) ** 2));
        if (src.damper) val += src.peak * influence;
        else val = Math.max(val, 1.35 + (src.peak - 1.35) * influence);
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
      const hit = ((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi);
      if (hit) inside = !inside;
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

  function escapeHtml(str) {
    return String(str ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  // === ЭКРАННЫЕ ЭЛЕМЕНТЫ НАД 3D ===
  let engine = null;
  let pinNodes = [];       // { node, loc }
  let districtNodes = [];  // { node, dist }
  let bridgeNodes = [];    // { node, br, mx, my }
  let rulerBadgeNodes = []; // { node, mx, my }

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
    if (loc.category === 'underground' && !state.layers.underground && !loc.custom) return false;
    if (!state.activeCategories.has(loc.category)) return false;
    if (state.searchQuery) {
      const q = state.searchQuery.toLowerCase();
      const hay = `${loc.name} ${loc.short || ''} ${loc.summary || ''} ${loc.details || ''} ${(loc.tags || []).join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }

  function rebuildOverlayNodes() {
    // 1. Локации
    el.markersLayer.innerHTML = '';
    pinNodes = [];
    for (const loc of allLocations()) {
      if (!isLocationVisible(loc)) continue;
      const cat = DATA.categories[loc.category] || DATA.categories.city;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'map-pin';
      if (state.selectedType === 'location' && state.selectedId === loc.id) btn.classList.add('is-selected');
      btn.dataset.priority = String(loc.custom ? 1 : (loc.priority || 2));
      btn.setAttribute('aria-label', `${loc.name} (${cat.label})`);
      btn.innerHTML = `${markerSvg(cat.shape, cat.color, !!loc.custom)}<span class="pin-label">${escapeHtml(loc.short || loc.name)}</span>`;

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (state.tool === 'ruler') {
          state.rulerPoints.push([loc.x, loc.y]);
          engine.updateRuler(state.rulerPoints);
          rebuildRulerBadges();
          updateToolBanner();
          return;
        }
        if (state.tool === 'add-pin') {
          openPinDialog([loc.x, loc.y], null);
          return;
        }
        selectLocation(loc.id, false);
      });
      el.markersLayer.appendChild(btn);
      pinNodes.push({ node: btn, loc });
    }

    // 2. Подписи районов
    el.districtLabelsLayer.innerHTML = '';
    districtNodes = [];
    if (state.layers.districts) {
      for (const d of DATA.districts) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'dist-label';
        if (state.selectedType === 'district' && state.selectedId === d.id) btn.classList.add('is-selected');
        btn.textContent = d.shortName;
        btn.addEventListener('click', (e) => {
          if (state.tool) return;
          e.stopPropagation();
          selectDistrict(d.id, false);
        });
        el.districtLabelsLayer.appendChild(btn);
        districtNodes.push({ node: btn, dist: d });
      }
    }

    // 3. Подписи мостов
    el.bridgeLabelsLayer.innerHTML = '';
    bridgeNodes = [];
    for (const br of DATA.bridges) {
      const span = document.createElement('span');
      span.className = 'bridge-label';
      span.textContent = br.name.replace(/\s*\([^)]*\)/, '');
      el.bridgeLabelsLayer.appendChild(span);
      bridgeNodes.push({
        node: span,
        br,
        mx: (br.p1[0] + br.p2[0]) / 2,
        my: (br.p1[1] + br.p2[1]) / 2,
      });
    }
  }

  function rebuildRulerBadges() {
    el.rulerLabelsLayer.innerHTML = '';
    rulerBadgeNodes = [];
    for (let i = 1; i < state.rulerPoints.length; i++) {
      const a = state.rulerPoints[i - 1];
      const b = state.rulerPoints[i];
      const badge = document.createElement('span');
      badge.className = 'ruler-badge';
      badge.textContent = `${distKm(a, b).toFixed(2)} км`;
      el.rulerLabelsLayer.appendChild(badge);
      rulerBadgeNodes.push({ node: badge, mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2 });
    }
  }

  // Проекция всех подписей каждый кадр с умным разведением коллизий (<0.3 мс!)
  function syncProjectedOverlays(cam) {
    if (!engine) return;
    const w = el.canvasHost.clientWidth;
    const h = el.canvasHost.clientHeight;
    const dist = cam.dist;
    const rightGuard = el.stage.classList.contains('has-dossier') ? w - 384 : w - 58;

    // Компас и кнопки 3D/2D
    el.compassNeedle.style.transform = `rotate(${(cam.yaw * 180 / Math.PI).toFixed(1)}deg)`;
    const is2D = cam.pitch > 1.35;
    el.btnCam2d.classList.toggle('is-active-cam', is2D);
    el.btnCam3d.classList.toggle('is-active-cam', !is2D);

    // Масштабная линейка
    const pxPerKm = engine.getPixelsPerKm();
    if (Number.isFinite(pxPerKm) && pxPerKm > 1) {
      const candidates = [0.25, 0.5, 1, 2, 3, 5];
      let bestKm = 1;
      for (const km of candidates) {
        const px = km * pxPerKm;
        if (px >= 56 && px <= 155) { bestKm = km; break; }
        if (px < 56) bestKm = km;
      }
      el.scaleLine.style.width = `${clamp(Math.round(bestKm * pxPerKm), 42, 165)}px`;
      el.scaleLabel.textContent = bestKm < 1 ? `${bestKm * 1000} м` : `${bestKm} км`;
    }

    // Лёгкий детектор пересечений текстовых подписей на экране
    const occupied = [];
    const reserveRect = (x1, y1, x2, y2) => {
      for (let i = 0; i < occupied.length; i++) {
        const r = occupied[i];
        if (x1 < r[2] && x2 > r[0] && y1 < r[3] && y2 > r[1]) return false;
      }
      occupied.push([x1, y1, x2, y2]);
      return true;
    };

    // Сначала резервируем места для всех видимых иконок маркеров, чтобы текст районов НИКОГДА не ложился на точки!
    const projectedPins = [];
    for (const item of pinNodes) {
      const { loc, node } = item;
      const p = loc.category === 'underground'
        ? engine.projectUndergroundPoint(loc.x, loc.y)
        : engine.projectMapPoint(loc.x, loc.y, loc.id === 'mara-base' || loc.id === 'avangard' ? 18 : 11);

      if (!p.visible || p.x < -30 || p.x > rightGuard || p.y < -30 || p.y > h - 38) {
        node.style.display = 'none';
        continue;
      }
      node.style.display = 'inline-flex';
      node.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
      occupied.push([p.x - 11, p.y - 11, p.x + 11, p.y + 11]);
      projectedPins.push({ item, p, prio: Number(node.dataset.priority || 2), sel: node.classList.contains('is-selected') });
    }

    // Сортируем подписи маркеров по важности: выбранный > приоритет 1 > 2 > 3
    projectedPins.sort((a, b) => (b.sel - a.sel) || (a.prio - b.prio));
    for (const entry of projectedPins) {
      const { item, p, prio, sel } = entry;
      const wantLbl = sel || prio === 1 || (prio === 2 && dist < 520) || (prio >= 3 && dist < 310);
      if (!wantLbl) {
        item.node.classList.add('label-hidden');
        continue;
      }
      const txt = item.loc.short || item.loc.name || '';
      const lw = Math.min(176, txt.length * 6.8 + 14);
      const inBounds = (p.x - lw * 0.5 >= 6) && (p.x + lw * 0.5 <= rightGuard - 6);
      const ok = (sel && inBounds) || (inBounds && reserveRect(p.x - lw * 0.5, p.y + 13, p.x + lw * 0.5, p.y + 30));
      item.node.classList.toggle('label-hidden', !ok);
    }

    // 2. Районы (автоматически уступают маркерам и никогда не обрезаются краями экрана!)
    const showDist = state.layers.districts && dist > 165;
    for (const item of districtNodes) {
      if (!showDist) { item.node.style.display = 'none'; continue; }
      const p = engine.projectMapPoint(item.dist.labelPos[0], item.dist.labelPos[1], 5);
      const lw = item.dist.shortName.length * 7.6 + 16;
      if (!p.visible || p.x - lw * 0.5 < 8 || p.x + lw * 0.5 > rightGuard - 8 || p.y < 14 || p.y > h - 42) {
        item.node.style.display = 'none';
        continue;
      }
      const ok = item.node.classList.contains('is-selected') || reserveRect(p.x - lw * 0.5, p.y - 10, p.x + lw * 0.5, p.y + 10);
      if (!ok) { item.node.style.display = 'none'; continue; }
      item.node.style.display = 'block';
      item.node.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }

    // 3. Мосты (при приближении < 470, также без коллизий!)
    const showBridges = dist < 470;
    for (const item of bridgeNodes) {
      if (!showBridges) { item.node.style.display = 'none'; continue; }
      const p = engine.projectMapPoint(item.mx, item.my, 8);
      if (!p.visible || p.x < 10 || p.x > rightGuard - 10 || p.y < 14 || p.y > h - 42) {
        item.node.style.display = 'none';
        continue;
      }
      const lw = item.node.textContent.length * 6.2 + 12;
      if (!reserveRect(p.x - lw * 0.5, p.y - 8, p.x + lw * 0.5, p.y + 8)) {
        item.node.style.display = 'none';
        continue;
      }
      item.node.style.display = 'block';
      item.node.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }

    // 4. Отрезки линейки
    for (const item of rulerBadgeNodes) {
      const p = engine.projectMapPoint(item.mx, item.my, 7);
      if (!p.visible) { item.node.style.display = 'none'; continue; }
      item.node.style.display = 'block';
      item.node.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }
  }

  // === ЗАПУСК 3D ДВИЖКА ===
  engine = new window.Yurievsk3DEngine(el.canvasHost, {
    onFrame: syncProjectedOverlays,
    onHover: (mx, my) => {
      const elVal = calcElAt(mx, my);
      el.teleGrid.textContent = gridCodeAt(mx, my);
      el.teleCoords.textContent = `${(mx / PX_PER_KM).toFixed(2)}, ${(my / PX_PER_KM).toFixed(2)} км`;
      el.teleEl.textContent = `${elVal.toFixed(1)} ЕЛ`;
      el.teleEl.className = `mono ${elClassFor(elVal)}`;
      el.teleMara.textContent = `${distKm([mx, my], DATA.meta.hqCoord).toFixed(1)} км`;
      const dist = findDistrictAt(mx, my);
      el.teleDistrict.textContent = dist ? dist.shortName : 'Лесной пояс / область';
    },
    onClick: (mx, my) => {
      if (state.tool === 'ruler') {
        state.rulerPoints.push([mx, my]);
        engine.updateRuler(state.rulerPoints);
        rebuildRulerBadges();
        updateToolBanner();
        return;
      }
      if (state.tool === 'add-pin') {
        openPinDialog([mx, my], null);
        return;
      }
      // Клик по территории района открывает его досье
      if (state.layers.districts) {
        const d = findDistrictAt(mx, my);
        if (d) selectDistrict(d.id, false);
      }
    },
  });

  // === КАТАЛОГ, ФИЛЬТРЫ, ДОСЬЕ ===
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
            engine.setLayers(state.layers);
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
        el.catalogList.innerHTML = '<li class="empty-note">Районы не найдены.</li>';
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
            engine.setLayers(state.layers);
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
        ? '<li class="empty-note">Своих меток пока нет. Нажмите «Метка» сверху, затем кликните на любую точку 3D-карты.</li>'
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
          engine.setLayers(state.layers);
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

  function selectLocation(id, shouldFly) {
    const loc = allLocations().find((x) => x.id === id);
    if (!loc) return;
    state.selectedId = id;
    state.selectedType = 'location';
    engine.setSelectedDistrict(null);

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
      <div class="dossier-actions">
        <button type="button" id="btn-fly-close" class="btn-secondary">Подлететь ближе</button>
      </div>
      ${customActions}
    `;

    document.getElementById('btn-fly-close').addEventListener('click', () => {
      engine.flyTo(loc.x, loc.y, 135, 0.58);
    });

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
    if (shouldFly) engine.flyTo(loc.x, loc.y, 190, 0.65);
    announce(`Выбрана локация: ${loc.name}`);
  }

  function selectDistrict(id, shouldFly) {
    const d = DATA.districts.find((x) => x.id === id);
    if (!d) return;
    state.selectedId = id;
    state.selectedType = 'district';
    engine.setSelectedDistrict(id);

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
    if (shouldFly) engine.flyTo(d.labelPos[0], d.labelPos[1], 320, 0.72);
    announce(`Выбран район: ${d.name}`);
  }

  function closeDossier() {
    state.selectedId = null;
    state.selectedType = null;
    engine.setSelectedDistrict(null);
    el.dossier.hidden = true;
    el.stage.classList.remove('has-dossier');
    renderAll();
  }

  // === ИНСТРУМЕНТЫ ===
  function setTool(nextTool) {
    state.tool = state.tool === nextTool ? null : nextTool;
    el.btnRuler.setAttribute('aria-pressed', String(state.tool === 'ruler'));
    el.btnAddPin.setAttribute('aria-pressed', String(state.tool === 'add-pin'));
    el.canvasHost.classList.toggle('is-crosshair', state.tool !== null);
    if (state.tool !== 'ruler') {
      state.rulerPoints = [];
      engine.updateRuler([]);
      rebuildRulerBadges();
    }
    updateToolBanner();
  }

  function updateToolBanner() {
    if (!state.tool) { el.toolBanner.hidden = true; return; }
    el.toolBanner.hidden = false;
    if (state.tool === 'add-pin') {
      el.btnToolClear.hidden = true;
      el.toolBannerText.textContent = 'Кликните в любую точку 3D-карты, чтобы поставить свою метку.';
      return;
    }
    el.btnToolClear.hidden = state.rulerPoints.length === 0;
    if (state.rulerPoints.length < 2) {
      el.toolBannerText.textContent = state.rulerPoints.length === 0
        ? 'Линейка: кликните начальную точку на карте или прямо по маркеру.'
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

  function openPinDialog(coords, existingPin = null) {
    state.pendingPinCoords = coords;
    state.editingPinId = existingPin ? existingPin.id : null;
    el.pinDialogTitle.textContent = existingPin ? 'Редактировать метку' : 'Новая авторская метка';
    el.pinCoordsLabel.textContent = `Кв. ${gridCodeAt(coords[0], coords[1])} (${(coords[0] / PX_PER_KM).toFixed(2)}, ${(coords[1] / PX_PER_KM).toFixed(2)} км)`;
    el.pinName.value = existingPin ? existingPin.name : '';
    el.pinCat.value = existingPin ? existingPin.category : 'city';
    el.pinEl.value = existingPin ? (existingPin.el || '') : `${calcElAt(coords[0], coords[1]).toFixed(1)} ЕЛ`;
    el.pinControl.value = existingPin ? (existingPin.control || '') : '';
    el.pinNotes.value = existingPin ? (existingPin.details || '') : '';
    el.pinDialog.showModal();
  }

  // === ТЕМЫ ===
  function setTheme(name) {
    state.theme = name;
    document.body.className = `theme-${name}`;
    const mapBtns = { newworld: el.modeNW, google: el.modeGoogle, oko: el.modeOko };
    for (const [k, btn] of Object.entries(mapBtns)) {
      btn.classList.toggle('is-active', k === name);
      btn.setAttribute('aria-pressed', String(k === name));
    }
    if (name === 'oko') {
      state.layers.el = true;
      document.getElementById('layer-el').checked = true;
    }
    engine.applyTheme(name);
    engine.setLayers(state.layers);
    announce(`Стиль карты: ${name === 'google' ? 'Гугл 3D' : name === 'oko' ? 'Око-16' : 'Новый Мир'}.`);
  }

  el.modeNW.addEventListener('click', () => setTheme('newworld'));
  el.modeGoogle.addEventListener('click', () => setTheme('google'));
  el.modeOko.addEventListener('click', () => setTheme('oko'));

  el.btnRuler.addEventListener('click', () => setTool('ruler'));
  el.btnAddPin.addEventListener('click', () => setTool('add-pin'));
  el.btnHelp.addEventListener('click', () => el.helpDialog.showModal());
  el.closeDossier.addEventListener('click', closeDossier);

  el.btnToolClear.addEventListener('click', () => {
    state.rulerPoints = [];
    engine.updateRuler([]);
    rebuildRulerBadges();
    updateToolBanner();
  });
  el.btnToolDone.addEventListener('click', () => setTool(null));

  el.btnCompass.addEventListener('click', () => engine.setPreset('north'));
  el.btnCam3d.addEventListener('click', () => engine.setPreset('3d'));
  el.btnCam2d.addEventListener('click', () => engine.setPreset('2d'));
  document.getElementById('btn-zoom-in').addEventListener('click', () => engine.zoomBy(1.32));
  document.getElementById('btn-zoom-out').addEventListener('click', () => engine.zoomBy(1 / 1.32));
  document.getElementById('btn-zoom-reset').addEventListener('click', () => engine.setPreset('reset'));

  for (const key of Object.keys(state.layers)) {
    const cb = document.getElementById(`layer-${key}`);
    cb.addEventListener('change', () => {
      state.layers[key] = cb.checked;
      engine.setLayers(state.layers);
      renderAll();
    });
  }

  el.searchInput.addEventListener('input', () => {
    state.searchQuery = el.searchInput.value.trim();
    el.clearSearch.hidden = !state.searchQuery;
    renderAll();
  });
  el.clearSearch.addEventListener('click', () => {
    el.searchInput.value = '';
    state.searchQuery = '';
    el.clearSearch.hidden = true;
    renderAll();
    el.searchInput.focus();
  });

  for (const tab of ['locations', 'districts', 'custom']) {
    document.getElementById(`tab-${tab}`).addEventListener('click', () => {
      state.activeTab = tab;
      for (const t of ['locations', 'districts', 'custom']) {
        const tb = document.getElementById(`tab-${t}`);
        tb.classList.toggle('is-active', t === tab);
        tb.setAttribute('aria-selected', String(t === tab));
      }
      renderCatalog();
    });
  }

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

  function closeMobileSidebar() {
    el.sidebar.classList.remove('is-open');
    el.sidebarToggle.setAttribute('aria-expanded', 'false');
  }
  el.sidebarToggle.addEventListener('click', () => {
    const open = el.sidebar.classList.toggle('is-open');
    el.sidebarToggle.setAttribute('aria-expanded', String(open));
  });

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

  document.addEventListener('keydown', (e) => {
    if (e.target.matches('input, textarea, select') || el.pinDialog.open || el.helpDialog.open) return;
    if (e.key === '+' || e.key === '=') engine.zoomBy(1.3);
    else if (e.key === '-') engine.zoomBy(1 / 1.3);
    else if (e.key === '0') engine.setPreset('reset');
    else if (e.key === '1') setTheme('newworld');
    else if (e.key === '2') setTheme('google');
    else if (e.key === '3') setTheme('oko');
    else if (e.key === 'Escape') {
      if (state.tool) setTool(null);
      else if (!el.dossier.hidden) closeDossier();
    } else if (e.code === 'KeyR') setTool('ruler');
    else if (e.code === 'KeyU') {
      state.layers.underground = !state.layers.underground;
      document.getElementById('layer-underground').checked = state.layers.underground;
      engine.setLayers(state.layers);
      renderAll();
    } else if (e.code === 'KeyG') {
      state.layers.grid = !state.layers.grid;
      document.getElementById('layer-grid').checked = state.layers.grid;
      engine.setLayers(state.layers);
    }
  });

  function renderAll() {
    rebuildOverlayNodes();
    renderCatalog();
  }

  renderCategoryFilters();
  engine.setLayers(state.layers);
  renderAll();
})();
