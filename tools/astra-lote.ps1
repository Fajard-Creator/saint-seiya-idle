<#
  Gera varias imagens com o Astra em paralelo (tools\astra.ps1), a partir de um arquivo JSON:
  [ { "nome": "zeus2d\\idle-bruto.png", "pedido": "texto...", "ref": "assets\\gerados\\...png" (opcional) }, ... ]
  Uso: powershell -ExecutionPolicy Bypass -File tools\astra-lote.ps1 -Lista lote.json [-Paralelo 4]
  Pula itens cujo arquivo de saida ja existe (para retomar um lote interrompido).
#>
param([Parameter(Mandatory = $true)][string]$Lista, [int]$Paralelo = 4)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$itens = [IO.File]::ReadAllText((Resolve-Path $Lista).Path, [Text.Encoding]::UTF8) | ConvertFrom-Json
$fila = New-Object System.Collections.Queue
foreach ($it in $itens) { if (-not (Test-Path (Join-Path $root "assets\gerados\$($it.nome)"))) { $fila.Enqueue($it) } else { "ja existe: $($it.nome)" } }
$ativos = @()
while ($fila.Count -or $ativos.Count) {
  while ($fila.Count -and $ativos.Count -lt $Paralelo) {
    $it = $fila.Dequeue()
    $ref = if ($it.ref) { Join-Path $root $it.ref } else { '' }
    $ativos += Start-Job -Name $it.nome -ArgumentList $root, $it.nome, $it.pedido, $ref -ScriptBlock {
      param($root, $nome, $pedido, $ref)
      if ($ref) { & "$root\tools\astra.ps1" -Imagem -Nome $nome -Referencia $ref -Pedido $pedido 2>&1 | ForEach-Object { "$_" } }
      else { & "$root\tools\astra.ps1" -Imagem -Nome $nome -Pedido $pedido 2>&1 | ForEach-Object { "$_" } }
    }
    Start-Sleep -Seconds 2
  }
  $feito = $ativos | Wait-Job -Any -Timeout 900
  if (-not $feito) { "tempo esgotado; abortando os restantes"; $ativos | Stop-Job; break }
  foreach ($j in @($ativos | Where-Object { $_.State -ne 'Running' })) {
    $saida = try { (Receive-Job $j -ErrorAction Stop) -join ' ' } catch { "$_" }   # erro de um item nao derruba o lote
    $ok = Test-Path (Join-Path $root "assets\gerados\$($j.Name)")
    "$(if ($ok) { 'OK  ' } else { 'FALHOU' }) $($j.Name)$(if (-not $ok) { ' :: ' + $saida.Substring(0, [Math]::Min(300, $saida.Length)) })"
    Remove-Job $j
    $ativos = @($ativos | Where-Object { $_.Id -ne $j.Id })
  }
}
