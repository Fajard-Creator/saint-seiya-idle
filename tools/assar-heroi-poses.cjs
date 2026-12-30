// Grava em .build/herois/cru as malhas antigas (json) e 46 poses reais do jogo por herói, usadas por tools/assar-heroi.py
// para achar onde a pele estica. Uso: NODE_PATH=$(npm root -g) node tools/assar-heroi-poses.cjs   (precisa do playwright)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..'), sai = path.join(raiz, '.build', 'herois', 'cru'), T = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.webp':'image/webp'};
(async () => {
  fs.mkdirSync(sai, {recursive:true});
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(raiz + u, (e, b) => { r.writeHead(e ? 404 : 200, {'content-type':T[path.extname(u)] || 'application/octet-stream'}); r.end(b); }); }).listen(0);
  const b = await chromium.launch({args:['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']}), p = await b.newPage();
  await p.goto(`http://127.0.0.1:${srv.address().port}/?semAbertura=1`); await p.waitForTimeout(800);
  for (const k of await p.evaluate(() => HEROIS3D_PRONTOS.filter(k => k !== 'protagonista'))){
    const r = await p.evaluate(async k => {
      await loadThree(); let D, g, rig;
      if (k === 'hades') D = {modelo:MODELO_HADES, rig:RIG_HADES, arma:{osso:'espada', tipo:'espada'}, alfa:false};
      else { if (!await carregarHeroi3DAntigo(k)) return null; const O = HEROI3D_DADOS[k]; D = {modelo:O.modelo, rig:O.rig, arma:O.arma, alfa:O.alfa, vistas:O.vistas}; }
      g = decodificarModeloIA(THREE, D.modelo); rig = montarRig(THREE, g, D.rig); rig.abaixa = HEROIS3D[k].bracos || 0;
      const arma = k === 'hades' ? null : HEROIS3D[k].arma, out = [], nomes = []; rig.ossos[0].updateMatrixWorld(true); rig.esq.calculateInverses();
      const roda = (nome, n, f, cada) => { for (let i = 0; i < n; i++){ poseHades(rig, Object.assign({dt:1 / 30, tempo:i / 30 + 3, vel:0, estado:'livre', t:0, k:0, avanco:0, arma, classe:null, corpo:null}, f(i, n)));
        if ((i + 1) % cada === 0){ rig.ossos[0].updateMatrixWorld(true); const m = []; rig.ossos.forEach((b, j) => m.push(...new THREE.Matrix4().multiplyMatrices(b.matrixWorld, rig.esq.boneInverses[j]).elements.map(v => +v.toFixed(5)))); out.push(m); nomes.push(nome); } } };
      roda('parado', 40, () => ({}), 40); roda('correr', 60, () => ({vel:1, avanco:.35}), 5);
      for (const c of [0, 1, 2]) roda('golpe' + c, 20, (i, n) => ({estado:'golpe', combo:c, k:i / n, t:i / 30}), 4);
      roda('parado', 20, () => ({}), 20); roda('hab', 30, i => ({estado:'hab', t:i / 30}), 6); roda('esp', 40, i => ({estado:'esp', t:i / 30}), 7);
      roda('esq', 14, (i, n) => ({estado:'esq', t:i / 30, k:i / n}), 4); roda('guarda', 20, () => ({guarda:1}), 20); roda('vitoria', 40, i => ({estado:'vitoria', t:i / 30}), 40); roda('derrota', 50, i => ({estado:'derrota', t:i / 30}), 25);
      const txt = v => typeof v === 'string' || !v ? v : btoa(Array.from(v, c => String.fromCharCode(c)).join('')); D.rig = {ossos:D.rig.ossos, idx:txt(D.rig.idx), pes:txt(D.rig.pes), corte:txt(D.rig.corte)};
      return {D, P:{nomes, out, ossos:rig.ossos.map(b => b.name)}};
    }, k);
    if (r){ fs.writeFileSync(path.join(sai, k + '.json'), JSON.stringify(r.D)); fs.writeFileSync(path.join(sai, k + '-poses.json'), JSON.stringify(r.P)); } console.log(k, r ? r.P.nomes.length + ' poses' : 'não carregou');
  }
  await b.close(); srv.close();
})().catch(e => { console.error(e.message); process.exit(1); });
