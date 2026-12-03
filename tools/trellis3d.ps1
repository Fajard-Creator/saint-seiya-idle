<#
  Gera um GLB com textura a partir de 1+ imagens no Space GRATUITO do TRELLIS (comunidade, Hugging Face).
  Alternativa ao tools\hunyuan3d.ps1 (mesma autorização de envio da arte, 2026-12-03).
  Uso: powershell -ExecutionPolicy Bypass -File tools\trellis3d.ps1 -Imagem a.png [-Extras b.png,c.png] -Saida x.glb
#>
param([Parameter(Mandatory = $true)][string]$Imagem, [string[]]$Extras = @(), [Parameter(Mandatory = $true)][string]$Saida,
  [string]$Space = 'https://trellis-community-trellis.hf.space', [double]$Simplificar = .95, [int]$Textura = 1024)
$ErrorActionPreference = 'Stop'
function Enviar([string]$arq){ $r = curl.exe -s -X POST "$Space/gradio_api/upload" -F "files=@$((Resolve-Path $arq).Path)"; $p = ($r | ConvertFrom-Json)[0]; if (-not $p) { throw "upload falhou: $r" }; @{ path = $p; orig_name = (Split-Path $arq -Leaf); meta = @{ _type = 'gradio.FileData' } } }
function Chamar([string]$api, $dados){
  $tmp = [IO.Path]::GetTempFileName(); [IO.File]::WriteAllText($tmp, (@{ data = $dados } | ConvertTo-Json -Depth 8 -Compress), (New-Object Text.UTF8Encoding $false))
  $r = curl.exe -s -X POST "$Space/gradio_api/call/$api" -H 'Content-Type: application/json' --data-binary "@$tmp"; Remove-Item $tmp
  $ev = ($r | ConvertFrom-Json).event_id; if (-not $ev) { throw "chamada $api recusada: $r" }
  "  $api -> evento $ev"
  $txt = (curl.exe -s -N --max-time 900 "$Space/gradio_api/call/$api/$ev") -join "`n"
  if ($txt -match 'event: error') { throw "erro no Space ($api): $($txt.Substring(0, [Math]::Min(800, $txt.Length)))" }
  $m = [regex]::Matches($txt, '(?m)^data: (.+)$') | Select-Object -Last 1
  return ($m.Groups[1].Value | ConvertFrom-Json)
}
Chamar 'start_session' @() | Out-Null
$img = Enviar $Imagem
$multi = @($Extras | Where-Object { $_ } | ForEach-Object { @{ image = (Enviar $_); caption = $null } })
$res = Chamar 'generate_and_extract_glb' @($img, $multi, 0, 7.5, 12, 3.0, 12, 'stochastic', $Simplificar, $Textura)
$glb = $res | Where-Object { $_ -and ($_.url -match '\.glb' -or $_.path -match '\.glb') } | Select-Object -First 1
if (-not $glb) { throw "sem GLB na resposta: $($res | ConvertTo-Json -Depth 4 -Compress)" }
$url = if ($glb.url) { $glb.url } else { "$Space/gradio_api/file=$($glb.path)" }
New-Item -ItemType Directory -Force (Split-Path $Saida) | Out-Null
curl.exe -s -L -o $Saida $url
"baixado: $Saida ($([math]::Round((Get-Item $Saida).Length / 1KB)) KB)"
