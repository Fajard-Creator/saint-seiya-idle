<#
  v0.18.2 (PDF §13: "meça FPS, memória e tempo de carregamento; defina metas após medir a base").
  Mede o jogo na PLACA DE VÍDEO desta máquina (Chrome com ANGLE/Direct3D 11, não o SwiftShader dos testes):
   - carregamento da página (DOMContentLoaded, load) e memória JS depois de carregar;
   - Ascensão 3D: tempo para montar a cena, FPS real com a subida no AUTO (8 s, quadros sem limite de 60) e
     percentis do tempo de quadro; custo por quadro (lógica + desenho, com a placa sincronizada a cada quadro) e o
     teto de FPS que ele permite; chamadas de desenho, triângulos, geometrias, texturas e programas; memória JS;
   - lobby: FPS parado (animações da tela).
  Uso: powershell -ExecutionPolicy Bypass -File tools\medir-desempenho.ps1 [-Saida arquivo.json]
  Um PC não é um celular: os números de celular de verdade continuam a medir no aparelho (medidor de FPS nas
  Configurações). Isto dá a BASE e mostra onde está o custo.
#>
param([string]$Saida = '', [int]$Porta = 9591, [string]$Grupo = '')   # -Grupo "hades,hercules,panaceia" mede a Ascensão em grupo (v0.21)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'cdp.ps1')
$root = Split-Path $PSScriptRoot
$url = 'file:///' + ($root -replace '\\', '/') + '/index.html?semAbertura=1'
$res = [ordered]@{}
$GrupoJs = if ($Grupo) { '[' + ((($Grupo -split ',') | ForEach-Object { "'" + $_.Trim() + "'" }) -join ',') + ']' } else { 'null' }
if ($Grupo) { $res.grupo = $Grupo }
foreach ($vp in @(@(1280, 720, $false, 'desktop-1280x720'), @(844, 390, $true, 'celular-deitado-844x390'))) {
  Start-Cdp $url "$($vp[0]),$($vp[1])" $Porta -Gpu
  try {
    Set-Viewport $vp[0] $vp[1] $vp[2]
    Cdp 'Page.reload' @{ignoreCache = $true} | Out-Null
    Wait-Js "typeof S==='object' && typeof openScreen==='function'" 60000 | Out-Null
    Wait-Js "document.readyState==='complete'" 8000 | Out-Null   # o evento load pode demorar (ou não vir): não segura a medição
    Start-Sleep -Seconds 2
    $m = [ordered]@{}
    $m.carga = Js "(() => { const n = performance.getEntriesByType('navigation')[0]; return {dom_ms:Math.round(n.domContentLoadedEventEnd), load_ms:n.loadEventEnd ? Math.round(n.loadEventEnd) : 'load ainda não veio', estado:document.readyState, heap_mb:+(performance.memory.usedJSHeapSize / 1048576).toFixed(1)}; })()"
    $m.lobby = Js "(async () => { closeModal(); closeScreens(); const ts = []; let on = true; const f = t => { ts.push(t); if (on) requestAnimationFrame(f); }; requestAnimationFrame(f); await new Promise(r => setTimeout(r, 4000)); on = false; return {fps:+((ts.length - 1) / ((ts[ts.length - 1] - ts[0]) / 1000)).toFixed(1)}; })()"
    $m.a3d = Js @"
(async () => {
  const t0 = performance.now(); S.a3d = {max:0, estrelas:{}}; S.settings.a3Auto = true;
  await iniciarAscensao3D(1, $GrupoJs);
  /* A3 é "let" (não fica em window); espera com limite de 60 s */
  const pronto = () => typeof A3 !== 'undefined' && A3 && A3.r && A3.h && !document.getElementById('a3Carr');
  for (let i = 0; i < 1200 && !pronto(); i++) await new Promise(r => setTimeout(r, 50));
  if (!pronto()){ const c = document.getElementById('a3Carr'); return {erro:'o 3D não ficou pronto: ' + (c ? c.innerText : '?')}; }
  const montar = performance.now() - t0;
  await new Promise(r => setTimeout(r, 2500));   /* deixa compilar e aquecer */
  const gl = A3.r.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
  const placa = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  /* FPS real com a subida no AUTO */
  const ts = []; let on = true; const f = t => { ts.push(t); if (on) requestAnimationFrame(f); }; requestAnimationFrame(f);
  await new Promise(r => setTimeout(r, 8000)); on = false;
  const d = ts.slice(1).map((t, i) => t - ts[i]).sort((a, b) => a - b), q = p => +d[Math.min(d.length - 1, Math.floor(d.length * p))].toFixed(2);
  const fps = +((ts.length - 1) / ((ts[ts.length - 1] - ts[0]) / 1000)).toFixed(1);
  const inf = A3.r.info, cena = {chamadas:inf.render.calls, triangulos:inf.render.triangles, geometrias:inf.memory.geometries, texturas:inf.memory.textures, programas:(inf.programs || []).length};
  const tela = {canvas:A3.r.domElement.width + 'x' + A3.r.domElement.height, pixelRatio:+A3.r.getPixelRatio().toFixed(2)};
  /* custo por quadro: o laço do jogo para; lógica + desenho, com a placa sincronizada (readPixels) a cada quadro */
  A3.pausado = true; await new Promise(r => setTimeout(r, 100));
  const px = new Uint8Array(4); let logica = 0, desenho = 0; const N = 90;
  for (let i = 0; i < 10; i++){ a3dPasso(A3, 1 / 60); if (typeof a3dLonge === 'function') a3dLonge(A3); A3.r.render(A3.cena, A3.cam); } gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  for (let i = 0; i < N; i++){ const a = performance.now(); a3dPasso(A3, 1 / 60); if (typeof a3dLonge === 'function') a3dLonge(A3); const b = performance.now(); A3.r.render(A3.cena, A3.cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const c = performance.now(); logica += b - a; desenho += c - b; }
  const custo = {logica_ms:+(logica / N).toFixed(2), desenho_ms:+(desenho / N).toFixed(2), teto_fps:Math.round(1000 / ((logica + desenho) / N))};
  A3.pausado = false;
  return {placa, montar_ms:Math.round(montar), fps_auto:fps, quadro_ms:{p50:q(.5), p95:q(.95), p99:q(.99)}, custo, cena, tela, heap_mb:+(performance.memory.usedJSHeapSize / 1048576).toFixed(1), erros:(window.__erros || []).slice(0, 3)};
})()
"@
    $res[$vp[3]] = $m
  } finally { Stop-Cdp }
}
$json = $res | ConvertTo-Json -Depth 8
if ($Saida) { $json | Set-Content -Encoding utf8 $Saida }
$json
