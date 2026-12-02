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
  @{ k = 'vfx/hades-corte';           src = 'assets\gerados\vfx\hades-corte.png';           w = 512; h = 128; faixa = @(.43, .59) }   # a faixa do corte ocupa ~46-56% da altura da imagem gerada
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
$js = "/* GERADO por tools\embutir-assets.ps1 - nao editar a mao.`n   Imagens geradas pelo GPT-6.2-Astra (origem em assets\gerados\ORIGEM.md), revisadas pelo Claude; provisorias. */`nconst ASSETS_IMG = {`n" + ($linhas -join "`n") + "`n};`n"
[IO.File]::WriteAllText((Join-Path $root 'js\data\assets-embutidos.js'), $js, (New-Object System.Text.UTF8Encoding $false))
"gerado: js\data\assets-embutidos.js"
