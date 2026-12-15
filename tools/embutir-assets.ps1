<#
  Converte as imagens aprovadas de assets\ em dados embutidos (js\data\assets-embutidos.js),
  para que funcionem tambem no arquivo unico (dist\kleos.html) e no link publicado.
  Efeitos (VFX) usam fundo preto + mistura aditiva, entao viram JPEG leve (sem alfa).
  Uso: powershell -ExecutionPolicy Bypass -File tools\embutir-assets.ps1
#>
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$root = Split-Path $PSScriptRoot
# chave publicada -> origem, tamanho final e recorte (faixa vertical central, em fracao da altura)
$itens = @(
  @{ k = 'vfx/hades-selo-julgamento'; src = 'assets\gerados\vfx\hades-selo-julgamento.png'; w = 512; h = 512 },
  @{ k = 'vfx/hades-impacto';         src = 'assets\gerados\vfx\hades-impacto.png';         w = 256; h = 256 },
  @{ k = 'vfx/hades-corte';           src = 'assets\gerados\vfx\hades-corte.png';           w = 512; h = 128; faixa = @(.43, .59) },   # a faixa do corte ocupa ~46-56% da altura da imagem gerada
  # v0.11.1: agua pintada (Poseidon e herois de agua) e efeitos neutros (brancos) tingidos por elemento no jogo
  @{ k = 'vfx/agua-corte';      src = 'assets\gerados\vfx\agua-corte.png';      w = 768; h = 512 },
  @{ k = 'vfx/agua-impacto';    src = 'assets\gerados\vfx\agua-impacto.png';    w = 512; h = 512 },
  @{ k = 'vfx/agua-onda';       src = 'assets\gerados\vfx\agua-onda.png';       w = 768; h = 410; faixa = @(.2, 1) },
  @{ k = 'vfx/agua-mare';       src = 'assets\gerados\vfx\agua-mare.png';       w = 900; h = 600 },
  @{ k = 'vfx/agua-redemoinho'; src = 'assets\gerados\vfx\agua-redemoinho.png'; w = 512; h = 512 },
  @{ k = 'vfx/neutro-flecha';   src = 'assets\gerados\vfx\neutro-flecha.png';   w = 768; h = 102; faixa = @(.4, .6) },
  @{ k = 'vfx/neutro-explosao'; src = 'assets\gerados\vfx\neutro-explosao.png'; w = 512; h = 512 },
  @{ k = 'vfx/neutro-escudo';   src = 'assets\gerados\vfx\neutro-escudo.png';   w = 512; h = 512 },
  @{ k = 'vfx/neutro-cura';     src = 'assets\gerados\vfx\neutro-cura.png';     w = 512; h = 512 }
)
$jpg = [Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object MimeType -eq 'image/jpeg'
$ep = New-Object Drawing.Imaging.EncoderParameters 1
$ep.Param[0] = New-Object Drawing.Imaging.EncoderParameter ([Drawing.Imaging.Encoder]::Quality), 88L
$linhas = @()
foreach ($it in $itens) {
  $p = Join-Path $root $it.src
  if (-not (Test-Path $p)) { Write-Warning "faltando: $($it.src)"; continue }
  $img = [Drawing.Image]::FromFile($p)
  $sy = 0; $sh = $img.Height
  if ($it.faixa) { $sy = [int]($img.Height * $it.faixa[0]); $sh = [int]($img.Height * ($it.faixa[1] - $it.faixa[0])) }
  $bmp = New-Object Drawing.Bitmap $it.w, $it.h
  $g = [Drawing.Graphics]::FromImage($bmp)
  $g.Clear([Drawing.Color]::Black)   # alfa (se houver) vira preto: neutro na mistura aditiva
  $g.InterpolationMode = 'HighQualityBicubic'; $g.SmoothingMode = 'HighQuality'; $g.PixelOffsetMode = 'HighQuality'
  $g.DrawImage($img, (New-Object Drawing.Rectangle 0, 0, $it.w, $it.h), 0, $sy, $img.Width, $sh, [Drawing.GraphicsUnit]::Pixel)
  $ms = New-Object IO.MemoryStream
  $bmp.Save($ms, $jpg, $ep)
  $b64 = [Convert]::ToBase64String($ms.ToArray())
  $linhas += "  '$($it.k)':'data:image/jpeg;base64,$b64',"
  "embutido: $($it.k) ($($it.w)x$($it.h), $([math]::Round($ms.Length / 1KB)) KB)"
  $g.Dispose(); $bmp.Dispose(); $img.Dispose(); $ms.Dispose()
}
# Sprites com transparencia (personagens 2D pintados) e ilustracoes: WebP pelo Chrome sem janela
# (o System.Drawing nao grava WebP; PNG com alfa ficaria ~5x maior no arquivo unico).
$webp = @()
# sprites recortados (pastas de personagens/inimigos/cenario): todo .png que nao seja "-bruto"
# v0.10: artes das 10 atividades (cenas largas, direto da imagem gerada) e icones de materiais (recortados)
foreach ($b in (Get-ChildItem (Join-Path $root 'assets\gerados\atividades') -Filter *-bruto.png -ErrorAction SilentlyContinue)) {
  $webp += @{ k = 'atividades/' + ($b.BaseName -replace '-bruto$', ''); src = "assets\gerados\atividades\$($b.Name)"; q = 0.72; w = 960 } }   # v0.11.3: mais leve (limite de 16 MB)
# v0.11: fundos pintados do lobby (um por fase da historia), direto da imagem gerada
foreach ($b in (Get-ChildItem (Join-Path $root 'assets\gerados\lobby') -Filter *-bruto.png -ErrorAction SilentlyContinue)) {
  $webp += @{ k = 'lobby/' + ($b.BaseName -replace '-bruto$', ''); src = "assets\gerados\lobby\$($b.Name)"; q = 0.76; w = 1400 } }
# v0.11.3: arte da tela de abertura (deitada e em pe)
foreach ($b in (Get-ChildItem (Join-Path $root 'assets\gerados\abertura') -Filter *-bruto.png -ErrorAction SilentlyContinue)) {
  $webp += @{ k = 'abertura/' + ($b.BaseName -replace '-bruto$', ''); src = "assets\gerados\abertura\$($b.Name)"; q = 0.76; w = $(if ($b.Name -like '*empe*') { 860 } else { 1280 }) } }
# v0.11.2: as quatro vistas do Hades 3D (pintura projetada no modelo), direto da imagem gerada
foreach ($v in 'frente', 'costas', 'perfil-esq', 'perfil-dir') { $b = Join-Path $root "assets\gerados\hades3d\$v-bruto.png"; if (Test-Path $b) { $webp += @{ k = "hades3d/$v"; src = "assets\gerados\hades3d\$v-bruto.png"; q = 0.82; w = 768 } } }
# v0.11.1: arenas de batalha (uma por modo e por capitulo), direto da imagem gerada
foreach ($b in (Get-ChildItem (Join-Path $root 'assets\gerados\arenas') -Filter *-bruto.png -ErrorAction SilentlyContinue)) {
  $webp += @{ k = 'arenas/' + ($b.BaseName -replace '-bruto$', ''); src = "assets\gerados\arenas\$($b.Name)"; q = 0.74; w = 1280 } }   # leve: o arquivo unico tem limite de 16 MB
# v0.15: ilustracoes das 18 cartas (retrato 2:3, mostradas no maximo a ~160 px de largura)
foreach ($b in (Get-ChildItem (Join-Path $root 'assets\gerados\cartas') -Filter *-bruto.png -ErrorAction SilentlyContinue)) {
  $webp += @{ k = 'cartas/' + ($b.BaseName -replace '-bruto$', ''); src = "assets\gerados\cartas\$($b.Name)"; q = 0.74; w = 320 } }
# v0.15: mapas pintados dos capitulos da Historia (retrato 9:16)
foreach ($b in (Get-ChildItem (Join-Path $root 'assets\gerados\historia') -Filter *-bruto.png -ErrorAction SilentlyContinue)) {
  $webp += @{ k = 'historia/' + ($b.BaseName -replace '-bruto$', ''); src = "assets\gerados\historia\$($b.Name)"; q = 0.72; w = 720 } }
# v0.15: cenarios dos banners do Oraculo (um por banner), direto da imagem gerada
foreach ($b in (Get-ChildItem (Join-Path $root 'assets\gerados\oraculo') -Filter *-bruto.png -ErrorAction SilentlyContinue)) {
  $webp += @{ k = 'oraculo/' + ($b.BaseName -replace '-bruto$', ''); src = "assets\gerados\oraculo\$($b.Name)"; q = 0.7; w = 960 } }
foreach ($i in (Get-ChildItem (Join-Path $root 'assets\gerados\icones') -Filter *.png -ErrorAction SilentlyContinue | Where-Object { $_.Name -notlike '*-bruto.png' })) {
  $webp += @{ k = 'icones/' + $i.BaseName; src = "assets\gerados\icones\$($i.Name)"; q = 0.9; w = 128 } }   # 128: nitido no celular (tela 2x)
# v0.16.1: icones pintados das habilidades (basico/ativa/passiva por classe, elementos, especial, esquiva...)
foreach ($i in (Get-ChildItem (Join-Path $root 'assets\gerados\habs') -Filter *.png -ErrorAction SilentlyContinue | Where-Object { $_.Name -notlike '*-bruto.png' })) {
  $webp += @{ k = 'habs/' + $i.BaseName; src = "assets\gerados\habs\$($i.Name)"; q = 0.86; w = 96 } }   # 96: botao de 104 px no celular
# v0.17: Mercado da Agora (produtos, pacotes, molduras com transparencia e previas de cosmeticos)
foreach ($i in (Get-ChildItem (Join-Path $root 'assets\gerados\mercado') -Filter *.png -ErrorAction SilentlyContinue | Where-Object { $_.Name -notlike '*-bruto.png' })) {
  $webp += @{ k = 'mercado/' + $i.BaseName; src = "assets\gerados\mercado\$($i.Name)"; q = 0.84; w = $(if ($i.Name -like 'moldura-*') { 200 } else { 160 }) } }
foreach ($pasta in 'hades2d', 'zeus2d', 'poseidon2d', 'herois2d', 'inimigos2d', 'escadaria', 'prot2d') {
  $dir = Join-Path $root "assets\gerados\$pasta"; if (-not (Test-Path $dir)) { continue }
  Get-ChildItem $dir -Filter *.png | Where-Object { $_.Name -notlike '*-bruto.png' } | ForEach-Object {
    $webp += @{ k = "$pasta/$($_.BaseName)"; src = "assets\gerados\$pasta\$($_.Name)"; q = 0.88 } }
  # ilustracoes de especial, fundos e mapa: direto da imagem gerada, reduzidas
  Get-ChildItem $dir -Filter *-bruto.png | Where-Object { $_.Name -match '^(especial|fundo\d|mapa|chao\d?|panorama|rocha)-bruto\.png$' } | ForEach-Object {
    $b = $_.BaseName -replace '-bruto$', ''
    $w = switch -regex ($b) { '^mapa$' { 900 } '^chao\d?$' { 1024 } '^panorama$' { 1536 } '^rocha$' { 512 } default { 1152 } }
    $webp += @{ k = "$pasta/$b"; src = "assets\gerados\$pasta\$($_.Name)"; q = 0.76; w = $w } }
}
# metadados de recorte (recortar-sprite.ps1 grava <sprite>.json): recorte e ancora em px da imagem gerada
$meta = @()
foreach ($it in $webp) { $j = (Join-Path $root $it.src) -replace '\.png$', '.json'; if ((Test-Path $j) -and $it.src -notlike '*-bruto.png') { $meta += "  '$($it.k)':" + [IO.File]::ReadAllText($j).Trim() + ',' } }
. (Join-Path $PSScriptRoot 'cdp.ps1')
Start-Cdp 'about:blank' '800,600' 9377
try {
  foreach ($it in $webp) {
    $p = Join-Path $root $it.src
    if (-not (Test-Path $p)) { Write-Warning "faltando: $($it.src)"; continue }
    $b64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes($p))
    $w = if ($it.w) { $it.w } else { 0 }
    $expr = "new Promise(ok => { const im = new Image(); im.onload = () => { const w = $w || im.width, h = Math.round(im.height * w / im.width); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, w, h); ok(c.toDataURL('image/webp', $($it.q))); }; im.onerror = () => ok('ERRO'); im.src = 'data:image/png;base64,$b64'; })"
    $url = Js $expr
    if (-not $url -or -not $url.StartsWith('data:image/webp')) { throw "falha ao converter $($it.src): $url" }
    $linhas += "  '$($it.k)':'$url',"
    "embutido: $($it.k) (webp, $([math]::Round($url.Length * 3 / 4 / 1KB)) KB)"
  }
} finally { Stop-Cdp }
$js = "/* GERADO por tools\embutir-assets.ps1 - nao editar a mao.`n   Imagens geradas pelo GPT-6.2-Astra (origem em assets\gerados\ORIGEM.md), revisadas pelo Claude; provisorias. */`nconst ASSETS_IMG = {`n" + ($linhas -join "`n") + "`n};`nconst SPRITES_META = {`n" + ($meta -join "`n") + "`n};`n"
[IO.File]::WriteAllText((Join-Path $root 'js\data\assets-embutidos.js'), $js, (New-Object System.Text.UTF8Encoding $false))
"gerado: js\data\assets-embutidos.js"
