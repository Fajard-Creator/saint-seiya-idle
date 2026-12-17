<#
  v0.21.1: trilhas GRAVADAS (instrumentais) geradas no computador com o ACE-Step 1.5 no ComfyUI local (tools\musica-local.py).
  Gratuito, sem conta, sem cota. Licença do modelo: MIT. As etiquetas descrevem só instrumentos e clima (nada de nomes de
  jogos, filmes ou compositores): as faixas são originais.
  Saída bruta: assets\gerados\trilhas\brutas\<cena>-<semente>.flac (fora do jogo; o jogo usa os laços de tools\laco-trilha.py).
  Uso: powershell -ExecutionPolicy Bypass -File tools\gerar-trilhas.ps1 [-Cenas sala,combate] [-Sementes 7,21] [-Dur 120]
#>
param([string[]]$Cenas = @(), [int[]]$Sementes = @(7), [double]$Dur = 120)
$ErrorActionPreference = 'Stop'
$raiz = Split-Path $PSScriptRoot
$py = 'C:\Users\perse\IA\comfyui\ComfyUI_windows_portable\python_embeded\python.exe'
$pasta = Join-Path $raiz 'assets\gerados\trilhas\brutas'
New-Item -ItemType Directory -Force $pasta | Out-Null

# clima de cada tela do jogo (mesmos nomes das cenas de js/core/som.js); andamento e tom são escolhas de ajuste
$T = [ordered]@{
  abertura = @{bpm = 60;  tom = 'D minor'; tags = 'epic dark cinematic orchestral main theme, solemn deep male choir, ancient lyre, low brass, swelling war drums, majestic, mythic, slow, instrumental'}
  sala     = @{bpm = 70;  tom = 'D minor'; tags = 'dark atmospheric orchestral, ancient greek temple at dusk, solemn low strings, plucked lyre, soft male choir pad, distant frame drums, calm, majestic, instrumental'}
  oraculo  = @{bpm = 66;  tom = 'A minor'; tags = 'mystical cinematic ambient, ethereal choir pad, harp arpeggios, glass bells, deep drone, ancient ritual, mysterious, slow, instrumental'}
  combate  = @{bpm = 120; tom = 'D minor'; tags = 'epic orchestral battle music, pounding war drums, aggressive low brass, staccato strings ostinato, heroic male choir, dark, intense, cinematic, instrumental'}
  acao     = @{bpm = 132; tom = 'E minor'; tags = 'driving dark orchestral action, fast war drums, relentless string ostinato, brass stabs, tense, urgent, cinematic, instrumental'}
  ascensao = @{bpm = 80;  tom = 'F minor'; tags = 'slow building heroic orchestral, deep choir, low strings, distant war drums, rising tension, mountain temple, solemn, cinematic, instrumental'}
  chefe    = @{bpm = 110; tom = 'C minor'; tags = 'massive dark orchestral boss battle, thunderous drums, roaring low brass, chanting male choir, dissonant strings, menacing, cinematic, instrumental'}
  # v0.84: um clima por domínio de chefe final (blocos de 12 templos depois do Hipérion)
  'dom-cronos'       = @{bpm = 72;  tom = 'G minor'; tags = 'dark slow orchestral, deep tolling bells, ticking clockwork percussion, sustained low strings, solemn male choir, ancient god of time, ominous, cinematic, instrumental'}
  'dom-tifao'        = @{bpm = 116; tom = 'C minor'; tags = 'volcanic dark orchestral, thunderous war drums, roaring low brass, rumbling timpani rolls, fiery storm, menacing chanting choir, intense, cinematic, instrumental'}
  'dom-kraken'       = @{bpm = 84;  tom = 'D minor'; tags = 'deep ocean dark orchestral, surging low strings like waves, long horn swells, underwater ambience, distant choir, ominous abyss, cinematic, instrumental'}
  'dom-encelado'     = @{bpm = 76;  tom = 'E minor'; tags = 'colossal stone giant orchestral, heavy slow pounding drums, earth shaking low brass, deep rumbling bass, massive male choir, ancient mountain, cinematic, instrumental'}
  'dom-equidna'      = @{bpm = 92;  tom = 'B minor'; tags = 'sinister serpentine orchestral, snake-like reed woodwind melody, hissing shakers, eerie tremolo strings, dark venomous lair, tense, cinematic, instrumental'}
  'dom-hecatonquiro' = @{bpm = 124; tom = 'F minor'; tags = 'relentless titan battle orchestral, layered polyrhythmic war drums, hammering anvils, driving brass ostinato, chaotic strings, chanting choir, cinematic, instrumental'}
}
if ($Cenas.Count) { $lista = $Cenas } else { $lista = @($T.Keys) }

function ComfyNoAr { try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 3 'http://127.0.0.1:8188/system_stats' | Out-Null; return $true } catch { return $false } }
$ligou = $null
if (-not (ComfyNoAr)) {
  'ligando o ComfyUI local...'
  $ligou = Start-Process -PassThru -WindowStyle Hidden -WorkingDirectory 'C:\Users\perse\IA\comfyui\ComfyUI_windows_portable' $py -ArgumentList '-s', 'ComfyUI\main.py', '--windows-standalone-build', '--listen', '127.0.0.1', '--port', '8188', '--disable-auto-launch'
  for ($i = 0; $i -lt 120 -and -not (ComfyNoAr); $i++) { Start-Sleep -Seconds 2 }
  if (-not (ComfyNoAr)) { throw 'o ComfyUI não respondeu' }
}
try {
  foreach ($c in $lista) {
    if (-not $T.Contains($c)) { "cena desconhecida: $c"; continue }
    foreach ($s in $Sementes) {
      $f = Join-Path $pasta "$c-$s.flac"
      if (Test-Path $f) { "já existe: $f"; continue }
      & $py -I (Join-Path $PSScriptRoot 'musica-local.py') $f --tags $T[$c].tags --bpm $T[$c].bpm --tom $T[$c].tom --dur $Dur --semente $s
    }
  }
} finally {
  if ($ligou) { Stop-Process -Id $ligou.Id -Force; 'ComfyUI local desligado' }
}
