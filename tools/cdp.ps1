# Cliente mínimo do Chrome DevTools Protocol, usado pelos testes automatizados.
# Abre o Chrome sem janela, injeta um coletor de erros antes dos scripts da página e permite avaliar JS e tirar capturas.
$script:CdpId = 0
function Find-Chrome(){
  foreach ($c in @("$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
                   "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe")){ if ($c -and (Test-Path $c)){ return $c } }
  throw 'Chrome ou Edge não encontrado.'
}
function Start-Cdp([string]$url, [string]$size = '1280,720', [int]$port = 9334, [switch]$Gpu){
  $script:CdpProf = Join-Path $env:TEMP ("agora-teste-" + [guid]::NewGuid().ToString('N').Substring(0, 8))
  # padrão: renderização por software (SwiftShader), igual em qualquer máquina. -Gpu (v0.18.2): usa a placa de vídeo de
  # verdade (ANGLE/Direct3D 11) para MEDIR desempenho (tools\medir-desempenho.ps1); os testes continuam no padrão
  $gl = if ($Gpu) { @('--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--disable-frame-rate-limit') } else { @('--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist') }
  $cargs = @('--headless=new', "--remote-debugging-port=$port", "--user-data-dir=$script:CdpProf", '--no-first-run', '--no-default-browser-check') + $gl +
           @("--window-size=$size", '--hide-scrollbars', '--allow-file-access-from-files', 'about:blank')   # v0.11.1: o modo 3D carrega o modelo (arquivo à parte) também a partir do disco
  if ($env:CDP_EXTRA) { $cargs = @($env:CDP_EXTRA.Split(" ")) + $cargs }   # v0.64: opções extras do navegador para uma conferência (ex.: som sem clique)
  $script:CdpProc = Start-Process (Find-Chrome) -ArgumentList $cargs -PassThru
  $tgt = $null
  for ($i = 0; $i -lt 80 -and -not $tgt; $i++){ Start-Sleep -Milliseconds 250; try { $tgt = (Invoke-RestMethod "http://127.0.0.1:$port/json" -TimeoutSec 2) | Where-Object { $_.type -eq 'page' } | Select-Object -First 1 } catch {} }
  if (-not $tgt){ throw 'O Chrome não respondeu.' }
  $script:Ws = New-Object System.Net.WebSockets.ClientWebSocket
  $script:Ws.ConnectAsync([Uri]$tgt.webSocketDebuggerUrl, [Threading.CancellationToken]::None).Wait()
  Cdp 'Page.enable' @{} | Out-Null
  Cdp 'Runtime.enable' @{} | Out-Null
  $collector = "window.__erros = []; addEventListener('error', e => __erros.push('ERRO ' + e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno));" +
               "addEventListener('unhandledrejection', e => __erros.push('PROMISE ' + (e.reason && (e.reason.message || e.reason))));" +
               "{ const ce = console.error; console.error = (...a) => { __erros.push('CONSOLE ' + a.map(x => x && x.message || x).join(' ')); ce.apply(console, a); }; }"
  Cdp 'Page.addScriptToEvaluateOnNewDocument' @{source = $collector} | Out-Null
  Cdp 'Page.navigate' @{url = $url} | Out-Null
}
function Cdp([string]$method, $params){
  $script:CdpId++; $id = $script:CdpId
  $bytes = [Text.Encoding]::UTF8.GetBytes((@{id = $id; method = $method; params = $params} | ConvertTo-Json -Depth 20 -Compress))
  $script:Ws.SendAsync([ArraySegment[byte]]$bytes, 'Text', $true, [Threading.CancellationToken]::None).Wait()
  $buf = New-Object byte[] 1048576
  while ($true){
    $ms = New-Object IO.MemoryStream
    do { $r = $script:Ws.ReceiveAsync([ArraySegment[byte]]$buf, [Threading.CancellationToken]::None); $r.Wait(); $ms.Write($buf, 0, $r.Result.Count) } while (-not $r.Result.EndOfMessage)
    $txt = [Text.Encoding]::UTF8.GetString($ms.ToArray())
    if ($txt -match ('^\{"id":' + $id + ',')){ return ($txt | ConvertFrom-Json) }
  }
}
function Js([string]$expr){
  $r = Cdp 'Runtime.evaluate' @{expression = $expr; returnByValue = $true; awaitPromise = $true}
  if ($r.result.exceptionDetails){ return 'EXC: ' + $r.result.exceptionDetails.exception.description }
  return $r.result.result.value
}
function Wait-Js([string]$cond, [int]$timeoutMs = 30000){ $t = 0; while ($t -lt $timeoutMs){ if ((Js $cond) -eq $true){ return $true }; Start-Sleep -Milliseconds 250; $t += 250 }; return $false }
function Shot([string]$path){ $r = Cdp 'Page.captureScreenshot' @{format = 'png'}; [IO.File]::WriteAllBytes($path, [Convert]::FromBase64String($r.result.data)) }
function Set-Viewport([int]$w, [int]$h, [bool]$mobile = $false){ Cdp 'Emulation.setDeviceMetricsOverride' @{width = $w; height = $h; deviceScaleFactor = 1; mobile = $mobile} | Out-Null }
function Stop-Cdp(){
  try { $script:Ws.Dispose() } catch {}
  try { Stop-Process -Id $script:CdpProc.Id -Force -ErrorAction Stop } catch {}
  Start-Sleep -Milliseconds 400
  try { Remove-Item -Recurse -Force $script:CdpProf -ErrorAction Stop } catch {}
}
