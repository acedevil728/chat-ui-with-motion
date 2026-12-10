<#
.SYNOPSIS
  Agent UI 를 한 번에 실행한다 (실제 Agent + UI 백엔드 + 웹 UI).

.DESCRIPTION
  live 모드 (기본): 실제 Agent(..\agent\service.py) 두 개(8100 알람 분석, 8101 정합성 점검) + UI 백엔드(Spring Boot, 8080)
                   + 웹 UI(5173) 를 띄우고 백엔드에 두 Agent 를 등록한다. Anthropic API 를 부르므로 분석 1건마다 비용이 든다
                   (agent\.env 에 키 필요).
                   -AgentUrl 을 주면 Agent 를 띄우지 않고 이미 떠 있는 그 주소에 연결한다.
                   -FakeAgent 를 주면 실제 Agent 대신 개발용 가짜 Agent 두 개(8100 알람 분석, 8101 테스트 실패 분석 + A2A 위임)를 띄운다.
                   Agent 를 더 등록하려면 -ApiArgs 로 백엔드 설정을 넘긴다.
  mock 모드      : -Mode mock. 웹 UI 만 띄운다. 백엔드 없이 예시 시나리오를 재생한다 (실제 분석 아님).
  종료는 stop.ps1 (또는 stop.cmd). 로그는 .run\logs\ 에 남는다.

.EXAMPLE
  .\start.ps1                       # 실제 Agent 2개 + 백엔드 + 웹
  .\start.ps1 -FakeAgent            # 가짜 Agent 로 (API 비용 없음)
  .\start.ps1 -Mode mock            # 웹 UI 만 (예시 재생)
  .\start.ps1 -AgentUrl http://10.0.0.5:8100 -NoBrowser
  .\start.ps1 -ApiArgs '--agents.list[1].id=rag','--agents.list[1].base-url=http://10.0.0.6:8100'
#>
param(
    [ValidateSet('mock', 'live')][string]$Mode = 'live',
    [switch]$FakeAgent,
    # (예전 옵션, 지금은 기본 동작) 실제 Agent 서비스 (..\agent\service.py) 를 8100·8101 에 띄운다
    [switch]$RealAgent,
    [string]$AgentUrl = 'http://127.0.0.1:8100',
    # UI 백엔드에 그대로 넘길 추가 설정 (예: --agents.list[1].id=... )
    [string[]]$ApiArgs = @(),
    [int]$WebPort = 5173,
    [int]$ApiPort = 8080,
    [switch]$NoBrowser
)

$ErrorActionPreference = 'Stop'
$Root = $PSScriptRoot
$RunDir = Join-Path $Root '.run'
$LogDir = Join-Path $RunDir 'logs'
$PidFile = Join-Path $RunDir 'pids.json'

function Write-Step($msg) { Write-Host "▶ $msg" -ForegroundColor Cyan }
function Write-Ok($msg) { Write-Host "  ✓ $msg" -ForegroundColor Green }
function Fail($msg) { Write-Host "  ✗ $msg" -ForegroundColor Red; exit 1 }

function Find-Exe($name, [string[]]$candidates) {
    $cmd = Get-Command $name -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    foreach ($c in $candidates) {
        $hit = Get-ChildItem -Path $c -ErrorAction SilentlyContinue | Sort-Object FullName -Descending | Select-Object -First 1
        if ($hit) { return $hit.FullName }
    }
    return $null
}

function Test-PortBusy([int]$port) {
    return [bool](Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
}

function Wait-Http([string]$url, [int]$timeoutSec, [string]$name, $proc) {
    $deadline = (Get-Date).AddSeconds($timeoutSec)
    while ((Get-Date) -lt $deadline) {
        if ($proc -and $proc.HasExited) { return $false }
        try {
            $r = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2
            if ($r.StatusCode -lt 500) { return $true }
        } catch { }
        Start-Sleep -Milliseconds 700
    }
    return $false
}

function Start-Bg([string]$name, [string]$exe, [string[]]$argList, [string]$workDir) {
    $out = Join-Path $LogDir "$name.log"
    $err = Join-Path $LogDir "$name.err.log"
    # 공백이 있는 경로도 안전하게: 인자마다 따옴표
    $quoted = $argList | ForEach-Object { if ($_ -match '\s') { '"' + $_ + '"' } else { $_ } }
    $p = Start-Process -FilePath $exe -ArgumentList $quoted -WorkingDirectory $workDir -WindowStyle Hidden `
        -RedirectStandardOutput $out -RedirectStandardError $err -PassThru
    return $p
}

# ---------------------------------------------------------------- 사전 점검
if (Test-Path $PidFile) {
    Write-Host '이미 실행 중인 기록이 있습니다. 먼저 stop.ps1 을 실행하세요.' -ForegroundColor Yellow
    exit 1
}
New-Item -ItemType Directory -Force -Path $LogDir | Out-Null

$ports = @($WebPort)
if ($Mode -eq 'live') { $ports += $ApiPort }
if ($FakeAgent -and $RealAgent) { Fail '-FakeAgent 와 -RealAgent 는 함께 쓸 수 없습니다.' }
# live 모드에서 -FakeAgent 도 -AgentUrl 도 없으면 실제 Agent 를 띄운다
$useReal = ($Mode -eq 'live') -and -not $FakeAgent -and ($RealAgent -or -not $PSBoundParameters.ContainsKey('AgentUrl'))
if ($Mode -eq 'live' -and ($FakeAgent -or $useReal)) { $ports += 8100, 8101 }
foreach ($p in $ports) {
    if (Test-PortBusy $p) { Fail "포트 $p 를 이미 다른 프로그램이 쓰고 있습니다. (stop.ps1 실행 또는 해당 프로그램 종료)" }
}

$node = Find-Exe 'node' @('C:\Program Files\nodejs\node.exe')
if (-not $node) { Fail 'Node.js 를 찾을 수 없습니다 (Node 20 이상 설치 필요).' }
$webDir = Join-Path $Root 'web'
if (-not (Test-Path (Join-Path $webDir 'node_modules'))) {
    Write-Step '웹 UI 의존성 설치 (최초 1회)'
    $npm = Join-Path (Split-Path $node) 'npm.cmd'
    & $npm --prefix $webDir install --no-fund --no-audit | Out-Null
    if ($LASTEXITCODE -ne 0) { Fail 'npm install 실패' }
}

$started = [ordered]@{}

try {
    # ------------------------------------------------------------ 가짜 Agent (선택)
    $fakeArgs = @()
    if ($Mode -eq 'live' -and $FakeAgent) {
        Write-Step '가짜 Agent 2개 실행 (개발용: 8100 알람 분석, 8101 테스트 실패 분석)'
        $py = Find-Exe 'python' @()
        if (-not $py) { Fail 'Python 을 찾을 수 없습니다 (-FakeAgent 에 필요).' }
        $fakes = @(
            @{ name = 'fake-alarm'; port = 8100; profile = 'alarm'; id = 'pht-alarm' },
            @{ name = 'fake-test'; port = 8101; profile = 'test'; id = 'test-triage' }
        )
        $i = 0
        foreach ($f in $fakes) {
            $p = Start-Bg $f.name $py @('-u', (Join-Path $Root 'dev\fake_agent.py'), '--port', "$($f.port)", '--profile', $f.profile) $Root
            $started[$f.name] = $p.Id
            if (-not (Wait-Http "http://127.0.0.1:$($f.port)/v1/health" 20 $f.name $p)) { Fail "가짜 Agent 시작 실패 (로그: $LogDir\$($f.name).err.log)" }
            Write-Ok "가짜 Agent  $($f.id)  http://127.0.0.1:$($f.port)"
            $fakeArgs += "--agents.list[$i].id=$($f.id)", "--agents.list[$i].base-url=http://127.0.0.1:$($f.port)"
            $i++
        }
    }

    # ------------------------------------------------------------ 실제 Agent (선택)
    if ($useReal) {
        Write-Step '실제 Agent 2개 실행 (8100 알람 분석, 8101 정합성 점검)'
        $py = Find-Exe 'python' @()
        if (-not $py) { Fail 'Python 을 찾을 수 없습니다 (-RealAgent 에 필요).' }
        $agentDir = Join-Path (Split-Path $Root) 'agent'
        if (-not (Test-Path (Join-Path $agentDir 'service.py'))) { Fail "Agent 폴더를 찾을 수 없습니다: $agentDir" }
        $reals = @(
            @{ name = 'agent-alarm'; port = 8100; item = 'alarm'; id = 'pht-alarm' },
            @{ name = 'agent-consistency'; port = 8101; item = 'consistency'; id = 'pht-consistency' }
        )
        $i = 0
        foreach ($a in $reals) {
            $p = Start-Bg $a.name $py @('-u', (Join-Path $agentDir 'service.py'), '--item', $a.item, '--port', "$($a.port)") $agentDir
            $started[$a.name] = $p.Id
            if (-not (Wait-Http "http://127.0.0.1:$($a.port)/v1/health" 30 $a.name $p)) { Fail "Agent 시작 실패 (로그: $LogDir\$($a.name).log, .err.log)" }
            Write-Ok "Agent      $($a.id)  http://127.0.0.1:$($a.port)"
            $fakeArgs += "--agents.list[$i].id=$($a.id)", "--agents.list[$i].base-url=http://127.0.0.1:$($a.port)"
            $i++
        }
    }

    # ------------------------------------------------------------ UI 백엔드 (live)
    if ($Mode -eq 'live') {
        Write-Step "UI 백엔드 실행 (Spring Boot, :$ApiPort)"
        $java = $null
        if ($env:JAVA_HOME -and (Test-Path "$env:JAVA_HOME\bin\java.exe")) { $java = "$env:JAVA_HOME\bin\java.exe" }
        if (-not $java) { $java = Find-Exe 'java' @('C:\Program Files\Eclipse Adoptium\jdk-21*\bin\java.exe', 'C:\Program Files\Java\jdk-21*\bin\java.exe') }
        if (-not $java) { Fail 'JDK 21 을 찾을 수 없습니다.' }
        $env:JAVA_HOME = Split-Path (Split-Path $java)

        $apiDir = Join-Path $Root 'api'
        $jar = Join-Path $apiDir 'target\pht-agent-ui-api.jar'
        $newest = Get-ChildItem -Path (Join-Path $apiDir 'src'), (Join-Path $apiDir 'pom.xml') -Recurse -File |
            Sort-Object LastWriteTime -Descending | Select-Object -First 1
        if (-not (Test-Path $jar) -or $newest.LastWriteTime -gt (Get-Item $jar).LastWriteTime) {
            Write-Host '  빌드 중 (소스가 바뀌었거나 jar 가 없음) ...'
            & (Join-Path $apiDir 'mvnw.cmd') -q -B -f (Join-Path $apiDir 'pom.xml') -DskipTests package *> (Join-Path $LogDir 'api-build.log')
            if ($LASTEXITCODE -ne 0) { Fail "백엔드 빌드 실패 (로그: $LogDir\api-build.log)" }
        }
        $env:PORT = "$ApiPort"
        $env:AGENT_BASE_URL = $AgentUrl
        $p = Start-Bg 'api' $java (@('-jar', $jar) + $fakeArgs + $ApiArgs) $apiDir
        $started['api'] = $p.Id
        if (-not (Wait-Http "http://localhost:$ApiPort/api/health" 60 'api' $p)) { Fail "백엔드 시작 실패 (로그: $LogDir\api.log)" }
        $health = Invoke-RestMethod "http://localhost:$ApiPort/api/health"
        $agentStates = ($health.agents.PSObject.Properties | ForEach-Object { "$($_.Name)=$($_.Value)" }) -join ', '
        Write-Ok "UI 백엔드  http://localhost:$ApiPort  (Agent: $agentStates)"
        if (@($health.agents.PSObject.Properties | Where-Object { $_.Value -ne 'UP' }).Count -gt 0) {
            Write-Host "    연결되지 않은 Agent 가 있습니다 (그 Agent 요청은 503). 테스트용으로는 -FakeAgent 를 쓰세요." -ForegroundColor Yellow
        }
    }

    # ------------------------------------------------------------ 웹 UI
    Write-Step "웹 UI 실행 ($Mode 모드, :$WebPort)"
    $env:VITE_API_MODE = $Mode
    $env:VITE_API_PROXY = "http://localhost:$ApiPort"
    # vite 스크립트는 절대 경로로 (stop.ps1 이 명령줄로 이 폴더의 프로세스인지 알아본다)
    $vite = Join-Path $webDir 'node_modules\vite\bin\vite.js'
    $p = Start-Bg 'web' $node @($vite, '--port', "$WebPort", '--strictPort', '--bypass-lock') $webDir
    $started['web'] = $p.Id
    if (-not (Wait-Http "http://localhost:$WebPort/" 40 'web' $p)) { Fail "웹 UI 시작 실패 (로그: $LogDir\web.log)" }
    Write-Ok "웹 UI      http://localhost:$WebPort"
} finally {
    if ($started.Count -gt 0) {
        $started | ConvertTo-Json | Set-Content -Path $PidFile -Encoding utf8
    }
}

Write-Host ''
Write-Host "실행 완료 — 종료: .\stop.ps1   로그: $LogDir" -ForegroundColor Green
Write-Host "모션 미리보기: http://localhost:$WebPort/motion-lab"
if (-not $NoBrowser) { Start-Process "http://localhost:$WebPort/" }
