<#
  Executa a bateria de testes do jogo no Chrome sem janela e mostra o resultado.
  Uso:   powershell -ExecutionPolicy Bypass -File tools\testar.ps1            (testes)
         powershell -ExecutionPolicy Bypass -File tools\testar.ps1 -Capturas  (testes + capturas de tela em tests\capturas)
  Código de saída: 0 = tudo passou; 1 = alguma falha ou erro na página.
#>
param([switch]$Capturas, [string]$Filtro = "")
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
. (Join-Path $PSScriptRoot 'cdp.ps1')
$enc = New-Object System.Text.UTF8Encoding $false
$url = 'file:///' + ((Join-Path $root 'index.html') -replace '\\', '/') + '?semAbertura=1&qa=1'   # a tela de abertura tem teste próprio
$falhou = $false
try {
  Start-Cdp $url '1280,720'
  if (-not (Wait-Js "typeof depoisDaAbertura === 'function' && typeof S === 'object' && !!S" 40000)){ throw 'A página não terminou de carregar.' }
  $boot = Js "JSON.stringify(__erros)"
  Js ([IO.File]::ReadAllText((Join-Path $root 'tests\testes.js'), $enc)) | Out-Null
  $res = (Js ("runTests(" + (ConvertTo-Json $Filtro) + ").then(r => JSON.stringify(r))")) | ConvertFrom-Json
  ""
  "  TESTES: $($res.passou)/$($res.total) passaram"
  "  " + ('-' * 60)
  foreach ($r in $res.resultados){ if ($r.ok){ "  [ok]    $($r.nome)" } else { "  [FALHA] $($r.nome)"; "          $($r.erro)" } }
  $erros = (Js "JSON.stringify(__erros)") | ConvertFrom-Json
  "  " + ('-' * 60)
  if ($erros.Count){ "  Erros registrados na página:"; $erros | ForEach-Object { "   - $_" } } else { "  Nenhum erro registrado na página (carregamento e testes)." }
  if ($res.falhou -gt 0 -or $erros.Count -gt 0){ $falhou = $true }
  if ($Capturas){
    $dir = Join-Path $root 'tests\capturas'; New-Item -ItemType Directory -Force $dir | Out-Null
    Js "S = defaultState(); S.showHades = false; save(); closeModal(); closeScreens(); renderAll(); 'ok'" | Out-Null
    Start-Sleep -Milliseconds 500; Shot (Join-Path $dir 'lobby-desktop.png')
    Js "openScreen('equipe'); 'ok'" | Out-Null; Start-Sleep -Milliseconds 300; Shot (Join-Path $dir 'equipe-desktop.png')
    Js "openScreen('design'); 'ok'" | Out-Null; Start-Sleep -Milliseconds 300; Shot (Join-Path $dir 'sistema-visual.png')
    Js "openDetail('hades'); 'ok'" | Out-Null; Start-Sleep -Milliseconds 400; Shot (Join-Path $dir 'hades-tela.png')
    Js "openScreen('personagens'); 'ok'" | Out-Null; Start-Sleep -Milliseconds 400; Shot (Join-Path $dir 'personagens.png')
    Js "openProfile(); 'ok'" | Out-Null; Start-Sleep -Milliseconds 300; Shot (Join-Path $dir 'perfil-desktop.png')
    Js "perfilAba='moldura'; render_perfil(); 'ok'" | Out-Null; Start-Sleep -Milliseconds 300; Shot (Join-Path $dir 'perfil-molduras.png')
    Js "openDetail('hades'); abrirVisualizador3D('hades'); 'ok'" | Out-Null
    if (Wait-Js "!!(V3D && V3D.modelo)" 90000){
      $poses = @(
        @('hades3d-corpo', "camera3D('corpo'); acao3D(0); V3D.k=null;"),
        @('hades3d-rosto', "camera3D('rosto'); acao3D(0); V3D.k=null;"),
        @('hades3d-armadura', "camera3D('armadura'); acao3D(0); V3D.k=null;"),
        @('hades3d-ataque', "camera3D('corpo'); aplicarLuz3D('combate'); acao3D(5); V3D.k=.47;"),
        @('hades3d-especial', "camera3D('corpo'); aplicarLuz3D('invocacao'); acao3D(7); V3D.k=.7;"),
        @('hades3d-asas', "camera3D('asas'); aplicarLuz3D('tela'); acao3D(0); V3D.k=null;"),
        @('hades3d-espada', "camera3D('espada'); aplicarLuz3D('pecas'); acao3D(0); V3D.k=null;"))
      foreach ($p in $poses){ Js ($p[1] + " 'ok'") | Out-Null; Start-Sleep -Milliseconds 3500; Shot (Join-Path $dir ($p[0] + '.png')) }
      Js "V3D.k=null; fecharVisualizador3D(); 'ok'" | Out-Null
    } else { "  O visualizador 3D não carregou para as capturas."; $falhou = $true }
    Set-Viewport 390 844 $true
    Js "closeScreens(); 'ok'" | Out-Null; Start-Sleep -Milliseconds 500; Shot (Join-Path $dir 'lobby-celular.png')
    Js "openScreen('equipe'); 'ok'" | Out-Null; Start-Sleep -Milliseconds 300; Shot (Join-Path $dir 'equipe-celular.png')
    "  Capturas salvas em $dir"
  }
} catch { "  ERRO NO EXECUTOR: $($_.Exception.Message)"; $falhou = $true }
finally { Stop-Cdp }
if ($falhou){ exit 1 } else { exit 0 }
