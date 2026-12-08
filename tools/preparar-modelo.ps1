<#
  Simplifica um GLB gerado por IA e grava js\data\modelo-<nome>.js (posições int16 + índices, base64).
  Uso: powershell -ExecutionPolicy Bypass -File tools\preparar-modelo.ps1 -Glb assets\gerados\hades3d\hades-4v-bruto.glb -Nome hades [-Alvo 35000]
#>
param([Parameter(Mandatory = $true)][string]$Glb, [Parameter(Mandatory = $true)][string]$Nome, [int]$Alvo = 35000, [string]$Saida = "")
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
. (Join-Path $PSScriptRoot 'cdp.ps1')
$abs = (Resolve-Path $Glb).Path; $rel = '../' + ($abs.Substring($root.Length + 1) -replace '\\', '/')   # caminho relativo a tools\ (o GLB fica dentro do projeto)
$url = 'file:///' + ((Join-Path $root 'tools\preparar-modelo.html') -replace '\\', '/') + "?m=$rel&alvo=$Alvo"
Start-Cdp $url '400,300' 9407
try {
  if (-not (Wait-Js "!!window.RES" 600000)) { throw 'tempo esgotado' }
  $r = (Js "JSON.stringify(RES)") | ConvertFrom-Json
  if (-not $r.ok) { throw "falhou: $($r.erro)" }
  "triângulos: $($r.triIn) -> $($r.triOut) | vértices: $($r.vert) | erro: $([math]::Round($r.erro, 4))"
  $js = "/* GERADO por tools\preparar-modelo.ps1 - nao editar a mao.`n   Forma 3D gerada por IA gratuita (Hunyuan3D-2mv) a partir das vistas pintadas pelo Astra; simplificada (meshoptimizer). */`n" +
        "const MODELO_$($Nome.ToUpper()) = {caixa:$($r.caixa), idx32:$($r.idx32.ToString().ToLower()), pos:'$($r.pos)', idx:'$($r.idx)'};`n"
  $saida = if ($Saida) { $Saida } else { Join-Path $root "js\data\modelo-$Nome.js" }
  [IO.File]::WriteAllText($saida, $js, (New-Object Text.UTF8Encoding $false))
  "gerado: $saida ($([math]::Round((Get-Item $saida).Length / 1KB)) KB)"
} finally { Stop-Cdp }
