$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$workspacePath = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..'))
$productPath = (Resolve-Path -LiteralPath (Join-Path $workspacePath 'PersonajesNvl5v1\HojaDeJuego_PogVladimira')).Path
$zipDirectory = Join-Path $workspacePath 'zip'
$null = New-Item -ItemType Directory -Path $zipDirectory -Force
$zipPath = Join-Path $zipDirectory 'HojaDeJuego_PogVladimira.zip'
Compress-Archive -LiteralPath $productPath -DestinationPath $zipPath -CompressionLevel Optimal -Force
$files = @(Get-ChildItem -LiteralPath $productPath -Recurse -File)
$archive = [IO.Compression.ZipFile]::OpenRead($zipPath)
$results = @()
try {
    $entries = @($archive.Entries | Where-Object { $_.Name })
    if ($entries.Count -ne $files.Count) { throw 'Diferente número de archivos en el ZIP.' }
    foreach ($entry in $entries) {
        $relative = $entry.FullName.Replace('\','/')
        $prefix = 'HojaDeJuego_PogVladimira/'
        if (!$relative.StartsWith($prefix)) { throw "Ruta inesperada: $relative" }
        $filePath = [IO.Path]::GetFullPath((Join-Path $productPath $relative.Substring($prefix.Length)))
        if (!$filePath.StartsWith($productPath + [IO.Path]::DirectorySeparatorChar)) { throw 'Ruta fuera del producto.' }
        $expected = (Get-FileHash -LiteralPath $filePath -Algorithm SHA256).Hash
        $stream = $entry.Open()
        $sha = [Security.Cryptography.SHA256]::Create()
        try { $actual = [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-','') }
        finally { $sha.Dispose(); $stream.Dispose() }
        if ($actual -ne $expected) { throw "Bytes distintos en $relative" }
        $results += [PSCustomObject]@{ file=$relative; bytes=$entry.Length; sha256=$actual; matches=$true }
    }
} finally { $archive.Dispose() }
$originals = @(
    @('C:\Users\Carl0\Downloads\Imagen de ChatGPT 9 dic 2026, 01_20_35 a.m-1.png','assets\imagen\pog-ficha.png'),
    @('C:\Users\Carl0\Downloads\Imagen de ChatGPT 9 dic 2026, 01_20_36 a.m-2.png','assets\imagen\pog-artes.png')
)
foreach ($pair in $originals) {
    if ((Get-FileHash -LiteralPath $pair[0]).Hash -ne (Get-FileHash -LiteralPath (Join-Path $productPath $pair[1])).Hash) { throw 'Una imagen no coincide con el original aportado.' }
}
$report = [PSCustomObject]@{ date=[DateTime]::UtcNow.ToString('o'); zip=$zipPath; zipBytes=(Get-Item -LiteralPath $zipPath).Length; fileCount=$results.Count; originalImagesMatch=$true; files=$results }
[IO.File]::WriteAllText((Join-Path $PSScriptRoot 'package-results.json'),($report | ConvertTo-Json -Depth 5),(New-Object Text.UTF8Encoding($false)))
Write-Output ("ZIP verificado: {0} archivos, {1} bytes; todas las sumas SHA-256 coinciden." -f $report.fileCount,$report.zipBytes)
