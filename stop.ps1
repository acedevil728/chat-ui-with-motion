<#
.SYNOPSIS
  start.ps1 로 띄운 Agent UI 프로세스(웹 UI, UI 백엔드, 가짜 Agent)를 모두 종료한다.

.DESCRIPTION
  .run\pids.json 에 기록된 프로세스와 그 자식 프로세스를 종료한다.
  기록이 없으면 -Ports 로 준 포트(기본 5173, 8080, 8100, 8101)를 쓰는 프로세스 중 이 폴더에서 띄운 것만 종료한다.
#>
param(
    [int[]]$Ports = @(5173, 8080, 8100, 8101)
)

$Root = $PSScriptRoot
$PidFile = Join-Path $Root '.run\pids.json'

function Stop-Tree([int]$procId, [string]$name) {
    if (Get-Process -Id $procId -ErrorAction SilentlyContinue) {
        & taskkill.exe /PID $procId /T /F *> $null
        Write-Host "  ✓ $name 종료 (PID $procId)" -ForegroundColor Green
    } else {
        Write-Host "  - $name 이미 종료됨 (PID $procId)" -ForegroundColor DarkGray
    }
}

$stopped = 0
if (Test-Path $PidFile) {
    $pids = Get-Content $PidFile -Raw | ConvertFrom-Json
    foreach ($prop in $pids.PSObject.Properties) {
        Stop-Tree ([int]$prop.Value) $prop.Name
        $stopped++
    }
    Remove-Item $PidFile -Force
} else {
    Write-Host '실행 기록(.run\pids.json)이 없습니다. 포트로 찾아 종료합니다.' -ForegroundColor Yellow
    foreach ($port in $Ports) {
        $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
        foreach ($c in $conns) {
            $proc = Get-CimInstance Win32_Process -Filter "ProcessId = $($c.OwningProcess)" -ErrorAction SilentlyContinue
            # 이 폴더(agent-ui)에서 띄운 프로세스만 종료
            if ($proc -and $proc.CommandLine -and ($proc.CommandLine -like "*agent-ui*" -or $proc.CommandLine -like "*pht-agent-ui-api*" -or $proc.CommandLine -like "*fake_agent.py*" -or $proc.CommandLine -like "*agent\service.py*")) {
                Stop-Tree ([int]$c.OwningProcess) "port $port ($($proc.Name))"
                $stopped++
            } elseif ($proc) {
                Write-Host "  - port $port 는 다른 프로그램($($proc.Name))이 사용 중이라 건드리지 않습니다." -ForegroundColor DarkGray
            }
        }
    }
}

if ($stopped -eq 0) { Write-Host '종료할 프로세스가 없습니다.' } else { Write-Host '종료 완료' -ForegroundColor Green }
