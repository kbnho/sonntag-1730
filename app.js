const $ = id => document.getElementById(id), C = window.CONFIG;
const warte = ms => new Promise(r => setTimeout(r, ms));
const ruhig = matchMedia("(prefers-reduced-motion:reduce)").matches;
const zeige = id => document.querySelectorAll(".szene").forEach(s => s.classList.toggle("an", s.id === id));
const dunkel = an => $("buehne").classList.toggle("dunkel", an);
const klick = el => new Promise(r => { el.hidden = false; el.addEventListener("click", r, { once: true }); });
const videos = ["v1", "v3", "v5"].map($);

/* ---------- Video: spielt bis zum Ende; ohne Video dient das Standbild als Ersatz ---------- */
function vorne(v) { videos.forEach(x => x.classList.toggle("an", x === v)); }
async function spiele(v, takt) {
  v.preload = "auto"; v.aktiv = true;                          // aktiv: Freigabe beim ersten Tipp darf es nicht mehr anhalten
  let haengt = false, fertig;
  const ende = new Promise(r => { fertig = r; v.addEventListener("ended", r, { once: true }); v.addEventListener("error", r, { once: true }); });
  if (v.error || v.networkState === 3) return ersatz(v, takt);
  try { v.currentTime = 0; } catch (e) {}
  try { await v.play(); }
  catch (e) {
    if (v.error || v.networkState === 3) return ersatz(v, takt);
    await klick($("weiter")); $("weiter").hidden = true;       // z. B. Stromsparmodus
    try { await v.play(); } catch (e2) { return ersatz(v, takt); }
  }
  vorne(v);
  let zuletzt = -1, still = 0;
  const uhr = setInterval(() => {
    takt && takt(v.currentTime);
    if (document.hidden || v.currentTime !== zuletzt) { zuletzt = v.currentTime; still = 0; return; }
    still++;
    if (still % 10 === 0 && v.paused && !v.ended) v.play().catch(() => {});   // unerwartet angehalten: weiter
    if (still > 120) { haengt = true; fertig(); }                              // 12 s kein Fortschritt (Netz): Standbild statt Stillstand
  }, 100);
  await ende; clearInterval(uhr); v.aktiv = false;
  if (v.error || haengt) { v.pause(); return ersatz(v, takt); }
}
async function ersatz(v, takt) {
  v.aktiv = false; v.classList.add("standbild"); vorne(v);
  const dauer = { v1: 5, v3: 5, v5: 6 }[v.id], voll = { v1: 8, v3: 10, v5: 14 }[v.id];
  for (let t = 0; t < dauer; t += .1) { takt && takt(t / dauer * voll); await warte(100); }
}

/* ---------- Konfetti ---------- */
const K = $("konfetti"), kx = K.getContext("2d"); let teile = [], laeuft = false;
function konfetti(n = 150) {
  if (ruhig) return;
  const r = Math.min(devicePixelRatio || 1, 2); K.width = innerWidth * r; K.height = innerHeight * r;
  for (let i = 0; i < n; i++) {
    const s = i % 2 ? 1 : -1;
    teile.push({ x: K.width / 2 - s * K.width * .56, y: K.height * (.5 + Math.random() * .2), vx: s * (5 + Math.random() * 11) * r, vy: -(9 + Math.random() * 15) * r,
      g: (5 + Math.random() * 7) * r, w: Math.random() * 6, d: (Math.random() - .5) * .3, f: ["#e3172a", "#ffffff", "#0c0c0e", "#e3172a"][i % 4] });
  }
  if (!laeuft) { laeuft = true; requestAnimationFrame(schritt); }
  function schritt() {
    kx.clearRect(0, 0, K.width, K.height);
    teile = teile.filter(p => p.y < K.height + 30);
    for (const p of teile) {
      p.vx *= .975; p.vy = Math.min(p.vy + .42 * r, 5.2 * r); p.x += p.vx + Math.sin(p.w) * r; p.y += p.vy; p.w += p.d;
      kx.save(); kx.translate(p.x, p.y); kx.rotate(p.w); kx.scale(1, Math.cos(p.w * 1.7)); kx.fillStyle = p.f; kx.fillRect(-p.g / 2, -p.g / 3, p.g, p.g * .66); kx.restore();
    }
    if (teile.length) requestAnimationFrame(schritt); else { laeuft = false; kx.clearRect(0, 0, K.width, K.height); }
  }
}
function blitz() { const b = $("blitz"); b.classList.remove("an"); void b.offsetWidth; b.classList.add("an"); }

/* ---------- Szenen ---------- */
async function tunnel() {
  zeige(null); dunkel(false); Ton.stimmung(.34, 300, 1.5);
  let letzter = -1;
  await spiele($("v1"), t => {
    const s = Math.floor(t / .56);
    if (t > 1 && t < 6.6 && s !== letzter) { letzter = s; Ton.schritt(); }
    if (t > 5 && letzter !== 999 && t > 5.2) Ton.stimmung(.5, 300 + (t - 5) * 420, .3);
  });
}

function trikot(nr, vor, nach) {
  $("tNr").textContent = nr; $("tName").textContent = nach.toUpperCase();
  $("tName").style.fontSize = nach.length > 8 ? "30px" : "";
  $("vor").textContent = vor; $("nach").textContent = nach;
  const e = $("elf"); e.classList.remove("wurf"); void e.offsetWidth; e.classList.add("wurf");
}
let stimmenDa = null;
async function aufstellung() {
  const e = $("elf"); e.className = "szene"; $("raus").hidden = true; $("pointe").hidden = true;
  ["tNr", "tName", "vor", "nach"].forEach(i => $(i).textContent = "");
  $("v3").preload = "auto"; $("v3").load();
  vorne($("v1")); dunkel(true); zeige("elf"); Ton.stimmung(.3, 900, 1);
  const S = C.sprecher || {}, dauer = (name, sonst) => Ton.sprich(name) || sonst;
  if (stimmenDa) await Promise.race([stimmenDa, warte(6000)]);
  e.querySelector(".trikotplatz").style.opacity = 0;
  const platzAn = () => e.querySelector(".trikotplatz").style.opacity = "";
  if (S.elf && Ton.sprich(S.elf)) {
    // eine durchgehende Aufnahme: Trikots und Jubel folgen der Uhr des Tons, nicht umgekehrt
    const los = Ton.zeit(), bis = async sek => { while (Ton.zeit() - los < sek) await warte(Math.max(8, Math.min(60, (sek - Ton.zeit() + los) * 1000))); };
    for (const [i, [nr, vor, nach]] of C.team.entries()) {
      await bis(S.marken[i]); platzAn(); trikot(nr, vor, nach); Ton.trommel(.6);
      Ton.stimmung(.32 + i * .016, 1000 + i * 90, 2);
      await bis((S.marken[i + 1] || S.ende) - .75); Ton.welle(.34 + i * .022);
    }
    await bis(S.ende + .7);
  } else {
    await warte(1500); platzAn();
    for (const [i, [nr, vor, nach]] of C.team.entries()) { trikot(nr, vor, nach); Ton.trommel(.8); await warte(260); Ton.jubel(.34 + i * .025, 1.2); await warte(i < 3 ? 1290 : 1050); }
  }
  e.classList.remove("wurf"); e.classList.add("stille"); e.querySelector(".kopf").style.opacity = 0;
  Ton.stimmung(.09, 420, 1.6);
  $("vor").textContent = "Aber diesmal fehlt noch jemand."; await warte(500); await warte(dauer(S.fehlt, 1600) + 600);
  $("vor").textContent = "Sorry, Mark Flekken."; await warte(dauer(S.sorry, 1100) + 900);
  $("vor").textContent = "Hier kommt unsere neue Nummer 1 …"; 
  const ansage = Math.max(2700, dauer(S.ansage, 0) + 350);
  Ton.trommel(1); await warte(700); Ton.trommel(1); await warte(700); Ton.trommel(1); await warte(ansage - 1400);
  e.classList.remove("stille"); e.classList.add("johanna");
  blitz(); trikot("1", "Unsere neue Nummer 1", "Johanna"); Ton.trommel(1.2); const ruf = dauer(S.johanna, 0); konfetti(190);
  await warte(ruf * .55); Ton.jubel(1, 4.5); Ton.stimmung(.75, 5200, .5);       // erst der Name, dann bricht der Jubel los
  await warte(Math.max(1900, ruf * .45 + 900));
  $("pointe").textContent = C.pointe; $("pointe").hidden = !C.pointe; Ton.trommel(.9); konfetti(110); Ton.jubel(.8, 3.5); await warte(2400);
  await klick($("raus")); e.querySelector(".kopf").style.opacity = "";
}

async function raus() {
  zeige(null); dunkel(false); Ton.stimmung(.85, 7500, .8); Ton.jubel(.9, 5); $("v5").preload = "auto"; $("v5").load();
  await spiele($("v3"));
}

async function rubbellos() {
  teile = [];                                                  // Konfetti vom Auftritt nicht mitnehmen
  vorne($("v3"));
  dunkel(true); Ton.stimmung(.26, 1500, 2);
  $("losTitel").textContent = "Rubbel dein Los frei"; $("hinweis").textContent = "Mit dem Finger wischen"; $("hinweis").hidden = false; $("platz").hidden = true;
  zeige("los"); await warte(60);
  const f = $("folie"), x = f.getContext("2d", { willReadFrequently: true }), r = Math.min(devicePixelRatio || 1, 2), b = f.getBoundingClientRect();
  f.classList.remove("weg"); f.width = b.width * r; f.height = b.height * r; x.scale(r, r); x.globalCompositeOperation = "source-over";
  const g = x.createLinearGradient(0, 0, b.width, b.height); [["0", "#8f939e"], [".3", "#d3d6dd"], [".5", "#a2a6b1"], [".72", "#dfe1e6"], ["1", "#8a8e99"]].forEach(([p, c]) => g.addColorStop(+p, c));
  x.fillStyle = g; x.fillRect(0, 0, b.width, b.height);
  x.save(); x.rotate(-.32); x.font = `700 24px ${getComputedStyle(document.documentElement).getPropertyValue("--schild")}`; x.fillStyle = "rgba(40,43,54,.2)";
  for (let i = -4; i < 24; i++) for (let j = -2; j < 6; j++) x.fillText("UNSERE JUNGS", j * 138 + (i % 2) * 66 - 60, i * 34); x.restore();
  x.globalCompositeOperation = "destination-out"; x.lineCap = x.lineJoin = "round"; x.lineWidth = Math.max(46, b.width * .15);
  await new Promise(fertig => {
    let alt = null, seit = 0, zu = false;
    const ort = e => { const q = f.getBoundingClientRect(); return [e.clientX - q.left, e.clientY - q.top]; };
    const wisch = e => {
      if (!alt || zu) return; e.preventDefault(); const p = ort(e); $("hinweis").textContent = "";
      x.beginPath(); x.moveTo(...alt); x.lineTo(...p); x.stroke(); alt = p; Ton.rubbeln(true); clearTimeout(f.still); f.still = setTimeout(() => Ton.rubbeln(false), 90);
      if (++seit % 8 === 0) pruefe();
    };
    const pruefe = () => {
      const d = x.getImageData(0, 0, f.width, f.height).data; let leer = 0, n = 0;
      for (let i = 3; i < d.length; i += 4 * 97) { n++; if (d[i] < 90) leer++; }
      if (leer / n > .5) { zu = true; Ton.rubbeln(false); f.onpointerdown = f.onpointermove = f.onpointerup = f.onpointercancel = null; fertig(); }
    };
    f.onpointerdown = e => { alt = ort(e); try { f.setPointerCapture(e.pointerId); } catch (q) {} x.beginPath(); x.moveTo(...alt); x.lineTo(alt[0] + .1, alt[1]); x.stroke(); };
    f.onpointermove = wisch; f.onpointerup = f.onpointercancel = () => { alt = null; Ton.rubbeln(false); if (!zu) pruefe(); };
  });
  f.classList.add("weg"); $("losTitel").textContent = "Wir gehen ins Stadion!"; $("hinweis").hidden = true;
  konfetti(200); Ton.trommel(1.1); Ton.jubel(1, 4.5); Ton.stimmung(.5, 4000, .8);
  await warte(1500); await klick($("platz"));
}

async function platz() {
  teile = [];
  zeige(null); dunkel(false); Ton.stimmung(.72, 6000, 1.2); let schild = 0;
  await spiele($("v5"), t => {
    if (t > 3.1 && schild === 0) { schild = 1; zeige("platzinfo"); }
    if (t > 6.1 && schild === 1) { schild = 2; zeige(null); }
    if (t > 8.7 && schild === 2) { schild = 3; Ton.jubel(1, 5.5); Ton.stimmung(.95, 8000, 1.5); }
  });
}

let ticken;
function uhr() {
  const s = Math.max(0, Math.floor((new Date(C.anpfiff) - Date.now()) / 1000));
  const w = [[Math.floor(s / 86400), "Tag", "Tage"], [Math.floor(s / 3600) % 24, "Stunde", "Stunden"], [Math.floor(s / 60) % 60, "Minute", "Minuten"], [s % 60, "Sekunde", "Sekunden"]];
  $("uhr").innerHTML = s ? w.map(([n, e, m]) => `<div><b>${n}</b><span>${n === 1 ? e : m}</span></div>`).join("") : "<div><b>Anpfiff!</b></div>";
}
async function ende() {
  dunkel(false); vorne($("v5")); uhr(); clearInterval(ticken); ticken = setInterval(uhr, 1000); zeige("ende"); Ton.stimmung(.4, 3500, 4);
}

/* ---------- Ablauf ---------- */
const szenen = { 1: tunnel, 2: aufstellung, 3: raus, 4: rubbellos, 5: platz, 6: ende };
async function ab(n) { for (let i = n; i <= 6; i++) await szenen[i](); }
const los = +new URLSearchParams(location.search).get("szene") || 1;       // zum Testen: ?szene=4

C.nachricht.forEach(z => { const p = document.createElement("p"); p.textContent = z.replace(/(\d+\.) (?=Januar)|(Nummer|Reihe|Block) (?=\S*\d)/g, (m) => m.trimEnd() + "\u00a0"); $("blatt").append(p); });
{ const p = document.createElement("p"); p.className = "gruss"; p.textContent = C.gruss; $("blatt").append(p); }

{ const j = new URLSearchParams(location.search).get("johanna"); if (C.sprecher && /^[abc]$/.test(j)) C.sprecher.johanna = "14_johanna_" + j; }   // zum Vergleichen: ?szene=2&johanna=b
$("start").addEventListener("click", () => {
  Ton.start();
  if (C.sprecher) {
    const S = C.sprecher, namen = [S.elf, S.fehlt, S.sorry, S.ansage, S.johanna];
    stimmenDa = Ton.lade(namen.map(n => [n, S.ordner + n + ".m4a?v=1"]));
  }
  videos.slice(1).forEach(v => { const p = v.play(); p && p.then(() => { if (!v.aktiv) v.pause(); }).catch(() => {}); });   // iOS: alle Videos in diesem Tipp freigeben
  ab(los);
}, { once: true });
$("lesen").onclick = () => zeige("brief");
$("zu").onclick = () => zeige("ende");
$("nochmal").onclick = () => { clearInterval(ticken); ab(1); };
document.addEventListener("visibilitychange", () => {
  document.hidden ? Ton.pause() : Ton.weiter();
  if (!document.hidden) { const v = videos.find(x => x.classList.contains("an")); if (v && v.paused && !v.ended && v.currentTime > 0) v.play().catch(() => {}); }
});
