<#
  Gera a VOZ de cada herói falando o nome do especial, com o Qwen3-TTS (modelo aberto, Apache-2.0)
  no Space GRATUITO do Hugging Face (cota de GPU da conta grátis do usuário; token só pela variável
  de ambiente HF_TOKEN, nunca gravado no projeto). Cada herói tem uma voz própria DESCRITA em texto
  (voice design): nada de voz genérica nem de imitação de pessoa real.
  Saída: assets\gerados\vozes\<heroi>-especial.wav (depois comprimido para o jogo).
  Uso: powershell -ExecutionPolicy Bypass -File tools\vozes.ps1 [-So hades,zeus]
#>
param([string]$So = '', [string]$Space = 'https://qwen-qwen3-tts.hf.space')
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$tok = if ($env:HF_TOKEN) { $env:HF_TOKEN } else { [Environment]::GetEnvironmentVariable('HF_TOKEN', 'User') }
$auth = if ($tok) { @('-H', "Authorization: Bearer $tok") } else { @() }
$grito = ' Shouting the name of a powerful special attack in an epic dark-fantasy battle, intense and dramatic, natural human performance with breath and emotion, NOT robotic.'
$V = [ordered]@{
  hades    = @('Julgamento do Submundo!', 'Deep, cold, regal adult male voice of an ancient god of the underworld, slow and menacing, commanding, with a slight rasp.')
  zeus     = @('Ira do Trovão!', 'Powerful booming mature male voice, king of the gods, thunderous and authoritative.')
  poseidon = @('Fúria das Marés!', 'Strong, deep, resonant mature male voice, king of the seas, fierce and proud.')
  leandros = @('Égide de Micenas!', 'Gruff heavy adult male warrior voice, battle-hardened shield bearer, loud war cry.')
  kallias  = @('Corte do Sol Nascente!', 'Young intense male swordsman voice, fiery and passionate, sharp and fast.')
  ianthe   = @('Bênção das Águas Vivas!', 'Gentle but determined young female healer voice, clear and soothing, full of resolve.')
  myron    = @('Flechas do Bosque Sagrado!', 'Calm, focused young adult male hunter voice, steady and precise, firm call.')
  phaedra  = @('Lâmina do Crepúsculo!', 'Low, cold, dangerous adult female assassin voice, controlled and deadly, sharp ending.')
  theron   = @('Nevasca Eterna!', 'Old wise male mage voice, deep and resonant, chanting an incantation with great power.')
  damon    = @('Gládio da Legião!', 'Rough adult male soldier voice, disciplined legionary, barking command.')
  eudora   = @('Chuva de Brasas!', 'Confident fierce adult female sorceress voice, fiery and dramatic.')
  nikias   = @('Bastião de Ferro!', 'Very deep bass adult male voice, huge armored warrior, rumbling roar.')
  chloris  = @('Lótus da Renovação!', 'Soft, serene young female voice, melodic and sacred, a calm invocation that rises with power.')
  lykos    = @('Presas da Nevasca!', 'Husky, cold young male voice, feral hunter, growling shout.')
  thalassa = @('Flecha da Maré Alta!', 'Bright, strong young female voice, adventurous and energetic archer.')
  helion   = @('Golpe do Sol Dourado!', 'Radiant heroic adult male voice, noble and bold, triumphant.')
  erebos   = @('Vórtice do Abismo!', 'Dark hollow adult male voice, eerie and sinister, an ominous incantation.')
  aurelios = @('Julgamento Áureo!', 'Majestic heroic adult male voice, golden and commanding, an epic proclamation.')
  nyxara   = @('Eclipse de Obsidiana!', 'Mysterious elegant adult female voice, dark and hypnotic, a powerful incantation.')
}
$cfg = curl.exe -s "$Space/config"
$fn = -1; $i = 0; foreach ($m in [regex]::Matches($cfg, '"api_name":\s*"([^"]+)"')) { if ($m.Groups[1].Value -eq 'generate_voice_design') { $fn = $i }; $i++ }
# o índice certo é a posição da dependência na lista; pega pelo id da dependência que tem esse api_name
$cfgObj = $null; try { $cfgObj = $cfg | ConvertFrom-Json } catch {}
if ($cfgObj) { $k = 0; foreach ($d in $cfgObj.dependencies) { if ($d.api_name -eq 'generate_voice_design') { $fn = $k }; $k++ } }
if ($fn -lt 0) { throw 'endpoint generate_voice_design não encontrado' }
$dir = Join-Path $root 'assets\gerados\vozes'; New-Item -ItemType Directory -Force $dir | Out-Null
foreach ($h in $V.Keys) {
  if ($So -and ($So -split ',') -notcontains $h) { continue }
  $dest = Join-Path $dir "$h-especial.wav"
  $sessao = 'kleos' + [guid]::NewGuid().ToString('N').Substring(0, 10)
  $corpo = @{ data = @($V[$h][0], 'Portuguese', $V[$h][1] + $grito); fn_index = $fn; session_hash = $sessao } | ConvertTo-Json -Compress
  $tmp = [IO.Path]::GetTempFileName(); [IO.File]::WriteAllText($tmp, $corpo, (New-Object Text.UTF8Encoding $false))
  $j = curl.exe -s -X POST "$Space/gradio_api/queue/join" -H 'Content-Type: application/json' @auth --data-binary "@$tmp"; Remove-Item $tmp
  $txt = (curl.exe -s -N --max-time 600 @auth "$Space/gradio_api/queue/data?session_hash=$sessao") -join "`n"
  $fim = [regex]::Matches($txt, '(?m)^data: (\{"msg":"process_completed".+)$') | Select-Object -Last 1
  if (-not $fim) { "FALHOU $h : sem conclusão"; continue }
  $o = $fim.Groups[1].Value | ConvertFrom-Json
  if (-not $o.success) { "FALHOU $h : $($o.output | ConvertTo-Json -Depth 4 -Compress)"; continue }
  $a = $o.output.data | Where-Object { $_ -and ($_.url -or ($_.value -and $_.value.url)) } | Select-Object -First 1
  $u = if ($a.url) { $a.url } else { $a.value.url }
  $code = curl.exe -s -L -w '%{http_code}' @auth -o $dest $u
  "OK $h ($code, $([math]::Round((Get-Item $dest).Length / 1KB)) KB)"
}
