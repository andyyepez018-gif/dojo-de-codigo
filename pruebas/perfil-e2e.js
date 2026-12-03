// Perfil en un navegador real: se entra tocando la foto, se edita, se sube una foto y se conserva; con cuenta,
// muestra el nombre y la ficha.   node pruebas/perfil-e2e.js [capturas]   (docs/ en el puerto 8770)
const { chromium } = require('playwright');
const zlib = require('zlib'), path = require('path'), fs = require('fs');
const { supabaseFalso } = require('./supabase-falso.js');
const URL = 'http://localhost:8770/';
const capturas = process.argv[2] || null; if (capturas) fs.mkdirSync(capturas, { recursive: true });
let bien = 0, mal = 0; const ok = (n, c, d) => { if (c) { bien++; console.log('  ✓ ' + n); } else { mal++; console.log('  ✗ ' + n + (d !== undefined ? ' → ' + JSON.stringify(d).slice(0, 300) : '')); } };
const pausa = ms => new Promise(r => setTimeout(r, ms));
/* Un PNG de 400×300 de verdad (para probar el recorte y la reducción a 192×192) */
function png(w, hh) {
  const crc = b => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xEDB88320 : c >>> 1; } return ~c >>> 0; };
  const trozo = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(hh, 4); ihdr[8] = 8; ihdr[9] = 2;
  const filas = []; for (let y = 0; y < hh; y++) { const f = Buffer.alloc(1 + w * 3); for (let x = 0; x < w; x++) { f[1 + x * 3] = x % 256; f[2 + x * 3] = y % 256; f[3 + x * 3] = 120; } filas.push(f); }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), trozo('IHDR', ihdr), trozo('IDAT', zlib.deflateSync(Buffer.concat(filas))), trozo('IEND', Buffer.alloc(0))]);
}
(async () => {
  const b = await chromium.launch(), errores = [];
  const nuevo = async (vp, conCuenta) => {
    const c = await b.newContext({ viewport: vp });
    if (conCuenta) await supabaseFalso(c);
    else await c.addInitScript(() => { try { localStorage.setItem('dojo-pruebas', '1'); localStorage.setItem('dojo-cuenta-config', JSON.stringify({ url: '', anon: '' })); localStorage.setItem('dojo-iniciado', '1'); } catch (e) {} });
    const p = await c.newPage(); p.on('pageerror', e => errores.push(e.message)); return { c, p };
  };
  console.log('1. Entrar tocando la foto');
  let { c, p } = await nuevo({ width: 1280, height: 900 });
  await p.goto(URL + '#hoy'); await p.waitForSelector('#rango-lateral .boton-perfil');
  ok('en el menú está la foto (las iniciales) que lleva al perfil', await p.locator('#rango-lateral .boton-perfil .avatar').count() === 1);
  await p.locator('#rango-lateral .boton-perfil').click(); await p.waitForSelector('.perfil-cabecera');
  ok('el perfil se abre con portada, rango y números', /#perfil$/.test(p.url()) && await p.locator('.datos-perfil .dato-perfil').count() >= 10 && /Rango 1 de/.test(await p.textContent('.perfil-cabecera')));
  ok('el título de la pestaña dice «Tu perfil»', /Tu perfil/.test(await p.title()));
  console.log('2. Editar el perfil y poner foto');
  await p.getByRole('button', { name: 'Editar perfil' }).click();
  await p.fill('#perfil-nombre', 'Ana Programadora'); await p.fill('#perfil-bio', 'Aprendo Python y PHP para hacer mi primera web.');
  await p.getByRole('button', { name: 'Guardar' }).click(); await pausa(200);
  ok('el nombre y la frase se ven en el perfil', (await p.textContent('#perfil-nombre-visible')) === 'Ana Programadora' && /primera web/.test(await p.textContent('.bio-perfil')));
  const [chooser] = await Promise.all([p.waitForEvent('filechooser'), p.locator('.cambiar-foto').click()]);
  await chooser.setFiles({ name: 'foto.png', mimeType: 'image/png', buffer: png(400, 300) }); await pausa(600);
  const foto = await p.evaluate(() => JSON.parse(localStorage.getItem('dojo-progreso')).perfil.foto || '');
  ok('la foto se reduce a JPEG pequeño y se guarda en el perfil', /^data:image\/jpeg;base64,/.test(foto) && foto.length < 160000, foto.slice(0, 40));
  ok('la foto aparece en el perfil y en el menú', await p.locator('.perfil-cabecera .avatar img').count() === 1 && await p.locator('#rango-lateral .avatar img').count() === 1);
  const dims = await p.locator('.perfil-cabecera .avatar img').evaluate(i => [i.naturalWidth, i.naturalHeight]);
  ok('recortada en cuadrado de 192×192', dims[0] === 192 && dims[1] === 192, dims);
  if (capturas) await p.screenshot({ path: path.join(capturas, 'perfil-escritorio.png'), fullPage: true });
  await p.reload(); await p.waitForSelector('.perfil-cabecera');
  ok('al recargar sigue todo', (await p.textContent('#perfil-nombre-visible')) === 'Ana Programadora' && await p.locator('.perfil-cabecera .avatar img').count() === 1);
  await p.getByRole('button', { name: 'Quitar la foto' }).click(); await pausa(200);
  ok('se puede quitar la foto (vuelven las iniciales)', await p.locator('.perfil-cabecera .avatar img').count() === 0 && (await p.textContent('.perfil-cabecera .iniciales')) === 'AP');
  await c.close();
  console.log('3. En el móvil');
  ({ c, p } = await nuevo({ width: 390, height: 820 }));
  await p.goto(URL + '#hoy'); await p.waitForSelector('#rango-cabecera .boton-perfil');
  ok('arriba, junto al rango, está la foto', await p.locator('#rango-cabecera .boton-perfil').isVisible());
  await p.locator('#rango-cabecera .boton-perfil').click(); await p.waitForSelector('.perfil-cabecera');
  ok('el perfil cabe en el móvil sin desbordar', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  if (capturas) await p.screenshot({ path: path.join(capturas, 'perfil-movil.png'), fullPage: true });
  await c.close();
  console.log('4. Con cuenta: nombre y ficha de la cuenta');
  ({ c, p } = await nuevo({ width: 1280, height: 900 }, true));
  await p.goto(URL + '#hoy'); await p.waitForSelector('#acceso');
  await p.getByRole('tab', { name: 'Crear cuenta' }).click();
  for (const [k, v] of Object.entries({ nombre: 'Luis Gómez', correo: 'luis@correo.com', ficha: '2834567', clave: 'clave1234', clave2: 'clave1234' })) await p.fill('#acceso-' + k, v);
  await p.check('#acceso-acepta'); await p.click('#acceso-crear'); await p.waitForSelector('#acceso', { state: 'detached' });
  await p.locator('#bienvenida-registro').getByRole('button', { name: 'Entendido' }).click();
  await p.locator('#rango-lateral .boton-perfil').click(); await p.waitForSelector('.perfil-cabecera'); await pausa(800);
  ok('el perfil muestra el nombre y la ficha de la cuenta', /Luis Gómez/.test(await p.textContent('#perfil-nombre-visible')) && /Ficha 2834567/.test(await p.textContent('.perfil-cabecera')), await p.textContent('.perfil-cabecera'));
  await c.close();
  ok('sin errores de JavaScript', errores.length === 0, errores);
  console.log(`\n${bien} bien, ${mal} mal`); await b.close(); process.exit(mal ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
