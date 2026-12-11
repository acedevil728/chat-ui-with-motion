<#
.SYNOPSIS
  start.ps1 로 띄운 Agent UI 프로세스(웹 UI, 중계 서버, Agent)를 모두 종료한다.

.DESCRIPTION
  .run\pids.json 에 기록된 프로세스와 그 자식 프로세스를 종료한다.
  기록이 없으면 설정 파일(.run\config.json 또는 start.ps1 과 같은 규칙)의 포트를 쓰는 프로세스 중 이 폴더에서 띄운 것만 종료한다.
#>
param([int[]]$Ports = @())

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
    # 포트와 "이 폴더에서 띄운 프로세스" 표지는 설정 파일에서
    $cfgPath = @((Join-Path $Root '.run\config.json'), $env:AGENT_UI_CONFIG, (Join-Path (Split-Path $Root) 'agent-ui.config.json'), (Join-Path $Root 'template.config.json')) |
        Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
    $marks = @('*agent-ui*', '*relay.mjs*', '*agent-ui-api*', '*fake_agent.py*', '*example_agent.py*')
    if ($cfgPath) {
        $cfg = Get-Content $cfgPath -Raw -Encoding utf8 | ConvertFrom-Json
        if (-not $Ports) {
            $Ports = @($cfg.ports.web, $cfg.ports.api) + @($cfg.agents | ForEach-Object { ([Uri]$_.url).Port }) + @($cfg.fakeAgents | ForEach-Object { $_.port })
            $Ports = $Ports | Where-Object { $_ } | Select-Object -Unique
        }
        $marks += $cfg.agents | ForEach-Object { $_.start.command } | Where-Object { $_ -match '\.(py|js|mjs|jar)$' } | ForEach-Object { "*$(Split-Path $_ -Leaf)*" }
    }
    if (-not $Ports) { $Ports = @(5173, 8080, 8100, 8101) }
    Write-Host '실행 기록(.run\pids.json)이 없습니다. 포트로 찾아 종료합니다.' -ForegroundColor Yellow
    foreach ($port in $Ports) {
        foreach ($c in (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)) {
            $proc = Get-CimInstance Win32_Process -Filter "ProcessId = $($c.OwningProcess)" -ErrorAction SilentlyContinue
            if ($proc -and $proc.CommandLine -and @($marks | Where-Object { $proc.CommandLine -like $_ }).Count -gt 0) {
                Stop-Tree ([int]$c.OwningProcess) "port $port ($($proc.Name))"
                $stopped++
            } elseif ($proc) {
                Write-Host "  - port $port 는 다른 프로그램($($proc.Name))이 사용 중이라 건드리지 않습니다." -ForegroundColor DarkGray
            }
        }
    }
}

if ($stopped -eq 0) { Write-Host '종료할 프로세스가 없습니다.' } else { Write-Host '종료 완료' -ForegroundColor Green }
