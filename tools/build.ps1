<#
  Gera dist\kleos.html: um arquivo único (CSS e JS embutidos) a partir dos módulos,
  no formato usado pela página publicada no claude.ai (sem <html>/<head>/<body>, que o publicador adiciona).
  Uso: powershell -ExecutionPolicy Bypass -File tools\build.ps1
#>
param([switch]$DadosExternos)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$enc = New-Object System.Text.UTF8Encoding $false
$index = [IO.File]::ReadAllText((Join-Path $root 'index.html'), $enc).Replace("`r`n", "`n")
$css = ([regex]::Matches($index, '<link rel="stylesheet" href="(css/[^"]+)">') | ForEach-Object { [IO.File]::ReadAllText((Join-Path $root $_.Groups[1].Value), $enc).Trim() }) -join "`n"
$scripts = [regex]::Matches($index, '<script src="(js/[^"]+)"></script>')
$b = $index.IndexOf("<body>`n") + 7; $e = $index.IndexOf('<script src="', $b)
$markup = $index.Substring($b, $e - $b).Trim()
$head = @'
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#070d1a">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<title>KLEOS — Glória dos Heróis</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700;900&family=Alegreya+Sans:wght@400;500;700&display=swap" rel="stylesheet">
'@
$out = New-Object Text.StringBuilder
[void]$out.Append($head.Trim() + "`n<style>`n" + $css + "`n</style>`n" + $markup + "`n")
$dist = Join-Path $root 'dist'
New-Item -ItemType Directory -Force $dist | Out-Null
foreach ($m in $scripts){
  $url = $m.Groups[1].Value
  $src = $url.Split('?')[0]
  if ($src -eq 'js/data/catalogo-web.js') { $src = 'js/data/assets-embutidos.js' }
  $path = Join-Path $root $src
  # Mantém o modo original por padrão. Na edição do repositório, os dados grandes usam o cache do navegador.
  if ($DadosExternos -and $src.StartsWith('js/data/') -and (Get-Item $path).Length -ge 150000){
    $dest = Join-Path $dist $src
    New-Item -ItemType Directory -Force (Split-Path $dest) | Out-Null
    Copy-Item $path $dest -Force
    [void]$out.Append(('<script src="' + $src + '"></script>') + "`n")
  } else {
    $tag = '<script>'
    if ($src -eq 'js/ui/abertura.js' -and $url -match '\?v=([0-9.]+)') {
      $tag = '<script data-versao="' + $Matches[1] + '">'
    }
    [void]$out.Append("$tag/* $src */`n" + [IO.File]::ReadAllText($path, $enc).Trim() + "`n</script>`n")
  }
}
$file = Join-Path $dist 'kleos.html'
[IO.File]::WriteAllText($file, $out.ToString(), $enc)
# v0.12.6: retratos vivos (vídeos) ficam AO LADO do HTML, no mesmo caminho relativo que no projeto (assets/vivos)
$vivos = Join-Path $root 'assets/vivos'
if (Test-Path $vivos){ $dv = Join-Path $dist 'assets/vivos'; New-Item -ItemType Directory -Force $dv | Out-Null; Copy-Item (Join-Path $vivos '*.webm') $dv -Force -ErrorAction SilentlyContinue }
# v0.25: titãs de verdade (pintura + vídeos da Caçada) também ficam ao lado do HTML (assets/titas)
$titas = Join-Path $root 'assets/titas'
if (Test-Path $titas){ $dtt = Join-Path $dist 'assets/titas'; New-Item -ItemType Directory -Force $dtt | Out-Null; Copy-Item (Join-Path $titas '*') $dtt -Include *.webp, *.webm -Force -ErrorAction SilentlyContinue }
# v0.25: tela de carregamento do chefe da Ascensão (assets/ascensao)
$asc = Join-Path $root 'assets/ascensao'
if (Test-Path $asc){ $da = Join-Path $dist 'assets/ascensao'; New-Item -ItemType Directory -Force $da | Out-Null; Copy-Item (Join-Path $asc '*.webp') $da -Force -ErrorAction SilentlyContinue }
# v0.25: fundos vivos dos banners do Oráculo (vídeos do Wan 2.2, assets/oraculo)
$orv = Join-Path $root 'assets/oraculo'
if (Test-Path $orv){ $dov = Join-Path $dist 'assets/oraculo'; New-Item -ItemType Directory -Force $dov | Out-Null; Copy-Item (Join-Path $orv '*.webm') $dov -Force -ErrorAction SilentlyContinue }
# v0.42: abertura viva (vídeos do Wan 2.2, assets/abertura)
$abv = Join-Path $root 'assets/abertura'
if (Test-Path $abv){ $dab = Join-Path $dist 'assets/abertura'; New-Item -ItemType Directory -Force $dab | Out-Null; Copy-Item (Join-Path $abv '*.webm') $dab -Force -ErrorAction SilentlyContinue }
# v0.21.1: trilhas gravadas (MP3) também ficam ao lado do HTML (assets/audio/trilhas)
$trilhas = Join-Path $root 'assets/audio/trilhas'
if (Test-Path $trilhas){ $dt = Join-Path $dist 'assets/audio/trilhas'; New-Item -ItemType Directory -Force $dt | Out-Null; Copy-Item (Join-Path $trilhas '*.mp3') $dt -Force -ErrorAction SilentlyContinue }
# v0.21.2: efeitos gravados dos ataques: o jogo injeta este script só quando o som liga (mesmo caminho relativo)
$sons = Join-Path $root 'js/data/sons-embutidos.js'
if (Test-Path $sons){ $ds = Join-Path $dist 'js/data'; New-Item -ItemType Directory -Force $ds | Out-Null; Copy-Item $sons $ds -Force }
$vendor = Join-Path $dist 'js/vendor'
New-Item -ItemType Directory -Force $vendor | Out-Null
Copy-Item (Join-Path $root 'js/vendor/*.js') $vendor -Force
# Os seis aliados são carregados sob demanda, por caminho relativo ao HTML.
$heroDir = Join-Path $dist 'js/data/herois3d'
New-Item -ItemType Directory -Force $heroDir | Out-Null
Copy-Item (Join-Path $root 'js/data/herois3d/*.js') $heroDir -Force
# v0.50: corpo-base 3D do protagonista (Adendo V3.1, etapa C), também sob demanda
Copy-Item (Join-Path $root 'js/data/protagonista3d.js') (Join-Path $dist 'js/data') -Force
"gerado: $file ($([math]::Round((Get-Item $file).Length / 1KB)) KB, $($scripts.Count) scripts)"

# Dados carregados apenas ao entrar na Ascensão
Copy-Item (Join-Path $root 'js/data/modelos-monstros.js') (Join-Path $dist 'js/data') -Force
