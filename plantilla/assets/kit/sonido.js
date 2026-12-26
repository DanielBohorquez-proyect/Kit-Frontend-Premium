/* ============================================================
   SONIDO AMBIENTE OPCIONAL (skill landing-escena-3d) · vanilla, sin build, sin archivos de audio.
   Zumbido grave sintetizado con Web Audio (sin licencias) cuyo filtro se abre con la velocidad del scroll,
   y un «toque» suave al pasar el puntero por los elementos marcados. APAGADO por defecto: solo suena
   tras pulsar el botón (los navegadores no dejan sonar audio sin un gesto, y mucha gente navega en el trabajo).
     <button type="button" class="sonido" data-sonido aria-pressed="false">Sonido</button>
     <a … data-sonido-toque>…</a>
   Estado para pruebas: window.__sonido = { activo, contexto }.
   ============================================================ */
(() => {
  const botones = [...document.querySelectorAll('[data-sonido]')];
  const estado = { activo: false, contexto: null };
  window.__sonido = estado;
  if (!botones.length) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) { botones.forEach((b) => { b.hidden = true; }); return; }

  let ctx, salida, filtro;
  const crear = () => {
    ctx = new AC(); estado.contexto = ctx;
    salida = ctx.createGain(); salida.gain.value = 0; salida.connect(ctx.destination);
    filtro = ctx.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 260; filtro.Q.value = 6; filtro.connect(salida);
    // Dos osciladores graves desafinados (latido lento) + un armónico suave
    [[55, 'sawtooth', 0.12], [55.4, 'sawtooth', 0.12], [110.3, 'sine', 0.05], [164.8, 'triangle', 0.025]].forEach(([f, tipo, v]) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.value = f; g.gain.value = v; o.connect(g).connect(filtro); o.start();
    });
    // LFO lento sobre el filtro: «respira»
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 70; lfo.connect(lg).connect(filtro.frequency); lfo.start();
  };

  const pinta = () => botones.forEach((b) => { b.setAttribute('aria-pressed', String(estado.activo)); b.classList.toggle('is-activo', estado.activo); });
  const alternar = async () => {
    if (!ctx) crear();
    estado.activo = !estado.activo;
    if (estado.activo) await ctx.resume();
    const t = ctx.currentTime;
    salida.gain.cancelScheduledValues(t); salida.gain.setValueAtTime(salida.gain.value, t);
    salida.gain.linearRampToValueAtTime(estado.activo ? 0.5 : 0, t + (estado.activo ? 1.6 : 0.5));
    if (!estado.activo) setTimeout(() => { if (!estado.activo) ctx.suspend(); }, 600);
    pinta();
  };
  botones.forEach((b) => b.addEventListener('click', alternar));

  // Velocidad del scroll → apertura del filtro (más rápido = más brillante)
  let yAnt = scrollY, vel = 0;
  const bucle = () => {
    const y = scrollY; vel += (Math.min(60, Math.abs(y - yAnt)) - vel) * 0.08; yAnt = y;
    if (estado.activo && filtro) filtro.frequency.setTargetAtTime(240 + vel * 28, ctx.currentTime, 0.12);
    requestAnimationFrame(bucle);
  };
  requestAnimationFrame(bucle);

  // Toque al pasar el puntero (solo con sonido activado y puntero fino)
  if (matchMedia('(pointer: fine)').matches) document.addEventListener('pointerover', (e) => {
    if (!estado.activo || !e.target.closest?.('[data-sonido-toque]')) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = 'sine'; o.frequency.setValueAtTime(880, t); o.frequency.exponentialRampToValueAtTime(1320, t + 0.08);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    o.connect(g).connect(salida); o.start(t); o.stop(t + 0.2);
  });
  pinta();
})();
