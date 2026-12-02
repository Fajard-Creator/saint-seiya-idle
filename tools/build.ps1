<#
  Gera dist\agora-dos-herois.html: um arquivo único (CSS e JS embutidos) a partir dos módulos,
  no formato usado pela página publicada no claude.ai (sem <html>/<head>/<body>, que o publicador adiciona).
  Uso: powershell -ExecutionPolicy Bypass -File tools\build.ps1
#>
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$enc = New-Object System.Text.UTF8Encoding $false
$index = [IO.File]::ReadAllText((Join-Path $root 'index.html'), $enc).Replace("`r`n", "`n")
$css = ([regex]::Matches($index, '<link rel="stylesheet" href="(css/[^"]+)">') | ForEach-Object { [IO.File]::ReadAllText((Join-Path $root $_.Groups[1].Value), $enc).Trim() }) -join "`n"
$scripts = [regex]::Matches($index, '<script src="(js/[^"]+)"></script>')
$b = $index.IndexOf("<body>`n") + 7; $e = $index.IndexOf('<script src="', $b)
$markup = $index.Substring($b, $e - $b).Trim()
$head = @'
<title>Ágora dos Heróis</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700;900&family=Alegreya+Sans:wght@400;500;700&display=swap" rel="stylesheet">
'@
$out = New-Object Text.StringBuilder
[void]$out.Append($head.Trim() + "`n<style>`n" + $css + "`n</style>`n" + $markup + "`n")
foreach ($m in $scripts){ $src = $m.Groups[1].Value; [void]$out.Append("<script>/* $src */`n" + [IO.File]::ReadAllText((Join-Path $root $src), $enc).Trim() + "`n</script>`n") }
$dist = Join-Path $root 'dist'; New-Item -ItemType Directory -Force $dist | Out-Null
$file = Join-Path $dist 'agora-dos-herois.html'
[IO.File]::WriteAllText($file, $out.ToString(), $enc)
"gerado: $file ($([math]::Round((Get-Item $file).Length / 1KB)) KB, $($scripts.Count) scripts)"
