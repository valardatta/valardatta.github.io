import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, DataTexture, DoubleSide, ExtrudeGeometry, Group, LinearFilter,
  LinearMipmapLinearFilter, Mesh, MeshStandardMaterial, MeshToonMaterial, NearestFilter, Path, PlaneGeometry, RedFormat, Shape, SRGBColorSpace, TextureLoader, Vector2,
} from 'three';

const url = (p) => new URL(p, document.baseURI).href;

// One clock per object: everything above uH is not printed yet, and the last few layers still glow.
export function printed(material, u, kulit = false) {
  material.side = DoubleSide;
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCetak;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCetak = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCetak; uniform float uH, uLapis, uPanas; uniform vec3 uBara;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        float lapis = floor(vCetak.y / uLapis) * uLapis;
        if (lapis > uH) discard;${kulit ? '\n        if (!gl_FrontFacing && uPanas < .5) discard;' : ''}`)
      .replace('#include <opaque_fragment>', `
        float muda = 1. - smoothstep(0., uLapis * 9., uH - vCetak.y);
        if (!gl_FrontFacing) outgoingLight = mix(outgoingLight, mix(outgoingLight * .3, uBara * .5, muda), uPanas);
        float alur = .5 + .5 * cos(vCetak.y / uLapis * 6.2831853);
        outgoingLight = mix(outgoingLight, uBara * (.55 + .45 * alur), muda * uPanas * .85);
        #include <opaque_fragment>`);
  };
  return material;
}

const tex = (p, flip = true) => new Promise((ok, no) => new TextureLoader().load(url(p), (t) => {
  t.colorSpace = SRGBColorSpace; t.flipY = flip; t.anisotropy = 8; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; ok(t);
}, undefined, no));

const biner = (t) => { const s = atob(t), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; };

// The games' own unit format: a short header, then packed positions, normals and either vertex colours or uvs.
function bidak(teks) {
  const buf = biner(teks), d = new DataView(buf), nv = d.getUint16(0, true), nf = d.getUint16(2, true);
  const uvs = !!(nf & 0x8000), step = uvs ? 16 : 12, tri = (buf.byteLength - 28 - nv * step) / 6, f = (i) => d.getFloat32(4 + i * 4, true);
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = uvs ? new Float32Array(nv * 2) : new Float32Array(nv * 3), k = new Color();
  for (let i = 0, o = 28; i < nv; i++, o += step) {
    for (let a = 0; a < 3; a++) { P[i * 3 + a] = (d.getInt16(o + a * 2, true) / 32767) * f(a) + f(3 + a); N[i * 3 + a] = d.getInt8(o + 6 + a) / 127; }
    if (uvs) { C[i * 2] = d.getUint16(o + 12, true) / 65535; C[i * 2 + 1] = d.getUint16(o + 14, true) / 65535; }
    else { k.setRGB(d.getUint8(o + 9) / 255, d.getUint8(o + 10) / 255, d.getUint8(o + 11) / 255, SRGBColorSpace); k.toArray(C, i * 3); }
  }
  const I = new Uint16Array(tri * 3);
  for (let i = 0, o = 28 + nv * step; i < tri * 3; i++, o += 2) I[i] = d.getUint16(o, true);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(P, 3)); g.setAttribute('normal', new BufferAttribute(N, 3));
  g.setAttribute(uvs ? 'uv' : 'color', new BufferAttribute(C, uvs ? 2 : 3)); g.setIndex(new BufferAttribute(I, 1));
  return g;
}

const solid = (u, o) => printed(new MeshStandardMaterial({ roughness: 0.62, metalness: 0, ...o }), u);

export async function ironFront(u) {
  const names = ['lawan_arm', 'lawan_menara', 'alas_lawan', 'kita_arm', 'kita_menara', 'alas_kita', 'lawan_inf', 'kita_inf', 'jahitan', 'gulungan'];
  const [G, map, tL, tK] = await Promise.all([import('./data/bidak.js').then((m) => names.map((n) => bidak(m.default[n]))), tex('img/peta.webp'), tex('model/cat_lawan.webp', false), tex('model/cat_kita.webp', false)]);
  const g = Object.fromEntries(names.map((n, i) => [n, G[i]])), cat = solid(u, { vertexColors: true, roughness: 0.55 });
  const root = new Group(), put = (geo, mat, x, y, z, ry, into = root) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; into.add(m); return m; };

  const cloth = new PlaneGeometry(15.4, 9.6, 90, 56).rotateX(-Math.PI / 2), p = cloth.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), e = Math.max(0, Math.abs(x) / 7.7 - 0.86, Math.abs(z) / 4.8 - 0.8);
    p.setY(i, 0.05 * Math.sin(x * 1.3 + z * 0.7) + 0.035 * Math.sin(z * 2.3 - x * 0.5) - e * e * 9);
  }
  cloth.computeVertexNormals();
  const m = put(cloth, solid(u, { map, color: 0xb9b3a6, roughness: 0.96 }), 0, 0, 0, 0); m.castShadow = false;

  // The 1939 border between Germany and Poland, sampled from the game's province data.
  const GARIS = [[1.45,1.95],[1.58,1.57],[1.46,1.16],[1.24,0.79],[0.95,0.49],[0.61,0.3],[0.17,0.24],[-0.05,-0.09],[0.01,-0.46],[0.43,-0.57],[0.81,-0.78],[1.03,-1.14],[1.29,-1.49],[1.67,-1.7]];
  const benang = solid(u, { vertexColors: true, roughness: 0.8 });
  for (let i = 0; i < GARIS.length - 1; i++) {
    const [x, z] = GARIS[i], [a, b] = GARIS[i + 1];
    put(g.jahitan, benang, (x + a) / 2, 0.06, (z + b) / 2, Math.atan2(z - b, a - x) + (i % 2 ? 0.14 : -0.14)).scale.setScalar(0.48);
  }
  const alas = { kita: solid(u, { vertexColors: true, color: 0x4d6266, roughness: 0.75 }), lawan: solid(u, { vertexColors: true, color: 0x84463b, roughness: 0.75 }) };
  const seragam = { kita: solid(u, { map: tK, color: 0x98a191, roughness: 0.7 }), lawan: solid(u, { map: tL, color: 0xa89a74, roughness: 0.7 }) };
  const unit = (sisi, x, z, ry, jenis) => {
    const q = new Group(); q.position.set(x, 0.1, z); q.rotation.y = ry; q.scale.setScalar(0.74); root.add(q);
    put(g[`alas_${sisi}`], alas[sisi], jenis === 'arm' ? -0.42 : 0, 0, 0, 0, q);
    if (jenis === 'arm') { put(g[`${sisi}_arm`], cat, 0, 0.12, 0, 0, q); put(g[`${sisi}_menara`], cat, 0, sisi === 'kita' ? 1.14 : 1.15, 0, 0, q).name = 'menara'; }
    else put(g[`${sisi}_inf`], seragam[sisi], 0, 0, 0, 0, q);
    return q;
  };
  root.userData.menara = [unit('lawan', 4.1, 0.9, Math.PI + 0.3, 'arm'), unit('kita', -2.6, -0.7, 0.2, 'arm')].map((q) => q.getObjectByName('menara'));
  unit('lawan', 4.6, -2.7, Math.PI - 0.12, 'inf'); unit('kita', -3.1, 2.7, -0.16, 'inf');
  put(g.gulungan, cat, 6.1, 0.02, 3.9, -0.6).scale.setScalar(0.55);
  return root;
}

export async function gritline(u) {
  const [geo, map] = await Promise.all([import('./data/operator.js').then((m) => bidak(m.default)), tex('model/operator.webp', false)]);
  const root = new Group(), nada = new DataTexture(new Uint8Array([120, 176, 214, 255]), 4, 1, RedFormat);
  nada.minFilter = nada.magFilter = NearestFilter; nada.needsUpdate = true;
  const badan = new Mesh(geo, printed(new MeshToonMaterial({ map, gradientMap: nada }), u, true));
   root.add(badan);
  // The comic outline of the game: the same mesh, pushed out along its normals and drawn from the inside.
  const tinta = new MeshStandardMaterial({ color: 0x08090a, roughness: 1 });
  printed(tinta, u); tinta.side = 1; tinta.polygonOffset = true; tinta.polygonOffsetFactor = 6; tinta.polygonOffsetUnits = 6;
  const lama = tinta.onBeforeCompile;
  tinta.onBeforeCompile = (s) => { lama(s); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * .0052;'); s.fragmentShader = s.fragmentShader.replace('if (!gl_FrontFacing)', 'if (false)'); };
  root.add(new Mesh(geo, tinta));
  return root;
}

const pojok = (w, h, r) => {
  const s = new Shape(); s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.absarc(w / 2 - r, -h / 2 + r, r, -Math.PI / 2, 0);
  s.lineTo(w / 2, h / 2 - r); s.absarc(w / 2 - r, h / 2 - r, r, 0, Math.PI / 2); s.lineTo(-w / 2 + r, h / 2); s.absarc(-w / 2 + r, h / 2 - r, r, Math.PI / 2, Math.PI);
  s.lineTo(-w / 2, -h / 2 + r); s.absarc(-w / 2 + r, -h / 2 + r, r, Math.PI, Math.PI * 1.5); return s;
};

export async function warungku(u) {
  const root = new Group();
  const hp = async (file, x, z, ry) => {
    const map = await tex(`img/${file}.webp`), q = new Group(), W = 3.9, H = 8;
    const body = new Mesh(new ExtrudeGeometry(pojok(W + 0.3, H + 0.3, 0.52), { depth: 0.3, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4, curveSegments: 20 }), solid(u, { color: 0x23292a, roughness: 0.38, metalness: 0.5 }));
    body.position.z = -0.36; body.castShadow = true;
    const g = new ExtrudeGeometry(pojok(W, H, 0.4), { depth: 0.001, bevelEnabled: false, curveSegments: 20 }), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / W + 0.5, p.getY(i) / H + 0.5);
    const layar = new Mesh(g, printed(new MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.42, roughness: 0.4, color: 0x8d8d8d }), u));
    layar.position.z = 0.002;
    q.add(body, layar); q.position.set(x, H / 2 + 0.2, z); q.rotation.y = ry; root.add(q); return q;
  };
  await Promise.all([hp('wk-keranjang', -1.9, 0.9, 0.3), hp('wk-selesai', 2.5, -0.9, -0.26)]);
  return root;
}

// The Ravion Lab mark, traced from the logo file (pixel coordinates, y down).
function tanda() {
  const arc = (cx, cy, r, a, b, n = 28) => Array.from({ length: n }, (_, i) => { const t = ((a + ((b - a) * i) / (n - 1)) * Math.PI) / 180; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; });
  const luar = [...arc(153, 405, 48, 180, 270), ...arc(297, 405, 48, 270, 360), ...arc(297, 472, 48, 0, 90), [253, 520], [338, 605], [343, 611], [345, 618], ...arc(341, 640, 4, 0, 90, 5), ...arc(153, 596, 48, 90, 180)];
  const dalam = [...arc(153, 405, 16, 180, 270), ...arc(296, 405, 16, 270, 360), ...arc(296, 472, 16, 0, 90), [187, 488], ...arc(187, 493, 5, -90, -225, 8), [300, 611.5], ...arc(153, 595.5, 16, 90, 180)];
  const v = ([x, y]) => new Vector2((x - 225) / 287, (644 - y) / 287), s = new Shape(luar.map(v));
  s.holes.push(new Path(dalam.map(v))); return s;
}

export async function ravion(u) {
  const root = new Group(), g = new ExtrudeGeometry(tanda(), { depth: 0.17, bevelEnabled: true, bevelSize: 0.007, bevelThickness: 0.007, bevelSegments: 3 }).translate(0, 0.007, -0.085);
  // Fine horizontal grooves, the way a printed part looks up close.
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d');
  for (let i = 0; i < 256; i++) { const v = 128 + 70 * Math.sin((i / 256) * Math.PI * 2 * 16); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(0, i, 4, 1); }
  const alur = new CanvasTexture(c); alur.wrapS = alur.wrapT = 1000; alur.repeat.set(1, 7);
  const m = new Mesh(g, solid(u, { color: 0xb9b6ad, roughness: 0.5, bumpMap: alur, bumpScale: 0.9 })); m.castShadow = m.receiveShadow = true;
  const meja = new Mesh(new BoxGeometry(1.9, 0.05, 1.1), solid(u, { color: 0x20272a, roughness: 0.9 })); meja.position.y = -0.03; meja.receiveShadow = true;
  root.add(m, meja); return root;
}
