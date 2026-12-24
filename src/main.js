import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { BUKU } from './data/buku.js';

gsap.registerPlugin(ScrollTrigger);
history.scrollRestoration = 'manual'; ScrollTrigger.clearScrollMemory('manual');
const $ = (s, a = document) => a.querySelector(s), $$ = (s, a = document) => [...a.querySelectorAll(s)];
const diam = matchMedia('(prefers-reduced-motion: reduce)').matches, punyaMouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
const aset = (p) => new URL(p.replace(/^\//, ''), document.baseURI).href;
const rumah = $('#rumah'), cerita = $('#cerita');

/* ---------- 3D: loaded once, on the first scene that needs it ---------- */
let modul;
const muat3D = () => (modul ??= import('./panggung.js'));
const bisa3D = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
if (!bisa3D) document.documentElement.classList.add('tanpa-3d');

const kanvas = $('#panggung'), lembar = $('.lembar'), gambarDiam = $('.panggung .diam');
let panggung, isiKini;
async function ganti(isi) {
  if (isi === isiKini) return; const awal = !isiKini; isiKini = isi;
  const foto = isi === 'foto';
  gsap.to(lembar, { '--h': foto ? 1 : 0, '--p': 1, duration: diam ? 0 : foto ? 1.7 : 0.55, delay: foto && !diam && !awal ? 0.4 : 0, ease: foto ? 'power1.inOut' : 'power2.in', overwrite: true, onComplete: () => gsap.to(lembar, { '--p': 0, duration: 0.5 }) });
  if (!bisa3D) { gambarDiam.hidden = foto; if (!foto) gambarDiam.src = aset(`img/diam-${isi}.webp`); return; }
  try { const { Panggung } = await muat3D(); panggung ??= new Panggung(kanvas, { geser: 0.19 }); panggung.tampil(isi); } catch (e) { console.error(e); document.documentElement.classList.add('tanpa-3d'); }
}
for (const k of $$('.kerja')) {
  ScrollTrigger.create({ trigger: k, start: 'top 62%', end: 'bottom 38%', onToggle: (s) => s.isActive && ganti(k.dataset.isi) });
  if (!diam) gsap.from(k.children, { y: 26, opacity: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: k, start: 'top 52%', toggleActions: 'play none none reverse' } });
}
// Warm the first scenes up before the reader gets there.
new IntersectionObserver(([e], o) => { if (!e.isIntersecting || !bisa3D) return; o.disconnect(); muat3D().then(async ({ Panggung }) => { panggung ??= new Panggung(kanvas, { geser: 0.19 }); for (const n of ['ravion', 'iron-front', 'gritline', 'warungku']) await panggung.siapkan(n); }).catch(() => {}); }, { rootMargin: '30% 0px' }).observe($('.karya'));

/* ---------- Awal ---------- */
const muka = $('#muka');
if (diam) { muka.removeAttribute('autoplay'); muka.pause(); }
else {
  new IntersectionObserver(([e]) => { if (e.isIntersecting) muka.play().catch(() => {}); else muka.pause(); }).observe(muka);
  gsap.from('.salam h1 span', { yPercent: 38, opacity: 0, clipPath: 'inset(0 0 100% 0)', duration: 1.25, stagger: 0.12, ease: 'power3.out', clearProps: 'all' });
  gsap.from('.salam p, .aksi', { y: 18, opacity: 0, duration: 0.9, delay: 0.5, stagger: 0.1, ease: 'power2.out', clearProps: 'all' });
  gsap.from('.muka', { opacity: 0, duration: 1.6, ease: 'power1.out' });
  gsap.to('.muka video', { yPercent: 9, ease: 'none', scrollTrigger: { trigger: '.awal', start: 'top top', end: 'bottom top', scrub: true } });
}

/* ---------- Header ---------- */
const atas = $('.atas'); let y0 = 0;
addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - y0) > 6) { atas.classList.toggle('sembunyi', y > y0 && y > 240); y0 = y; } }, { passive: true });
const tautan = $$('.atas nav a');
const BAGIAN = ['awal', 'karya', 'video', 'tentang', 'kontak'], tampak = new Set();
const amati = new IntersectionObserver((es) => {
  for (const e of es) tampak[e.isIntersecting ? 'add' : 'delete'](e.target.id);
  const di = BAGIAN.find((id) => tampak.has(id));
  tautan.forEach((x) => (x.hash === '#' + di ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current')));
}, { rootMargin: '-45% 0px -50%' });
for (const id of BAGIAN) amati.observe($('#' + id));

/* ---------- Video ---------- */
const VIDEO = {
  influence: ['Janji di depan umum', 'Bahas buku Influence karya Robert B. Cialdini. Gue cerita soal komitmen: kalau janjinya diunggah ke publik, malu rasanya kalau nggak dijalanin. 4 Oktober 2026.', 'https://www.instagram.com/valardatta/reel/DeFLcqcTql0/', 1],
  'you-are-not': ['You are not your desires', 'Bahasa Inggris, soal nggak dikendaliin keinginan sendiri atau harapan orang. 30 September 2026.', 'https://www.instagram.com/valardatta/reel/Dd6l_30TXED/'],
  'seru-bosen': ['Stop scrolling', 'Bahasa Inggris. Kenapa video pendek bikin cepat bosan, lengkap dengan grafiknya. 28 September 2026.', 'https://www.instagram.com/valardatta/reel/Dd3Avg4zML9/'],
  naval: ['Kerja keras itu overrated', 'Kata buku The Almanack of Naval Ravikant. Intinya pahami dulu buat apa, baru kerja keras. 17 Februari 2026, 750 kali ditonton di TikTok.', 'https://www.tiktok.com/@ardatta_iv/video/7607851286737849617'],
  'latihan-ngomong': ['Nggak semua saran harus diikutin', 'Bagian kedua dari seri latihan ngomong gue. Sebelum pakai tips dari buku, benerin dulu lingkungan dan tontonan. 15 September 2026.', 'https://www.tiktok.com/@ardatta_iv/video/7685655263961042196'],
  'jangan-disetir': ['Hidup jangan disetir orang', 'Soal penyesalan karena hidup ngikutin harapan orang lain. 27 Juli 2025, 7.598 kali ditonton di TikTok.', 'https://www.tiktok.com/@ardatta_iv/video/7531796300560485640'],
  'build-your-name': ['Build your name', 'Bahasa Inggris. Kenapa bahasa itu penting kalau nggak mau dilupain orang. 14 Februari 2026.', 'https://www.tiktok.com/@ardatta_iv/video/7606756507689995521'],
};
const kotak = $('#pemutar'), film = $('video', kotak);
function putar(nama) {
  const [judul, ket, link, datar] = VIDEO[nama];
  $('#p-judul').textContent = judul; $('#p-ket').textContent = ket;
  const a = $('#p-link'); a.href = link; a.textContent = link.includes('tiktok') ? 'Buka di TikTok' : 'Buka di Instagram';
  kotak.classList.toggle('tegak', !datar); film.poster = aset(`img/v-${nama}.webp`); film.src = aset(`v/${nama}.mp4`);
  if (muka) muka.pause(); $$('.layar video').forEach((v) => v.pause()); kotak.showModal(); film.play().catch(() => {});
}
$('#p-tutup').addEventListener('click', () => kotak.close());
kotak.addEventListener('click', (e) => { if (e.target === kotak) kotak.close(); });
kotak.addEventListener('close', () => { film.pause(); film.removeAttribute('src'); film.load(); if (!diam && scrollY < innerHeight && !rumah.hidden) muka.play().catch(() => {}); });
film.addEventListener('error', () => { if (film.getAttribute('src')) $('#p-ket').textContent = 'Videonya gagal dimuat. Coba lagi, atau buka langsung lewat tautan di bawah.'; });
for (const b of $$('[data-putar]')) {
  b.addEventListener('click', () => putar(b.dataset.putar));
  const v = $('video', b); if (!v || !punyaMouse || diam) continue;
  let t; b.addEventListener('pointerenter', () => { t = setTimeout(() => { if (!v.src) v.src = aset(v.dataset.src); v.play().catch(() => {}); }, 160); });
  b.addEventListener('pointerleave', () => { clearTimeout(t); v.pause(); });
}

/* ---------- Rak buku ---------- */
const rakIsi = $('#rak-isi');
$('#rak').append(...BUKU.map((b) => {
  const li = document.createElement('li'), t = document.createElement('button'); t.textContent = b.title; t.setAttribute('aria-pressed', 'false');
  t.addEventListener('click', () => { $$('#rak button').forEach((x) => x.setAttribute('aria-pressed', x === t)); rakIsi.textContent = `${b.title}, ${b.author}. ${b.about}`; });
  li.append(t); return li;
}));

/* ---------- Kontak ---------- */
$('#salin').addEventListener('click', async (e) => {
  const b = e.currentTarget; let ok = true;
  try { await navigator.clipboard.writeText('085121912157'); } catch { const i = document.createElement('input'); i.value = '085121912157'; document.body.append(i); i.select(); ok = document.execCommand('copy'); i.remove(); }
  b.textContent = ok ? 'Nomornya sudah disalin' : '085121912157'; clearTimeout(b.t); b.t = setTimeout(() => { b.textContent = 'Salin nomornya'; }, 2400);
});

/* ---------- Alur Warungku ---------- */
const hp = $('.hp img'), ALT = { kasir: 'Layar kasir dengan daftar barang dan harga', keranjang: 'Tiga barang terpilih dengan total Rp51.000', bayar: 'Layar bayar, uang diterima Rp100.000 dan kembalian Rp49.000', selesai: 'Transaksi berhasil, kembalian Rp49.000', riwayat: 'Riwayat hari ini, omzet Rp51.000 dan laba kotor Rp5.500' };
for (const b of $$('.langkah button')) b.addEventListener('click', () => {
  $$('.langkah button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  const n = b.dataset.layar, i = new Image(); i.src = aset(`img/wk-${n}.webp`);
  i.decode().catch(() => {}).then(() => { hp.src = i.src; hp.alt = ALT[n]; if (!diam) gsap.fromTo(hp, { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 0.6, ease: 'power2.inOut', clearProps: 'clipPath' }); });
});

/* ---------- Pindah halaman ---------- */
const tirai = $('.tirai'), tulisan = $('.tirai span'), NAMA = Object.fromEntries($$('.kisah').map((k) => [k.id.slice(2), $('h1', k).textContent]));
const ruang = {}; let kini = null, simpan = 0, sibuk = false;
const alamat = () => { const m = location.hash.match(/^#\/([\w-]+)/); return m && NAMA[m[1]] ? m[1] : null; };

function pasang(n) {
  kini = n; rumah.hidden = !!n; cerita.hidden = !n; document.title = n ? `${NAMA[n]} | Ival Ardatta` : 'Ival Ardatta';
  for (const k of $$('.kisah')) k.hidden = k.id !== `k-${n}`;
  for (const v of $$('[data-otomatis]')) { if (v.closest('.kisah').hidden) v.pause(); else if (!diam) v.play().catch(() => {}); }
  tautan.forEach((a) => a.removeAttribute('aria-current'));
  if (!n) { scrollTo(0, 0); ScrollTrigger.refresh(); return; }
  const k = $(`#k-${n}`), l = k.dataset.lanjut, a = $('.lanjut'); a.href = `#/${l}`; $('b', a).textContent = NAMA[l];
  const r = $('.ruang', k);
  if (r && !ruang[n]) {
    if (!bisa3D) { r.innerHTML = `<img src="${aset(`img/diam-${n}.webp`)}" alt="Gambar model 3D ${NAMA[n]}" style="width:100%;height:100%;object-fit:contain">`; ruang[n] = 1; }
    else ruang[n] = new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); muat3D().then(({ Panggung }) => new Panggung($('canvas', r), { interaktif: true }).tampil(r.dataset.ruang)).catch(console.error); } }, { rootMargin: '-25% 0px' }), ruang[n].observe(r);
  }
}
async function pindah() {
  const n = alamat(); if (sibuk) return; if (n === kini) return;
  sibuk = true; const dariRumah = kini === null; if (dariRumah) simpan = scrollY;
  const tukar = () => {
    pasang(n); atas.classList.remove('sembunyi');
    const t = !n && dariTautan ? $(dariTautan) : null, y = n ? 0 : t ? Math.round(t.getBoundingClientRect().top + scrollY) : simpan;
    scrollTo({ top: y, behavior: 'instant' }); y0 = y; ScrollTrigger.update(); (n ? $('h1', $(`#k-${n}`)) : $('#awal h1')).focus({ preventScroll: true });
  };
  if (diam) tukar();
  else {
    tulisan.textContent = n ? NAMA[n] : 'Ival Ardatta';
    await gsap.timeline().set(tirai, { visibility: 'visible', '--b': '100%', '--a': '0%' }).to(tirai, { '--b': '0%', duration: 0.72, ease: 'power2.inOut' }).fromTo(tulisan, { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.38);
    tukar(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await gsap.timeline().to(tirai, { '--a': '100%', duration: 0.78, ease: 'power2.inOut' }, 0.12).to(tulisan, { opacity: 0, duration: 0.25 }, 0.3).set(tirai, { visibility: 'hidden' });
  }
  sibuk = false; if (alamat() !== kini) pindah();
}
addEventListener('hashchange', pindah);
// A click on a section link goes to that section; the browser's back button returns to where the reader was.
let dariTautan = null;
addEventListener('click', (e) => { const a = e.target.closest?.('a'); dariTautan = a && a.hash.length > 1 && !a.hash.startsWith('#/') && a.origin === location.origin ? a.hash : null; }, true);
if (alamat()) pasang(alamat());

/* Photos are laid down in layers the first time they come into view. */
if (!diam) {
  const muncul = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { muncul.unobserve(e.target); gsap.fromTo(e.target, { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1.15, ease: 'power2.inOut', clearProps: 'clipPath' }); } }, { rootMargin: '0px 0px -12%' });
  for (const i of $$('.tentang img, .buku img, .kisah figure img')) { gsap.set(i, { clipPath: 'inset(100% 0 0 0)' }); muncul.observe(i); }
}
addEventListener('load', () => ScrollTrigger.refresh());
document.documentElement.dataset.siap = '1';
