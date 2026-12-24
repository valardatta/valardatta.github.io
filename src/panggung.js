import {
  ACESFilmicToneMapping, AmbientLight, Color, DirectionalLight, Group, HemisphereLight, MeshDepthMaterial, PCFShadowMap, PerspectiveCamera, PMREMGenerator,
  RGBADepthPacking, Scene, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { gritline, ironFront, printed, ravion, warungku } from './model.js';

const diam = matchMedia('(prefers-reduced-motion: reduce)').matches;

// lihat: camera distance, height it looks at, elevation, resting angle. tinggi: how far the print has to climb.
const ISI = {
  ravion: { buat: ravion, tinggi: 1.2, lapis: 0.011, rasio: 1.15, jauh: 3.7, y: 0.5, naik: 0.16, sudut: 0.5, ayun: 0.32, geser: 0 },
  'iron-front': { buat: ironFront, tinggi: 4.4, dasar: -0.7, lapis: 0.036, rasio: 1.72, jauh: 20.5, y: 0.1, naik: 0.6, sudut: -0.28, ayun: 0.24, geser: 0 },
  gritline: { buat: gritline, tinggi: 2.0, lapis: 0.0165, rasio: 0.6, jauh: 4.3, y: 0.94, naik: 0.07, sudut: 0.42, ayun: 0.5, geser: 0 },
  warungku: { buat: warungku, tinggi: 9.2, lapis: 0.075, rasio: 1.05, jauh: 19, y: 4.35, naik: 0.08, sudut: -0.1, ayun: 0.24, geser: 0 },
};

export class Panggung {
  constructor(canvas, { interaktif = false, geser = 0 } = {}) {
    this.geser = geser; this.canvas = canvas; this.el = canvas.parentElement; this.isi = {}; this.aktif = null; this.hidup = false; this.mx = 0; this.my = 0; this.putar = 0; this.t = 0;
    const r = this.r = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.toneMapping = ACESFilmicToneMapping; r.toneMappingExposure = 1.02; r.shadowMap.enabled = true; r.shadowMap.type = PCFShadowMap; r.setClearColor(0, 0);
    const s = this.s = new Scene(), pm = new PMREMGenerator(r);
    s.environment = pm.fromScene(new RoomEnvironment(), 0.05).texture; s.environmentIntensity = 0.34; pm.dispose();
    s.add(new HemisphereLight(0xb9c7c6, 0x2b2622, 0.55), new AmbientLight(0xffffff, 0.08));
    const k = this.kunci = new DirectionalLight(0xffe6c8, 2.5); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); k.shadow.bias = -0.0006; k.shadow.normalBias = 0.02; k.shadow.radius = 5;
    const b = new DirectionalLight(0x9fc0c6, 0.75); b.position.set(-5, 3.2, -4); s.add(k, k.target, b);
    this.cam = new PerspectiveCamera(28, 1, 0.1, 200);
    this.ukur = this.ukur.bind(this); this.gambar = this.gambar.bind(this);
    new ResizeObserver(this.ukur).observe(this.el); this.ukur();
    new IntersectionObserver(([e]) => this.nyala(e.isIntersecting), { rootMargin: '80px' }).observe(this.el);
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { this.mx = (e.clientX / innerWidth) * 2 - 1; this.my = (e.clientY / innerHeight) * 2 - 1; } }, { passive: true });
    if (interaktif) this.geserTangan();
  }

  ukur() {
    const w = this.el.clientWidth, h = this.canvas.clientHeight || this.el.clientHeight; if (!w || !h) return;
    this.r.setPixelRatio(Math.min(devicePixelRatio, 2)); this.r.setSize(w, h, false); this.cam.aspect = w / h; const g = this.geser && w > h ? this.geser : 0; if (g) this.cam.setViewOffset(w, h, -w * g, 0, w, h); else this.cam.clearViewOffset(); this.lebar = g ? (w * (1 - 2 * g)) / h : w / h; this.cam.updateProjectionMatrix(); this.kotor = true;
  }

  geserTangan() {
    let x0 = null, p0 = 0; const c = this.canvas; c.style.touchAction = 'pan-y'; c.style.cursor = 'grab';
    c.addEventListener('pointerdown', (e) => { x0 = e.clientX; p0 = this.putar; c.setPointerCapture(e.pointerId); c.style.cursor = 'grabbing'; });
    c.addEventListener('pointermove', (e) => { if (x0 !== null) { this.putar = p0 + ((e.clientX - x0) / c.clientWidth) * 4.4; this.dipegang = true; } });
    for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { x0 = null; c.style.cursor = 'grab'; });
    c.tabIndex = 0; c.addEventListener('keydown', (e) => { const a = { ArrowLeft: -0.25, ArrowRight: 0.25 }[e.key]; if (a) { e.preventDefault(); this.dipegang = true; gsap.to(this, { putar: this.putar + a, duration: 0.35 }); } });
  }

  async siapkan(nama) {
    if (!ISI[nama]) return null;
    return (this.isi[nama] ??= (async () => {
      const o = ISI[nama], u = { uH: { value: -99 }, uLapis: { value: o.lapis }, uPanas: { value: 1 }, uBara: { value: new Color(0xe39a63) } };
      const obj = await o.buat(u), wadah = new Group(), gelap = printed(new MeshDepthMaterial({ depthPacking: RGBADepthPacking }), u);
      obj.traverse((m) => { if (m.castShadow) m.customDepthMaterial = gelap; });
      wadah.add(obj); wadah.visible = false; this.s.add(wadah);
      await Promise.race([this.r.compileAsync(this.s, this.cam), new Promise((ok) => setTimeout(ok, 3000))]);
      return { ...o, u, obj, wadah };
    })());
  }

  // Print the next object from the bottom up while the previous one melts back down.
  async tampil(nama, cepat = diam) {
    if (this.minta === nama) return; this.minta = nama;
    const lama = this.aktif, baru = await this.siapkan(nama).catch((e) => { console.error(e); this.el.dataset.gagal = nama; return null; });
    if (this.minta !== nama) return;
    this.aktif = baru; gsap.killTweensOf(this.isiU ?? {});
    if (lama && lama !== baru) {
      if (cepat) lama.wadah.visible = false;
      else { gsap.killTweensOf([lama.u.uH, lama.u.uPanas]); lama.u.uPanas.value = 1; gsap.to(lama.u.uH, { value: (lama.dasar ?? 0) - 0.2, duration: 0.55, ease: 'power2.in', onUpdate: () => { this.kotor = true; }, onComplete: () => { if (this.aktif !== lama) lama.wadah.visible = false; } }); }
    }
    if (!baru) { this.kotor = true; return; }
    const bayang = Math.max(baru.tinggi, baru.jauh * 0.36), k = this.kunci, c = k.shadow.camera;
    const mulai = () => {
      k.position.set(bayang * 1.15, bayang * 2.1, bayang * 1.2); c.left = c.bottom = -bayang * 1.5; c.right = c.top = bayang * 1.5; c.near = 0.1; c.far = bayang * 6; c.updateProjectionMatrix();
      baru.wadah.visible = true; this.kamera = baru; this.kotor = true;
      if (cepat) { baru.u.uH.value = baru.tinggi * 1.4; baru.u.uPanas.value = 0; return; }
      baru.u.uPanas.value = 1; gsap.fromTo(baru.u.uH, { value: (baru.dasar ?? 0) - 0.02 }, { value: baru.tinggi * 1.25, duration: 1.9, ease: 'power1.inOut', overwrite: true });
      gsap.to(baru.u.uPanas, { value: 0, delay: 1.75, duration: 0.7, overwrite: true });
    };
    if (lama && lama !== baru && !cepat) gsap.delayedCall(0.5, () => { if (this.aktif === baru) mulai(); }); else mulai();
  }

  nyala(v) { if (v === this.hidup) return; this.hidup = v; if (v) { this.lalu = performance.now(); gsap.ticker.add(this.gambar); } else gsap.ticker.remove(this.gambar); }

  gambar() {
    const a = this.kamera; if (!a) return;
    const kini = performance.now(), dt = Math.min(0.05, (kini - this.lalu) / 1000); this.lalu = kini;
    if (diam) { if (!this.kotor && !this.dipegang) return; } else this.t += dt;
    const sempit = Math.max(1, (a.rasio ?? 1.12) / this.lebar), jauh = a.jauh * sempit, ax = a.sudut + this.putar + (this.dipegang ? 0 : Math.sin(this.t * 0.24) * a.ayun);
    this.hx = (this.hx ?? 0) + (this.mx - (this.hx ?? 0)) * 0.05; this.hy = (this.hy ?? 0) + (this.my - (this.hy ?? 0)) * 0.05;
    const e = a.naik - this.hy * 0.05, s = ax + this.hx * 0.1;
    this.cam.position.set(Math.sin(s) * Math.cos(e) * jauh, a.y + Math.sin(e) * jauh, Math.cos(s) * Math.cos(e) * jauh); this.cam.lookAt(0, a.y, 0);
    for (const [i, m] of (a.obj.userData.menara ?? []).entries()) m.rotation.y = Math.sin(this.t * 0.5 + i * 2.1) * 0.3;
    this.r.render(this.s, this.cam); this.kotor = false;
  }
}
