<#
  Gera um modelo 3D (GLB com textura) a partir de imagens, usando um Space GRATUITO do Hugging Face
  (Hunyuan3D-2mv, da Tencent; fila e GPU compartilhadas, sem conta e sem custo).
  As imagens enviadas saem do computador (o usuÃ¡rio autorizou em 2026-12-03 para o modo 3D do Hades).
  Usa a FILA do Gradio (queue/join + session_hash): o endpoint /call devolvia erro sem mensagem,
  porque a geraÃ§Ã£o e a exportaÃ§Ã£o compartilham o estado da sessÃ£o.
  Uso: powershell -ExecutionPolicy Bypass -File tools\hunyuan3d.ps1 -Frente a.png [-Costas b.png -Esquerda c.png -Direita d.png] -Saida x.glb [-Faces 40000]
#>
param(
  [Parameter(Mandatory = $true)][string]$Frente,
  [string]$Costas = '', [string]$Esquerda = '', [string]$Direita = '',
  [Parameter(Mandatory = $true)][string]$Saida,
  [string]$Space = 'https://tencent-hunyuan3d-2mv.hf.space',
  [int]$Passos = 5, [int]$Octree = 256, [int]$Faces = 40000, [switch]$SemTextura, [switch]$SoForma, [int]$Semente = 1234
)
$ErrorActionPreference = 'Stop'
$cfg = curl.exe -s "$Space/config" | ConvertFrom-Json
$fn = @{}; $i = 0; foreach ($d in $cfg.dependencies) { if ($d.api_name) { $fn[$d.api_name] = $i }; $i++ }
$sessao = 'kleos' + [guid]::NewGuid().ToString('N').Substring(0, 10)
# token GRATUITO do Hugging Face (mais cota de GPU): só pela variável de ambiente HF_TOKEN, nunca gravado no projeto
$tok = if ($env:HF_TOKEN) { $env:HF_TOKEN } else { [Environment]::GetEnvironmentVariable('HF_TOKEN', 'User') }   # setx grava no usuário; lê sem reiniciar o VS Code
$auth = if ($tok) { @('-H', "Authorization: Bearer $tok") } else { @() }
function Enviar([string]$arq){
  if (-not $arq) { return $null }
  $r = curl.exe -s -X POST "$Space/upload" -F "files=@$((Resolve-Path $arq).Path)"
  $p = ($r | ConvertFrom-Json)[0]; if (-not $p) { throw "upload falhou: $r" }
  return @{ path = $p; orig_name = (Split-Path $arq -Leaf); meta = @{ _type = 'gradio.FileData' } }
}
function Fila([string]$api, $dados){
  if (-not $fn.ContainsKey($api)) { throw "endpoint $api nÃ£o existe neste Space" }
  $tmp = [IO.Path]::GetTempFileName()
  [IO.File]::WriteAllText($tmp, (@{ data = $dados; fn_index = $fn[$api]; session_hash = $sessao } | ConvertTo-Json -Depth 8 -Compress), (New-Object Text.UTF8Encoding $false))
  $j = curl.exe -s -X POST "$Space/queue/join" -H 'Content-Type: application/json' @auth --data-binary "@$tmp"; Remove-Item $tmp
  if (-not ($j | ConvertFrom-Json).event_id) { throw "fila recusou $api : $j" }
  Write-Host "  $api na fila (GPU gratuita)..."
  $txt = (curl.exe -s -N --max-time 1200 @auth "$Space/queue/data?session_hash=$sessao") -join "`n"
  $fim = [regex]::Matches($txt, '(?m)^data: (\{"msg":"process_completed".+)$') | Select-Object -Last 1
  if (-not $fim) { throw "sem conclusÃ£o em $api : $($txt.Substring([Math]::Max(0, $txt.Length - 800)))" }
  $o = $fim.Groups[1].Value | ConvertFrom-Json
  if (-not $o.success) { throw "erro em $api : $($o.output | ConvertTo-Json -Depth 4 -Compress)" }
  return $o.output.data
}
function Baixar($v, [string]$dest){
  $u = if ($v.value) { $v.value.url } else { $v.url }
  if (-not $u) { $p = if ($v.value) { $v.value.path } else { $v.path }; $u = "$Space/file=$p" }
  $code = curl.exe -s -L -w '%{http_code}' -o $dest $u
  if (-not (Test-Path $dest) -or $code -ne '200') { throw "download falhou ($code): $u" }
  "  baixado: $dest ($([math]::Round((Get-Item $dest).Length / 1KB)) KB)"
}
"enviando imagens..."
$f = Enviar $Frente; $b = Enviar $Costas; $l = Enviar $Esquerda; $d = Enviar $Direita
# caption (sÃ³ no 2mv), image, frente, costas, esquerda, direita, passos, guidance, semente, octree, rembg, chunks, aleatÃ³ria
$mv = $Space -match '2mv'
$entrada = @($(if ($mv) { $null } else { $f }), $(if ($mv) { $f } else { $null }), $b, $l, $d, $Passos, 5.0, $Semente, $Octree, $true, 8000, $false)
$entrada = @($(if ($mv) { '' } else { $null })) + $entrada   # 1Âº campo: legenda (2mv) ou estado interno (2.1)
New-Item -ItemType Directory -Force (Split-Path $Saida) | Out-Null
if ($SemTextura) {
  $r = Fila 'shape_generation' $entrada
  "  estatÃ­sticas: $($r[2] | ConvertTo-Json -Depth 3 -Compress)"
  Baixar $r[0] ($Saida -replace '\.glb$', '-bruto.glb')
  if ($SoForma) { return }   # v0.18: a simplificação é local (tools\preparar-modelo.ps1); a exportação do Space falhava ("ply")
  # simplifica no prÃ³prio Space (sem GPU): menos faces para o celular
  $x = Fila 'on_export_click' @(($r[0].value), ($r[0].value), 'glb', $true, $false, $Faces)
  Baixar $x[1] $Saida
} else {
  $r = Fila 'generation_all' $entrada
  "  estatÃ­sticas: $($r[3] | ConvertTo-Json -Depth 3 -Compress)"
  $sem = $r[0]; $com = $r[1]
  Baixar $com ($Saida -replace '\.glb$', '-bruto.glb')
  # exporta simplificado (menos faces) e com textura
  $x = Fila 'on_export_click' @(($sem.value), ($com.value), 'glb', $true, $true, $Faces)
  Baixar $x[1] $Saida
}
