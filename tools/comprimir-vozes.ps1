<#
  Comprime as falas (assets\gerados\vozes\*.wav) para Opus/WebM pelo Chrome sem janela (MediaRecorder),
  corta o silêncio das pontas e grava js\data\vozes-embutidas.js (VOZES = {heroi: dataURL}).
  Uso: powershell -ExecutionPolicy Bypass -File tools\comprimir-vozes.ps1
#>
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
. (Join-Path $PSScriptRoot 'cdp.ps1')
$arqs = Get-ChildItem (Join-Path $root 'assets\gerados\vozes') -Filter '*-especial.wav' | Sort-Object Name
Start-Cdp 'about:blank' '400,300' 9406
$linhas = @()
try {
  foreach ($a in $arqs) {
    $b64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes($a.FullName))
    $js = @"
(async () => {
  const bin = atob('$b64'), u8 = Uint8Array.from(bin, c => c.charCodeAt(0));
  const ac = new AudioContext({sampleRate:48000}); await ac.resume();
  const buf = await ac.decodeAudioData(u8.buffer.slice(0));
  const x = buf.getChannelData(0), lim = .02; let i0 = 0, i1 = x.length - 1;
  while (i0 < x.length && Math.abs(x[i0]) < lim) i0++; while (i1 > i0 && Math.abs(x[i1]) < lim) i1--;
  i0 = Math.max(0, i0 - Math.round(buf.sampleRate * .04)); i1 = Math.min(x.length - 1, i1 + Math.round(buf.sampleRate * .12));
  const cort = ac.createBuffer(1, i1 - i0, buf.sampleRate); cort.copyToChannel(x.slice(i0, i1), 0);
  const dest = ac.createMediaStreamDestination(), src = ac.createBufferSource(); src.buffer = cort; src.connect(dest);
  const rec = new MediaRecorder(dest.stream, {mimeType:'audio/webm;codecs=opus', audioBitsPerSecond:40000}), partes = [];
  rec.ondataavailable = e => partes.push(e.data);
  const fim = new Promise(ok => rec.onstop = ok);
  rec.start(); src.start(); await new Promise(ok => src.onended = ok); await new Promise(ok => setTimeout(ok, 120)); rec.stop(); await fim;
  const blob = new Blob(partes, {type:'audio/webm'});
  const url = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
  ac.close(); return JSON.stringify({url, seg:+(cort.duration).toFixed(2)});
})()
"@
    $r = Cdp 'Runtime.evaluate' @{expression = $js; returnByValue = $true; awaitPromise = $true; userGesture = $true}
    $v = $r.result.result.value
    if (-not $v) { throw "falhou $($a.Name): $($r.result.exceptionDetails.exception.description)" }
    $o = $v | ConvertFrom-Json
    $k = $a.BaseName -replace '-especial$', ''
    $linhas += "  '$k':'$($o.url)',"
    "$k : $($o.seg)s, $([math]::Round($o.url.Length * 3 / 4 / 1KB)) KB"
  }
} finally { Stop-Cdp }
$js = "/* GERADO por tools\comprimir-vozes.ps1 - nao editar a mao.`n   Falas do especial de cada heroi (Qwen3-TTS, voz desenhada por descricao; Opus). Provisorias. */`nconst VOZES = {`n" + ($linhas -join "`n") + "`n};`n"
[IO.File]::WriteAllText((Join-Path $root 'js\data\vozes-embutidas.js'), $js, (New-Object Text.UTF8Encoding $false))
"gerado: js\data\vozes-embutidas.js ($($linhas.Count) vozes)"
