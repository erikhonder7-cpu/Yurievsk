// 3D WebGL движок тактической карты Юрьевска v4 (Three.js, связный планарный город, минимализм «Нового Мира», 100% оффлайн)
(function () {
  'use strict';

  const THREE = window.THREE;
  const DATA = window.YURIEVSK_MAP_DATA;
  const GEO = window.YURIEVSK_CITY_GEO;
  const MAP_SIZE = DATA.meta.size; // 1024
  const HALF = MAP_SIZE / 2;       // 512

  // === ТРИ ТАКТИКО-АРХИТЕКТУРНЫЕ ТЕМЫ ===
  const THEMES = {
    // 1. «Новый Мир» — чистый тактико-архитектурный минимализм (как голокарта Cyberpunk по чёткости, но в графите, стали и латуни)
    newworld: {
      bg: 0x0b1118,
      fog: 0x0b1118,
      fogDensity: 0.00048,
      hemiSky: 0x9ec0e0,
      hemiGround: 0x1a2634,
      hemiInt: 1.15,
      sunColor: 0xfff0d8,
      sunInt: 1.18,
      sunPos: [360, 500, 260],
      fillColor: 0x5c8fbd,
      fillInt: 0.62,
      terrainForest: [0.068, 0.095, 0.122],
      terrainUrban: [0.094, 0.124, 0.158],
      terrainMarsh: [0.062, 0.106, 0.108],
      terrainBank: [0.078, 0.104, 0.130],
      apronColor: 0x0b1118,
      contourColor: 0x2a4056,
      contourOpacity: 0.46,
      waterColor: 0x071726,
      waterEmissive: 0x030c16,
      shoreColor: 0x458ac0,
      shoreOpacity: 0.80,
      marshColor: 0x0f2422,
      marshOpacity: 0.52,
      highwayColor: 0xdfa344,
      highwayCenter: 0xffebb8,
      highwayCasing: 0x080d13,
      avenueColor: 0x8aa4be,
      avenueCasing: 0x0a1017,
      streetColor: 0x33475c,
      railColor: 0x628eb0,
      tramColor: 0xf5be4f,
      bridgeDeck: 0x7a90a6,
      bridgeArch: 0xc2d5e8,
      trafficColor: 0xffe29e,
      // 5 стилей архитектуры с высокой читаемостью и мягким высветлением вершин высоток
      wallColors: [0x594840, 0x3d4e61, 0x43576e, 0x354352, 0x484440],
      roofColors: [0x785c4e, 0x556b82, 0x627c99, 0x485a6e, 0x5c5650],
      crownColor: 0x8bb6db,
      crownBoost: 0.34,
      edgeColor: 0x9ec9ed,
      edgeStrength: 0.55,
      roofEdgeStrength: 0.84,
      floorStrength: 0.24,
      bldgAlpha: 1.0,
      gridColor: 0x4b6a87,
      gridOpacity: 0.14,
    },
    // 2. «Гугл 3D» — светлый архитектурный 3D-атлас (Apple Maps / Mapbox Light 3D)
    google: {
      bg: 0xe3ecf2,
      fog: 0xe8eff4,
      fogDensity: 0.00032,
      hemiSky: 0xffffff,
      hemiGround: 0xc6d0d8,
      hemiInt: 1.22,
      sunColor: 0xfffaf0,
      sunInt: 1.20,
      sunPos: [380, 540, 240],
      fillColor: 0xb5d6f2,
      fillInt: 0.42,
      terrainForest: [0.83, 0.88, 0.82],
      terrainUrban: [0.91, 0.92, 0.94],
      terrainMarsh: [0.78, 0.86, 0.79],
      terrainBank: [0.87, 0.88, 0.88],
      apronColor: 0xdbe6db,
      contourColor: 0xaab8c4,
      contourOpacity: 0.42,
      waterColor: 0x8ac2eb,
      waterEmissive: 0x163854,
      shoreColor: 0x5a9ad0,
      shoreOpacity: 0.85,
      marshColor: 0xb5d4b6,
      marshOpacity: 0.52,
      highwayColor: 0xf4c254,
      highwayCenter: 0xfff4cf,
      highwayCasing: 0xc9932c,
      avenueColor: 0xffffff,
      avenueCasing: 0xbcc6d1,
      streetColor: 0xfbfcfd,
      railColor: 0x7b8896,
      tramColor: 0xd97706,
      bridgeDeck: 0xf3f5f7,
      bridgeArch: 0x64748b,
      trafficColor: 0xd97706,
      wallColors: [0xe6d8ce, 0xe5e9ee, 0xdfe6ee, 0xd6dce3, 0xe8e0d6],
      roofColors: [0xdcbba6, 0xf4f6f8, 0xf0f4f8, 0xe5e9ee, 0xe2d7c9],
      crownColor: 0xffffff,
      crownBoost: 0.16,
      edgeColor: 0x7c8d9e,
      edgeStrength: 0.30,
      roofEdgeStrength: 0.46,
      floorStrength: 0.14,
      bldgAlpha: 1.0,
      gridColor: 0x5c6f82,
      gridOpacity: 0.16,
    },
    // 3. «Око-16» — янтарный резонансный лидар-сканер
    oko: {
      bg: 0x070604,
      fog: 0x080704,
      fogDensity: 0.00050,
      hemiSky: 0xebb352,
      hemiGround: 0x171108,
      hemiInt: 0.98,
      sunColor: 0xffd070,
      sunInt: 1.08,
      sunPos: [320, 460, 260],
      fillColor: 0x8c601c,
      fillInt: 0.46,
      terrainForest: [0.068, 0.056, 0.038],
      terrainUrban: [0.098, 0.080, 0.052],
      terrainMarsh: [0.082, 0.070, 0.042],
      terrainBank: [0.078, 0.064, 0.042],
      apronColor: 0x080704,
      contourColor: 0x7a571e,
      contourOpacity: 0.58,
      waterColor: 0x120e07,
      waterEmissive: 0x080602,
      shoreColor: 0xc99030,
      shoreOpacity: 0.85,
      marshColor: 0x241c0e,
      marshOpacity: 0.52,
      highwayColor: 0xffbc49,
      highwayCenter: 0xffe8ad,
      highwayCasing: 0x140f07,
      avenueColor: 0xb88c3e,
      avenueCasing: 0x140f07,
      streetColor: 0x59441f,
      railColor: 0xa6834b,
      tramColor: 0xffd77a,
      bridgeDeck: 0x806232,
      bridgeArch: 0xf2b03e,
      trafficColor: 0xffd982,
      wallColors: [0x332614, 0x2b2111, 0x362a16, 0x261e10, 0x2e2413],
      roofColors: [0x4a381d, 0x3e3018, 0x4c3b1f, 0x362a16, 0x42331b],
      crownColor: 0xffc65c,
      crownBoost: 0.36,
      edgeColor: 0xffbd47,
      edgeStrength: 0.88,
      roofEdgeStrength: 1.12,
      floorStrength: 0.28,
      bldgAlpha: 0.85,
      gridColor: 0xe2a43b,
      gridOpacity: 0.20,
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

  // ЕДИНАЯ БЕЗОШИБОЧНАЯ ГЕОМЕТРИЯ ДОРОГ:
  // Подложка (casing), полотно (fill) и осевая (center) ВСЕГДА используют ОДНУ и ту же высоту рельефа hy
  // в каждом сечении — чёрные проплешины на склонах математически невозможны!
  function buildLayeredRoadMeshes(lines, joints, opts) {
    const {
      casingW, fillW, centerW, baseY,
      matCasing, matFill, matCenter, renderBase,
    } = opts;
    const sampleHalfW = Math.max(casingW || 0, fillW) * 0.55;

    const posCase = [], idxCase = [];
    const posFill = [], idxFill = [];
    const posCent = [], idxCent = [];
    let vCase = 0, vFill = 0, vCent = 0;

    function pushRibbon(dense, halfW, yDelta, posArr, idxArr, vOff) {
      for (let i = 0; i < dense.length; i++) {
        const d = dense[i];
        const lx = d.x + d.nx * halfW;
        const ly = d.y + d.ny * halfW;
        const rx = d.x - d.nx * halfW;
        const ry = d.y - d.ny * halfW;
        const hy = d.hy + yDelta;
        posArr.push(lx - HALF, hy, ly - HALF, rx - HALF, hy, ry - HALF);
        if (i < dense.length - 1) {
          const b = vOff + i * 2;
          idxArr.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
        }
      }
      return vOff + dense.length * 2;
    }

    for (const points of lines) {
      if (!points || points.length < 2) continue;
      const raw = [];
      for (let i = 0; i < points.length - 1; i++) {
        const a = points[i], b = points[i + 1];
        const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const steps = Math.max(1, Math.ceil(dist / 5));
        for (let s = 0; s < steps; s++) {
          const t = s / steps;
          raw.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        }
      }
      raw.push(points[points.length - 1]);

      const dense = [];
      for (let i = 0; i < raw.length; i++) {
        const p = raw[i];
        const prev = raw[Math.max(0, i - 1)];
        const next = raw[Math.min(raw.length - 1, i + 1)];
        let dx = next[0] - prev[0];
        let dy = next[1] - prev[1];
        const len = Math.hypot(dx, dy) || 1;
        dx /= len; dy /= len;
        const nx = -dy, ny = dx;

        // Вычисляем ОДНУ общую высоту сечения по полному габариту подложки!
        const hy = Math.max(
          0.32,
          sampleTerrainY(p[0], p[1]),
          sampleTerrainY(p[0] + nx * sampleHalfW, p[1] + ny * sampleHalfW),
          sampleTerrainY(p[0] - nx * sampleHalfW, p[1] - ny * sampleHalfW)
        ) + baseY;

        dense.push({ x: p[0], y: p[1], nx, ny, hy });
      }

      if (matCasing && casingW > 0) vCase = pushRibbon(dense, casingW * 0.5, 0.0, posCase, idxCase, vCase);
      if (matFill && fillW > 0) vFill = pushRibbon(dense, fillW * 0.5, 0.14, posFill, idxFill, vFill);
      if (matCenter && centerW > 0) vCent = pushRibbon(dense, centerW * 0.5, 0.22, posCent, idxCent, vCent);
    }

    // Круглые заглушки-стыки на всех перекрёстках, чтобы острые углы и примыкания сшивались идеально!
    if (joints && joints.length) {
      const SEGS = 10;
      const pushDisc = (mx, my, hy, radius, posArr, idxArr, vOff) => {
        const cx = mx - HALF, cz = my - HALF;
        posArr.push(cx, hy, cz);
        for (let k = 0; k < SEGS; k++) {
          const a = (k / SEGS) * Math.PI * 2;
          posArr.push(cx + Math.cos(a) * radius, hy, cz + Math.sin(a) * radius);
        }
        for (let k = 0; k < SEGS; k++) {
          const n = (k + 1) % SEGS;
          idxArr.push(vOff, vOff + 1 + n, vOff + 1 + k);
        }
        return vOff + 1 + SEGS;
      };

      for (const [mx, my] of joints) {
        const hy = Math.max(
          0.32,
          sampleTerrainY(mx, my),
          sampleTerrainY(mx + sampleHalfW, my),
          sampleTerrainY(mx - sampleHalfW, my),
          sampleTerrainY(mx, my + sampleHalfW),
          sampleTerrainY(mx, my - sampleHalfW)
        ) + baseY;
        if (matCasing && casingW > 0) vCase = pushDisc(mx, my, hy + 0.01, casingW * 0.52, posCase, idxCase, vCase);
        if (matFill && fillW > 0) vFill = pushDisc(mx, my, hy + 0.15, fillW * 0.52, posFill, idxFill, vFill);
      }
    }

    const group = new THREE.Group();
    const mkMesh = (pos, idx, mat, order) => {
      if (!pos.length) return;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat);
      m.renderOrder = order;
      group.add(m);
    };
    mkMesh(posCase, idxCase, matCasing, renderBase);
    mkMesh(posFill, idxFill, matFill, renderBase + 1);
    mkMesh(posCent, idxCent, matCenter, renderBase + 2);
    return group;
  }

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

  function addCadEdges(mesh, color = 0x9ec9ed, opacity = 0.58) {
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(mesh.geometry, 24),
      new THREE.LineBasicMaterial({ color, transparent: true, opacity })
    );
    mesh.add(edges);
    return edges;
  }

  // === МИНИМАЛИСТИЧНЫЙ ШЕЙДЕР ЗДАНИЙ (светящийся силуэт высоток + 1-пиксельные CAD-грани + 0% мыла!) ===
  const BLDG_VERT = `
    attribute float aStyle;
    attribute float aHeight;
    varying vec2 vUv;
    varying vec3 vLocalPos;
    varying vec3 vWorldNormal;
    varying float vStyle;
    varying float vHeight;
    varying float vFogDepth;

    void main() {
      vUv = uv;
      vLocalPos = position;
      vStyle = aStyle;
      vHeight = aHeight;

      mat4 instMat = instanceMatrix;
      vec4 worldPos = modelMatrix * instMat * vec4(position, 1.0);
      mat3 normalMat = mat3(modelMatrix) * mat3(instMat);
      vWorldNormal = normalize(normalMat * normal);

      vec4 mvPos = viewMatrix * worldPos;
      vFogDepth = -mvPos.z;
      gl_Position = projectionMatrix * mvPos;
    }
  `;

  const BLDG_FRAG = `
    uniform vec3 uWallColors[5];
    uniform vec3 uRoofColors[5];
    uniform vec3 uCrownColor;
    uniform float uCrownBoost;
    uniform vec3 uEdgeColor;
    uniform float uEdgeStrength;
    uniform float uRoofEdgeStrength;
    uniform float uFloorStrength;
    uniform vec3 uSunDir;
    uniform vec3 uSunColor;
    uniform vec3 uHemiSky;
    uniform vec3 uHemiGround;
    uniform vec3 uFogColor;
    uniform float uFogDensity;
    uniform float uAlpha;

    varying vec2 vUv;
    varying vec3 vLocalPos;
    varying vec3 vWorldNormal;
    varying float vStyle;
    varying float vHeight;
    varying float vFogDepth;

    vec3 pickColor(vec3 arr[5], int idx) {
      if (idx == 0) return arr[0];
      if (idx == 1) return arr[1];
      if (idx == 2) return arr[2];
      if (idx == 3) return arr[3];
      return arr[4];
    }

    void main() {
      int st = int(clamp(floor(vStyle + 0.5), 0.0, 4.0));
      vec3 N = normalize(vWorldNormal);
      float isRoof = smoothstep(0.55, 0.85, N.y);

      vec3 baseCol = mix(pickColor(uWallColors, st), pickColor(uRoofColors, st), isRoof);

      // Чёткое студийное архитектурное освещение (без «грязно-чёрных» провалов на теневых гранях)
      float ndl = max(dot(N, normalize(uSunDir)), 0.0);
      float hemi = N.y * 0.5 + 0.5;
      vec3 light = mix(uHemiGround, uHemiSky, hemi) * 0.82 + uSunColor * ndl * 0.65;

      // Контактное затемнение у самой земли + мягкое высветление вершин высоток (как на голокарте мегаполиса!)
      float ao = mix(0.66, 1.0, smoothstep(0.0, 0.42, vLocalPos.y));
      float hNorm = clamp((vHeight - 3.5) / 20.0, 0.0, 1.0);
      vec3 col = baseCol * light * ao;
      col = mix(col, uCrownColor, hNorm * uCrownBoost * smoothstep(0.25, 1.0, vLocalPos.y));

      // Антиалиасинговые 1-пиксельные CAD-рёбра крыш и углов
      vec2 edgeDist = min(vUv, 1.0 - vUv);
      vec2 fw = max(fwidth(vUv), vec2(0.0015));
      vec2 edgeMask2 = 1.0 - smoothstep(vec2(0.0), fw * 1.4, edgeDist);
      float edgeMask = max(edgeMask2.x, edgeMask2.y);

      float edgeAmt = mix(uEdgeStrength * 0.62, uRoofEdgeStrength, isRoof);
      float edgeFade = 1.0 - smoothstep(0.16, 0.36, max(fw.x, fw.y));
      col = mix(col, uEdgeColor, clamp(edgeMask * edgeAmt * edgeFade, 0.0, 0.90));

      // Тонкие межэтажные линии на близком зуме (0% муара на общем плане)
      if (isRoof < 0.5 && vHeight > 4.5 && uFloorStrength > 0.01) {
        float storyCoord = vLocalPos.y * (vHeight / 1.65);
        float fDeriv = fwidth(storyCoord);
        float closeFade = 1.0 - smoothstep(0.18, 0.50, fDeriv);
        if (closeFade > 0.01) {
          float frac = fract(storyCoord);
          float band = 1.0 - smoothstep(0.0, max(fDeriv * 1.15, 0.04), min(frac, 1.0 - frac));
          col = mix(col, uEdgeColor, band * uFloorStrength * closeFade * 0.55);
        }
      }

      // Бесшовное растворение в атмосферной дымке горизонта
      float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
      col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

      gl_FragColor = vec4(col, uAlpha);
    }
  `;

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

      this.camState = {
        tx: -6,
        tz: 14,
        dist: 640,
        yaw: -0.24,
        pitch: 0.78,
      };
      this.camGoal = { ...this.camState };
      this.flyActive = false;

      this.initScene();
      this.buildTerrain();
      this.buildContours();
      this.buildWaterAndMarshes();
      this.buildRoadsAndRail();
      this.buildTrafficPulses();
      this.buildBridges();
      this.buildBuildings();
      this.buildHeroLandmarks();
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
      this.camera = new THREE.PerspectiveCamera(40, w / h, 4, 4200);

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

      this.hemiLight = new THREE.HemisphereLight(0x9ec0e0, 0x1a2634, 1.15);
      this.scene.add(this.hemiLight);

      this.sunLight = new THREE.DirectionalLight(0xfff0d8, 1.18);
      this.sunLight.position.set(360, 500, 260);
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

      this.fillLight = new THREE.DirectionalLight(0x5c8fbd, 0.62);
      this.fillLight.position.set(-380, 240, -320);
      this.scene.add(this.fillLight);

      this.raycaster = new THREE.Raycaster();
      this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -2.5);
      this.clock = new THREE.Clock();
    }

    buildTerrain() {
      const N = GEO.gridN;
      const geom = new THREE.PlaneGeometry(MAP_SIZE, MAP_SIZE, N - 1, N - 1);
      geom.rotateX(-Math.PI / 2);

      const pos = geom.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      this.terrainVertexZone = new Uint8Array(pos.count);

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
        roughness: 0.94,
        metalness: 0.04,
        transparent: false,
        opacity: 1,
      });

      this.terrainMesh = new THREE.Mesh(geom, this.terrainMat);
      this.terrainMesh.receiveShadow = true;
      this.terrainMesh.renderOrder = 0;
      this.scene.add(this.terrainMesh);

      // Бесшовный внешний горизонт из 4 рамочных полос строго за границей ±512 на y=0.0 (0% z-fighting, 0% шва!)
      this.apronMat = new THREE.MeshStandardMaterial({
        color: 0x11181f,
        roughness: 0.94,
        metalness: 0.04,
      });
      this.apronMesh = new THREE.Group();
      const FAR = 3200;
      const mkStrip = (w, d, cx, cz) => {
        const g = new THREE.PlaneGeometry(w, d);
        g.rotateX(-Math.PI / 2);
        const m = new THREE.Mesh(g, this.apronMat);
        m.position.set(cx, 0.0, cz);
        this.apronMesh.add(m);
      };
      mkStrip(MAP_SIZE + FAR * 2, FAR, 0, -(HALF + FAR / 2));  // Север
      mkStrip(MAP_SIZE + FAR * 2, FAR, 0, (HALF + FAR / 2));   // Юг
      mkStrip(FAR, MAP_SIZE, -(HALF + FAR / 2), 0);            // Запад
      mkStrip(FAR, MAP_SIZE, (HALF + FAR / 2), 0);             // Восток
      this.scene.add(this.apronMesh);
    }

    recolorTerrain(theme) {
      const colAttr = this.terrainMesh.geometry.attributes.color;
      const map = [theme.terrainForest, theme.terrainUrban, theme.terrainMarsh, theme.terrainBank];
      for (let i = 0; i < this.terrainVertexZone.length; i++) {
        const c = map[this.terrainVertexZone[i]];
        colAttr.setXYZ(i, c[0], c[1], c[2]);
      }
      colAttr.needsUpdate = true;
      // Совпадающий по RGB-цвету и свету бесконечный горизонт вокруг рельефа!
      this.apronMat.color.setRGB(theme.terrainForest[0], theme.terrainForest[1], theme.terrainForest[2]);
    }

    buildContours() {
      const c = GEO.contours;
      if (!c || !c.length) return;
      const positions = new Float32Array((c.length / 2) * 3);
      let j = 0;
      for (let i = 0; i < c.length; i += 4) {
        const x1 = c[i], y1 = c[i + 1], x2 = c[i + 2], y2 = c[i + 3];
        const h1 = Math.max(0.18, sampleTerrainY(x1, y1)) + 0.14;
        const h2 = Math.max(0.18, sampleTerrainY(x2, y2)) + 0.14;
        positions[j++] = x1 - HALF; positions[j++] = h1; positions[j++] = y1 - HALF;
        positions[j++] = x2 - HALF; positions[j++] = h2; positions[j++] = y2 - HALF;
      }
      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      this.contourMat = new THREE.LineBasicMaterial({ color: 0x2a4056, transparent: true, opacity: 0.46 });
      this.contourLines = new THREE.LineSegments(geom, this.contourMat);
      this.contourLines.renderOrder = 2;
      this.scene.add(this.contourLines);
    }

    buildWaterAndMarshes() {
      this.waterGroup = new THREE.Group();
      this.waterMat = new THREE.MeshStandardMaterial({
        color: 0x071726,
        emissive: 0x030c16,
        roughness: 0.18,
        metalness: 0.34,
      });
      this.shoreMat = new THREE.LineBasicMaterial({ color: 0x458ac0, transparent: true, opacity: 0.80 });

      const shorePositions = [];
      for (const wp of GEO.waterPolys) {
        const m = createFlatPoly(wp, 0.05, this.waterMat);
        if (m) {
          m.receiveShadow = true;
          m.renderOrder = 1;
          this.waterGroup.add(m);
        }
        for (let i = 0; i < wp.length; i++) {
          const a = wp[i];
          const b = wp[(i + 1) % wp.length];
          shorePositions.push(a[0] - HALF, 0.20, a[1] - HALF, b[0] - HALF, 0.20, b[1] - HALF);
        }
      }
      if (shorePositions.length) {
        const sg = new THREE.BufferGeometry();
        sg.setAttribute('position', new THREE.Float32BufferAttribute(shorePositions, 3));
        const sl = new THREE.LineSegments(sg, this.shoreMat);
        sl.renderOrder = 2;
        this.waterGroup.add(sl);
      }
      this.scene.add(this.waterGroup);

      this.marshGroup = new THREE.Group();
      this.marshMat = new THREE.MeshStandardMaterial({
        color: 0x0f2422,
        roughness: 0.9,
        transparent: true,
        opacity: 0.52,
      });
      for (const mp of GEO.marshPolys) {
        const m = createFlatPoly(mp, 0.55, this.marshMat);
        if (m) this.marshGroup.add(m);
      }
      this.scene.add(this.marshGroup);
    }

    buildRoadsAndRail() {
      this.roadsGroup = new THREE.Group();
      this.transportOverlayGroup = new THREE.Group();

      const pOff = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 };
      this.matStreet = new THREE.MeshBasicMaterial({ color: 0x33475c, ...pOff });
      this.matAvCasing = new THREE.MeshBasicMaterial({ color: 0x0a1017, ...pOff });
      this.matAvFill = new THREE.MeshBasicMaterial({ color: 0x8aa4be, ...pOff });
      this.matHwCasing = new THREE.MeshBasicMaterial({ color: 0x080d13, ...pOff });
      this.matHwFill = new THREE.MeshBasicMaterial({ color: 0xdfa344, ...pOff });
      this.matHwCenter = new THREE.MeshBasicMaterial({ color: 0xffebb8, transparent: true, opacity: 0.72, ...pOff });
      this.matRail = new THREE.MeshBasicMaterial({ color: 0x628eb0, ...pOff });
      this.matTram = new THREE.MeshBasicMaterial({ color: 0xf5be4f, ...pOff });

      // 1. Квартальные улицы (деликатная тонкая сетка)
      this.roadsGroup.add(buildLayeredRoadMeshes(GEO.roads.streets, null, {
        casingW: 0, fillW: 1.0, centerW: 0, baseY: 0.34,
        matFill: this.matStreet, renderBase: 3,
      }));

      // 2. Проспекты и набережные (единая высота подложки и полотна + круглые стыки перекрёстков!)
      this.roadsGroup.add(buildLayeredRoadMeshes(GEO.roads.avenues, GEO.roads.jointsAv, {
        casingW: 2.75, fillW: 1.85, centerW: 0, baseY: 0.50,
        matCasing: this.matAvCasing, matFill: this.matAvFill, renderBase: 5,
      }));

      // 3. Главные магистрали и развязки-кольца (единая высота + светлая осевая + стыки!)
      this.roadsGroup.add(buildLayeredRoadMeshes(GEO.roads.highways, GEO.roads.jointsHw, {
        casingW: 4.5, fillW: 3.15, centerW: 0.42, baseY: 0.72,
        matCasing: this.matHwCasing, matFill: this.matHwFill, matCenter: this.matHwCenter, renderBase: 8,
      }));
      this.scene.add(this.roadsGroup);

      // 4. Ж/д магистраль и ветки
      const railLines = Array.isArray(GEO.rail[0][0]) ? GEO.rail : [GEO.rail];
      this.transportOverlayGroup.add(buildLayeredRoadMeshes(railLines, null, {
        casingW: 0, fillW: 1.65, centerW: 0, baseY: 0.86,
        matFill: this.matRail, renderBase: 11,
      }));

      // 5. Трамвай №4 — строго по реальному графу проспектов (алгоритм Дейкстры!)
      const tramPts = (GEO.tramRoute && GEO.tramRoute.length >= 2) ? GEO.tramRoute : DATA.routes.tram.points;
      this.transportOverlayGroup.add(buildLayeredRoadMeshes([tramPts], null, {
        casingW: 0, fillW: 1.35, centerW: 0, baseY: 1.02,
        matFill: this.matTram, renderBase: 12,
      }));

      // Живой вагон трамвая №4 (маршрут Лекса Морозова с фиолетовым индикатором)
      this.tramPath = tramPts.map(([x, y]) => mapToWorld(x, y, 1.85));
      this.tramLens = [0];
      for (let i = 1; i < this.tramPath.length; i++) {
        this.tramLens.push(this.tramLens[i - 1] + this.tramPath[i].distanceTo(this.tramPath[i - 1]));
      }
      this.tramTotalLen = this.tramLens[this.tramLens.length - 1];
      this.tramProgress = 0;

      const tramGroup = new THREE.Group();
      const tramBody = new THREE.Mesh(
        new THREE.BoxGeometry(2.0, 1.7, 5.8),
        new THREE.MeshBasicMaterial({ color: 0xf5be4f })
      );
      const tramBeacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.9, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xc084fc })
      );
      tramBeacon.position.set(0, 1.4, 0);
      tramGroup.add(tramBody, tramBeacon);
      this.tramCar = tramGroup;
      this.transportOverlayGroup.add(tramGroup);

      this.scene.add(this.transportOverlayGroup);
    }

    buildTrafficPulses() {
      this.trafficPaths = [];
      const pool = [...GEO.roads.highways, ...GEO.roads.avenues];
      for (const pts of pool) {
        if (!pts || pts.length < 3) continue;
        const wpts = pts.map(([x, y]) => mapToWorld(x, y, 1.2));
        const lens = [0];
        for (let i = 1; i < wpts.length; i++) {
          lens.push(lens[i - 1] + wpts[i].distanceTo(wpts[i - 1]));
        }
        const total = lens[lens.length - 1];
        if (total > 42) this.trafficPaths.push({ wpts, lens, total });
      }

      const COUNT = 160;
      this.trafficAgents = [];
      const posArr = new Float32Array(COUNT * 3);
      for (let i = 0; i < COUNT; i++) {
        const pi = i % Math.max(1, this.trafficPaths.length);
        this.trafficAgents.push({
          pi,
          phase: (i * 0.6180339) % 1.0,
          speed: 18 + (i % 7) * 4.5,
          dir: i % 2 === 0 ? 1 : -1,
        });
      }
      this.trafficGeom = new THREE.BufferGeometry();
      this.trafficGeom.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
      this.trafficMat = new THREE.PointsMaterial({
        color: 0xffe29e,
        size: 3.1,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      });
      this.trafficPoints = new THREE.Points(this.trafficGeom, this.trafficMat);
      this.scene.add(this.trafficPoints);
    }

    buildBridges() {
      this.bridgesGroup = new THREE.Group();
      this.matBridgeDeck = new THREE.MeshStandardMaterial({ color: 0x7a90a6, roughness: 0.55 });
      this.matBridgeArch = new THREE.MeshStandardMaterial({ color: 0xc2d5e8, roughness: 0.35, metalness: 0.45 });
      const pierMat = new THREE.MeshStandardMaterial({ color: 0x263442, roughness: 0.88 });
      const lampMat = new THREE.MeshBasicMaterial({ color: 0xffe29e });

      DATA.bridges.forEach((br, idx) => {
        const y1 = Math.max(0.6, sampleTerrainY(br.p1[0], br.p1[1])) + 0.34;
        const y2 = Math.max(0.6, sampleTerrainY(br.p2[0], br.p2[1])) + 0.34;
        const p1 = new THREE.Vector3(br.p1[0] - HALF, y1, br.p1[1] - HALF);
        const p2 = new THREE.Vector3(br.p2[0] - HALF, y2, br.p2[1] - HALF);
        const mid = p1.clone().add(p2).multiplyScalar(0.5);
        const dx = p2.x - p1.x;
        const dz = p2.z - p1.z;
        const horizLen = Math.hypot(dx, dz);
        const yaw = Math.atan2(dx, dz);
        const slopePitch = Math.atan2(y1 - y2, horizLen);
        // Точная длина заподлицо с набережными и кольцами (без выступающих торцов и без зазоров!)
        const deckLen = Math.hypot(horizLen, y2 - y1) + 0.8;

        const g = new THREE.Group();
        const deck = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.7, deckLen), this.matBridgeDeck);
        deck.position.set(mid.x, mid.y, mid.z);
        deck.rotation.order = 'YXZ';
        deck.rotation.y = yaw;
        deck.rotation.x = slopePitch;
        deck.castShadow = true;
        deck.receiveShadow = true;
        addCadEdges(deck, 0xb8d4ee, 0.45);
        g.add(deck);

        // Опоры в русле Оки
        for (const t of [0.3, 0.5, 0.7]) {
          const px = p1.x + dx * t;
          const pz = p1.z + dz * t;
          const py = y1 + (y2 - y1) * t;
          const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.35, py + 2.2, 8), pierMat);
          pier.position.set(px, (py - 2.0) / 2, pz);
          g.add(pier);
        }

        // Стальные арки на Купчинском (idx=2) и Южном (idx=4) мостах
        if (idx === 2 || idx === 4) {
          const archCurve = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(0, 0, -horizLen * 0.42),
            new THREE.Vector3(0, 9.5, 0),
            new THREE.Vector3(0, 0, horizLen * 0.42)
          );
          for (const side of [-2.15, 2.15]) {
            const arch = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 20, 0.42, 6, false), this.matBridgeArch);
            arch.position.set(mid.x, mid.y + 0.6, mid.z);
            arch.rotation.order = 'YXZ';
            arch.rotation.y = yaw;
            arch.rotation.x = slopePitch;
            arch.translateX(side);
            g.add(arch);
          }
        }

        for (const t of [0.22, 0.5, 0.78]) {
          const orb = new THREE.Mesh(new THREE.SphereGeometry(0.48, 6, 6), lampMat);
          orb.position.set(p1.x + dx * t, y1 + (y2 - y1) * t + 1.35, p1.z + dz * t);
          g.add(orb);
        }

        this.bridgesGroup.add(g);
      });
      this.scene.add(this.bridgesGroup);
    }

    buildBuildings() {
      const list = GEO.buildings;
      const count = list.length;

      const unitBox = new THREE.BoxGeometry(1, 1, 1);
      unitBox.translate(0, 0.5, 0);

      const styles = new Float32Array(count);
      const heights = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        heights[i] = list[i][4];
        styles[i] = list[i][6] || 0;
      }
      unitBox.setAttribute('aStyle', new THREE.InstancedBufferAttribute(styles, 1));
      unitBox.setAttribute('aHeight', new THREE.InstancedBufferAttribute(heights, 1));

      this.bldgUniforms = {
        uWallColors: { value: [0, 0, 0, 0, 0].map(() => new THREE.Color()) },
        uRoofColors: { value: [0, 0, 0, 0, 0].map(() => new THREE.Color()) },
        uCrownColor: { value: new THREE.Color(0x8bb6db) },
        uCrownBoost: { value: 0.34 },
        uEdgeColor: { value: new THREE.Color(0x9ec9ed) },
        uEdgeStrength: { value: 0.55 },
        uRoofEdgeStrength: { value: 0.84 },
        uFloorStrength: { value: 0.24 },
        uSunDir: { value: new THREE.Vector3(360, 500, 260).normalize() },
        uSunColor: { value: new THREE.Color(0xfff0d8) },
        uHemiSky: { value: new THREE.Color(0x9ec0e0) },
        uHemiGround: { value: new THREE.Color(0x1a2634) },
        uFogColor: { value: new THREE.Color(0x0b1118) },
        uFogDensity: { value: 0.00048 },
        uAlpha: { value: 1.0 },
      };

      this.bldgShaderMat = new THREE.ShaderMaterial({
        uniforms: this.bldgUniforms,
        vertexShader: BLDG_VERT,
        fragmentShader: BLDG_FRAG,
        transparent: false,
        depthWrite: true,
        extensions: { derivatives: true },
      });

      const im = new THREE.InstancedMesh(unitBox, this.bldgShaderMat, count);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < count; i++) {
        const [mx, my, bw, bd, bh, rot] = list[i];
        const gy = Math.max(0.25, sampleTerrainY(mx, my)) - 0.55;
        dummy.position.set(mx - HALF, gy, my - HALF);
        dummy.rotation.set(0, rot, 0);
        dummy.scale.set(bw, bh, bd);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
      im.frustumCulled = false;
      this.buildingsMesh = im;
      this.scene.add(im);
    }

    buildHeroLandmarks() {
      this.heroGroup = new THREE.Group();
      this.animatedBeacons = [];
      this.rotorMesh = null;

      // 1. САРКОФАГ СТАДИОНА «АВАНГАРД» (368, 396) — строгий бруталистский купол строго внутри кольца R=40.5
      {
        const g = new THREE.Group();
        g.position.copy(mapToWorld(368, 396, 0));

        const plinth = new THREE.Mesh(
          new THREE.CylinderGeometry(31, 32.5, 2.2, 24),
          new THREE.MeshStandardMaterial({ color: 0x202a34, roughness: 0.85 })
        );
        plinth.position.y = 1.1;
        addCadEdges(plinth, 0xe05246, 0.55);
        g.add(plinth);

        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(20.5, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.52),
          new THREE.MeshStandardMaterial({ color: 0x2a3440, roughness: 0.6, metalness: 0.35, flatShading: true })
        );
        dome.scale.set(1.12, 0.72, 0.96);
        dome.position.y = 1.8;
        addCadEdges(dome, 0xf0786c, 0.72);
        g.add(dome);

        const coreRing = new THREE.Mesh(
          new THREE.RingGeometry(21.5, 23.8, 32),
          new THREE.MeshBasicMaterial({ color: 0xe05246, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
        );
        coreRing.rotation.x = -Math.PI / 2;
        coreRing.position.y = 2.35;
        g.add(coreRing);
        this.animatedBeacons.push({ mesh: coreRing, baseOp: 0.72, speed: 2.2 });

        // 4 стройные иглы-вышки дренажа ЕЛ
        const towerMat = new THREE.MeshStandardMaterial({ color: 0x56687a, metalness: 0.5, roughness: 0.45 });
        const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff493d });
        for (const [dx, dz] of [[-23, -20], [23, -20], [-23, 20], [23, 20]]) {
          const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 1.25, 23, 6), towerMat);
          tw.position.set(dx, 12.5, dz);
          addCadEdges(tw, 0x9ec9ed, 0.4);
          g.add(tw);
          const bc = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 8), beaconMat);
          bc.position.set(dx, 24.4, dz);
          g.add(bc);
          this.animatedBeacons.push({ mesh: bc, pulseScale: true, speed: 3.0 });
        }
        this.heroGroup.add(g);
      }

      // 2. ЗМЕИНЫЙ ЯР И ХРАМ ОЧИЩЕНИЯ (524, 582) — строгий минималистичный белокаменный ансамбль внутри кольца R=22.5!
      {
        const g = new THREE.Group();
        g.position.copy(mapToWorld(524, 582, 0));

        // Ступенчатый октагональный бастион городища (строго меньше кольца R=22.5 -> R=16.5!)
        const bast = new THREE.Mesh(
          new THREE.CylinderGeometry(15.2, 16.8, 3.0, 8),
          new THREE.MeshStandardMaterial({ color: 0x3b4856, roughness: 0.82 })
        );
        bast.position.y = 1.5;
        addCadEdges(bast, 0xe8cc8c, 0.65);
        g.add(bast);

        const court = new THREE.Mesh(
          new THREE.CylinderGeometry(11.5, 12.2, 1.4, 8),
          new THREE.MeshStandardMaterial({ color: 0x526070, roughness: 0.78 })
        );
        court.position.y = 3.5;
        addCadEdges(court, 0xf2dda8, 0.5);
        g.add(court);

        // Лаконичный многоярусный силуэт Храма Очищения в светлом архитектурном камне
        const navMat = new THREE.MeshStandardMaterial({ color: 0xd6d2c7, roughness: 0.68 });
        const nav1 = new THREE.Mesh(new THREE.BoxGeometry(8.5, 7.5, 8.5), navMat);
        nav1.position.y = 7.8;
        addCadEdges(nav1, 0xffffff, 0.55);
        g.add(nav1);

        const nav2 = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.2, 5.5, 8), navMat);
        nav2.position.y = 14.2;
        addCadEdges(nav2, 0xffffff, 0.45);
        g.add(nav2);

        const spire = new THREE.Mesh(
          new THREE.ConeGeometry(2.6, 8.5, 8),
          new THREE.MeshStandardMaterial({ color: 0xe6b64c, emissive: 0x453007, metalness: 0.72, roughness: 0.25 })
        );
        spire.position.y = 21.0;
        addCadEdges(spire, 0xffe4a0, 0.5);
        g.add(spire);
        this.heroGroup.add(g);
      }

      // 3. БАЗА «МАРА» — ФИЛИАЛ №4 «НОВОГО МИРА» (922, 768)
      {
        const g = new THREE.Group();
        g.position.copy(mapToWorld(922, 768, 0));

        const pad = new THREE.Mesh(
          new THREE.CylinderGeometry(58, 60, 1.4, 6),
          new THREE.MeshStandardMaterial({ color: 0x1a242e, roughness: 0.88 })
        );
        pad.position.y = 0.4;
        addCadEdges(pad, 0x7dd3fc, 0.6);
        g.add(pad);

        const wallMat = new THREE.MeshStandardMaterial({ color: 0x3f4f60, side: THREE.DoubleSide, roughness: 0.8 });
        const outerWall = new THREE.Mesh(new THREE.CylinderGeometry(57, 57, 3.6, 6, 1, true), wallMat);
        outerWall.position.y = 1.8;
        addCadEdges(outerWall, 0x7dd3fc, 0.55);
        g.add(outerWall);

        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
          const tx = Math.cos(a) * 56;
          const tz = Math.sin(a) * 56;
          const tw = new THREE.Mesh(new THREE.BoxGeometry(2.8, 10.2, 2.8), wallMat);
          tw.position.set(tx, 5.1, tz);
          addCadEdges(tw, 0x7dd3fc, 0.6);
          g.add(tw);
          const l = new THREE.Mesh(new THREE.SphereGeometry(0.75, 6, 6), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
          l.position.set(tx, 10.8, tz);
          g.add(l);
        }

        const hqMat = new THREE.MeshStandardMaterial({ color: 0x45586b, roughness: 0.6 });
        const specs = [
          [0, -4, 22, 16, 17],
          [-24, -14, 15, 11, 11],
          [24, -12, 16, 11, 12],
          [-22, 16, 18, 12, 9.5],
          [20, 18, 16, 10, 10.5],
          [0, -28, 20, 9, 9],
        ];
        for (const [bx, bz, bw, bd, bh] of specs) {
          const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), hqMat);
          m.position.set(bx, bh / 2 + 0.9, bz);
          addCadEdges(m, 0xa8d4f2, 0.68);
          g.add(m);
        }

        const domeMat = new THREE.MeshStandardMaterial({ color: 0xdce6f0, roughness: 0.4 });
        for (const [rx, rz] of [[-12, -26], [14, -26]]) {
          const rd = new THREE.Mesh(new THREE.SphereGeometry(3.8, 12, 10), domeMat);
          rd.position.set(rx, 4.4, rz);
          g.add(rd);
        }

        const heliPad = new THREE.Mesh(
          new THREE.CylinderGeometry(10.5, 10.5, 0.4, 24),
          new THREE.MeshStandardMaterial({ color: 0x161f28, roughness: 0.85 })
        );
        heliPad.position.set(0, 1.15, 30);
        g.add(heliPad);

        const heliRing = new THREE.Mesh(
          new THREE.RingGeometry(8.0, 9.0, 24),
          new THREE.MeshBasicMaterial({ color: 0xdfa344, side: THREE.DoubleSide })
        );
        heliRing.rotation.x = -Math.PI / 2;
        heliRing.position.set(0, 1.42, 30);
        g.add(heliRing);

        const heliBody = new THREE.Mesh(
          new THREE.BoxGeometry(2.8, 2.4, 8.5),
          new THREE.MeshStandardMaterial({ color: 0x202a34, roughness: 0.4, metalness: 0.45 })
        );
        heliBody.position.set(0, 2.9, 30);
        g.add(heliBody);
        const rotor = new THREE.Mesh(
          new THREE.BoxGeometry(12.5, 0.25, 0.6),
          new THREE.MeshStandardMaterial({ color: 0xb0c8de })
        );
        rotor.position.set(0, 4.5, 30);
        this.rotorMesh = rotor;
        g.add(rotor);

        const shield = new THREE.Mesh(
          new THREE.SphereGeometry(62, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
          new THREE.MeshBasicMaterial({ color: 0x52b778, transparent: true, opacity: 0.10, wireframe: true })
        );
        g.add(shield);
        this.heroGroup.add(g);
      }

      // 4. КЛУБ «КАРТЫ И КОСТИ» (568, 512) — строгий ступенчатый неоклассический монолит с латунной кромкой
      {
        const g = new THREE.Group();
        g.position.copy(mapToWorld(568, 512, 0));
        const base = new THREE.Mesh(
          new THREE.BoxGeometry(11.5, 7.2, 14.0),
          new THREE.MeshStandardMaterial({ color: 0x3b302a, roughness: 0.65 })
        );
        base.position.y = 3.6;
        addCadEdges(base, 0xe8bc60, 0.72);
        g.add(base);
        const upper = new THREE.Mesh(
          new THREE.BoxGeometry(8.4, 3.6, 10.6),
          new THREE.MeshStandardMaterial({ color: 0x4d3d33, roughness: 0.6 })
        );
        upper.position.y = 9.0;
        addCadEdges(upper, 0xf5cd74, 0.78);
        g.add(upper);
        this.heroGroup.add(g);
      }

      // 5. ГОРБОЛЬНИЦА №1 ИМ. КУПЧИНА (554, 418) — П-образный монументальный комплекс
      {
        const g = new THREE.Group();
        g.position.copy(mapToWorld(554, 418, 0));
        const mat = new THREE.MeshStandardMaterial({ color: 0x69453c, roughness: 0.76 });
        for (const [x, y, z, w, h, d] of [
          [0, 5.0, -4.5, 16, 10.0, 5.2],
          [-5.6, 4.6, 1.5, 4.8, 9.2, 10.5],
          [5.6, 4.6, 1.5, 4.8, 9.2, 10.5],
        ]) {
          const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
          m.position.set(x, y, z);
          addCadEdges(m, 0xd4a496, 0.55);
          g.add(m);
        }
        this.heroGroup.add(g);
      }

      // 6. ТЭЦ-2 (776, 366)
      {
        const g = new THREE.Group();
        g.position.copy(mapToWorld(776, 366, 0));
        const ctMat = new THREE.MeshStandardMaterial({ color: 0x536375, roughness: 0.8 });
        for (const [cx, cz] of [[-8.0, -4], [8.0, -4]]) {
          const ct = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 7.2, 17, 14), ctMat);
          ct.position.set(cx, 8.5, cz);
          addCadEdges(ct, 0xa2c0db, 0.45);
          g.add(ct);
        }
        const stack = new THREE.Mesh(
          new THREE.CylinderGeometry(0.95, 2.0, 34, 10),
          new THREE.MeshStandardMaterial({ color: 0x944841, roughness: 0.72 })
        );
        stack.position.set(0, 17, 8.5);
        g.add(stack);
        this.heroGroup.add(g);
      }

      // 7. ХИМКОМБИНАТ (246, 468)
      {
        const g = new THREE.Group();
        g.position.copy(mapToWorld(246, 468, 0));
        const indMat = new THREE.MeshStandardMaterial({ color: 0x404e5d, roughness: 0.78 });
        const tankMat = new THREE.MeshStandardMaterial({ color: 0x8da0b2, metalness: 0.35, roughness: 0.45 });
        const hall = new THREE.Mesh(new THREE.BoxGeometry(19, 8.5, 11), indMat);
        hall.position.set(-2.5, 4.25, -6.5);
        addCadEdges(hall, 0x9ec4e4, 0.5);
        g.add(hall);
        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < 3; c++) {
            const tk = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 7.2, 12), tankMat);
            tk.position.set(-8.5 + c * 7.5, 3.6, 5.5 + r * 7.5);
            g.add(tk);
          }
        }
        const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.6, 28, 8), indMat);
        ch.position.set(11, 14, -6.5);
        g.add(ch);
        this.heroGroup.add(g);
      }

      // 8. ЗАБРОШЕННЫЙ АЭРОДРОМ ИМ. ВОРОНОВА (232, 134)
      {
        const g = new THREE.Group();
        g.position.copy(mapToWorld(232, 134, 0.45));
        g.rotation.y = -0.36;
        const rwy = new THREE.Mesh(
          new THREE.BoxGeometry(10.0, 0.4, 124),
          new THREE.MeshStandardMaterial({ color: 0x26313d, roughness: 0.88 })
        );
        addCadEdges(rwy, 0x89a8c4, 0.55);
        g.add(rwy);
        const taxi = new THREE.Mesh(
          new THREE.BoxGeometry(3.0, 0.35, 106),
          new THREE.MeshStandardMaterial({ color: 0x2e3b48, roughness: 0.88 })
        );
        taxi.position.set(-10.0, 0, 0);
        g.add(taxi);
        const stripeMat = new THREE.MeshBasicMaterial({ color: 0xe2eaf2 });
        for (let z = -52; z <= 52; z += 14) {
          const st = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 5.5), stripeMat);
          st.position.set(0, 0.1, z);
          g.add(st);
        }
        const hangMat = new THREE.MeshStandardMaterial({ color: 0x485869, roughness: 0.78 });
        for (const z of [-34, -11, 12, 35]) {
          const h = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 4.8, 10.5, 10, 1, false, 0, Math.PI), hangMat);
          h.rotation.z = Math.PI / 2;
          h.rotation.y = Math.PI / 2;
          h.position.set(-17.5, 0.2, z);
          addCadEdges(h, 0x9ec4e4, 0.48);
          g.add(h);
        }
        this.heroGroup.add(g);
      }

      // 9. ЮЖНЫЙ РЕЧНОЙ ПОРТ (616, 734 — СТРОГО НА БЕРЕГУ ОКИ С БЕТОННЫМ ПРИЧАЛОМ И КРАНАМИ У ВОДЫ!)
      {
        const g = new THREE.Group();
        g.position.set(616 - HALF, 0.4, 734 - HALF);
        g.rotation.y = -0.68; // Вдоль южного берега Оки!
        const quay = new THREE.Mesh(
          new THREE.BoxGeometry(10, 2.2, 46),
          new THREE.MeshStandardMaterial({ color: 0x3b4958, roughness: 0.85 })
        );
        quay.position.set(0, 1.1, 0);
        addCadEdges(quay, 0x96b8d6, 0.55);
        g.add(quay);
        const craneMat = new THREE.MeshStandardMaterial({ color: 0xdf8d3a, roughness: 0.5, metalness: 0.42 });
        for (let i = 0; i < 4; i++) {
          const cg = new THREE.Group();
          cg.position.set(1.5, 2.2, -16 + i * 10.8);
          const mast = new THREE.Mesh(new THREE.BoxGeometry(1.4, 14, 1.4), craneMat);
          mast.position.y = 7;
          const boom = new THREE.Mesh(new THREE.BoxGeometry(14, 1.0, 0.9), craneMat);
          boom.position.set(4.5, 13.5, 0);
          boom.rotation.z = 0.32;
          cg.add(mast, boom);
          g.add(cg);
        }
        this.heroGroup.add(g);
      }

      // 10. «ПЕПЕЛЬНАЯ КОТЕЛЬНАЯ» (408, 698)
      {
        const g = new THREE.Group();
        g.position.copy(mapToWorld(408, 698, 0));
        const bh = new THREE.Mesh(
          new THREE.BoxGeometry(11, 7.0, 9.0),
          new THREE.MeshStandardMaterial({ color: 0x3a2a2c, roughness: 0.82 })
        );
        bh.position.y = 3.5;
        addCadEdges(bh, 0xe05246, 0.65);
        const chim = new THREE.Mesh(
          new THREE.CylinderGeometry(0.8, 1.4, 22, 8),
          new THREE.MeshStandardMaterial({ color: 0x4d3638, roughness: 0.82 })
        );
        chim.position.set(4.2, 11, -2.2);
        const ember = new THREE.Mesh(
          new THREE.SphereGeometry(1.35, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xe05246 })
        );
        ember.position.set(4.2, 22.8, -2.2);
        this.animatedBeacons.push({ mesh: ember, pulseScale: true, speed: 2.5 });
        g.add(bh, chim, ember);
        this.heroGroup.add(g);
      }

      this.scene.add(this.heroGroup);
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
            pts3.push(mapToWorld(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 1.6));
          }
        }
        if (pts3.length) pts3.push(pts3[0].clone());
        const geom = new THREE.BufferGeometry().setFromPoints(pts3);
        const col = new THREE.Color(d.color);
        const mat = new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.24 });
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
          new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(pos.x, pos.y + 0.9, pos.z);

        this.elGroup.add(dome, ring);
        this.elPulses.push({ dome, baseOp: src.damper ? 0.14 : 0.22 });
      }
      this.elGroup.visible = false;
      this.scene.add(this.elGroup);
    }

    buildUnderground() {
      this.undergroundGroup = new THREE.Group();

      for (const path of DATA.undergroundPaths) {
        const depth = path.id === 'ug-metro' ? -15 : (path.id === 'ug-throat' ? -10 : -13);
        const pts3 = path.points.map(([mx, my]) => new THREE.Vector3(mx - HALF, depth, my - HALF));
        const curve = new THREE.CatmullRomCurve3(pts3);
        const col = new THREE.Color(path.color);
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 40, path.id === 'ug-metro' ? 4.0 : 2.8, 8, false),
          new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.96, depthTest: false })
        );
        tube.renderOrder = 20;
        this.undergroundGroup.add(tube);

        for (const p of [pts3[0], pts3[pts3.length - 1]]) {
          const topY = Math.max(1, sampleTerrainY(p.x + HALF, p.z + HALF));
          const shaft = new THREE.Mesh(
            new THREE.CylinderGeometry(0.85, 0.85, topY - depth, 6),
            new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.65, depthTest: false })
          );
          shaft.renderOrder = 19;
          shaft.position.set(p.x, (topY + depth) / 2, p.z);
          this.undergroundGroup.add(shaft);
        }
      }

      const hall = new THREE.Mesh(
        new THREE.BoxGeometry(24, 8.5, 12),
        new THREE.MeshBasicMaterial({ color: 0xd8b4fe, transparent: true, opacity: 0.95, depthTest: false })
      );
      hall.renderOrder = 21;
      hall.position.set(466 - HALF, -15, 476 - HALF);
      this.undergroundGroup.add(hall);

      this.undergroundGroup.visible = false;
      this.scene.add(this.undergroundGroup);
    }

    buildGrid() {
      this.gridGroup = new THREE.Group();
      this.gridMat = new THREE.LineBasicMaterial({ color: 0x4b6a87, transparent: true, opacity: 0.14 });
      const step = MAP_SIZE / 8;
      const pts = [];
      for (let i = 0; i <= 8; i++) {
        const p = i * step - HALF;
        pts.push(new THREE.Vector3(p, 0.95, -HALF), new THREE.Vector3(p, 0.95, HALF));
        pts.push(new THREE.Vector3(-HALF, 0.95, p), new THREE.Vector3(HALF, 0.95, p));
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

      const dotMat = new THREE.MeshBasicMaterial({ color: 0xdfa344 });
      const pts3 = [];
      for (const [mx, my] of points) {
        const v = mapToWorld(mx, my, 3.2);
        pts3.push(v);
        const sph = new THREE.Mesh(new THREE.SphereGeometry(2.5, 10, 10), dotMat);
        sph.position.copy(v);
        this.rulerGroup.add(sph);
      }
      if (pts3.length >= 2) {
        const lineMat = new THREE.LineBasicMaterial({ color: 0xdfa344 });
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts3), lineMat);
        this.rulerGroup.add(line);
      }
    }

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
      if (this.contourMat) {
        this.contourMat.color.setHex(t.contourColor);
        this.contourMat.opacity = t.contourOpacity;
      }
      this.waterMat.color.setHex(t.waterColor);
      this.waterMat.emissive.setHex(t.waterEmissive);
      this.shoreMat.color.setHex(t.shoreColor);
      this.shoreMat.opacity = t.shoreOpacity;
      this.marshMat.color.setHex(t.marshColor);
      this.marshMat.opacity = t.marshOpacity;

      this.matHwFill.color.setHex(t.highwayColor);
      this.matHwCenter.color.setHex(t.highwayCenter);
      this.matHwCasing.color.setHex(t.highwayCasing);
      this.matAvFill.color.setHex(t.avenueColor);
      this.matAvCasing.color.setHex(t.avenueCasing);
      this.matStreet.color.setHex(t.streetColor);
      this.matRail.color.setHex(t.railColor);
      this.matTram.color.setHex(t.tramColor);
      this.matBridgeDeck.color.setHex(t.bridgeDeck);
      this.matBridgeArch.color.setHex(t.bridgeArch);
      this.trafficMat.color.setHex(t.trafficColor);
      this.trafficMat.opacity = name === 'google' ? 0.52 : 0.80;

      for (let i = 0; i < 5; i++) {
        this.bldgUniforms.uWallColors.value[i].setHex(t.wallColors[i]);
        this.bldgUniforms.uRoofColors.value[i].setHex(t.roofColors[i]);
      }
      this.bldgUniforms.uCrownColor.value.setHex(t.crownColor);
      this.bldgUniforms.uCrownBoost.value = t.crownBoost;
      this.bldgUniforms.uEdgeColor.value.setHex(t.edgeColor);
      this.bldgUniforms.uEdgeStrength.value = t.edgeStrength;
      this.bldgUniforms.uRoofEdgeStrength.value = t.roofEdgeStrength;
      this.bldgUniforms.uFloorStrength.value = t.floorStrength;
      this.bldgUniforms.uSunDir.value.set(...t.sunPos).normalize();
      this.bldgUniforms.uSunColor.value.setHex(t.sunColor);
      this.bldgUniforms.uHemiSky.value.setHex(t.hemiSky);
      this.bldgUniforms.uHemiGround.value.setHex(t.hemiGround);
      this.bldgUniforms.uFogColor.value.setHex(t.fog);
      this.bldgUniforms.uFogDensity.value = t.fogDensity;

      const xray = this.layers.underground;
      const alpha = xray ? 0.28 : t.bldgAlpha;
      this.bldgUniforms.uAlpha.value = alpha;
      this.bldgShaderMat.transparent = alpha < 0.99;
      this.bldgShaderMat.depthWrite = !xray;
      this.bldgShaderMat.needsUpdate = true;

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

      const xray = this.layers.underground;
      this.terrainMat.transparent = xray;
      this.terrainMat.opacity = xray ? 0.28 : 1.0;
      this.terrainMat.depthWrite = !xray;
      this.terrainMat.needsUpdate = true;
      this.apronMesh.visible = !xray;

      const t = THEMES[this.themeName] || THEMES.newworld;
      const alpha = xray ? 0.28 : t.bldgAlpha;
      this.bldgUniforms.uAlpha.value = alpha;
      this.bldgShaderMat.transparent = alpha < 0.99;
      this.bldgShaderMat.depthWrite = !xray;
      this.bldgShaderMat.needsUpdate = true;
    }

    setSelectedDistrict(id) {
      this.selectedDistrictId = id;
      for (const [did, obj] of this.districtOutlines.entries()) {
        const sel = did === id;
        obj.mat.color.copy(sel ? new THREE.Color(0xdfa344) : obj.baseColor);
        obj.mat.opacity = sel ? 0.95 : 0.24;
      }
    }

    flyTo(mx, my, targetDist = 220, targetPitch = null) {
      this.camGoal.tx = mx - HALF;
      this.camGoal.tz = my - HALF;
      this.camGoal.dist = clamp(targetDist, 55, 980);
      if (targetPitch !== null) this.camGoal.pitch = clamp(targetPitch, 0.34, 1.52);
      this.flyActive = true;
    }

    setPreset(preset) {
      if (preset === '3d') {
        this.camGoal.pitch = 0.76;
        this.camGoal.yaw = -0.24;
        this.flyActive = true;
      } else if (preset === '2d') {
        this.camGoal.pitch = 1.52;
        this.camGoal.yaw = 0;
        this.flyActive = true;
      } else if (preset === 'reset') {
        this.camGoal = { tx: -6, tz: 14, dist: 640, yaw: -0.24, pitch: 0.78 };
        this.flyActive = true;
      } else if (preset === 'north') {
        this.camGoal.yaw = 0;
        this.flyActive = true;
      }
    }

    zoomBy(factor) {
      this.camGoal.dist = clamp(this.camGoal.dist / factor, 50, 1080);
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

    setupControls() {
      const dom = this.renderer.domElement;
      dom.addEventListener('contextmenu', (e) => e.preventDefault());

      let dragMode = null;
      let moved = false;
      let startX = 0, startY = 0, lastX = 0, lastY = 0;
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
            this.camState.dist = clamp(this.camState.dist * (lastPinch / d), 50, 1080);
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
          this.camState.pitch = clamp(this.camState.pitch + dy * 0.0055, 0.28, 1.53);
          this.camGoal.yaw = this.camState.yaw;
          this.camGoal.pitch = this.camState.pitch;
        } else if (dragMode === 'pan') {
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
        const factor = e.deltaY < 0 ? 1.16 : 1 / 1.16;
        this.camGoal.dist = clamp(this.camGoal.dist / factor, 50, 1080);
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
      if (this.tramCar && this.tramTotalLen > 0) {
        this.tramProgress = (this.tramProgress + dt * 20) % (this.tramTotalLen * 2);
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

      if (this.trafficAgents && this.trafficPaths.length) {
        const pos = this.trafficGeom.attributes.position.array;
        for (let i = 0; i < this.trafficAgents.length; i++) {
          const ag = this.trafficAgents[i];
          const path = this.trafficPaths[ag.pi];
          ag.phase = (ag.phase + (dt * ag.speed * ag.dir) / path.total + 1.0) % 1.0;
          const dist = ag.phase * path.total;
          let seg = 0;
          const lens = path.lens;
          while (seg < lens.length - 2 && lens[seg + 1] < dist) seg++;
          const sl = Math.max(0.001, lens[seg + 1] - lens[seg]);
          const t = (dist - lens[seg]) / sl;
          const a = path.wpts[seg];
          const b = path.wpts[seg + 1];
          pos[i * 3] = a.x + (b.x - a.x) * t;
          pos[i * 3 + 1] = a.y + (b.y - a.y) * t;
          pos[i * 3 + 2] = a.z + (b.z - a.z) * t;
        }
        this.trafficGeom.attributes.position.needsUpdate = true;
      }

      if (this.rotorMesh) {
        this.rotorMesh.rotation.y += dt * 4.5;
      }

      for (const b of this.animatedBeacons) {
        const p = 0.5 + 0.5 * Math.sin(elapsed * b.speed);
        if (b.pulseScale) {
          const s = 0.85 + p * 0.45;
          b.mesh.scale.set(s, s, s);
        } else if (b.baseOp) {
          b.mesh.material.opacity = b.baseOp * (0.65 + p * 0.5);
        }
      }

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
