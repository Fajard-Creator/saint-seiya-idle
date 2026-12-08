<#
  v0.18: gera as formas 3D dos monstros da Ascensao 3D a partir da arte pintada (assets\gerados\inimigos2d\<nome>.png),
  simplifica localmente e junta tudo em js\data\modelos-monstros.js (tools\juntar-monstros3d.py).
  So a FORMA sai daqui: a pintura do jogo e projetada sobre ela (js\ascensao\monstros3d.js).
  Padrao: Space GRATUITO do Hunyuan3D-2mv no Hugging Face (tem cota diaria de GPU; nunca assinar plano pago).
  -Local: gera no ComfyUI da propria maquina (tools\hunyuan3d-local.py), sem cota. Liga o ComfyUI se estiver
  desligado e desliga no fim.
  Uso: powershell -ExecutionPolicy Bypass -File tools\gerar-monstros3d.ps1 [-Nomes espartoi,lobo] [-Refazer] [-Local] [-Pasta escadaria] [-Semente 77]
  -Pasta: outra pasta de arte em assets\gerados (v0.18.1: o titã acorrentado vem de escadaria\tita.png)
  -Semente: outra semente no modo -Local, quando a forma sai com partes faltando (apague o -bruto.glb e o modelo-*.js antes)
#>
param([string[]]$Nomes = @('espartoi', 'hoplita', 'lobo', 'satiro', 'automato', 'harpia', 'gorgona', 'sacerdote', 'ciclope', 'minotauro', 'quimera'), [switch]$Refazer, [switch]$Local, [string]$Pasta = 'inimigos2d', [int]$Semente = 1234)
$ErrorActionPreference = 'Stop'
$Nomes = @($Nomes | ForEach-Object { $_ -split ',' } | Where-Object { $_ })   # com -File a lista chega como um texto só
$root = Split-Path $PSScriptRoot
$py = 'C:\Users\perse\IA\comfyui\ComfyUI_windows_portable\python_embeded\python.exe'
$dir = Join-Path $root 'assets\gerados\monstros3d'; New-Item -ItemType Directory -Force $dir | Out-Null
$chefes = @('minotauro', 'quimera')
$grandes = @{ 'tita' = 14000 }   # cenário grande, visto de perto
function ComfyNoAr { try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 3 'http://127.0.0.1:8188/system_stats' | Out-Null; return $true } catch { return $false } }
$ligou = $null
if ($Local -and -not (ComfyNoAr)) {
  'ligando o ComfyUI local...'
  $ligou = Start-Process -PassThru -WindowStyle Hidden -WorkingDirectory 'C:\Users\perse\IA\comfyui\ComfyUI_windows_portable' $py -ArgumentList '-s', 'ComfyUI\main.py', '--windows-standalone-build', '--listen', '127.0.0.1', '--port', '8188', '--disable-auto-launch'
  for ($i = 0; $i -lt 120 -and -not (ComfyNoAr); $i++) { Start-Sleep -Seconds 2 }
  if (-not (ComfyNoAr)) { throw 'o ComfyUI local nao subiu' }
}
try {
  foreach ($n in $Nomes) {
    foreach ($v in @('', '-ataque')) {
      $nome = "$n$v"; $img = Join-Path $root "assets\gerados\$Pasta\$nome.png"
      if (-not (Test-Path $img)) { "sem arte: $nome"; continue }
      $bruto = Join-Path $dir "$nome-bruto.glb"; $js = Join-Path $dir "modelo-$nome.js"
      if ($Refazer -or -not (Test-Path $bruto)) {
        "forma: $nome"
        if ($Local) { & $py -I (Join-Path $PSScriptRoot 'hunyuan3d-local.py') $img $bruto --semente $Semente }
        else {
          for ($t = 1; $t -le 3; $t++) {
            try { & powershell -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot 'hunyuan3d.ps1') -Frente $img -Saida (Join-Path $dir "$nome.glb") -SemTextura -SoForma; if (Test-Path $bruto) { break } }
            catch { "  tentativa $t falhou: $($_.Exception.Message)" }
            Start-Sleep -Seconds 20
          }
        }
        if (-not (Test-Path $bruto)) { "  DESISTI: $nome"; continue }
      }
      if ($Refazer -or -not (Test-Path $js)) {
        $alvo = if ($grandes.ContainsKey($n)) { $grandes[$n] } elseif ($chefes -contains $n) { 10000 } else { 6500 }
        & powershell -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot 'preparar-modelo.ps1') -Glb $bruto -Nome $nome -Alvo $alvo
        Move-Item -Force (Join-Path $root "js\data\modelo-$nome.js") $js
      }
    }
  }
} finally {
  if ($ligou) { Stop-Process -Id $ligou.Id -Force; 'ComfyUI local desligado' }
}
# junta num arquivo (js\data\modelos-monstros.js), sem as ilhas soltas que a IA deixa em volta
& $py -I (Join-Path $PSScriptRoot 'juntar-monstros3d.py')
