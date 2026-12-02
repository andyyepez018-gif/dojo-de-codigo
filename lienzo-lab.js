/* Lienzo del Laboratorio: dibuja lo que manda turtle (python/dojo-turtle.py) con la misma geometría que el turtle
   de Python (origen en el centro, y hacia arriba, ángulos en grados). Anima los trazos según speed() y
   tracer(); con speed(0) o tracer(0) dibuja todo de golpe. Se puede guardar como PNG. */
(function (raiz) {
'use strict';
function crear() {
  const h = raiz.UI.h;
  const fondoCv = h('canvas', { class: 'lienzo-capa', 'aria-hidden': 'true' });
  const tortugaCv = h('canvas', { class: 'lienzo-capa', 'aria-hidden': 'true' });
  const marco = h('div', { class: 'lienzo-marco', role: 'img', 'aria-label': 'Dibujo del programa' }, fondoCv, tortugaCv);
  let ancho = 600, alto = 450, fondo = '#ffffff', cola = [], velocidad = 6, animar = true, cuadro = 0, trazos = 0, titulo = '';
  const tortugas = new Map();
  const ctx = fondoCv.getContext('2d'), ctxT = tortugaCv.getContext('2d');
  const escala = () => Math.min(2, raiz.devicePixelRatio || 1);
  function dimensiona() {
    const e = escala();
    for (const c of [fondoCv, tortugaCv]) { c.width = ancho * e; c.height = alto * e; }
    marco.style.aspectRatio = `${ancho} / ${alto}`;
    ctx.setTransform(e, 0, 0, -e, ancho * e / 2, alto * e / 2);       // origen al centro, y hacia arriba
    ctxT.setTransform(e, 0, 0, -e, ancho * e / 2, alto * e / 2);
    limpia();
  }
  function limpia() {
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, fondoCv.width, fondoCv.height); ctx.restore();
    marco.style.background = fondo;
  }
  function dibuja(op) {
    const [k] = op;
    if (k === 'linea') { const [, id, x1, y1, x2, y2, color, w] = op; ctx.strokeStyle = color; ctx.lineWidth = Math.max(1, w); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); pon(id, { x: x2, y: y2 }); trazos++; }
    else if (k === 'mueve') { const [, id, x, y] = op; pon(id, { x, y }); }
    else if (k === 'gira') { const [, id, r] = op; pon(id, { r }); }
    else if (k === 'tortuga') { const [, id, x, y, r, v] = op; tortugas.set(id, { x, y, r, v, color: '#222' }); }
    else if (k === 'visible') { const [, id, v] = op; pon(id, { v }); }
    else if (k === 'relleno') { const [, , pts, color] = op; ctx.fillStyle = color; ctx.beginPath(); for (let i = 0; i < pts.length; i += 2) (i ? ctx.lineTo : ctx.moveTo).call(ctx, pts[i], pts[i + 1]); ctx.closePath(); ctx.fill(); trazos++; }
    else if (k === 'punto') { const [, , x, y, d, color] = op; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, Math.max(1, d / 2), 0, Math.PI * 2); ctx.fill(); trazos++; }
    else if (k === 'texto') {
      const [, , x, y, texto, color, fuente, alinea] = op;
      ctx.save(); ctx.scale(1, -1); ctx.fillStyle = color;
      ctx.font = `${fuente[2] && /bold/.test(fuente[2]) ? 'bold ' : ''}${fuente[2] && /italic/.test(fuente[2]) ? 'italic ' : ''}${Math.round((fuente[1] || 8) * 1.33)}px ${fuente[0] || 'Arial'}, sans-serif`;
      ctx.textAlign = alinea === 'center' ? 'center' : alinea === 'right' ? 'right' : 'left'; ctx.fillText(texto, x, -y); ctx.restore(); trazos++;
    }
    else if (k === 'fondo') { fondo = op[1]; marco.style.background = fondo; }
    else if (k === 'limpia') limpia();
    else if (k === 'tamano') { ancho = Math.max(100, Math.min(1600, op[1] || 600)); alto = Math.max(100, Math.min(1200, op[2] || 450)); dimensiona(); }
    else if (k === 'velocidad') velocidad = Number(op[1]) || 0;
    else if (k === 'animar') animar = !!op[1];
    else if (k === 'titulo') titulo = op[1];
  }
  const pon = (id, cambios) => { const t = tortugas.get(id); if (t) Object.assign(t, cambios); };
  function pintaTortugas() {
    ctxT.save(); ctxT.setTransform(1, 0, 0, 1, 0, 0); ctxT.clearRect(0, 0, tortugaCv.width, tortugaCv.height); ctxT.restore();
    for (const t of tortugas.values()) {
      if (!t.v) continue;
      ctxT.save(); ctxT.translate(t.x, t.y); ctxT.rotate(t.r * Math.PI / 180);
      ctxT.fillStyle = '#1d1d1f'; ctxT.strokeStyle = '#fff'; ctxT.lineWidth = 1;
      ctxT.beginPath(); ctxT.moveTo(9, 0); ctxT.lineTo(-6, 5); ctxT.lineTo(-3, 0); ctxT.lineTo(-6, -5); ctxT.closePath(); ctxT.fill(); ctxT.stroke(); ctxT.restore();
    }
  }
  function bucle() {
    cuadro = 0;
    const deGolpe = !animar || velocidad === 0 || (raiz.matchMedia && raiz.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const porCuadro = deGolpe ? Infinity : Math.max(1, Math.round(velocidad * velocidad / 2));
    let n = 0;
    while (cola.length && n < porCuadro) { const op = cola.shift(); dibuja(op); if (op[0] === 'linea' || op[0] === 'mueve' || op[0] === 'gira') n++; }
    pintaTortugas();
    if (cola.length) cuadro = raiz.requestAnimationFrame(bucle);
  }
  dimensiona();
  return {
    el: marco,
    get trazos() { return trazos; },
    get titulo() { return titulo; },
    reinicia() { raiz.cancelAnimationFrame(cuadro); cuadro = 0; cola = []; tortugas.clear(); fondo = '#ffffff'; velocidad = 6; animar = true; trazos = 0; ancho = 600; alto = 450; titulo = ''; dimensiona(); pintaTortugas(); },
    agrega(ops) { cola.push(...ops); if (!cuadro) cuadro = raiz.requestAnimationFrame(bucle); },
    termina() { /* dibuja lo que falte al momento */ while (cola.length) dibuja(cola.shift()); pintaTortugas(); },
    png() { const c = h('canvas'); c.width = fondoCv.width; c.height = fondoCv.height; const x = c.getContext('2d'); x.fillStyle = fondo; x.fillRect(0, 0, c.width, c.height); x.drawImage(fondoCv, 0, 0); return c.toDataURL('image/png'); }
  };
}
raiz.LienzoLab = { crear };
})(typeof window !== 'undefined' ? window : globalThis);
