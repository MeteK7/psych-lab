# Speaks every line of dinner.json with the voices that come with Windows, offline and free: temporary voices for the Lab.
# Each line becomes <out>\<language>-<conversation>-<number>.wav. Called by build.py.
param([Parameter(Mandatory)][string]$Script, [Parameter(Mandatory)][string]$Out)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime]
$asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
function Wait-Result($operation, $type) { $task = $asTask.MakeGenericMethod($type).Invoke($null, @($operation)); $task.Wait(); $task.Result }

$cast = @{
  en = @{ a = 'Zira'; b = 'David'; c = 'Zira'; d = 'Mark'; e = 'David' }
  tr = @{ a = 'Tolga'; b = 'Tolga'; c = 'Tolga'; d = 'Tolga'; e = 'Tolga' }
}
$voices = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices
$scene = Get-Content -Raw -Encoding UTF8 $Script | ConvertFrom-Json
$synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
foreach ($lang in 'en', 'tr') {
  foreach ($part in 'left', 'right', 'across') {
    $i = 0
    foreach ($line in $scene.$lang.$part.lines) {
      $name = $cast[$lang][$line[0]]
      $voice = $voices | Where-Object { $_.DisplayName -like "*$name*" -and $_.Language -like "$lang*" } | Select-Object -First 1
      if (-not $voice) { throw "This computer has no voice called $name for '$lang'." }
      $synth.Voice = $voice
      $stream = Wait-Result ($synth.SynthesizeTextToStreamAsync($line[2])) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
      $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
      $null = Wait-Result ($reader.LoadAsync([uint32]$stream.Size)) ([uint32])
      $bytes = New-Object byte[] $stream.Size
      $reader.ReadBytes($bytes)
      [IO.File]::WriteAllBytes((Join-Path $Out "$lang-$part-$i.wav"), $bytes)
      $i++
    }
  }
}
