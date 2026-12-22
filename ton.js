// Stadionklang: Menge, Gesang, Jubel und Sprecher sind Dateien (ElevenLabs), Trommel, Schritte und Rubbeln entstehen im Browser.
const Ton = (() => {
  let ctx, summe, dumpf, menge, chor, rubbel, nr = 0; const stimmen = {}, klang = {};
  // Klänge schon vor dem ersten Tipp laden, dekodiert wird danach
  const roh = Object.fromEntries(["menge", "gesang", "jubel_gross", "jubel_kurz"].map(n => [n, fetch(`media/klang/${n}.m4a?v=1`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)]));
  const dekodiere = daten => new Promise((ok, nein) => { const p = ctx.decodeAudioData(daten, ok, nein); p && p.catch(nein); });
  const hole = async n => { try { klang[n] = await dekodiere(await roh[n]); } catch (e) {} return klang[n]; };
  const schleife = async (n, ziel) => {
    const b = await hole(n); if (!b) return;                   // ohne Datei bleibt es still, nie wieder Rauschen
    const q = ctx.createBufferSource(); q.buffer = b; q.loop = true; q.loopStart = .3; q.loopEnd = 19.5; q.connect(ziel); q.start(0, .3);
  };
  const rauschen = (sek, braun) => {
    const n = ctx.sampleRate * sek, puffer = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let k = 0; k < 2; k++) {
      const d = puffer.getChannelData(k); let b = 0;
      for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b = (b + .025 * w) / 1.025; d[i] = braun ? b * 3.4 : w; }
      const f = ctx.sampleRate * .5 | 0;                       // Schleife ohne Knacks
      for (let i = 0; i < f; i++) d[i] = d[i] * (i / f) + d[n - f + i] * (1 - i / f);
    }
    const q = ctx.createBufferSource(); q.buffer = puffer; q.loop = true; q.loopEnd = sek - .5; return q;
  };
  const band = (f, q) => { const b = ctx.createBiquadFilter(); b.type = "bandpass"; b.frequency.value = f; b.Q.value = q; return b; };
  const start = () => {
    if (ctx) return ctx.resume();
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const grenze = ctx.createDynamicsCompressor(); grenze.connect(ctx.destination);
    summe = ctx.createGain(); summe.gain.value = .9; summe.connect(grenze);
    dumpf = ctx.createBiquadFilter(); dumpf.type = "lowpass"; dumpf.frequency.value = 260; dumpf.connect(summe);
    menge = ctx.createGain(); menge.gain.value = 0; menge.connect(dumpf);
    chor = ctx.createGain(); chor.gain.value = 0; chor.connect(dumpf);
    schleife("menge", menge); schleife("gesang", chor); hole("jubel_gross"); hole("jubel_kurz");
    rubbel = ctx.createGain(); rubbel.gain.value = 0;
    const rr = rauschen(3, false); rr.connect(band(3600, .8)).connect(rubbel).connect(summe); rr.start();
    return ctx.resume();
  };
  const nach = (p, wert, dauer) => { const t = ctx.currentTime; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(wert, t + dauer); };
  const wenn = f => (...a) => { if (ctx) try { f(...a); } catch (e) {} };
  return {
    start,
    // laut 0–1, hell = Klangfarbe in Hz: im Tunnel dumpf, draußen offen und mit Gesang
    stimmung: wenn((laut, hell, dauer = 2) => {
      nach(menge.gain, laut * 1.8, dauer); nach(chor.gain, laut * 1.3 * Math.min(1, Math.max(0, (hell - 1600) / 4000)), dauer);
      nach(dumpf.frequency, hell > 3000 ? 16000 : hell, dauer);
    }),
    // Jubel über der Grundstimmung: kurz nach einem Namen, groß bei Johanna, Einlauf und Plätzen
    jubel: wenn((staerke = 1, dauer = 1.6) => {
      const b = klang[dauer > 2 ? "jubel_gross" : "jubel_kurz"]; if (!b) return;
      const q = ctx.createBufferSource(), a = ctx.createGain(); q.buffer = b;
      q.playbackRate.value = dauer > 2 ? 1 : [1, .94, 1.05, .97, 1.08][nr++ % 5];      // damit nicht jeder Name gleich klingt
      a.gain.value = staerke * (dauer > 2 ? 1 : 1.3); q.connect(a).connect(summe); q.start();
    }),
    // Jubel in der Aufstellung: schwillt an und klingt lange aus, sodass die Rufe ineinander übergehen
    welle: wenn((staerke = 1) => {
      const b = klang.jubel_gross; if (!b) return;
      const t = ctx.currentTime, q = ctx.createBufferSource(), a = ctx.createGain(), ab = [.3, 1.1, .7, 1.5][nr++ % 4]; q.buffer = b;
      a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(staerke, t + .55); a.gain.setValueAtTime(staerke, t + 1.2); a.gain.linearRampToValueAtTime(staerke * .35, t + 2.8); a.gain.linearRampToValueAtTime(0, t + 5);
      q.connect(a).connect(summe); q.start(t, ab); q.stop(t + 5.1);
    }),
    zeit: () => ctx ? ctx.currentTime : 0,
    trommel: wenn((staerke = 1) => {
      const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(118, t); o.frequency.exponentialRampToValueAtTime(44, t + .22);
      g.gain.setValueAtTime(.95 * staerke, t); g.gain.exponentialRampToValueAtTime(.001, t + .5);
      o.connect(g).connect(summe); o.start(t); o.stop(t + .55);
    }),
    schritt: wenn(() => {
      const t = ctx.currentTime, r = rauschen(1, true), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = "lowpass"; f.frequency.value = 520; g.gain.setValueAtTime(1.1, t); g.gain.exponentialRampToValueAtTime(.001, t + .13);
      r.connect(f).connect(g).connect(summe); r.start(); r.stop(t + .15);
    }),
    rubbeln: wenn(an => nach(rubbel.gain, an ? .16 : 0, .06)),
    // Sprecherzeilen vorab laden; fehlt eine, läuft die Szene mit festen Zeiten weiter
    lade: namen => Promise.all(namen.map(async ([name, url]) => {
      try { stimmen[name] = await dekodiere(await (await fetch(url)).arrayBuffer()); } catch (e) {}
    })),
    // spielt eine Zeile, liefert die Sprechzeit in ms ohne Nachhall (0 = nicht vorhanden)
    sprich: name => {
      const b = stimmen[name]; if (!ctx || !b) return 0;
      const q = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = 1.25; q.buffer = b; q.connect(g).connect(summe); q.start();
      return Math.max(0, b.duration - 1.5) * 1000;
    },
    pause: () => ctx && ctx.suspend(), weiter: () => ctx && ctx.resume(),
  };
})();
