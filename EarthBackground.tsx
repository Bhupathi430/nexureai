import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import landAtlas from 'world-atlas/land-50m.json';

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2(ix: number, iy: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function noise2(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, octaves = 4): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * noise2(x * freq, y * freq);
    freq *= 2.04;
    amp *= 0.49;
  }
  return value;
}

function buildNormalMapFromHeight(
  heightField: Float32Array,
  w: number,
  h: number,
  strength: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const d = img.data;

  for (let y = 0; y < h; y++) {
    const yUp = Math.max(0, y - 1);
    const yDn = Math.min(h - 1, y + 1);
    for (let x = 0; x < w; x++) {
      const xL = (x - 1 + w) % w;
      const xR = (x + 1) % w;

      const dX = (heightField[y * w + xR] - heightField[y * w + xL]) * strength;
      const dY = (heightField[yDn * w + x] - heightField[yUp * w + x]) * strength;

      let nx = -dX;
      let ny = dY;
      let nz = 1.0;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx /= len;
      ny /= len;
      nz /= len;

      const idx = (y * w + x) * 4;
      d[idx] = Math.min(255, Math.max(0, (nx * 0.5 + 0.5) * 255));
      d[idx + 1] = Math.min(255, Math.max(0, (ny * 0.5 + 0.5) * 255));
      d[idx + 2] = Math.min(255, Math.max(0, (nz * 0.5 + 0.5) * 255));
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function lonLatToXY(lon: number, lat: number, w: number, h: number): [number, number] {
  const x = ((lon + 180) / 360) * w;
  const y = ((90 - lat) / 180) * h;
  return [x, y];
}

function drawLandPath(
  ctx: CanvasRenderingContext2D,
  landGeo: FeatureCollection<Polygon | MultiPolygon>,
  w: number,
  h: number
) {
  ctx.beginPath();
  for (const feat of landGeo.features) {
    const geom = feat.geometry;
    if (!geom) continue;
    const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates;
    for (const poly of polys) {
      for (const ring of poly) {
        for (let i = 0; i < ring.length; i++) {
          const [lon, lat] = ring[i];
          const [x, y] = lonLatToXY(lon, lat, w, h);
          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            const prevLon = ring[i - 1][0];
            if (Math.abs(lon - prevLon) > 180) {
              ctx.moveTo(x, y);
            } else {
              ctx.lineTo(x, y);
            }
          }
        }
        ctx.closePath();
      }
    }
  }
}

function buildEarthTextures(maxAnisotropy: number, isCompact: boolean) {
  // Smooth mobile optimization: crisp 1024x512 on phones for fast load & 60fps; full 2048x1024 on tablet/desktop
  const W = isCompact ? 1024 : 2048;
  const H = isCompact ? 512 : 1024;

  const topo = landAtlas as unknown as Topology<{ land: GeometryCollection }>;
  const landGeo = feature(
    topo,
    topo.objects.land
  ) as unknown as FeatureCollection<Polygon | MultiPolygon>;

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = W;
  maskCanvas.height = H;
  const maskCtx = maskCanvas.getContext('2d')!;
  maskCtx.fillStyle = '#000000';
  maskCtx.fillRect(0, 0, W, H);
  maskCtx.fillStyle = '#FFFFFF';
  drawLandPath(maskCtx, landGeo, W, H);
  maskCtx.fill('evenodd');
  const maskData = maskCtx.getImageData(0, 0, W, H).data;

  const shelfCanvas = document.createElement('canvas');
  shelfCanvas.width = W;
  shelfCanvas.height = H;
  const shelfCtx = shelfCanvas.getContext('2d')!;
  shelfCtx.fillStyle = '#000000';
  shelfCtx.fillRect(0, 0, W, H);
  shelfCtx.filter = isCompact ? 'blur(8px)' : 'blur(14px)';
  shelfCtx.fillStyle = '#FFFFFF';
  drawLandPath(shelfCtx, landGeo, W, H);
  shelfCtx.fill('evenodd');
  shelfCtx.filter = 'none';
  const shelfData = shelfCtx.getImageData(0, 0, W, H).data;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = W;
  colorCanvas.height = H;
  const colorCtx = colorCanvas.getContext('2d')!;
  const colorImg = colorCtx.createImageData(W, H);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = W;
  roughCanvas.height = H;
  const roughCtx = roughCanvas.getContext('2d')!;
  const roughImg = roughCtx.createImageData(W, H);

  const cityCanvas = document.createElement('canvas');
  cityCanvas.width = W;
  cityCanvas.height = H;
  const cityCtx = cityCanvas.getContext('2d')!;
  cityCtx.fillStyle = '#000000';
  cityCtx.fillRect(0, 0, W, H);

  const heightField = new Float32Array(W * H);

  for (let y = 0; y < H; y++) {
    const lat = 90 - (y / H) * 180;
    const absLat = Math.abs(lat);
    const polarIce = THREE.MathUtils.smoothstep(absLat, 65, 77);
    const boreal = THREE.MathUtils.smoothstep(absLat, 45, 62);
    const tropics = 1 - THREE.MathUtils.smoothstep(absLat, 8, 28);

    for (let x = 0; x < W; x++) {
      const pIdx = y * W + x;
      const idx = pIdx * 4;
      const isLand = maskData[idx] > 128;
      const shelf = shelfData[idx] / 255;

      const lonRad = (x / W) * Math.PI * 2;
      const nx = Math.cos(lonRad) * 4.2 + 5.0;
      const nz = Math.sin(lonRad) * 4.2 + 5.0;
      const ny = (y / H) * 8.4;
      const elev = fbm(nx + ny * 0.28, nz - ny * 0.24, isCompact ? 4 : 5);
      const ridge =
        1.0 - Math.abs(fbm(nx * 2.1 + 1.3, nz * 2.1 - 0.7, 3) * 2.0 - 1.0);
      const micro = noise2(x * 0.14, y * 0.14);

      let r = 0;
      let g = 0;
      let b = 0;
      let rough = 0;

      if (!isLand) {
        const trench = elev * 0.55 + micro * 0.25;
        const shelfAmt = Math.pow(shelf, 1.8);
        const coral = Math.pow(shelf, 4.0) * (0.45 + 0.55 * tropics);

        r = 6 + trench * 14 + shelfAmt * 22 + coral * 26;
        g = 34 + trench * 36 + shelfAmt * 82 + coral * 62;
        b = 98 + trench * 56 + shelfAmt * 98 + coral * 30;

        const seaIce = THREE.MathUtils.smoothstep(
          absLat + (elev - 0.5) * 10,
          77,
          85
        );
        r = r * (1 - seaIce) + 226 * seaIce;
        g = g * (1 - seaIce) + 236 * seaIce;
        b = b * (1 - seaIce) + 248 * seaIce;

        heightField[pIdx] = 0.04 + trench * 0.03;
        rough = 48 * (1 - seaIce) + 215 * seaIce;
      } else {
        const aridityBelt =
          Math.exp(-Math.pow((absLat - 22) / 13.5, 2)) *
          THREE.MathUtils.smoothstep(elev, 0.34, 0.68);
        const mountain = Math.pow(
          THREE.MathUtils.smoothstep(elev * 0.6 + ridge * 0.4, 0.58, 0.89),
          1.3
        );

        let lr = 34 + tropics * -8 + boreal * 26 + elev * 32 + micro * 16;
        let lg = 86 + tropics * 20 - boreal * 12 + elev * 42 + micro * 18;
        let lb = 46 + tropics * -6 + boreal * 16 + elev * 22 + micro * 12;

        const dr = 198 + micro * 24 - ridge * 22;
        const dg = 166 + micro * 20 - ridge * 20;
        const db = 118 + micro * 16 - ridge * 16;
        const desertMix = Math.min(0.88, aridityBelt * 0.92);
        lr = lr * (1 - desertMix) + dr * desertMix;
        lg = lg * (1 - desertMix) + dg * desertMix;
        lb = lb * (1 - desertMix) + db * desertMix;

        const mr = 118 + micro * 28;
        const mg = 112 + micro * 26;
        const mb = 108 + micro * 24;
        lr = lr * (1 - mountain * 0.72) + mr * (mountain * 0.72);
        lg = lg * (1 - mountain * 0.72) + mg * (mountain * 0.72);
        lb = lb * (1 - mountain * 0.72) + mb * (mountain * 0.72);

        const snow = Math.max(
          polarIce,
          THREE.MathUtils.smoothstep(mountain, 0.62, 0.88) * 0.92
        );
        r = lr * (1 - snow) + 234 * snow;
        g = lg * (1 - snow) + 240 * snow;
        b = lb * (1 - snow) + 248 * snow;

        heightField[pIdx] = 0.24 + elev * 0.36 + mountain * 0.42 + micro * 0.04;
        rough = 216 + micro * 26;
      }

      colorImg.data[idx] = Math.min(255, Math.max(0, r));
      colorImg.data[idx + 1] = Math.min(255, Math.max(0, g));
      colorImg.data[idx + 2] = Math.min(255, Math.max(0, b));
      colorImg.data[idx + 3] = 255;

      const rv = Math.min(255, Math.max(0, rough));
      roughImg.data[idx] = rv;
      roughImg.data[idx + 1] = rv;
      roughImg.data[idx + 2] = rv;
      roughImg.data[idx + 3] = 255;
    }
  }

  colorCtx.putImageData(colorImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  // Night-side coastal city lights
  const rand = mulberry32(4207);
  const citySamples = isCompact ? 1800 : 4200;
  for (let i = 0; i < citySamples; i++) {
    const px = Math.floor(rand() * W);
    const py = Math.floor((0.18 + rand() * 0.62) * H);
    const idx = (py * W + px) * 4;
    if (maskData[idx] > 128) {
      const shelfVal = shelfData[idx] / 255;
      if (rand() < 0.22 + shelfVal * 0.68) {
        const size = rand() < 0.85 ? 1.15 : 2.1;
        const alpha = 0.35 + rand() * 0.6;
        cityCtx.fillStyle = `rgba(255, 224, 152, ${alpha})`;
        cityCtx.beginPath();
        cityCtx.arc(px, py, size, 0, Math.PI * 2);
        cityCtx.fill();
      }
    }
  }

  // Swirling volumetric cloud map
  const CW = isCompact ? 1024 : 2048;
  const CH = isCompact ? 512 : 1024;
  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = CW;
  cloudCanvas.height = CH;
  const cloudCtx = cloudCanvas.getContext('2d')!;
  const cloudImg = cloudCtx.createImageData(CW, CH);

  for (let y = 0; y < CH; y++) {
    const lat = (y / CH) * Math.PI;
    const band = 0.68 + 0.32 * Math.cos(lat * 3.0);
    for (let x = 0; x < CW; x++) {
      const idx = (y * CW + x) * 4;
      const lonRad = (x / CW) * Math.PI * 2;
      const cx = Math.cos(lonRad) * 3.0 + 9.4;
      const cz = Math.sin(lonRad) * 3.0 + 9.4;
      const cy = (y / CH) * 6.4;

      const macro = fbm(cx + cy * 0.5, cz - cy * 0.36, isCompact ? 3 : 5);
      const swirl = fbm(
        cx * 2.2 + macro * 1.9,
        cz * 2.2 + cy * 1.1 - macro * 1.4,
        3
      );
      const raw = (macro * 0.54 + swirl * 0.46) * (0.78 + 0.28 * band);
      const density = THREE.MathUtils.smoothstep(raw, 0.52, 0.8);
      const alpha = density * 232;

      cloudImg.data[idx] = 250;
      cloudImg.data[idx + 1] = 252;
      cloudImg.data[idx + 2] = 255;
      cloudImg.data[idx + 3] = Math.min(255, Math.max(0, alpha));
    }
  }
  cloudCtx.putImageData(cloudImg, 0, 0);

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = maxAnisotropy;

  const normalMap = buildNormalMapFromHeight(heightField, W, H, 6.2, maxAnisotropy);

  const roughMap = new THREE.CanvasTexture(roughCanvas);
  roughMap.anisotropy = maxAnisotropy;

  const cloudMap = new THREE.CanvasTexture(cloudCanvas);
  cloudMap.colorSpace = THREE.SRGBColorSpace;
  cloudMap.anisotropy = maxAnisotropy;

  const cityMap = new THREE.CanvasTexture(cityCanvas);
  cityMap.colorSpace = THREE.SRGBColorSpace;
  cityMap.anisotropy = maxAnisotropy;

  return { colorMap, normalMap, roughMap, cloudMap, cityMap };
}

export default function EarthBackground() {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    let width = container.clientWidth || window.innerWidth;
    let height = container.clientHeight || 720;
    const isCompactInit = window.innerWidth < 640;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 100);
    camera.position.set(0, 0.2, 7.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.07;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Solar key light for high-capture terminator & ocean specular glint
    const sunDir = new THREE.Vector3(6.8, 2.4, 4.6).normalize();
    const keyLight = new THREE.DirectionalLight(0xfffaf0, 3.2);
    keyLight.position.copy(sunDir).multiplyScalar(12);
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0f2554, 0.58);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.38);
    rimLight.position.set(-6.0, 1.4, -3.5);
    scene.add(rimLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const earthTex = buildEarthTextures(maxAniso, isCompactInit);

    const systemRoot = new THREE.Group();
    scene.add(systemRoot);

    const earthGroup = new THREE.Group();
    earthGroup.rotation.z = THREE.MathUtils.degToRad(23.44);
    systemRoot.add(earthGroup);

    const radius = 2.02;
    const segW = isCompactInit ? 72 : 112;
    const segH = isCompactInit ? 52 : 80;

    // 1) Primary Earth Globe (tangent-space normal map + specular oceans)
    const earthGeo = new THREE.SphereGeometry(radius, segW, segH);
    const earthMat = new THREE.MeshStandardMaterial({
      map: earthTex.colorMap,
      normalMap: earthTex.normalMap,
      normalScale: new THREE.Vector2(1.65, 1.65),
      roughnessMap: earthTex.roughMap,
      roughness: 1.0,
      metalness: 0.14,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    earthMesh.rotation.y = -2.0;
    earthGroup.add(earthMesh);

    // 2) Night-side golden city lights shell
    const cityGeo = new THREE.SphereGeometry(radius * 1.003, 64, 44);
    const cityMat = new THREE.ShaderMaterial({
      uniforms: {
        uCityMap: { value: earthTex.cityMap },
        uSunDir: { value: sunDir },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorldNormal;
        void main() {
          vUv = uv;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uCityMap;
        uniform vec3 uSunDir;
        varying vec2 vUv;
        varying vec3 vWorldNormal;
        void main() {
          float sunDot = dot(normalize(vWorldNormal), normalize(uSunDir));
          float nightMask = smoothstep(0.12, -0.32, sunDot);
          vec3 lights = texture2D(uCityMap, vUv).rgb * nightMask * 1.35;
          gl_FragColor = vec4(lights, nightMask);
        }
      `,
    });
    const cityMesh = new THREE.Mesh(cityGeo, cityMat);
    cityMesh.rotation.y = earthMesh.rotation.y;
    earthGroup.add(cityMesh);

    // 3) Subtle cloud shadow shell hovering just beneath the clouds
    const shadowGeo = new THREE.SphereGeometry(radius * 1.006, 64, 44);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: earthTex.cloudMap,
      color: 0x091630,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.y = -1.62;
    shadowMesh.position.set(-0.014, -0.008, -0.01);
    earthGroup.add(shadowMesh);

    // 4) Volumetric rotating cloud layer
    const cloudGeo = new THREE.SphereGeometry(radius * 1.021, segW - 16, segH - 12);
    const cloudMat = new THREE.MeshStandardMaterial({
      map: earthTex.cloudMap,
      transparent: true,
      opacity: 0.84,
      roughness: 0.92,
      metalness: 0.0,
      depthWrite: false,
    });
    const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
    cloudMesh.rotation.y = -1.6;
    earthGroup.add(cloudMesh);

    // 5) Tight Rayleigh inner atmospheric horizon scattering rim
    const innerAtmoGeo = new THREE.SphereGeometry(radius * 1.036, 64, 44);
    const innerAtmoMat = new THREE.ShaderMaterial({
      uniforms: { uSunDir: { value: sunDir } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vWorldNormal;
        varying vec3 vViewPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPosition.xyz;
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform vec3 uSunDir;
        varying vec3 vNormal;
        varying vec3 vWorldNormal;
        varying vec3 vViewPos;
        void main() {
          vec3 viewDir = normalize(vViewPos);
          float rim = 1.0 - max(0.0, dot(viewDir, vNormal));
          float sunSide = smoothstep(-0.3, 0.65, dot(vWorldNormal, uSunDir));
          float glow = pow(rim, 3.3) * (0.45 + 0.58 * sunSide);
          vec3 col = mix(vec3(0.14, 0.48, 0.98), vec3(0.76, 0.93, 1.0), rim);
          gl_FragColor = vec4(col * glow, glow);
        }
      `,
    });
    earthGroup.add(new THREE.Mesh(innerAtmoGeo, innerAtmoMat));

    // 6) Outer sapphire Rayleigh corona blended softly into the bright white-blue canvas
    const outerAtmoGeo = new THREE.SphereGeometry(radius * 1.16, 64, 44);
    const outerAtmoMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vNormal = normalize(normalMatrix * -normal);
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPosition.xyz;
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vec3 viewDir = normalize(vViewPos);
          float edge = clamp(dot(vNormal, viewDir), 0.0, 1.0);
          float halo = pow(edge, 4.4) * 0.36;
          gl_FragColor = vec4(0.18, 0.52, 0.98, halo);
        }
      `,
    });
    earthGroup.add(new THREE.Mesh(outerAtmoGeo, outerAtmoMat));

    // Delicate orbital hairline ring around Earth (Moon removed per request)
    const ringGeo = new THREE.TorusGeometry(radius * 1.24, 0.0055, 8, 160);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x2563eb,
      transparent: true,
      opacity: 0.2,
    });
    const orbitRing = new THREE.Mesh(ringGeo, ringMat);
    orbitRing.rotation.x = Math.PI * 0.44;
    orbitRing.rotation.y = Math.PI * 0.08;
    earthGroup.add(orbitRing);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const applyResponsiveLayout = () => {
      if (!container) return;
      width = container.clientWidth || window.innerWidth;
      height = container.clientHeight || 720;
      camera.aspect = width / height;

      if (width < 640) {
        // Mobile portrait: compact, completely unclipped Earth centered cleanly below hero buttons
        camera.fov = 38;
        camera.position.set(0, 0, 9.0);
        systemRoot.position.set(0, -1.52, 0);
        systemRoot.scale.setScalar(0.5);
      } else if (width < 1024) {
        // Tablet portrait & landscape: centered Earth with clean margins
        camera.fov = 36;
        camera.position.set(0, 0, 8.6);
        systemRoot.position.set(0, width >= 820 ? 0 : -1.35, 0);
        systemRoot.scale.setScalar(width >= 820 ? 0.62 : 0.56);
      } else if (width < 1280) {
        // Compact laptop: centered in the middle of the hero
        camera.fov = 34;
        camera.position.set(0, 0, 8.2);
        systemRoot.position.set(0, 0, 0);
        systemRoot.scale.setScalar(0.68);
      } else {
        // Desktop: majestic Earth centered dead-middle behind the hero
        camera.fov = 34;
        camera.position.set(0, 0, 7.8);
        systemRoot.position.set(0, 0, 0);
        systemRoot.scale.setScalar(0.74);
      }

      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };

    applyResponsiveLayout();

    const resizeObserver = new ResizeObserver(applyResponsiveLayout);
    resizeObserver.observe(container);
    window.addEventListener('resize', applyResponsiveLayout, { passive: true });

    const pointer = { targetX: 0, targetY: 0, x: 0, y: 0 };
    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointer.targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointer.targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (sync && state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!isReducedMotion) {
        earthMesh.rotation.y += dt * 0.13;
        cityMesh.rotation.y = earthMesh.rotation.y;
        cloudMesh.rotation.y += dt * 0.17;
        shadowMesh.rotation.y = cloudMesh.rotation.y - 0.02;
      }

      pointer.x = THREE.MathUtils.damp(pointer.x, pointer.targetX, 3.0, dt);
      pointer.y = THREE.MathUtils.damp(pointer.y, pointer.targetY, 3.0, dt);

      systemRoot.rotation.x = pointer.y * 0.08 + 0.08;
      systemRoot.rotation.y = pointer.x * 0.14;

      renderer.render(scene, camera);

      if (isReducedMotion) return;
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', applyResponsiveLayout);

      earthGeo.dispose();
      earthMat.dispose();
      cityGeo.dispose();
      cityMat.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      cloudGeo.dispose();
      cloudMat.dispose();
      innerAtmoGeo.dispose();
      innerAtmoMat.dispose();
      outerAtmoGeo.dispose();
      outerAtmoMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();

      earthTex.colorMap.dispose();
      earthTex.normalMap.dispose();
      earthTex.roughMap.dispose();
      earthTex.cloudMap.dispose();
      earthTex.cityMap.dispose();
      envTex.dispose();

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full overflow-hidden"
    />
  );
}
