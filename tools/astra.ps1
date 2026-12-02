<#
  Ponte com o GPT-6.2-Astra (ChatGPT/Codex do usuario, ja logado na extensao do VS Code).
  Usa o codex.exe que vem com a extensao "openai.chatgpt" em modo nao interativo e SOMENTE LEITURA:
  o Astra nao altera nenhum arquivo do projeto; quem integra o resultado no jogo e o Claude.
  Nenhum token fica neste arquivo: a autenticacao e a do proprio Codex (~/.codex).
  Consome a cota do plano ChatGPT do usuario (sem cobranca extra por API).

  Imagem:   powershell -ExecutionPolicy Bypass -File tools\astra.ps1 -Imagem -Nome fx\fogo-impacto.png -Pedido "..."
  Consulta: powershell -ExecutionPolicy Bypass -File tools\astra.ps1 -Pedido "..."
  Imagem de referencia (melhorar/variar): acrescente -Referencia caminho\da\imagem.png
#>
param(
  [Parameter(Mandatory = $true)][string]$Pedido,
  [switch]$Imagem,
  [string]$Nome = '',
  [string]$Referencia = '',
  [string]$Modelo = 'gpt-6.2-astra'
)
$ErrorActionPreference = 'Stop'
$OutputEncoding = New-Object System.Text.UTF8Encoding $false
[Console]::OutputEncoding = $OutputEncoding
$root = Split-Path $PSScriptRoot

$ext = Get-ChildItem "$env:USERPROFILE\.vscode\extensions" -Directory -Filter 'openai.chatgpt-*' | Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $ext) { throw 'Extensao do ChatGPT (openai.chatgpt) nao encontrada no VS Code.' }
$codex = Get-ChildItem $ext.FullName -Recurse -Filter 'codex.exe' | Select-Object -First 1
if (-not $codex) { throw 'codex.exe nao encontrado dentro da extensao.' }

$regras = @'
Project: "KLEOS - Gloria dos Herois", a mobile gacha + idle RPG based on Greek mythology (public domain), anime-styled heroes and armor.
Hard rules: everything must be ORIGINAL. Never copy or imitate characters, armor designs, logos, UI, music or assets from other games, anime or brands (e.g. Saint Seiya / Knights of the Zodiac, Hades the videogame, AFK Arena, Epic Seven). No text, letters, watermarks or signatures inside images unless explicitly asked.
Never paint a checkerboard pattern to fake transparency. Battle/VFX effects: pure black (#000000) background, because the game blends them additively; no fog blobs filling the frame. Sprites/portraits/icons: real alpha transparency.
Palette reference: dark night blues, bronze/gold accents, marble white; Hades uses black regalia, silver trims, teal soul-fire (#66D6C2) and crimson.
'@

$tmp = Join-Path $env:TEMP ('astra-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Force $tmp | Out-Null
$resp = Join-Path $tmp 'resposta.txt'
$args2 = @('exec', '-m', $Modelo, '--sandbox', 'read-only', '--skip-git-repo-check', '-C', $tmp, '-o', $resp)
if ($Referencia) { $args2 += @('-i', (Resolve-Path $Referencia).Path) }

if ($Imagem) {
  if (-not $Nome) { throw 'Use -Nome para o arquivo de saida (ex.: fx\fogo-impacto.png).' }
  $texto = "$regras`n`nTASK: generate exactly ONE image with your image generation tool. Do not write any files yourself.`n$Pedido`nReply only with the generated image path and its size in pixels."
} else {
  $texto = "$regras`n`nTASK (answer only, do not modify any files): $Pedido"
}

$gerados = Join-Path $env:USERPROFILE '.codex\generated_images'
$inicio = Get-Date
$ErrorActionPreference = 'Continue'   # o Codex escreve o progresso em stderr; no PS 5.1 isso viraria erro
$texto | & $codex.FullName @args2 - 2>$null | Out-Null
$ErrorActionPreference = 'Stop'
$resposta = if (Test-Path $resp) { [IO.File]::ReadAllText($resp, [Text.Encoding]::UTF8).Trim() } else { '' }

if ($Imagem) {
  $novo = Get-ChildItem $gerados -Recurse -Include *.png, *.webp, *.jpg -ErrorAction SilentlyContinue |
    Where-Object { $_.LastWriteTime -ge $inicio.AddSeconds(-2) } | Sort-Object LastWriteTime -Descending | Select-Object -First 1
  if (-not $novo) { Remove-Item $tmp -Recurse -Force; throw "O Astra nao gerou imagem. Resposta: $resposta" }
  $destino = Join-Path (Join-Path $root 'assets\gerados') $Nome
  New-Item -ItemType Directory -Force (Split-Path $destino) | Out-Null
  Copy-Item $novo.FullName $destino -Force
  $log = Join-Path $root 'assets\gerados\ORIGEM.md'
  if (-not (Test-Path $log)) { [IO.File]::WriteAllText($log, "# Origem das imagens geradas`n`nGeradas pelo GPT-6.2-Astra (Codex/ChatGPT do usuario) via tools\astra.ps1. Provisorias ate aprovacao.`n`n", (New-Object System.Text.UTF8Encoding $false)) }
  $linha = "- $(Get-Date -Format 'yyyy-MM-dd HH:mm') | ``$Nome`` | modelo $Modelo | pedido: $($Pedido -replace "`r?`n", ' ')`n"
  [IO.File]::AppendAllText($log, $linha, (New-Object System.Text.UTF8Encoding $false))
  "IMAGEM: $destino"
}
if ($resposta) { "RESPOSTA:`n$resposta" }
Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
