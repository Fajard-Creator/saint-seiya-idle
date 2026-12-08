<#
  v0.18: gera as formas 3D dos monstros da Ascensão 3D a partir da arte pintada (assets\gerados\inimigos2d\<nome>.png),
  no Space GRATUITO do Hunyuan3D-2mv (sem conta e sem custo), simplifica localmente e junta tudo em js\data\modelos-monstros.js.
  Só a FORMA sai daqui: a pintura do jogo é projetada sobre ela (js\ascensao\monstros3d.js).
  Uso: powershell -ExecutionPolicy Bypass -File tools\gerar-monstros3d.ps1 [-Nomes espartoi,lobo] [-Refazer]
#>
param([string[]]$Nomes = @('espartoi', 'hoplita', 'lobo', 'satiro', 'automato', 'harpia', 'gorgona', 'sacerdote', 'ciclope', 'minotauro', 'quimera'), [switch]$Refazer)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$dir = Join-Path $root 'assets\gerados\monstros3d'; New-Item -ItemType Directory -Force $dir | Out-Null
$chefes = @('minotauro', 'quimera')
foreach ($n in $Nomes) {
  foreach ($v in @('', '-ataque')) {
    $nome = "$n$v"; $img = Join-Path $root "assets\gerados\inimigos2d\$nome.png"
    if (-not (Test-Path $img)) { "sem arte: $nome"; continue }
    $bruto = Join-Path $dir "$nome-bruto.glb"; $js = Join-Path $dir "modelo-$nome.js"
    if ($Refazer -or -not (Test-Path $bruto)) {
      "forma: $nome"
      for ($t = 1; $t -le 3; $t++) {
        try { & powershell -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot 'hunyuan3d.ps1') -Frente $img -Saida (Join-Path $dir "$nome.glb") -SemTextura -SoForma; if (Test-Path $bruto) { break } }
        catch { "  tentativa $t falhou: $($_.Exception.Message)" }
        Start-Sleep -Seconds 20
      }
      if (-not (Test-Path $bruto)) { "  DESISTI: $nome"; continue }
    }
    if ($Refazer -or -not (Test-Path $js)) {
      $alvo = if ($chefes -contains $n) { 10000 } else { 6500 }
      & powershell -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot 'preparar-modelo.ps1') -Glb $bruto -Nome $nome -Alvo $alvo
      Move-Item -Force (Join-Path $root "js\data\modelo-$nome.js") $js
    }
  }
}
# junta num arquivo (js\data\modelos-monstros.js), sem as ilhas soltas que a IA deixa em volta
& 'C:\Users\perse\IA\comfyui\ComfyUI_windows_portable\python_embeded\python.exe' -I (Join-Path $PSScriptRoot 'juntar-monstros3d.py')
