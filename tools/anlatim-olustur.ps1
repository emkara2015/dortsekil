$ErrorActionPreference = 'Stop'
$audioDir = Join-Path $PSScriptRoot '..\assets\audio'
New-Item -ItemType Directory -Force -Path $audioDir | Out-Null
$voice = New-Object -ComObject SAPI.SpVoice
$token = New-Object -ComObject SAPI.SpObjectToken
$token.SetId('HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Speech_OneCore\Voices\Tokens\MSTTS_V110_trTR_Tolga')
$voice.Voice = $token
$voice.Rate = -1
$voice.Volume = 100
$lines = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'narration-lines.json') -Raw -Encoding UTF8 | ConvertFrom-Json
foreach ($line in $lines) {
  $wav = Join-Path $audioDir ($line.audio + '.wav')
  $mp3 = Join-Path $audioDir ($line.audio + '.mp3')
  if (Test-Path -LiteralPath $mp3) { continue }
  $stream = New-Object -ComObject SAPI.SpFileStream
  $stream.Open($wav, 3, $false)
  $voice.AudioOutputStream = $stream
  [void]$voice.Speak($line.text)
  $stream.Close()
  & ffmpeg -y -i $wav -codec:a libmp3lame -b:a 96k $mp3 -loglevel error
  if ($LASTEXITCODE -ne 0) { throw 'Ses dönüştürülemedi.' }
  Remove-Item -LiteralPath $wav
  Write-Output $mp3
}


