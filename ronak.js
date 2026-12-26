// Childhood touches (ਰੌਣਕ) on top of the real photo walk. Everything here is made up for fun and says so:
// kirtan and village sounds are made by the page itself (no recording is used), the kids are drawn, the shop takes pretend money.
// Uses the page's own helpers: $, store, PLACES, pano, say, card, go, closeSheet.
(() => {
  const KEY = 'bhungarni-ronak', st = Object.assign({ kirtan: false, sounds: false, kids: false, paise: 50, bag: {}, kite: false }, store.get(KEY) || {}), save = () => store.set(KEY, st);
  const GURDWARA = PLACES[0], SHOP = { n: 'The pind shop', p: 'ਪਿੰਡ ਦੀ ਹੱਟੀ', lat: 31.366468, lng: 75.858554, h: 235, pano: 'TK9ZTgEcu77uI9lJm_z2tQ' };
  PLACES.splice(1, 0, SHOP);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  document.head.append(el('style', '', `
#kids{position:fixed;inset:0;z-index:2;pointer-events:none;overflow:hidden}#kids svg{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible}
#kids .bob{animation:k-bob .5s ease-in-out infinite}#kids .jump{animation:k-jump .7s ease-in-out infinite}#kids .la{animation:k-leg .32s ease-in-out infinite alternate}#kids .lb{animation:k-leg .32s ease-in-out infinite alternate-reverse}
#kids .run{animation:k-run 11s linear infinite}#kids .spin{animation:k-spin .8s linear infinite}#kids .sway{animation:k-sway 3.4s ease-in-out infinite alternate}#kids .rope{animation:k-rope .7s linear infinite}#kids .roll{animation:k-roll 2.6s ease-out infinite}#kids .wave{animation:k-wave .9s ease-in-out infinite alternate}
@keyframes k-bob{50%{transform:translateY(-5px)}}@keyframes k-jump{0%,100%{transform:translateY(0)}45%{transform:translateY(-20px)}}@keyframes k-leg{from{transform:rotate(-24deg)}to{transform:rotate(24deg)}}
@keyframes k-run{from{transform:translateX(-140px)}to{transform:translateX(calc(100vw + 140px))}}@keyframes k-spin{to{transform:rotate(360deg)}}@keyframes k-sway{from{transform:rotate(-5deg)}to{transform:rotate(6deg)}}
@keyframes k-rope{0%,100%{transform:scaleY(1)}50%{transform:scaleY(-1)}}@keyframes k-roll{0%{transform:translateX(0);opacity:1}70%{transform:translateX(58px);opacity:1}100%{transform:translateX(58px);opacity:0}}@keyframes k-wave{from{transform:rotate(-14deg)}to{transform:rotate(16deg)}}
@media (prefers-reduced-motion:reduce){#kids *{animation:none!important}}
.rk{display:flex;gap:10px;align-items:center;border-top:1px solid var(--line);padding:10px 0}.rk div{flex:1;font-weight:650;line-height:1.22}.rk span{display:block;font-size:14px;font-weight:500;color:var(--soft)}
.rk button,.rk a{min-height:46px;min-width:74px;border-radius:12px;padding:0 16px;background:var(--saf2);font-weight:650;font-size:15px;display:grid;place-content:center;color:var(--ink);text-decoration:none;text-align:center}.rk button[aria-pressed=true],.rk button.go{background:var(--saf);color:#fff}
#shop .sk{display:flex;gap:12px;align-items:flex-end;margin:4px 40px 10px 0}#shop .sk svg{width:84px;height:84px;flex:none}#shop .say{position:relative;background:var(--saf2);border-radius:16px 16px 16px 4px;padding:10px 14px;font-size:19px;font-weight:650;line-height:1.25}#shop .say span{display:block;font-size:14px;font-weight:500;color:var(--soft);margin-top:2px}
#shop .purse{display:flex;align-items:center;gap:10px;font-weight:650;margin:0 0 10px}#shop .purse b{font-size:22px;color:#9a4a04}#shop .purse span{flex:1;line-height:1.2}#shop .purse small{display:block;font-weight:500;color:var(--soft);font-size:13px}#shop .purse button{min-height:46px;border-radius:12px;padding:4px 14px;background:var(--saf2);font-weight:650;font-size:14px;line-height:1.15}
#shop .items{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}#shop .items button{background:#fff;border:1px solid var(--line);border-radius:14px;padding:8px 2px 7px;line-height:1.15;font-weight:650;font-size:14px;min-height:96px}#shop .items i{display:block;font-style:normal;font-size:30px;line-height:1.1}#shop .items span{display:block;font-size:12px;font-weight:500;color:var(--soft)}#shop .items em{display:block;font-style:normal;font-size:13px;color:#9a4a04}#shop .items button:active{background:var(--saf2)}
#shop .bag{margin:12px 0 0;font-weight:650;min-height:30px}#shop .bag i{font-style:normal;font-size:22px;margin-right:8px;white-space:nowrap}
@media (max-width:360px){#shop .items{grid-template-columns:repeat(3,1fr)}}`));

  // ---------- sound: made here, note by note; no recording ----------
  let ac, master, kg, kf, sg, meter, timer = 0, beat = 0, nextT = 0, nextBird = 0, nextKoel = 0, nextBell = 0, noise;
  function audio() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return ac; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    ac = new AC(); master = ac.createGain(); master.gain.value = .9; meter = ac.createAnalyser(); meter.fftSize = 1024; master.connect(meter); master.connect(ac.destination);
    // the kirtan goes through a soft echo, like the gurdwara's loudspeaker heard across the pind
    kg = ac.createGain(); kg.gain.value = 0; kf = ac.createBiquadFilter(); kf.type = 'lowpass'; kf.frequency.value = 2400;
    const d = ac.createDelay(.5), fb = ac.createGain(); d.delayTime.value = .21; fb.gain.value = .22; kg.connect(kf); kf.connect(master); kf.connect(d); d.connect(fb); fb.connect(d); d.connect(master);
    sg = ac.createGain(); sg.gain.value = .55; sg.connect(master);
    noise = ac.createBuffer(1, ac.sampleRate * .2, ac.sampleRate); const n = noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    return ac;
  }
  const SA = 277.18, hz = n => SA * 2 ** (n / 12), BEAT = 60 / 72;
  function reed(n, t, dur, vol) {      // a harmonium reed: a few sawtooth waves a little out of tune with each other
    const g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1500 + n * 40; f.Q.value = .6;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .07); g.gain.setValueAtTime(vol, t + dur - .09); g.gain.linearRampToValueAtTime(0, t + dur + .06);
    for (const [m, c, v] of [[1, 0, 1], [1, 6, .7], [2, -4, .35], [.5, 0, .3]]) { const o = ac.createOscillator(), og = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = hz(n) * m; o.detune.value = c; og.gain.value = v * .25; o.connect(og); og.connect(f); o.start(t); o.stop(t + dur + .1); }
    f.connect(g); g.connect(kg);
  }
  function tone(dest, type, f0, f1, t, dur, v) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + Math.min(.02, dur * .2)); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + .02); }
  function slap(t, v) { const s = ac.createBufferSource(), g = ac.createGain(), q = ac.createBiquadFilter(); q.type = 'bandpass'; q.frequency.value = 1800; s.buffer = noise; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .06); s.connect(q); q.connect(g); g.connect(kg); s.start(t); s.stop(t + .08); }
  // a slow tune of my own on Sa Re Ga Ma Pa Dha, four lines of eight beats, over the eight-beat tabla pattern (keherwa)
  const NOTES = []; { let b = 0; for (const line of [[[0, 1], [2, 1], [5, 1], [7, 2], [5, 1], [7, 1], [9, 1]], [[9, 1], [12, 2], [9, 1], [7, 2], [5, 1], [7, 1]], [[7, 1], [9, 1], [7, 1], [5, 2], [4, 1], [2, 1], [4, 1]], [[2, 1], [5, 1], [4, 1], [2, 1], [0, 4]]]) for (const [n, d] of line) { NOTES.push([b, n, d]); b += d; } }
  const THEKA = ['dha', 'ge', 'na', 'ti', 'na', 'ka', 'dhi', 'na'];
  function pump() {
    const now = ac.currentTime;
    if (st.kirtan) {
      if (nextT < now) { nextT = now + .1; beat = 0; }
      while (nextT < now + .5) {
        const b = beat % 32, t = nextT, k = THEKA[b % 8];
        if (b === 0) { reed(-12, t, 32 * BEAT, .12); reed(-5, t, 32 * BEAT, .07); }
        for (const [s, n, d] of NOTES) if (s === b) reed(n, t, d * BEAT, .22);
        if (k === 'dha' || k === 'ge' || k === 'dhi') tone(kg, 'sine', 150, 70, t, .32, k === 'ge' ? .5 : .7);
        if (k === 'ka') slap(t, .25); else if (k !== 'ge') tone(kg, 'triangle', SA * 2, 0, t, .14, k === 'ti' ? .12 : .22);
        beat++; nextT += BEAT;
      }
    }
    if (st.sounds) {
      if (now > nextBird) { const n = 2 + Math.floor(Math.random() * 5), f = 2600 + Math.random() * 1800; for (let i = 0; i < n; i++) tone(sg, 'sine', f * (1 + Math.random() * .1), f * (1.15 + Math.random() * .25), now + .05 + i * (.09 + Math.random() * .05), .07, .05); nextBird = now + 2 + Math.random() * 6; }
      if (now > nextKoel) { for (let i = 0; i < 3; i++) tone(sg, 'sine', 780 + i * 60, 1250 + i * 90, now + .1 + i * .55, .34, .07); nextKoel = now + 18 + Math.random() * 25; }      // the koel's rising call
      if (now > nextBell) { for (const dt of [0, .18, .5, .68]) for (const [f, v] of [[2093, .06], [3136, .04], [4186, .02]]) tone(sg, 'sine', f, 0, now + .1 + dt, .5, v); nextBell = now + 25 + Math.random() * 40; }   // a cycle bell
    }
  }
  const coin = () => { if (audio()) for (const [f, d] of [[1975, 0], [2637, .07]]) tone(sg, 'triangle', f, 0, ac.currentTime + d, .35, .12); };
  // the kirtan is loud by the gurdwara and faint at the far end of the pind
  function near() { if (!ac) return; let d = 400; try { d = google.maps.geometry.spherical.computeDistanceBetween(pano.getPosition(), new google.maps.LatLng(GURDWARA)); } catch { } kg.gain.setTargetAtTime(st.kirtan ? Math.max(.1, .55 * 60 / Math.max(60, d)) : 0, ac.currentTime, .6); kf.frequency.setTargetAtTime(d < 80 ? 3200 : d < 250 ? 1800 : 1100, ac.currentTime, .6); }
  function sound() { const on = st.kirtan || st.sounds; if (on && audio()) { if (!timer) { nextBird = ac.currentTime + 1; nextKoel = ac.currentTime + 6; nextBell = ac.currentTime + 14; timer = setInterval(pump, 120); } } else if (!on && timer) { clearInterval(timer); timer = 0; } near(); }
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : (st.kirtan || st.sounds) && ac.resume(); });

  // ---------- kids playing: drawn, plainly not real, over the real photo ----------
  const kids = el('div'); kids.id = 'kids'; kids.hidden = true; document.body.insertBefore(kids, $('#ui'));
  const SKIN = '#c98d5e';
  function kid(x, y, s, o = {}) {
    const k = o.kurta || '#e8752a', leg = (dx, c) => `<g class="${c || ''}" style="transform-origin:${30 + dx}px 72px"><rect x="${26 + dx}" y="70" width="8" height="30" rx="4" fill="${o.pants || '#f4efe6'}"/><ellipse cx="${31 + dx}" cy="101" rx="7" ry="3.5" fill="#5a3a22"/></g>`;
    const arm = (side, deg, c) => { const px = side < 0 ? 20 : 40; return `<g class="${c || ''}" style="transform-origin:${px}px 44px"><rect x="${px - 4}" y="42" width="8" height="28" rx="4" fill="${k}" transform="rotate(${deg} ${px} 44)"/></g>`; };
    const hair = o.girl ? `<path d="M15 22a15 15 0 0 1 30 0v6h-30z" fill="#1d1410"/><path d="M14 24q-5 14-2 30M46 24q5 14 2 30" stroke="#1d1410" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="12" cy="55" r="3" fill="#e23b5a"/><circle cx="48" cy="55" r="3" fill="#e23b5a"/>` : `<path d="M15 21a15 15 0 0 1 30 0v3h-30z" fill="${o.patka || '#2456a6'}"/><circle cx="30" cy="5" r="6" fill="${o.patka || '#2456a6'}"/>`;
    return `<g transform="translate(${x} ${y}) scale(${s})"><g class="${o.cls || ''}">${leg(-6, o.legA)}${leg(6, o.legB)}<rect x="17" y="38" width="26" height="${o.girl ? 40 : 36}" rx="9" fill="${k}"/>${arm(-1, o.armL ?? 12, o.armAL)}${arm(1, o.armR ?? -12, o.armAR)}<circle cx="30" cy="24" r="14" fill="${SKIN}"/>${hair}<circle cx="25" cy="25" r="1.8" fill="#221"/><circle cx="35" cy="25" r="1.8" fill="#221"/><path d="M25 31q5 4 10 0" stroke="#221" stroke-width="1.6" fill="none" stroke-linecap="round"/></g></g>`;
  }
  const SCENES = {
    kite(W, H, s, y) {      // a kite high over the roofs, a boy holding the string
      const x = W * .56, hx = x + 44 * s, hy = y + 20 * s, kx = W * .36, ky = Math.max(90, H * .2);
      return kid(x, y, s, { kurta: '#2f8f5b', patka: '#d9690b', armR: -150 }) + `<g class="sway" style="transform-origin:${hx}px ${hy}px"><path d="M${hx} ${hy}Q${(hx + kx) / 2 + 30} ${(hy + ky) / 2 + 40} ${kx} ${ky + 26}" stroke="#fff" stroke-width="1.3" fill="none" opacity=".9"/><g transform="translate(${kx} ${ky}) scale(${s})"><path d="M0-30 22 0 0 30-22 0z" fill="#e23b5a" stroke="#fff" stroke-width="2"/><path d="M0-30 22 0 0 0z" fill="#f5c02c"/><path d="M0 30q-8 14 2 26q8 10-2 22" stroke="#f5c02c" stroke-width="3" fill="none" stroke-linecap="round"/></g></g>`;
    },
    tyre(W, H, s, y) {      // a boy running a tyre along with a stick
      return `<g class="run"><g transform="translate(0 ${y + 6 * s})">${kid(0, 0, s, { kurta: '#3d7fd0', patka: '#7a3fb0', legA: 'la', legB: 'lb', cls: 'bob', armR: -62 })}<path d="M${48 * s} ${52 * s}L${84 * s} ${78 * s}" stroke="#7a5230" stroke-width="${3 * s}" stroke-linecap="round"/><g transform="translate(${96 * s} ${80 * s})"><g class="spin" style="transform-origin:0 0"><circle r="${22 * s}" fill="none" stroke="#26221f" stroke-width="${8 * s}"/><path d="M${-22 * s} 0H${22 * s}M0 ${-22 * s}V${22 * s}" stroke="#4a443e" stroke-width="${2 * s}"/></g></g></g></g>`;
    },
    rope(W, H, s, y) {      // a girl skipping
      const x = W * .34, a = x + 10 * s, b = x + 50 * s, hy = y + 66 * s;
      return `<g class="rope" style="transform-origin:${x + 30 * s}px ${hy}px"><path d="M${a} ${hy}Q${x + 30 * s} ${hy + 62 * s} ${b} ${hy}" stroke="#f4efe6" stroke-width="${3 * s}" fill="none" stroke-linecap="round"/></g>` + kid(x, y, s, { girl: true, kurta: '#d6447a', pants: '#f5c02c', cls: 'jump', armL: 40, armR: -40 });
    },
    marbles(W, H, s, y) {    // two boys at marbles, one marble rolling to the ring
      const x = Math.max(8, (W - 210 * s) / 2), g = y + 104 * s;
      return `<ellipse cx="${x + 96 * s}" cy="${g}" rx="${26 * s}" ry="${7 * s}" fill="none" stroke="#fff" stroke-width="2" opacity=".85"/>` + kid(x, y, s, { kurta: '#e8752a', patka: '#2456a6', cls: 'bob', armR: -50 }) + kid(x + 150 * s, y, s, { kurta: '#8a5cc2', patka: '#2f8f5b', armL: 50, armAL: 'wave' }) + [['#3d7fd0', 88, 0], ['#e23b5a', 100, -3], ['#2f8f5b', 108, 2]].map(([c, dx, dy]) => `<circle cx="${x + dx * s}" cy="${g + dy * s}" r="${4 * s}" fill="${c}" stroke="#fff" stroke-width="1"/>`).join('') + `<g class="roll"><circle cx="${x + 44 * s}" cy="${g}" r="${4 * s}" fill="#f5c02c" stroke="#fff" stroke-width="1"/></g>`;
    }
  };
  function drawKids() {
    const on = st.kids && big === 'street'; kids.hidden = !on; if (!on) { kids.textContent = ''; return; }
    const W = innerWidth, H = innerHeight, s = Math.min(1.7, Math.max(1.1, H / 520)), y = Math.round(H * (H < 520 ? .2 : .42)), id = (pano.getPano && pano.getPano()) || '';
    let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; const names = Object.keys(SCENES), main = names[h % 4], show = [main];
    if (st.kite && main !== 'kite') show.push('kite'); else if (h % 3 === 0 && main !== 'tyre') show.push('tyre');
    kids.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${show.map(n => SCENES[n](W, H, s, n === 'kite' && main !== 'kite' ? y - 30 * s : y)).join('')}</svg>`;
  }

  // ---------- the sheet with the switches ----------
  const sheet = el('div', 'sheet'); sheet.id = 'bachpan'; sheet.hidden = true; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Childhood'); $('#ui').append(sheet);
  function openSheet() {
    closeSheet(); sheet.innerHTML = '<button class="x" aria-label="Close">×</button><h2>Childhood <span class="pa">ਬਚਪਨ</span></h2>';
    const row = (n, p, note, label, on, f, cls) => { const d = el('div', 'rk', `<div>${n} <span class="pa" style="display:inline">${p}</span><span>${note}</span></div>`), b = el('button', cls || '', label); if (on !== null) b.setAttribute('aria-pressed', on); b.onclick = f; d.append(b); sheet.append(d); return b; };
    const flip = k => () => { st[k] = !st[k]; save(); sound(); drawKids(); openSheet(); };
    row('Kirtan', 'ਕੀਰਤਨ', 'Harmonium and tabla, louder near the gurdwara', st.kirtan ? 'On' : 'Off', st.kirtan, flip('kirtan'));
    row('Village sounds', 'ਪਿੰਡ ਦੀਆਂ ਆਵਾਜ਼ਾਂ', 'Birds, a koel, a cycle bell', st.sounds ? 'On' : 'Off', st.sounds, flip('sounds'));
    row('Kids playing', 'ਬੱਚੇ ਖੇਡਦੇ', 'Drawn kids in the street: kites, marbles, a tyre, a skipping rope', st.kids ? 'On' : 'Off', st.kids, flip('kids'));
    row('The pind shop', 'ਪਿੰਡ ਦੀ ਹੱਟੀ', 'Walk to the real shop and buy something', 'Go', null, () => { closeSheet(); go(SHOP); }, 'go');
    const live = el('div', 'rk', '<div>Real live kirtan<span>Sri Harmandir Sahib on SikhNet Radio. It opens beside this page: press play there, then come back.</span></div><a href="https://play.sikhnet.com/radio/channel50" target="_blank" rel="noopener">Open</a>'); live.querySelector('a').onclick = () => { if (st.kirtan) { st.kirtan = false; save(); sound(); } closeSheet(); }; sheet.append(live);
    sheet.append(el('p', '', 'The street photos are real. The kirtan and sounds are made by this page, and the kids and the shop are pretend, just for fun.'));
    sheet.querySelector('.x').onclick = closeSheet; sheet.hidden = $('#shade').hidden = false;
  }

  // ---------- the shop: pretend money, a shopkeeper who talks Punjabi ----------
  const ITEMS = [['🍬', 'ਟੌਫ਼ੀ', 'Toffee', 5], ['🔵', 'ਬੰਟੇ', 'Marbles', 10], ['🪁', 'ਪਤੰਗ', 'Kite', 15], ['🍦', 'ਕੁਲਫ਼ੀ', 'Kulfi', 10], ['🥜', 'ਮੂੰਗਫਲੀ', 'Peanuts', 10], ['🍾', 'ਬੰਟੇ ਵਾਲਾ ਸੋਡਾ', 'Banta soda', 25], ['🍘', 'ਗੱਚਕ', 'Gachak', 10], ['🌀', 'ਲਾਟੂ', 'Spinning top', 20]];
  const SAID = { hello: ['ਆ ਜਾ ਪੁੱਤ! ਕੀ ਲੈਣਾ ਏ?', 'Come in, son! What will you have?'], sold: [['ਆਹ ਲੈ ਪੁੱਤ।', 'Here you go, son.'], ['ਹੋਰ ਕੁਝ ਚਾਹੀਦਾ?', 'Anything else?'], ['ਸ਼ਾਬਾਸ਼! ਘਰ ਸਿੱਧਾ ਜਾਈਂ।', 'Good lad! Go straight home.']], short: ['ਪੈਸੇ ਘੱਟ ਨੇ ਪੁੱਤ। ਬੇਬੇ ਤੋਂ ਹੋਰ ਲੈ ਆ।', 'Not enough money, son. Get some more from Bebe.'], bebe: ['ਬੇਬੇ: ਆਹ ਲੈ ਅਠਿਆਨੀ। ਸਾਰੀ ਨਾ ਖ਼ਰਚੀਂ!', 'Bebe: Here is an eight-anna coin. Do not spend it all!'], kite: ['ਪਤੰਗ ਬਾਹਰ ਉਡਾਈਂ, ਕੋਠੇ ਤੋਂ ਨਹੀਂ!', 'Fly the kite outside, not from the roof!'] };
  const UNCLE = '<svg viewBox="0 0 84 84" aria-hidden="true"><rect x="6" y="62" width="72" height="22" rx="4" fill="#8a5a33"/><path d="M18 84V64q0-14 24-14t24 14v20z" fill="#f4efe6"/><circle cx="42" cy="34" r="17" fill="#c98d5e"/><path d="M24 30q0-22 18-22t18 22q-9-8-18-8t-18 8z" fill="#2456a6"/><path d="M27 22q15-12 30 0" stroke="#3d7fd0" stroke-width="3" fill="none"/><path d="M26 38q2 20 16 20t16-20q-6 6-16 6t-16-6z" fill="#e9e4da"/><circle cx="36" cy="33" r="2" fill="#221"/><circle cx="48" cy="33" r="2" fill="#221"/><path d="M36 43q6 4 12 0" stroke="#7a4a2a" stroke-width="2" fill="none" stroke-linecap="round"/><g fill="#d9690b"><rect x="10" y="52" width="10" height="12" rx="3"/><rect x="64" y="52" width="10" height="12" rx="3"/></g></svg>';
  const shop = el('div', 'sheet'); shop.id = 'shop'; shop.hidden = true; shop.setAttribute('role', 'dialog'); shop.setAttribute('aria-label', 'The pind shop'); $('#ui').append(shop);
  function speak(pa) { try { const y = window.speechSynthesis, v = y && y.getVoices().find(v => /^pa/i.test(v.lang)); if (!v) return; const u = new SpeechSynthesisUtterance(pa.replace(/^ਬੇਬੇ: /, '')); u.voice = v; u.lang = v.lang; u.rate = .9; y.cancel(); y.speak(u); } catch { } }
  function tell([pa, en]) { const s = shop.querySelector('.say'); s.textContent = pa; s.append(el('span', '', en)); speak(pa); }
  function purse() { shop.querySelector('.purse b').textContent = st.paise; const b = shop.querySelector('.bag'); b.textContent = ''; const have = ITEMS.filter(i => st.bag[i[2]]); b.append(have.length ? 'ਝੋਲਾ · Your bag: ' : ''); for (const i of have) b.append(el('i', '', i[0] + '×' + st.bag[i[2]])); }
  function openShop() {
    closeSheet(); $('#here').hidden = true;
    shop.innerHTML = `<button class="x" aria-label="Close">×</button><div class="sk">${UNCLE}<div class="say"></div></div><div class="purse"><span>ਜੇਬ ਵਿੱਚ <b></b> ਪੈਸੇ<small>Paise in your pocket</small></span><button>ਬੇਬੇ ਤੋਂ ਪੈਸੇ ਮੰਗੋ<br>Ask Bebe for money</button></div><div class="items"></div><div class="bag"></div><p>Pretend money, just for fun. Nothing is really bought.</p>`;
    for (const it of ITEMS) { const [e, pa, en, cost] = it, b = el('button', '', `<i>${e}</i>${pa}<span>${en}</span><em>${cost} ਪੈਸੇ</em>`); b.onclick = () => { if (st.paise < cost) return tell(SAID.short); st.paise -= cost; st.bag[en] = (st.bag[en] || 0) + 1; if (en === 'Kite') st.kite = true; save(); coin(); purse(); tell(en === 'Kite' ? SAID.kite : SAID.sold[Math.floor(Math.random() * SAID.sold.length)]); }; shop.querySelector('.items').append(b); }
    shop.querySelector('.purse button').onclick = () => { st.paise += 50; save(); coin(); purse(); tell(SAID.bebe); };
    shop.querySelector('.x').onclick = () => { closeSheet(); if (st.kite) { st.kids = true; save(); drawKids(); say('Your kite is up. Look at the sky.', 5000); } };
    purse(); tell(SAID.hello); shop.hidden = $('#shade').hidden = false;
  }
  const atShop = () => { if (pano.getPano() === SHOP.pano && big === 'street' && $('#shade').hidden) card(SHOP.n, 'ਪਿੰਡ ਦੀ ਹੱਟੀ. A real shop; the shopping is pretend.', [['Step inside · ਅੰਦਰ ਜਾਓ', openShop, true]], 0); };

  let started = false;
  function start() {
    if (started) return; started = true;
    const b = el('button', '', 'Childhood'); b.id = 'bRonak'; b.onclick = openSheet; $('#top').insertBefore(b, $('#bPlaces'));
    pano.addListener('pano_changed', () => { drawKids(); setTimeout(atShop, 900); }); pano.addListener('position_changed', near);   // the place arrives a moment after the photo addEventListener('resize', drawKids);
    if (st.kirtan || st.sounds) addEventListener('pointerdown', sound, { once: true });
    drawKids();
  }
  window.ronak = { start, view: drawKids, shop: openShop, sheet: openSheet, state: () => ({ ...st, audio: ac ? ac.state : 'none', kirtanGain: kg ? +kg.gain.value.toFixed(3) : 0, level: (() => { if (!meter) return 0; const d = new Float32Array(meter.fftSize); meter.getFloatTimeDomainData(d); return +Math.sqrt(d.reduce((s, v) => s + v * v, 0) / d.length).toFixed(4); })(), kids: kids.querySelectorAll('svg > g').length }) };
  if (window.village) start();
})();
