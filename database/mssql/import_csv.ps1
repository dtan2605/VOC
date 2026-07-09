param(
    [string]$ServerName = "TANTRAN\SQLEXPRESS",
    [string]$DataDir = "$PSScriptRoot\..\..\data"
)

$ErrorActionPreference = "Stop"
$connStr = "Server=$ServerName;Trusted_Connection=True;TrustServerCertificate=True;"

function Invoke-Sql {
    param([string]$Db, [string]$Query)
    $cs = "Server=$ServerName;Database=$Db;Trusted_Connection=True;TrustServerCertificate=True;"
    try {
        Invoke-Sqlcmd -ConnectionString $cs -Query $Query -ErrorAction Stop -QueryTimeout 120
    } catch {
        Write-Host "  ERROR in [$Db]: $_" -ForegroundColor Red
        throw
    }
}

function Import-CsvToTable {
    param([string]$CsvFile, [string]$Db, [string]$Table)
    if (-not (Test-Path $CsvFile)) { Write-Host "  $CsvFile not found, skipping" -ForegroundColor Yellow; return }

    Write-Host "Importing $Table..." -ForegroundColor Green
    $csv = Import-Csv $CsvFile
    if ($csv.Count -eq 0) { Write-Host "  No data"; return }

    $cols = ($csv[0].PSObject.Properties.Name) -join ","
    $total = $csv.Count
    $inserted = 0
    $rowNum = 0

    foreach ($row in $csv) {
        $rowNum++
        $vals = foreach ($prop in $row.PSObject.Properties) {
            $v = $prop.Value
            if ([string]::IsNullOrEmpty($v)) { "''" }
            elseif ($v -eq 'NULL') { 'NULL' }
            elseif ($v -match '^\d+\.?\d*$' -and $v -notmatch '[^0-9.]') { $v }
            else { "N'$($v -replace "'", "''")'" }
        }
        $q = @"
SET IDENTITY_INSERT [$Db].[dbo].[$Table] ON;
INSERT INTO [$Db].[dbo].[$Table] ($cols) VALUES ($($vals -join ','));
SET IDENTITY_INSERT [$Db].[dbo].[$Table] OFF;
"@
        try {
            Invoke-Sql -Db $Db -Query $q | Out-Null
            $inserted++
        } catch {
            Write-Host "  Row $rowNum skipped (error above)" -ForegroundColor Yellow
        }
    }
    Write-Host "  Imported $inserted/$total rows" -ForegroundColor Green
}

# Install SqlServer module if missing
if (-not (Get-Module -ListAvailable -Name SqlServer)) {
    Write-Host "Installing SqlServer module..." -ForegroundColor Yellow
    Install-Module -Name SqlServer -Scope CurrentUser -Force -SkipPublisherCheck -Confirm:$false
}
Import-Module -Name SqlServer -Force -ErrorAction SilentlyContinue

Write-Host "=== Importing CSV data to $ServerName ===" -ForegroundColor Cyan

# Truncate existing data in reverse FK order first
@"
DELETE FROM [voc_vocabulary].[dbo].[examples];
DELETE FROM [voc_vocabulary].[dbo].[vocabularies];
DELETE FROM [voc_vocabulary].[dbo].[topics];
DELETE FROM [voc_vocabulary].[dbo].[bands];
DELETE FROM [voc_user].[dbo].[UserProfiles];
DELETE FROM [voc_auth].[dbo].[RefreshTokens];
DELETE FROM [voc_auth].[dbo].[Users];
"@ -split "`n" | ForEach-Object {
    $parts = $_ -split '\.'
    if ($parts.Count -ge 2) {
        $db = $parts[0].Trim('[')
        try { Invoke-Sql -Db $db -Query $_ | Out-Null } catch {}
    }
}

Import-CsvToTable -CsvFile "$DataDir\voc_auth.users.csv" -Db voc_auth -Table Users
Import-CsvToTable -CsvFile "$DataDir\voc_user.UserProfiles.csv" -Db voc_user -Table UserProfiles
Import-CsvToTable -CsvFile "$DataDir\voc_vocabulary.bands.csv" -Db voc_vocabulary -Table bands
Import-CsvToTable -CsvFile "$DataDir\voc_vocabulary.topics.csv" -Db voc_vocabulary -Table topics
Import-CsvToTable -CsvFile "$DataDir\voc_vocabulary.vocabularies.csv" -Db voc_vocabulary -Table vocabularies
Import-CsvToTable -CsvFile "$DataDir\voc_vocabulary.examples.csv" -Db voc_vocabulary -Table examples

Write-Host "=== Import Complete ===" -ForegroundColor Cyan
