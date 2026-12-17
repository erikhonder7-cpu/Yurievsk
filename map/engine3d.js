// 3D WebGL движок тактической карты Юрьевска (Three.js, 100% оффлайн, без размытия на любом зуме)
(function () {
  'use strict';

  const THREE = window.THREE;
  const DATA = window.YURIEVSK_MAP_DATA;
  const GEO = window.YURIEVSK_CITY_GEO;
  const MAP_SIZE = DATA.meta.size; // 1024
  const HALF = MAP_SIZE / 2;       // 512

  // Темы оформления 3D-карты
  const THEMES = {
    newworld: {
      bg: 0x0e1620,
      fog: 0x111c28,
      fogDensity: 0.00040,
      hemiSky: 0x8fb5db,
      hemiGround: 0x1f2b38,
      hemiInt: 1.15,
      sunColor: 0xffe0b2,
      sunInt: 1.38,
      sunPos: [340, 440, 260],
      fillColor: 0x5c98cc,
      fillInt: 0.65,
      terrainForest: [0.13, 0.21, 0.16],
      terrainUrban: [0.21, 0.25, 0.30],
      terrainMarsh: [0.14, 0.24, 0.17],
      terrainBank: [0.16, 0.20, 0.24],
      waterColor: 0x184366,
      waterEmissive: 0x0b2238,
      marshColor: 0x203b2a,
      highwayColor: 0xf2b344,
      highwayCasing: 0x12171d,
      avenueColor: 0x9aa8b8,
      avenueCasing: 0x141a21,
      streetColor: 0x516070,
      railColor: 0xaab8c7,
      tramColor: 0xf7c24e,
      bridgeDeck: 0x515f6e,
      bridgeArch: 0xa7bbd0,
      bldgColors: [0x946151, 0x6f7e8f, 0x617387, 0x56626e, 0x806c58],
      bldgRoofs: [0x7d4434, 0x4f5c6b, 0x455364, 0x3f4852, 0x664d3c],
      bldgEmissiveColor: 0xffe2a8,
      bldgEmissiveInt: [0.88, 0.95, 1.05, 0.45, 0.72],
      treePine: 0x1d3e2b,
      treeLeaf: 0x285237,
      gridColor: 0x6885a3,
      gridOpacity: 0.24,
    },
    google: {
      bg: 0xdbe7ef,
      fog: 0xe4eef4,
      fogDensity: 0.00028,
      hemiSky: 0xffffff,
      hemiGround: 0xbac7ba,
      hemiInt: 1.22,
      sunColor: 0xfff8eb,
      sunInt: 1.28,
      sunPos: [380, 520, 240],
      fillColor: 0xaad4f5,
      fillInt: 0.40,
      terrainForest: [0.76, 0.85, 0.72],
      terrainUrban: [0.89, 0.88, 0.85],
      terrainMarsh: [0.70, 0.82, 0.67],
      terrainBank: [0.84, 0.83, 0.78],
      waterColor: 0x6bb4ea,
      waterEmissive: 0x122f47,
      marshColor: 0xa5cca0,
      highwayColor: 0xf5c04e,
      highwayCasing: 0xc28f27,
      avenueColor: 0xffffff,
      avenueCasing: 0xb8bec6,
      streetColor: 0xf4f5f6,
      railColor: 0x7b8591,
      tramColor: 0xd97706,
      bridgeDeck: 0xe5e7eb,
      bridgeArch: 0x64748b,
      bldgColors: [0xddb9a2, 0xe3e0d9, 0xd4dce4, 0xc6cdd6, 0xe2d1bd],
      bldgRoofs: [0xc48b70, 0xc7c3ba, 0xb8c2cc, 0xadb5bf, 0xc9ab8e],
      bldgEmissiveColor: 0x000000,
      bldgEmissiveInt: [0, 0, 0, 0, 0],
      treePine: 0x5c8f5c,
      treeLeaf: 0x76ab69,
      gridColor: 0x475569,
      gridOpacity: 0.24,
    },
    oko: {
      bg: 0x0a0906,
      fog: 0x120f09,
      fogDensity: 0.00046,
      hemiSky: 0xe5ae52,
      hemiGround: 0x21190c,
      hemiInt: 0.98,
      sunColor: 0xffcf73,
      sunInt: 1.22,
      sunPos: [300, 440, 260],
      fillColor: 0x8c6222,
      fillInt: 0.50,
      terrainForest: [0.12, 0.10, 0.07],
      terrainUrban: [0.18, 0.15, 0.11],
      terrainMarsh: [0.15, 0.13, 0.08],
      terrainBank: [0.14, 0.12, 0.08],
      waterColor: 0x211a0f,
      waterEmissive: 0x0e0a04,
      marshColor: 0x2c2415,
      highwayColor: 0xffbc49,
      highwayCasing: 0x18130a,
      avenueColor: 0xb88e44,
      avenueCasing: 0x18130a,
      streetColor: 0x634d28,
      railColor: 0x9e8458,
      tramColor: 0xffd57a,
      bridgeDeck: 0x5c4829,
      bridgeArch: 0xe5a53e,
      bldgColors: [0x785b30, 0x69522c, 0x5c4828, 0x4f4025, 0x6e542e],
      bldgRoofs: [0x5e4522, 0x4d3c1f, 0x43351c, 0x3b2f19, 0x543f20],
      bldgEmissiveColor: 0xffb940,
      bldgEmissiveInt: [0.78, 0.85, 0.95, 0.45, 0.65],
      treePine: 0x2c2414,
      treeLeaf: 0x382e1a,
      gridColor: 0xe2a43b,
      gridOpacity: 0.28,
    },
  };

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function pointInPoly(x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i];
      const [xj, yj] = poly[j];
      const hit = ((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi);
      if (hit) inside = !inside;
    }
    return inside;
  }

  // Выборка высоты рельефа (в мировых единицах) по координатам карты 0..1024
  function sampleTerrainY(mx, my) {
    const N = GEO.gridN;
    const fx = clamp((mx / (MAP_SIZE - 1)) * (N - 1), 0, N - 1.001);
    const fy = clamp((my / (MAP_SIZE - 1)) * (N - 1), 0, N - 1.001);
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const tx = fx - ix;
    const ty = fy - iy;
    const h = GEO.heights;
    const h00 = h[iy * N + ix];
    const h10 = h[iy * N + ix + 1];
    const h01 = h[(iy + 1) * N + ix];
    const h11 = h[(iy + 1) * N + ix + 1];
    return (h00 * (1 - tx) + h10 * tx) * (1 - ty) + (h01 * (1 - tx) + h11 * tx) * ty;
  }

  function mapToWorld(mx, my, yOffset = 0) {
    return new THREE.Vector3(mx - HALF, Math.max(0.05, sampleTerrainY(mx, my)) + yOffset, my - HALF);
  }

  // Генерация чётких процедурных текстур фасадов + карты светящихся окон (emissiveMap)
  function createFacadeTexture(isDay) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    // Светлая нейтральная основа стен, чтобы material.color чисто задавал тон квартала без затемнения
    ctx.fillStyle = isDay ? '#eef0f3' : '#cfd6dd';
    ctx.fillRect(0, 0, 128, 128);
    // Горизонтальные межэтажные пояса
    ctx.fillStyle = isDay ? 'rgba(100,112,126,0.16)' : 'rgba(20,26,34,0.28)';
    for (let y = 0; y < 128; y += 16) {
      ctx.fillRect(0, y, 128, 2);
    }
    // Сетка оконных проёмов
    let seed = isDay ? 1337 : 4242;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const x = col * 16 + 3;
        const y = row * 16 + 4;
        if (isDay) {
          ctx.fillStyle = rnd() < 0.35 ? '#7c96ae' : '#96adc2';
        } else {
          ctx.fillStyle = '#25303c';
        }
        ctx.fillRect(x, y, 10, 9);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }

  function createWindowEmissiveTexture(litRatio) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, 128, 128);
    let seed = 7717;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const r = rnd();
        if (r < litRatio) {
          const x = col * 16 + 3;
          const y = row * 16 + 4;
          // Тёплый квартирный свет и редкий холодный офисный свет
          ctx.fillStyle = r < litRatio * 0.72 ? '#ffedc2' : '#bfe2ff';
          ctx.fillRect(x, y, 10, 9);
        }
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }

  // Создание плоской 3D-ленты дороги, плотно огибающей рельеф без провалов на склонах
  function createRibbonMesh(points, width, yOffset, material) {
    if (points.length < 2) return null;
    const dense = [];
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const steps = Math.max(1, Math.ceil(dist / 6));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        dense.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    dense.push(points[points.length - 1]);

    const positions = [];
    const indices = [];
    const halfW = width * 0.5;

    for (let i = 0; i < dense.length; i++) {
      const p = dense[i];
      const prev = dense[Math.max(0, i - 1)];
      const next = dense[Math.min(dense.length - 1, i + 1)];
      let dx = next[0] - prev[0];
      let dy = next[1] - prev[1];
      const len = Math.hypot(dx, dy) || 1;
      dx /= len;
      dy /= len;
      const nx = -dy;
      const ny = dx;

      const lx = p[0] + nx * halfW;
      const ly = p[1] + ny * halfW;
      const rx = p[0] - nx * halfW;
      const ry = p[1] - ny * halfW;
      const hy = Math.max(
        0.35,
        sampleTerrainY(p[0], p[1]),
        sampleTerrainY(lx, ly),
        sampleTerrainY(rx, ry)
      ) + yOffset;

      positions.push(lx - HALF, hy, ly - HALF);
      positions.push(rx - HALF, hy, ry - HALF);

      if (i < dense.length - 1) {
        const base = i * 2;
        indices.push(base, base + 2, base + 1);
        indices.push(base + 1, base + 2, base + 3);
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    const mesh = new THREE.Mesh(geom, material);
    mesh.receiveShadow = true;
    return mesh;
  }

  // Полигон на плоскости Y (для воды, болот и подсветок районов)
  function createFlatPoly(pts, yLevel, material) {
    if (!pts || pts.length < 3) return null;
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0] - HALF, -(pts[0][1] - HALF));
    for (let i = 1; i < pts.length; i++) {
      shape.lineTo(pts[i][0] - HALF, -(pts[i][1] - HALF));
    }
    shape.closePath();
    const geom = new THREE.ShapeGeometry(shape);
    geom.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geom, material);
    mesh.position.y = yLevel;
    return mesh;
  }

  class Yurievsk3DEngine {
    constructor(container, callbacks) {
      this.container = container;
      this.cb = callbacks || {};
      this.themeName = 'newworld';
      this.layers = {
        districts: true,
        el: false,
        underground: false,
        transport: true,
        grid: true,
      };
      this.selectedDistrictId = null;

      // Состояние орбитальной камеры (сферические координаты вокруг target на земле)
      this.camState = {
        tx: 0,
        tz: 15,
        dist: 660,
        yaw: -0.22,   // радианы (0 = север вверх)
        pitch: 0.82,  // радианы от горизонта (0.32..1.52)
      };
      this.camGoal = { ...this.camState };
      this.flyActive = false;

      this.initScene();
      this.buildTerrain();
      this.buildWaterAndMarshes();
      this.buildRoadsAndRail();
      this.buildBridges();
      this.buildBuildings();
      this.buildHeroLandmarks();
      this.buildTrees();
      this.buildDistricts();
      this.buildElDomes();
      this.buildUnderground();
      this.buildGrid();
      this.buildRulerGroup();
      this.applyTheme('newworld');
      this.setupControls();
      this.startLoop();
    }

    initScene() {
      const w = this.container.clientWidth || 1000;
      const h = this.container.clientHeight || 700;

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(42, w / h, 4, 3400);

      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(w, h);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.15;
      this.container.appendChild(this.renderer.domElement);

      this.hemiLight = new THREE.HemisphereLight(0x6c8db0, 0x161d24, 0.85);
      this.scene.add(this.hemiLight);

      this.sunLight = new THREE.DirectionalLight(0xffd7a3, 1.05);
      this.sunLight.position.set(340, 420, 260);
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(2048, 2048);
      this.sunLight.shadow.camera.left = -560;
      this.sunLight.shadow.camera.right = 560;
      this.sunLight.shadow.camera.top = 560;
      this.sunLight.shadow.camera.bottom = -560;
      this.sunLight.shadow.camera.near = 60;
      this.sunLight.shadow.camera.far = 1400;
      this.sunLight.shadow.bias = -0.0005;
      this.scene.add(this.sunLight);

      this.fillLight = new THREE.DirectionalLight(0x4b7ea8, 0.45);
      this.fillLight.position.set(-380, 220, -320);
      this.scene.add(this.fillLight);

      // Проекционные плоскости и Raycaster
      this.raycaster = new THREE.Raycaster();
      this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -2.5);
      this.clock = new THREE.Clock();

      // Кэш текстур фасадов и карты светящихся окон
      this.texNight = createFacadeTexture(false);
      this.texDay = createFacadeTexture(true);
      this.texWinEmissive = createWindowEmissiveTexture(0.34);
    }

    buildTerrain() {
      const N = GEO.gridN;
      const geom = new THREE.PlaneGeometry(MAP_SIZE, MAP_SIZE, N - 1, N - 1);
      geom.rotateX(-Math.PI / 2);

      const pos = geom.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      // Сохраним тип зоны каждой вершины для быстрой смены темы!
      this.terrainVertexZone = new Uint8Array(pos.count); // 0=forest, 1=urban, 2=marsh, 3=bank

      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        const mx = vx + HALF;
        const my = vz + HALF;
        const iy = Math.floor(i / N);
        const ix = i % N;
        const hy = GEO.heights[iy * N + ix];
        pos.setY(i, hy);

        let zone = 0;
        if (hy < 0.35) {
          zone = 3;
        } else {
          for (const up of GEO.urbanPolys) {
            if (pointInPoly(mx, my, up)) { zone = 1; break; }
          }
          if (zone === 0) {
            for (const mp of GEO.marshPolys) {
              if (pointInPoly(mx, my, mp)) { zone = 2; break; }
            }
          }
        }
        this.terrainVertexZone[i] = zone;
      }

      geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geom.computeVertexNormals();

      this.terrainMat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.92,
        metalness: 0.04,
        transparent: false,
        opacity: 1,
      });

      this.terrainMesh = new THREE.Mesh(geom, this.terrainMat);
      this.terrainMesh.receiveShadow = true;
      this.scene.add(this.terrainMesh);

      // Подложка-плита под картой (чистый срез земли для 3D-макета)
      const baseBox = new THREE.Mesh(
        new THREE.BoxGeometry(MAP_SIZE, 28, MAP_SIZE),
        new THREE.MeshStandardMaterial({ color: 0x0e1318, roughness: 0.95 })
      );
      baseBox.position.y = -15.5;
      this.baseSlab = baseBox;
      this.scene.add(baseBox);
    }

    recolorTerrain(theme) {
      const colAttr = this.terrainMesh.geometry.attributes.color;
      const map = [theme.terrainForest, theme.terrainUrban, theme.terrainMarsh, theme.terrainBank];
      for (let i = 0; i < this.terrainVertexZone.length; i++) {
        const c = map[this.terrainVertexZone[i]];
        colAttr.setXYZ(i, c[0], c[1], c[2]);
      }
      colAttr.needsUpdate = true;
    }

    buildWaterAndMarshes() {
      this.waterGroup = new THREE.Group();
      this.waterMat = new THREE.MeshStandardMaterial({
        color: 0x0c2438,
        emissive: 0x051320,
        roughness: 0.18,
        metalness: 0.35,
      });
      for (const wp of GEO.waterPolys) {
        const m = createFlatPoly(wp, 0.05, this.waterMat);
        if (m) {
          m.receiveShadow = true;
          this.waterGroup.add(m);
        }
      }
      this.scene.add(this.waterGroup);

      this.marshGroup = new THREE.Group();
      this.marshMat = new THREE.MeshStandardMaterial({
        color: 0x1a3023,
        roughness: 0.85,
        transparent: true,
        opacity: 0.62,
      });
      for (const mp of GEO.marshPolys) {
        const m = createFlatPoly(mp, 0.92, this.marshMat);
        if (m) this.marshGroup.add(m);
      }
      this.scene.add(this.marshGroup);
    }

    buildRoadsAndRail() {
      this.roadsGroup = new THREE.Group();
      this.transportOverlayGroup = new THREE.Group();

      const roadPolyOff = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 };
      this.matHwCasing = new THREE.MeshStandardMaterial({ color: 0x12171d, roughness: 0.9, ...roadPolyOff });
      this.matHwFill = new THREE.MeshStandardMaterial({ color: 0xf2b344, roughness: 0.58, emissive: 0x3b2506, ...roadPolyOff });
      this.matAvCasing = new THREE.MeshStandardMaterial({ color: 0x141a21, roughness: 0.9, ...roadPolyOff });
      this.matAvFill = new THREE.MeshStandardMaterial({ color: 0x9aa8b8, roughness: 0.72, ...roadPolyOff });
      this.matStreet = new THREE.MeshStandardMaterial({ color: 0x516070, roughness: 0.85, ...roadPolyOff });
      this.matRail = new THREE.MeshStandardMaterial({ color: 0xaab8c7, roughness: 0.5, metalness: 0.4, ...roadPolyOff });
      this.matTram = new THREE.MeshStandardMaterial({ color: 0xf7c24e, emissive: 0x523407, roughness: 0.45, ...roadPolyOff });

      for (const line of GEO.roads.streets) {
        const m = createRibbonMesh(line, 2.3, 0.55, this.matStreet);
        if (m) this.roadsGroup.add(m);
      }
      for (const line of GEO.roads.avenues) {
        const c = createRibbonMesh(line, 5.6, 0.62, this.matAvCasing);
        const f = createRibbonMesh(line, 3.9, 0.70, this.matAvFill);
        if (c) this.roadsGroup.add(c);
        if (f) this.roadsGroup.add(f);
      }
      for (const line of GEO.roads.highways) {
        const c = createRibbonMesh(line, 7.8, 0.76, this.matHwCasing);
        const f = createRibbonMesh(line, 5.4, 0.85, this.matHwFill);
        if (c) this.roadsGroup.add(c);
        if (f) this.roadsGroup.add(f);
      }
      this.scene.add(this.roadsGroup);

      // Ж/д и трамвай №4 в переключаемом транспортном слое
      const railMesh = createRibbonMesh(GEO.rail, 2.9, 0.90, this.matRail);
      if (railMesh) this.transportOverlayGroup.add(railMesh);

      const tramMesh = createRibbonMesh(DATA.routes.tram.points, 2.3, 0.96, this.matTram);
      if (tramMesh) this.transportOverlayGroup.add(tramMesh);

      // Анимированный 3D-вагон трамвая №4 (маршрут Лекса Морозова!)
      this.tramPath = DATA.routes.tram.points.map(([x, y]) => mapToWorld(x, y, 1.35));
      this.tramLens = [0];
      for (let i = 1; i < this.tramPath.length; i++) {
        this.tramLens.push(this.tramLens[i - 1] + this.tramPath[i].distanceTo(this.tramPath[i - 1]));
      }
      this.tramTotalLen = this.tramLens[this.tramLens.length - 1];
      this.tramProgress = 0;

      const tramGroup = new THREE.Group();
      const tramBody = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 2.1, 7.2),
        new THREE.MeshStandardMaterial({ color: 0xf4b942, emissive: 0x523407, roughness: 0.35 })
      );
      const tramLight = new THREE.Mesh(
        new THREE.SphereGeometry(0.9, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xc084fc }) // Фиолетовый индикатор Изверга!
      );
      tramLight.position.set(0, 1.4, 0);
      tramGroup.add(tramBody, tramLight);
      this.tramCar = tramGroup;
      this.transportOverlayGroup.add(tramGroup);

      this.scene.add(this.transportOverlayGroup);
    }

    buildBridges() {
      this.bridgesGroup = new THREE.Group();
      this.matBridgeDeck = new THREE.MeshStandardMaterial({ color: 0x3d4854, roughness: 0.7 });
      this.matBridgeArch = new THREE.MeshStandardMaterial({ color: 0x8ea2b8, roughness: 0.45, metalness: 0.45 });
      const pierMat = new THREE.MeshStandardMaterial({ color: 0x2c343d, roughness: 0.9 });
      const lampMat = new THREE.MeshBasicMaterial({ color: 0xffd27d });

      DATA.bridges.forEach((br, idx) => {
        const p1 = new THREE.Vector3(br.p1[0] - HALF, Math.max(2.6, sampleTerrainY(br.p1[0], br.p1[1])) + 0.6, br.p1[1] - HALF);
        const p2 = new THREE.Vector3(br.p2[0] - HALF, Math.max(2.6, sampleTerrainY(br.p2[0], br.p2[1])) + 0.6, br.p2[1] - HALF);
        const mid = p1.clone().add(p2).multiplyScalar(0.5);
        const len = p1.distanceTo(p2);
        const dir = p2.clone().sub(p1);
        const yaw = Math.atan2(dir.x, dir.z);

        const g = new THREE.Group();
        // Полотно моста (чуть приподнято в центре над рекой)
        const deckY = Math.max(p1.y, p2.y) + 1.2;
        const deck = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.1, len + 6), this.matBridgeDeck);
        deck.position.set(mid.x, deckY, mid.z);
        deck.rotation.y = yaw;
        deck.castShadow = true;
        deck.receiveShadow = true;
        g.add(deck);

        // Опоры в воде
        for (const t of [0.28, 0.5, 0.72]) {
          const px = p1.x + dir.x * t;
          const pz = p1.z + dir.z * t;
          const pier = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, deckY + 2, 8), pierMat);
          pier.position.set(px, (deckY - 2) / 2, pz);
          g.add(pier);
        }

        // Стальные арки на Купчинском (idx=2) и Южном (idx=4) мостах
        if (idx === 2 || idx === 4) {
          const archCurve = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(0, 0, -len * 0.44),
            new THREE.Vector3(0, 11.5, 0),
            new THREE.Vector3(0, 0, len * 0.44)
          );
          for (const side of [-3.1, 3.1]) {
            const archGeom = new THREE.TubeGeometry(archCurve, 18, 0.55, 6, false);
            const arch = new THREE.Mesh(archGeom, this.matBridgeArch);
            arch.position.set(mid.x, deckY + 0.4, mid.z);
            arch.rotation.y = yaw;
            arch.translateX(side);
            g.add(arch);
          }
        }

        // Огни фонарей вдоль пролёта
        for (const t of [0.2, 0.5, 0.8]) {
          const lx = p1.x + dir.x * t;
          const lz = p1.z + dir.z * t;
          const orb = new THREE.Mesh(new THREE.SphereGeometry(0.65, 6, 6), lampMat);
          orb.position.set(lx, deckY + 1.6, lz);
          g.add(orb);
        }

        this.bridgesGroup.add(g);
      });
      this.scene.add(this.bridgesGroup);
    }

    buildBuildings() {
      // 5 InstancedMesh по архитектурным стилям (фасады со светящимися окнами + чистые крыши без текстуры окон!)
      const byStyle = [[], [], [], [], []];
      for (const b of GEO.buildings) {
        byStyle[b[6] || 0].push(b);
      }

      const unitBox = new THREE.BoxGeometry(1, 1, 1);
      unitBox.translate(0, 0.5, 0);
      this.buildingMeshes = [];
      this.buildingSideMats = [];
      this.buildingRoofMats = [];

      const dummy = new THREE.Object3D();
      for (let s = 0; s < 5; s++) {
        const list = byStyle[s];
        const sideMat = new THREE.MeshStandardMaterial({
          color: 0x6f7e8f,
          map: this.texNight,
          emissive: 0xffe2a8,
          emissiveMap: this.texWinEmissive,
          emissiveIntensity: 0.9,
          roughness: 0.78,
          metalness: 0.08,
        });
        const roofMat = new THREE.MeshStandardMaterial({
          color: 0x4f5c6b,
          roughness: 0.88,
          metalness: 0.05,
        });
        // Группы граней BoxGeometry: +x, -x, +y (крыша), -y (низ), +z, -z
        const mats = [sideMat, sideMat, roofMat, roofMat, sideMat, sideMat];
        const im = new THREE.InstancedMesh(unitBox, mats, Math.max(1, list.length));
        im.castShadow = true;
        im.receiveShadow = true;
        for (let i = 0; i < list.length; i++) {
          const [mx, my, bw, bd, bh, rot] = list[i];
          const gy = Math.max(0.2, sampleTerrainY(mx, my)) - 0.5;
          dummy.position.set(mx - HALF, gy, my - HALF);
          dummy.rotation.set(0, rot, 0);
          dummy.scale.set(bw, bh, bd);
          dummy.updateMatrix();
          im.setMatrixAt(i, dummy.matrix);
        }
        im.instanceMatrix.needsUpdate = true;
        this.buildingMeshes.push(im);
        this.buildingSideMats.push(sideMat);
        this.buildingRoofMats.push(roofMat);
        this.scene.add(im);
      }
    }

    buildHeroLandmarks() {
      this.heroGroup = new THREE.Group();
      this.animatedBeacons = [];
      this.rotorMesh = null;

      // 1. САРКОФАГ СТАДИОНА «АВАНГАРД» (368, 396) — купол + 4 дренажные вышки + багровый свет!
      {
        const g = new THREE.Group();
        const pos = mapToWorld(368, 396, 0);
        g.position.copy(pos);

        // Бетонное кольцо зоны отчуждения
        const wall = new THREE.Mesh(
          new THREE.CylinderGeometry(31, 32, 3.2, 16, 1, true),
          new THREE.MeshStandardMaterial({ color: 0x4b535c, side: THREE.DoubleSide, roughness: 0.9 })
        );
        wall.position.y = 1.6;
        g.add(wall);

        // Октагональный свинцово-бетонный купол-саркофаг
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(21, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.52),
          new THREE.MeshStandardMaterial({ color: 0x3b424a, roughness: 0.72, metalness: 0.25, flatShading: true })
        );
        dome.scale.set(1.15, 0.75, 0.95);
        dome.castShadow = true;
        g.add(dome);

        // Багровое свечение прорыва из-под основания купола
        const coreGlow = new THREE.Mesh(
          new THREE.CylinderGeometry(22.5, 23.2, 2.2, 16),
          new THREE.MeshBasicMaterial({ color: 0xe05246, transparent: true, opacity: 0.72 })
        );
        coreGlow.position.y = 1.1;
        g.add(coreGlow);
        this.animatedBeacons.push({ mesh: coreGlow, baseOp: 0.65, speed: 2.2 });

        // 4 дренажные башни ЕЛ по углам
        const towerMat = new THREE.MeshStandardMaterial({ color: 0x6c7782, metalness: 0.4, roughness: 0.5 });
        const redBeaconMat = new THREE.MeshBasicMaterial({ color: 0xff4438 });
        for (const [dx, dz] of [[-24, -20], [24, -20], [-24, 20], [24, 20]]) {
          const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.8, 22, 6), towerMat);
          tw.position.set(dx, 11, dz);
          tw.castShadow = true;
          g.add(tw);
          const bc = new THREE.Mesh(new THREE.SphereGeometry(1.15, 8, 8), redBeaconMat);
          bc.position.set(dx, 22.6, dz);
          g.add(bc);
          this.animatedBeacons.push({ mesh: bc, pulseScale: true, speed: 3.1 });
        }
        this.heroGroup.add(g);
      }

      // 2. ЗМЕИНЫЙ ЯР И ХРАМ ОЧИЩЕНИЯ ГОСПОДНЕГО (524, 582) — городище 972 г. + золотой купол!
      {
        const g = new THREE.Group();
        const pos = mapToWorld(524, 582, 0);
        g.position.copy(pos);

        // Белокаменная стена древнего городища
        const fort = new THREE.Mesh(
          new THREE.CylinderGeometry(18, 20, 4.2, 12, 1, true),
          new THREE.MeshStandardMaterial({ color: 0xc9c2b2, side: THREE.DoubleSide, roughness: 0.85 })
        );
        fort.position.y = 2.1;
        fort.castShadow = true;
        g.add(fort);

        // Храм Очищения
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(10, 11, 10),
          new THREE.MeshStandardMaterial({ color: 0xded9cc, roughness: 0.78 })
        );
        body.position.y = 5.5;
        body.castShadow = true;
        g.add(body);

        const drum = new THREE.Mesh(
          new THREE.CylinderGeometry(3.2, 3.5, 5.5, 10),
          new THREE.MeshStandardMaterial({ color: 0xded9cc, roughness: 0.78 })
        );
        drum.position.y = 13.5;
        g.add(drum);

        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(3.8, 12, 10),
          new THREE.MeshStandardMaterial({ color: 0xe6b44c, emissive: 0x422d07, metalness: 0.72, roughness: 0.28 })
        );
        dome.scale.set(1, 1.25, 1);
        dome.position.y = 18.2;
        g.add(dome);

        const spire = new THREE.Mesh(
          new THREE.ConeGeometry(0.4, 5.5, 6),
          new THREE.MeshStandardMaterial({ color: 0xf4cb67, metalness: 0.8, roughness: 0.2 })
        );
        spire.position.y = 23.8;
        g.add(spire);
        this.heroGroup.add(g);
      }

      // 3. БАЗА «МАРА» — ФИЛИАЛ №4 «НОВОГО МИРА» (922, 768)
      {
        const g = new THREE.Group();
        const pos = mapToWorld(922, 768, 0);
        g.position.copy(pos);

        // Бетонная площадка комплекса
        const pad = new THREE.Mesh(
          new THREE.CylinderGeometry(58, 60, 1.2, 6),
          new THREE.MeshStandardMaterial({ color: 0x2d353e, roughness: 0.9 })
        );
        pad.position.y = 0.4;
        pad.receiveShadow = true;
        g.add(pad);

        // Двойной гексагональный периметр + 6 угловых вышек
        const wallMat = new THREE.MeshStandardMaterial({ color: 0x5c6773, side: THREE.DoubleSide, roughness: 0.8 });
        const outerWall = new THREE.Mesh(new THREE.CylinderGeometry(57, 57, 3.6, 6, 1, true), wallMat);
        outerWall.position.y = 1.8;
        g.add(outerWall);

        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
          const tx = Math.cos(a) * 56;
          const tz = Math.sin(a) * 56;
          const tw = new THREE.Mesh(new THREE.BoxGeometry(3.2, 9.5, 3.2), wallMat);
          tw.position.set(tx, 4.75, tz);
          g.add(tw);
          const l = new THREE.Mesh(new THREE.SphereGeometry(0.85, 6, 6), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
          l.position.set(tx, 10.2, tz);
          g.add(l);
        }

        // Корпуса 1–7 отделов и НИИ (фасады со светящимися окнами + чистая бетонная кровля)
        const hqSide = new THREE.MeshStandardMaterial({
          color: 0x6f8296,
          map: this.texNight,
          emissive: 0xbfe2ff,
          emissiveMap: this.texWinEmissive,
          emissiveIntensity: 0.85,
          roughness: 0.65,
        });
        const hqRoof = new THREE.MeshStandardMaterial({ color: 0x455260, roughness: 0.85 });
        const hqMat = [hqSide, hqSide, hqRoof, hqRoof, hqSide, hqSide];
        const specs = [
          [0, -4, 22, 16, 15],     // Главный корпус ГУНМ / 1-й отдел
          [-24, -14, 15, 11, 10],  // 3-й отдел (НИИ)
          [24, -12, 16, 11, 11],   // 2-й отдел (ВБ)
          [-22, 16, 18, 12, 8.5],  // Казармы 6-го отдела (СБР)
          [20, 18, 16, 10, 9.5],   // Сектор 7-го отдела
          [0, -28, 20, 9, 8],      // Гаражи «Щитов»
        ];
        for (const [bx, bz, bw, bd, bh] of specs) {
          const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), hqMat);
          m.position.set(bx, bh / 2 + 0.8, bz);
          m.castShadow = true;
          m.receiveShadow = true;
          g.add(m);
        }

        // 2 белых радарных купола «Око»
        const domeMat = new THREE.MeshStandardMaterial({ color: 0xdce6f0, roughness: 0.4 });
        for (const [rx, rz] of [[-12, -26], [14, -26]]) {
          const rd = new THREE.Mesh(new THREE.SphereGeometry(4.2, 12, 10), domeMat);
          rd.position.set(rx, 4.5, rz);
          g.add(rd);
        }

        // Вертолётная площадка + чёрный Ми-8 «Сапсан»
        const heliPad = new THREE.Mesh(
          new THREE.CylinderGeometry(11, 11, 0.4, 24),
          new THREE.MeshStandardMaterial({ color: 0x20272e, roughness: 0.85 })
        );
        heliPad.position.set(0, 1.1, 30);
        g.add(heliPad);

        const heliRing = new THREE.Mesh(
          new THREE.RingGeometry(8.2, 9.4, 24),
          new THREE.MeshBasicMaterial({ color: 0xe2a43b, side: THREE.DoubleSide })
        );
        heliRing.rotation.x = -Math.PI / 2;
        heliRing.position.set(0, 1.35, 30);
        g.add(heliRing);

        const heliBody = new THREE.Mesh(
          new THREE.BoxGeometry(3.2, 2.8, 9.5),
          new THREE.MeshStandardMaterial({ color: 0x181c20, roughness: 0.45, metalness: 0.4 })
        );
        heliBody.position.set(0, 3.0, 30);
        g.add(heliBody);
        const rotor = new THREE.Mesh(
          new THREE.BoxGeometry(13.5, 0.25, 0.7),
          new THREE.MeshStandardMaterial({ color: 0x8ea0b2 })
        );
        rotor.position.set(0, 4.8, 30);
        this.rotorMesh = rotor;
        g.add(rotor);

        // Полупрозрачный купол Стабилизаторов Реальности
        const shield = new THREE.Mesh(
          new THREE.SphereGeometry(62, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
          new THREE.MeshBasicMaterial({ color: 0x52b778, transparent: true, opacity: 0.08, wireframe: true })
        );
        g.add(shield);

        this.heroGroup.add(g);
      }

      // 4. КЛУБ «КАРТЫ И КОСТИ» (568, 512) — старый театр с колоннадой и золотым светом
      {
        const g = new THREE.Group();
        g.position.copy(mapToWorld(568, 512, 0));
        const hall = new THREE.Mesh(
          new THREE.BoxGeometry(15, 9.5, 19),
          new THREE.MeshStandardMaterial({ color: 0x705844, roughness: 0.72 })
        );
        hall.position.y = 4.75;
        hall.castShadow = true;
        g.add(hall);
        const roof = new THREE.Mesh(
          new THREE.ConeGeometry(12, 4.5, 4),
          new THREE.MeshStandardMaterial({ color: 0x9e7a3c, metalness: 0.35, roughness: 0.5 })
        );
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 11.7;
        g.add(roof);
        const sign = new THREE.Mesh(
          new THREE.BoxGeometry(9, 1.6, 0.8),
          new THREE.MeshBasicMaterial({ color: 0xe6b85c })
        );
        sign.position.set(0, 7.6, 9.8);
        g.add(sign);
        this.heroGroup.add(g);
      }

      // 5. ГОРБОЛЬНИЦА №1 ИМ. КУПЧИНА (554, 418) — П-образный казематный корпус
      {
        const g = new THREE.Group();
        g.position.copy(mapToWorld(554, 418, 0));
        const mat = new THREE.MeshStandardMaterial({ color: 0x8a5244, roughness: 0.82 });
        const main = new THREE.Mesh(new THREE.BoxGeometry(20, 9, 7), mat);
        main.position.set(0, 4.5, -5);
        const w1 = new THREE.Mesh(new THREE.BoxGeometry(6, 8.5, 14), mat);
        w1.position.set(-7, 4.25, 2);
        const w2 = new THREE.Mesh(new THREE.BoxGeometry(6, 8.5, 14), mat);
        w2.position.set(7, 4.25, 2);
        [main, w1, w2].forEach((m) => { m.castShadow = true; g.add(m); });
        this.heroGroup.add(g);
      }

      // 6. ТЭЦ-2 (776, 366) — 2 огромные градирни + полосатая труба!
      {
        const g = new THREE.Group();
        g.position.copy(mapToWorld(776, 366, 0));
        const ctMat = new THREE.MeshStandardMaterial({ color: 0x7b848e, roughness: 0.85 });
        for (const [cx, cz] of [[-9, -5], [9, -5]]) {
          const ct = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 7.8, 17, 14), ctMat);
          ct.position.set(cx, 8.5, cz);
          ct.castShadow = true;
          g.add(ct);
        }
        const stack = new THREE.Mesh(
          new THREE.CylinderGeometry(1.1, 2.2, 34, 10),
          new THREE.MeshStandardMaterial({ color: 0x9c4840, roughness: 0.75 })
        );
        stack.position.set(0, 17, 10);
        stack.castShadow = true;
        g.add(stack);
        this.heroGroup.add(g);
      }

      // 7. ХИМКОМБИНАТ (246, 468) — заводской корпус + 6 химрезервуаров + трубы
      {
        const g = new THREE.Group();
        g.position.copy(mapToWorld(246, 468, 0));
        const indMat = new THREE.MeshStandardMaterial({ color: 0x4b5560, roughness: 0.8 });
        const tankMat = new THREE.MeshStandardMaterial({ color: 0x9aa6b2, metalness: 0.35, roughness: 0.45 });
        const hall = new THREE.Mesh(new THREE.BoxGeometry(24, 9, 14), indMat);
        hall.position.set(-4, 4.5, -8);
        hall.castShadow = true;
        g.add(hall);
        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < 3; c++) {
            const tk = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 7.5, 12), tankMat);
            tk.position.set(-10 + c * 9, 3.75, 7 + r * 9);
            tk.castShadow = true;
            g.add(tk);
          }
        }
        const ch = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.8, 28, 8), indMat);
        ch.position.set(13, 14, -8);
        g.add(ch);
        this.heroGroup.add(g);
      }

      // 8. ЗАБРОШЕННЫЙ АЭРОДРОМ ИМ. ВОРОНОВА (232, 134) — бетонная ВПП + 4 арочных ангара
      {
        const g = new THREE.Group();
        g.position.copy(mapToWorld(232, 134, 0.35));
        g.rotation.y = -0.36;
        const rwy = new THREE.Mesh(
          new THREE.BoxGeometry(12, 0.4, 125),
          new THREE.MeshStandardMaterial({ color: 0x3b4249, roughness: 0.92 })
        );
        g.add(rwy);
        const stripeMat = new THREE.MeshBasicMaterial({ color: 0xd0d6dc });
        for (let z = -52; z <= 52; z += 14) {
          const st = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 6), stripeMat);
          st.position.set(0, 0.1, z);
          g.add(st);
        }
        const hangMat = new THREE.MeshStandardMaterial({ color: 0x5c6670, roughness: 0.8 });
        for (const z of [-36, -12, 12, 36]) {
          const h = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 13, 10, 1, false, 0, Math.PI), hangMat);
          h.rotation.z = Math.PI / 2;
          h.rotation.y = Math.PI / 2;
          h.position.set(-16, 0.2, z);
          g.add(h);
        }
        this.heroGroup.add(g);
      }

      // 9. ЮЖНЫЙ РЕЧНОЙ ПОРТ (544, 748) — 4 портальных крана у Оки!
      {
        const g = new THREE.Group();
        g.position.copy(mapToWorld(544, 748, 0));
        const craneMat = new THREE.MeshStandardMaterial({ color: 0xc97d32, roughness: 0.6, metalness: 0.35 });
        for (let i = 0; i < 4; i++) {
          const cg = new THREE.Group();
          cg.position.set(-18 + i * 13, 0, -10 + i * 6);
          cg.rotation.y = 0.65;
          const mast = new THREE.Mesh(new THREE.BoxGeometry(2.2, 16, 2.2), craneMat);
          mast.position.y = 8;
          const boom = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.4, 18), craneMat);
          boom.position.set(0, 15.5, 5);
          boom.rotation.x = -0.35;
          cg.add(mast, boom);
          g.add(cg);
        }
        this.heroGroup.add(g);
      }

      // 10. «ПЕПЕЛЬНАЯ КОТЕЛЬНАЯ» (408, 698) — база секты «Пепельное Сердце»
      {
        const g = new THREE.Group();
        g.position.copy(mapToWorld(408, 698, 0));
        const bh = new THREE.Mesh(
          new THREE.BoxGeometry(14, 7.5, 11),
          new THREE.MeshStandardMaterial({ color: 0x352b2c, roughness: 0.9 })
        );
        bh.position.y = 3.75;
        const chim = new THREE.Mesh(
          new THREE.CylinderGeometry(1.0, 1.7, 21, 8),
          new THREE.MeshStandardMaterial({ color: 0x473638, roughness: 0.9 })
        );
        chim.position.set(5, 10.5, -3);
        const ember = new THREE.Mesh(
          new THREE.SphereGeometry(1.6, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xe05246 })
        );
        ember.position.set(5, 21.8, -3);
        this.animatedBeacons.push({ mesh: ember, pulseScale: true, speed: 2.5 });
        g.add(bh, chim, ember);
        this.heroGroup.add(g);
      }

      this.scene.add(this.heroGroup);
    }

    buildTrees() {
      const pines = [];
      const leaves = [];
      for (const t of GEO.trees) {
        if (t[3] === 0) pines.push(t);
        else leaves.push(t);
      }

      const pineGeo = new THREE.ConeGeometry(2.8, 9.5, 5);
      pineGeo.translate(0, 4.75, 0);
      this.matPine = new THREE.MeshStandardMaterial({ color: 0x142a1e, roughness: 0.95, flatShading: true });
      const imPine = new THREE.InstancedMesh(pineGeo, this.matPine, Math.max(1, pines.length));

      const leafGeo = new THREE.DodecahedronGeometry(3.2, 0);
      leafGeo.translate(0, 4.2, 0);
      this.matLeaf = new THREE.MeshStandardMaterial({ color: 0x1d3a27, roughness: 0.92, flatShading: true });
      const imLeaf = new THREE.InstancedMesh(leafGeo, this.matLeaf, Math.max(1, leaves.length));

      const dummy = new THREE.Object3D();
      pines.forEach(([mx, my, sc], i) => {
        dummy.position.set(mx - HALF, Math.max(0.4, sampleTerrainY(mx, my)) - 0.3, my - HALF);
        dummy.rotation.set(0, (i * 1.7) % 6.28, 0);
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        imPine.setMatrixAt(i, dummy.matrix);
      });
      leaves.forEach(([mx, my, sc], i) => {
        dummy.position.set(mx - HALF, Math.max(0.4, sampleTerrainY(mx, my)) - 0.3, my - HALF);
        dummy.rotation.set(0, (i * 2.3) % 6.28, 0);
        dummy.scale.set(sc, sc * 0.9, sc);
        dummy.updateMatrix();
        imLeaf.setMatrixAt(i, dummy.matrix);
      });
      imPine.instanceMatrix.needsUpdate = true;
      imLeaf.instanceMatrix.needsUpdate = true;
      this.scene.add(imPine, imLeaf);
    }

    buildDistricts() {
      this.districtsGroup = new THREE.Group();
      this.districtOutlines = new Map();

      for (const d of DATA.districts) {
        const pts3 = [];
        const poly = d.polygon;
        for (let i = 0; i < poly.length; i++) {
          const a = poly[i];
          const b = poly[(i + 1) % poly.length];
          const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
          const steps = Math.max(1, Math.ceil(dist / 14));
          for (let s = 0; s < steps; s++) {
            const t = s / steps;
            pts3.push(mapToWorld(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 1.9));
          }
        }
        if (pts3.length) pts3.push(pts3[0].clone());
        const geom = new THREE.BufferGeometry().setFromPoints(pts3);
        const col = new THREE.Color(d.color);
        const mat = new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.72 });
        const line = new THREE.Line(geom, mat);
        this.districtsGroup.add(line);
        this.districtOutlines.set(d.id, { line, mat, baseColor: col });
      }
      this.scene.add(this.districtsGroup);
    }

    buildElDomes() {
      this.elGroup = new THREE.Group();
      this.elPulses = [];

      for (const src of DATA.elSources) {
        const pos = mapToWorld(src.x, src.y, 0.2);
        const col = new THREE.Color(src.color);
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(src.radius * 0.82, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
          new THREE.MeshBasicMaterial({
            color: col,
            transparent: true,
            opacity: src.damper ? 0.14 : 0.22,
            depthWrite: false,
            side: THREE.DoubleSide,
          })
        );
        dome.position.copy(pos);
        dome.scale.set(1, 0.45, 1);

        const ring = new THREE.Mesh(
          new THREE.RingGeometry(src.radius * 0.78, src.radius * 0.84, 36),
          new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(pos.x, pos.y + 0.8, pos.z);

        this.elGroup.add(dome, ring);
        this.elPulses.push({ dome, baseOp: src.damper ? 0.14 : 0.22 });
      }
      this.elGroup.visible = false;
      this.scene.add(this.elGroup);
    }

    buildUnderground() {
      // Настоящий 3D-подземный ярус НИЖНЕГО ГОРОДА на глубине y = -12..-18!
      this.undergroundGroup = new THREE.Group();

      for (const path of DATA.undergroundPaths) {
        const depth = path.id === 'ug-metro' ? -15 : (path.id === 'ug-throat' ? -10 : -13);
        const pts3 = path.points.map(([mx, my]) => new THREE.Vector3(mx - HALF, depth, my - HALF));
        const curve = new THREE.CatmullRomCurve3(pts3);
        const col = new THREE.Color(path.color);
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 40, path.id === 'ug-metro' ? 4.2 : 2.9, 8, false),
          new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.96, depthTest: false })
        );
        tube.renderOrder = 15;
        this.undergroundGroup.add(tube);

        // Вертикальные световые шахты к поверхности для наглядной привязки
        for (const p of [pts3[0], pts3[pts3.length - 1]]) {
          const topY = Math.max(1, sampleTerrainY(p.x + HALF, p.z + HALF));
          const shaft = new THREE.Mesh(
            new THREE.CylinderGeometry(0.85, 0.85, topY - depth, 6),
            new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.62, depthTest: false })
          );
          shaft.renderOrder = 14;
          shaft.position.set(p.x, (topY + depth) / 2, p.z);
          this.undergroundGroup.add(shaft);
        }
      }

      // Сводчатый подземный зал Станции «Нулевая» (466, 476)
      const hall = new THREE.Mesh(
        new THREE.BoxGeometry(24, 8.5, 12),
        new THREE.MeshBasicMaterial({ color: 0xd8b4fe, transparent: true, opacity: 0.94, depthTest: false })
      );
      hall.renderOrder = 16;
      hall.position.set(466 - HALF, -15, 476 - HALF);
      this.undergroundGroup.add(hall);

      this.undergroundGroup.visible = false;
      this.scene.add(this.undergroundGroup);
    }

    buildGrid() {
      this.gridGroup = new THREE.Group();
      this.gridMat = new THREE.LineBasicMaterial({ color: 0x58718a, transparent: true, opacity: 0.22 });
      const step = MAP_SIZE / 8;
      const pts = [];
      for (let i = 0; i <= 8; i++) {
        const p = i * step - HALF;
        pts.push(new THREE.Vector3(p, 0.9, -HALF), new THREE.Vector3(p, 0.9, HALF));
        pts.push(new THREE.Vector3(-HALF, 0.9, p), new THREE.Vector3(HALF, 0.9, p));
      }
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      this.gridGroup.add(new THREE.LineSegments(g, this.gridMat));
      this.scene.add(this.gridGroup);
    }

    buildRulerGroup() {
      this.rulerGroup = new THREE.Group();
      this.scene.add(this.rulerGroup);
    }

    updateRuler(points) {
      while (this.rulerGroup.children.length) {
        const ch = this.rulerGroup.children[0];
        ch.geometry?.dispose();
        ch.material?.dispose();
        this.rulerGroup.remove(ch);
      }
      if (!points || points.length === 0) return;

      const dotMat = new THREE.MeshBasicMaterial({ color: 0xe2a43b });
      const pts3 = [];
      for (const [mx, my] of points) {
        const v = mapToWorld(mx, my, 3.2);
        pts3.push(v);
        const sph = new THREE.Mesh(new THREE.SphereGeometry(2.6, 10, 10), dotMat);
        sph.position.copy(v);
        this.rulerGroup.add(sph);
      }
      if (pts3.length >= 2) {
        const lineMat = new THREE.LineBasicMaterial({ color: 0xe2a43b });
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts3), lineMat);
        this.rulerGroup.add(line);
      }
    }

    // === УПРАВЛЕНИЕ ТЕМОЙ И СЛОЯМИ ===
    applyTheme(name) {
      const t = THEMES[name] || THEMES.newworld;
      this.themeName = name;
      this.scene.background = new THREE.Color(t.bg);
      this.scene.fog = new THREE.FogExp2(t.fog, t.fogDensity);

      this.hemiLight.color.setHex(t.hemiSky);
      this.hemiLight.groundColor.setHex(t.hemiGround);
      this.hemiLight.intensity = t.hemiInt;
      this.sunLight.color.setHex(t.sunColor);
      this.sunLight.intensity = t.sunInt;
      this.sunLight.position.set(...t.sunPos);
      this.fillLight.color.setHex(t.fillColor);
      this.fillLight.intensity = t.fillInt;

      this.recolorTerrain(t);
      this.waterMat.color.setHex(t.waterColor);
      this.waterMat.emissive.setHex(t.waterEmissive);
      this.marshMat.color.setHex(t.marshColor);

      this.matHwFill.color.setHex(t.highwayColor);
      this.matHwCasing.color.setHex(t.highwayCasing);
      this.matAvFill.color.setHex(t.avenueColor);
      this.matAvCasing.color.setHex(t.avenueCasing);
      this.matStreet.color.setHex(t.streetColor);
      this.matRail.color.setHex(t.railColor);
      this.matTram.color.setHex(t.tramColor);
      this.matBridgeDeck.color.setHex(t.bridgeDeck);
      this.matBridgeArch.color.setHex(t.bridgeArch);

      const isDay = name === 'google';
      this.buildingSideMats.forEach((m, i) => {
        m.color.setHex(t.bldgColors[i]);
        m.emissive.setHex(t.bldgEmissiveColor);
        m.emissiveIntensity = t.bldgEmissiveInt[i];
        m.map = isDay ? this.texDay : this.texNight;
        m.needsUpdate = true;
      });
      this.buildingRoofMats.forEach((m, i) => {
        m.color.setHex(t.bldgRoofs[i]);
        m.needsUpdate = true;
      });
      this.matHwFill.emissive.setHex(isDay ? 0x000000 : (name === 'oko' ? 0x4a2f05 : 0x3b2506));
      this.matPine.color.setHex(t.treePine);
      this.matLeaf.color.setHex(t.treeLeaf);
      this.gridMat.color.setHex(t.gridColor);
      this.gridMat.opacity = t.gridOpacity;

      this.elGroup.visible = this.layers.el || name === 'oko';
    }

    setLayers(layers) {
      this.layers = { ...this.layers, ...layers };
      this.districtsGroup.visible = this.layers.districts;
      this.elGroup.visible = this.layers.el || this.themeName === 'oko';
      this.transportOverlayGroup.visible = this.layers.transport;
      this.gridGroup.visible = this.layers.grid;
      this.undergroundGroup.visible = this.layers.underground;

      // Рентген-срез поверхности при включении Нижнего Города!
      const xray = this.layers.underground;
      this.terrainMat.transparent = xray;
      this.terrainMat.opacity = xray ? 0.30 : 1.0;
      this.terrainMat.depthWrite = !xray;
      this.terrainMat.needsUpdate = true;
      this.baseSlab.visible = !xray;
    }

    setSelectedDistrict(id) {
      this.selectedDistrictId = id;
      for (const [did, obj] of this.districtOutlines.entries()) {
        const sel = did === id;
        obj.mat.color.copy(sel ? new THREE.Color(0xe2a43b) : obj.baseColor);
        obj.mat.opacity = sel ? 1.0 : 0.68;
      }
    }

    // === КАМЕРА И ПРЕСЕТЫ ===
    flyTo(mx, my, targetDist = 230, targetPitch = null) {
      this.camGoal.tx = mx - HALF;
      this.camGoal.tz = my - HALF;
      this.camGoal.dist = clamp(targetDist, 60, 980);
      if (targetPitch !== null) this.camGoal.pitch = clamp(targetPitch, 0.34, 1.52);
      this.flyActive = true;
    }

    setPreset(preset) {
      if (preset === '3d') {
        this.camGoal.pitch = 0.78;
        this.camGoal.yaw = -0.22;
        this.flyActive = true;
      } else if (preset === '2d') {
        this.camGoal.pitch = 1.52; // Почти вертикальный вид сверху!
        this.camGoal.yaw = 0;
        this.flyActive = true;
      } else if (preset === 'reset') {
        this.camGoal = { tx: 0, tz: 15, dist: 660, yaw: -0.22, pitch: 0.82 };
        this.flyActive = true;
      } else if (preset === 'north') {
        this.camGoal.yaw = 0;
        this.flyActive = true;
      }
    }

    zoomBy(factor) {
      this.camGoal.dist = clamp(this.camGoal.dist / factor, 55, 1080);
      this.flyActive = true;
    }

    updateCameraFromState() {
      const { tx, tz, dist, yaw, pitch } = this.camState;
      const horiz = dist * Math.cos(pitch);
      const y = dist * Math.sin(pitch) + 4;
      const x = tx + Math.sin(yaw) * horiz;
      const z = tz + Math.cos(yaw) * horiz;
      this.camera.position.set(x, y, z);
      this.camera.lookAt(tx, 3.5, tz);
      this.camera.updateMatrixWorld();
    }

    // Проекция мировой точки (mx, my, yOff) на экранные пиксели для бритвенно чётких HTML-подписей!
    projectMapPoint(mx, my, yOff = 10) {
      const v = mapToWorld(mx, my, yOff);
      v.project(this.camera);
      const w = this.container.clientWidth;
      const h = this.container.clientHeight;
      return {
        x: (v.x * 0.5 + 0.5) * w,
        y: (-v.y * 0.5 + 0.5) * h,
        visible: v.z >= -1 && v.z <= 1,
      };
    }

    projectUndergroundPoint(mx, my) {
      const v = new THREE.Vector3(mx - HALF, -11, my - HALF);
      v.project(this.camera);
      const w = this.container.clientWidth;
      const h = this.container.clientHeight;
      return {
        x: (v.x * 0.5 + 0.5) * w,
        y: (-v.y * 0.5 + 0.5) * h,
        visible: v.z >= -1 && v.z <= 1,
      };
    }

    screenToMapCoords(clientX, clientY) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera({ x: ndcX, y: ndcY }, this.camera);
      const hit = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(this.groundPlane, hit)) {
        const mx = hit.x + HALF;
        const my = hit.z + HALF;
        if (mx >= 0 && mx <= MAP_SIZE && my >= 0 && my <= MAP_SIZE) {
          return [mx, my];
        }
      }
      return null;
    }

    getPixelsPerKm() {
      const c = [this.camState.tx + HALF, this.camState.tz + HALF];
      const p1 = this.projectMapPoint(c[0], c[1], 0);
      const p2 = this.projectMapPoint(c[0] + MAP_SIZE / DATA.meta.kmSpan, c[1], 0);
      return Math.hypot(p2.x - p1.x, p2.y - p1.y);
    }

    // === ВВОД МЫШИ И ТАЧА ===
    setupControls() {
      const dom = this.renderer.domElement;
      dom.addEventListener('contextmenu', (e) => e.preventDefault());

      let dragMode = null; // 'pan' | 'orbit'
      let moved = false;
      let startX = 0;
      let startY = 0;
      let lastX = 0;
      let lastY = 0;
      const pointers = new Map();
      let lastPinch = null;

      dom.addEventListener('pointerdown', (e) => {
        dom.setPointerCapture(e.pointerId);
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        this.flyActive = false;

        if (pointers.size === 1) {
          startX = lastX = e.clientX;
          startY = lastY = e.clientY;
          moved = false;
          dragMode = (e.button === 2 || e.shiftKey) ? 'orbit' : 'pan';
          dom.style.cursor = dragMode === 'orbit' ? 'ew-resize' : 'grabbing';
        } else if (pointers.size === 2) {
          const pts = [...pointers.values()];
          lastPinch = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          dragMode = 'pinch';
        }
      });

      dom.addEventListener('pointermove', (e) => {
        const coords = this.screenToMapCoords(e.clientX, e.clientY);
        if (coords && this.cb.onHover) this.cb.onHover(coords[0], coords[1]);

        if (!pointers.has(e.pointerId)) return;
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (pointers.size === 2 && dragMode === 'pinch') {
          const pts = [...pointers.values()];
          const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          if (lastPinch && d > 0) {
            this.camState.dist = clamp(this.camState.dist * (lastPinch / d), 55, 1080);
            this.camGoal.dist = this.camState.dist;
          }
          lastPinch = d;
          moved = true;
          return;
        }

        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        if (Math.hypot(e.clientX - startX, e.clientY - startY) > 4) moved = true;

        if (dragMode === 'orbit') {
          this.camState.yaw -= dx * 0.0065;
          this.camState.pitch = clamp(this.camState.pitch + dy * 0.0055, 0.30, 1.53);
          this.camGoal.yaw = this.camState.yaw;
          this.camGoal.pitch = this.camState.pitch;
        } else if (dragMode === 'pan') {
          // Панорамирование по плоскости земли в координатах текущего поворота камеры
          const panSpeed = this.camState.dist * 0.00125;
          const cos = Math.cos(this.camState.yaw);
          const sin = Math.sin(this.camState.yaw);
          const rightX = cos;
          const rightZ = -sin;
          const fwdX = -sin;
          const fwdZ = -cos;
          this.camState.tx = clamp(this.camState.tx - dx * panSpeed * rightX + dy * panSpeed * fwdX, -HALF, HALF);
          this.camState.tz = clamp(this.camState.tz - dx * panSpeed * rightZ + dy * panSpeed * fwdZ, -HALF, HALF);
          this.camGoal.tx = this.camState.tx;
          this.camGoal.tz = this.camState.tz;
        }
      });

      const endPtr = (e) => {
        if (pointers.has(e.pointerId)) pointers.delete(e.pointerId);
        if (pointers.size < 2) lastPinch = null;
        if (pointers.size === 0) {
          const wasClick = !moved && dragMode === 'pan';
          dragMode = null;
          dom.style.cursor = '';
          if (wasClick && this.cb.onClick) {
            const coords = this.screenToMapCoords(e.clientX, e.clientY);
            if (coords) this.cb.onClick(coords[0], coords[1]);
          }
        }
      };
      dom.addEventListener('pointerup', endPtr);
      dom.addEventListener('pointercancel', endPtr);

      dom.addEventListener('wheel', (e) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
        this.camGoal.dist = clamp(this.camGoal.dist / factor, 55, 1080);
        this.flyActive = true;
      }, { passive: false });

      window.addEventListener('resize', () => this.resize());
    }

    resize() {
      const w = this.container.clientWidth || 1000;
      const h = this.container.clientHeight || 700;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    }

    updateAnimations(dt, elapsed) {
      // Движение трамвая №4 (туда-обратно по маршруту)
      if (this.tramCar && this.tramTotalLen > 0) {
        this.tramProgress = (this.tramProgress + dt * 22) % (this.tramTotalLen * 2);
        const d = this.tramProgress <= this.tramTotalLen
          ? this.tramProgress
          : (this.tramTotalLen * 2 - this.tramProgress);
        let seg = 0;
        while (seg < this.tramLens.length - 2 && this.tramLens[seg + 1] < d) seg++;
        const segLen = Math.max(0.001, this.tramLens[seg + 1] - this.tramLens[seg]);
        const t = (d - this.tramLens[seg]) / segLen;
        const a = this.tramPath[seg];
        const b = this.tramPath[seg + 1];
        this.tramCar.position.lerpVectors(a, b, t);
        const dir = b.clone().sub(a);
        this.tramCar.rotation.y = Math.atan2(dir.x, dir.z);
      }

      // Вращение винта Ми-8 «Сапсан» на Базе «Мара»
      if (this.rotorMesh) {
        this.rotorMesh.rotation.y += dt * 4.5;
      }

      // Пульсация маяков «Авангарда» и «Пепельной котельной»
      for (const b of this.animatedBeacons) {
        const p = 0.5 + 0.5 * Math.sin(elapsed * b.speed);
        if (b.pulseScale) {
          const s = 0.85 + p * 0.45;
          b.mesh.scale.set(s, s, s);
        } else if (b.baseOp) {
          b.mesh.material.opacity = b.baseOp * (0.65 + p * 0.5);
        }
      }

      // Лёгкое дыхание куполов ЕЛ
      if (this.elGroup.visible) {
        const wave = 0.85 + 0.25 * Math.sin(elapsed * 1.8);
        for (const item of this.elPulses) {
          item.dome.material.opacity = item.baseOp * wave;
        }
      }
    }

    startLoop() {
      const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const tick = () => {
        requestAnimationFrame(tick);
        const dt = Math.min(this.clock.getDelta(), 0.05);
        const elapsed = this.clock.elapsedTime;

        if (this.flyActive) {
          const k = 1 - Math.exp(-dt * 8.5);
          this.camState.tx += (this.camGoal.tx - this.camState.tx) * k;
          this.camState.tz += (this.camGoal.tz - this.camState.tz) * k;
          this.camState.dist += (this.camGoal.dist - this.camState.dist) * k;
          this.camState.yaw += (this.camGoal.yaw - this.camState.yaw) * k;
          this.camState.pitch += (this.camGoal.pitch - this.camState.pitch) * k;
          const diff = Math.abs(this.camState.tx - this.camGoal.tx) + Math.abs(this.camState.tz - this.camGoal.tz)
            + Math.abs(this.camState.dist - this.camGoal.dist) + Math.abs(this.camState.yaw - this.camGoal.yaw) * 50
            + Math.abs(this.camState.pitch - this.camGoal.pitch) * 50;
          if (diff < 0.25) {
            this.camState = { ...this.camGoal };
            this.flyActive = false;
          }
        }

        if (!reducedMotion) {
          this.updateAnimations(dt, elapsed);
        }
        this.updateCameraFromState();
        this.renderer.render(this.scene, this.camera);

        if (this.cb.onFrame) {
          this.cb.onFrame(this.camState);
        }
      };
      this.updateCameraFromState();
      requestAnimationFrame(tick);
    }
  }

  window.Yurievsk3DEngine = Yurievsk3DEngine;
})();
