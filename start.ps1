<#
.SYNOPSIS
  Agent UI 를 한 번에 실행한다 (Agent + UI 중계 서버 + 웹 UI). 무엇을 띄울지는 설정 파일 하나에 있다.

.DESCRIPTION
  설정 파일: 환경 변수 AGENT_UI_CONFIG → 상위 폴더 agent-ui.config.json → template.config.json 순서로 찾는다 (-Config 로 지정 가능).
  live 모드 (기본): 설정의 agents 중 start 가 있는 Agent 를 띄우고, UI 중계 서버(backend: node = server/relay.mjs,
                   spring = api/ Spring Boot) + 웹 UI 를 띄운다.
  -FakeAgent      : 설정의 agents 대신 개발용 가짜 Agent(fakeAgents)를 띄운다 (API 비용 없음).
  -AgentUrl       : Agent 를 띄우지 않고 첫 번째 Agent 를 이 주소로 연결한다.
  -NoStartAgents  : Agent 를 띄우지 않고 설정의 주소로만 연결한다 (이미 떠 있는 Agent).
  mock 모드       : -Mode mock. 웹 UI 만 띄워 예시를 재생한다 (실제 분석 아님).
  종료는 stop.ps1 (또는 stop.cmd). 로그는 .run\logs\ 에 남는다.

.EXAMPLE
  .\start.ps1                       # 설정대로 Agent + 중계 서버 + 웹
  .\start.ps1 -FakeAgent            # 가짜 Agent 로
  .\start.ps1 -Mode mock            # 웹 UI 만 (예시 재생)
  .\start.ps1 -Backend spring       # 중계 서버를 Spring Boot 로 (JDK 21 필요)
  .\start.ps1 -AgentUrl http://10.0.0.5:8100 -NoBrowser
#>
param(
    [ValidateSet('mock', 'live')][string]$Mode = 'live',
    [switch]$FakeAgent,
    [string]$AgentUrl = '',
    [switch]$NoStartAgents,
    [ValidateSet('', 'node', 'spring')][string]$Backend = '',
    [string]$Config = '',
    # Spring 백엔드에 그대로 넘길 추가 설정 (예: --agents.read-timeout=60s)
    [string[]]$ApiArgs = @(),
    [int]$WebPort = 0,
    [int]$ApiPort = 0,
    [switch]$NoBrowser,
    [switch]$RealAgent   # 예전 옵션 (지금은 기본 동작) — 무시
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

function Test-PortBusy([int]$port) { return [bool](Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) }

function Wait-Http([string]$url, [int]$timeoutSec, $proc) {
    $deadline = (Get-Date).AddSeconds($timeoutSec)
    while ((Get-Date) -lt $deadline) {
        if ($proc -and $proc.HasExited) { return $false }
        try { if ((Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2).StatusCode -lt 500) { return $true } } catch { }
        Start-Sleep -Milliseconds 700
    }
    return $false
}

function Start-Bg([string]$name, [string]$exe, [string[]]$argList, [string]$workDir) {
    $quoted = $argList | ForEach-Object { if ($_ -match '\s') { '"' + $_ + '"' } else { $_ } }
    return Start-Process -FilePath $exe -ArgumentList $quoted -WorkingDirectory $workDir -WindowStyle Hidden `
        -RedirectStandardOutput (Join-Path $LogDir "$name.log") -RedirectStandardError (Join-Path $LogDir "$name.err.log") -PassThru
}

function Port-Of([string]$url) { return ([Uri]$url).Port }

# ---------------------------------------------------------------- 설정 파일
if (-not $Config) {
    $Config = if ($env:AGENT_UI_CONFIG) { $env:AGENT_UI_CONFIG }
              elseif (Test-Path (Join-Path (Split-Path $Root) 'agent-ui.config.json')) { Join-Path (Split-Path $Root) 'agent-ui.config.json' }
              else { Join-Path $Root 'template.config.json' }
}
$Config = (Resolve-Path $Config).Path
$cfg = Get-Content $Config -Raw -Encoding utf8 | ConvertFrom-Json
$cfgDir = Split-Path $Config
if (-not $Backend) { $Backend = if ($cfg.backend) { $cfg.backend } else { 'node' } }
if (-not $WebPort) { $WebPort = if ($cfg.ports.web) { [int]$cfg.ports.web } else { 5173 } }
if (-not $ApiPort) { $ApiPort = if ($cfg.ports.api) { [int]$cfg.ports.api } else { 8080 } }

# 이번 실행에서 쓸 Agent 목록 (가짜 / 주소 지정 / 설정 그대로)
$agents = @()
if ($FakeAgent) {
    foreach ($f in $cfg.fakeAgents) {
        $agents += [pscustomobject]@{ id = $f.id; name = $null; url = "http://127.0.0.1:$($f.port)"; fake = $f.profile; start = $null }
    }
} else {
    foreach ($a in $cfg.agents) {
        $agents += [pscustomobject]@{ id = $a.id; name = $a.name; url = $a.url; fake = $null; start = $(if ($NoStartAgents -or $AgentUrl) { $null } else { $a.start }) }
    }
    if ($AgentUrl -and $agents.Count -gt 0) { $agents[0].url = $AgentUrl }
}

# ---------------------------------------------------------------- 사전 점검
if (Test-Path $PidFile) { Write-Host '이미 실행 중인 기록이 있습니다. 먼저 stop.ps1 을 실행하세요.' -ForegroundColor Yellow; exit 1 }
New-Item -ItemType Directory -Force -Path $LogDir | Out-Null
Write-Host "설정: $Config" -ForegroundColor DarkGray

$ports = @($WebPort)
if ($Mode -eq 'live') {
    $ports += $ApiPort
    $ports += $agents | Where-Object { $_.fake -or $_.start } | ForEach-Object { Port-Of $_.url }
}
foreach ($p in $ports) { if (Test-PortBusy $p) { Fail "포트 $p 를 이미 다른 프로그램이 쓰고 있습니다. (stop.ps1 실행 또는 해당 프로그램 종료)" } }

$node = Find-Exe 'node' @('C:\Program Files\nodejs\node.exe')
if (-not $node) { Fail 'Node.js 를 찾을 수 없습니다 (Node 20 이상 설치 필요).' }
$webDir = Join-Path $Root 'web'
if (-not (Test-Path (Join-Path $webDir 'node_modules'))) {
    Write-Step '웹 UI 의존성 설치 (최초 1회)'
    & (Join-Path (Split-Path $node) 'npm.cmd') --prefix $webDir install --no-fund --no-audit | Out-Null
    if ($LASTEXITCODE -ne 0) { Fail 'npm install 실패' }
}

# 웹·중계 서버가 같은 Agent 목록을 보도록 이번 실행의 설정을 .run\config.json 에 쓴다
$effective = [ordered]@{
    app = $cfg.app; motion = $cfg.motion; backend = $Backend; ports = @{ web = $WebPort; api = $ApiPort }
    agents = @($agents | ForEach-Object { [ordered]@{ id = $_.id; name = $_.name; url = $_.url } })
}
$effectivePath = Join-Path $RunDir 'config.json'
$effective | ConvertTo-Json -Depth 6 | Set-Content -Path $effectivePath -Encoding utf8
$env:AGENT_UI_CONFIG = $effectivePath

$started = [ordered]@{}
try {
    # ------------------------------------------------------------ Agent
    if ($Mode -eq 'live') {
        $py = $null
        foreach ($a in $agents) {
            if ($a.fake) {
                if (-not $py) { $py = Find-Exe 'python' @(); if (-not $py) { Fail 'Python 을 찾을 수 없습니다 (-FakeAgent 에 필요).' } }
                $p = Start-Bg "fake-$($a.id)" $py @('-u', (Join-Path $Root 'dev\fake_agent.py'), '--port', "$(Port-Of $a.url)", '--profile', $a.fake) $Root
            } elseif ($a.start) {
                $cmd = @($a.start.command)
                $exe = Find-Exe $cmd[0] @()
                if (-not $exe) { Fail "$($cmd[0]) 를 찾을 수 없습니다 (Agent $($a.id))." }
                $cwd = if ($a.start.cwd) { Join-Path $cfgDir $a.start.cwd } else { $cfgDir }
                if (-not (Test-Path $cwd)) { Fail "Agent $($a.id) 실행 폴더가 없습니다: $cwd" }
                $p = Start-Bg "agent-$($a.id)" $exe @($cmd | Select-Object -Skip 1) (Resolve-Path $cwd).Path
            } else { continue }
            $started["agent-$($a.id)"] = $p.Id
            if (-not (Wait-Http "$($a.url)/v1/health" 30 $p)) { Fail "Agent $($a.id) 시작 실패 (로그: $LogDir\*$($a.id)*.log)" }
            Write-Ok "Agent      $($a.id)  $($a.url)$(if ($a.fake) { '  (가짜)' })"
        }
    }

    # ------------------------------------------------------------ UI 중계 서버
    if ($Mode -eq 'live') {
        $env:PORT = "$ApiPort"
        if ($Backend -eq 'node') {
            Write-Step "UI 중계 서버 실행 (Node, :$ApiPort)"
            $p = Start-Bg 'api' $node @((Join-Path $Root 'server\relay.mjs')) $Root
        } else {
            Write-Step "UI 백엔드 실행 (Spring Boot, :$ApiPort)"
            $java = $null
            if ($env:JAVA_HOME -and (Test-Path "$env:JAVA_HOME\bin\java.exe")) { $java = "$env:JAVA_HOME\bin\java.exe" }
            if (-not $java) { $java = Find-Exe 'java' @('C:\Program Files\Eclipse Adoptium\jdk-21*\bin\java.exe', 'C:\Program Files\Java\jdk-21*\bin\java.exe') }
            if (-not $java) { Fail 'JDK 21 을 찾을 수 없습니다 (-Backend node 는 JDK 없이 동작).' }
            $env:JAVA_HOME = Split-Path (Split-Path $java)
            $apiDir = Join-Path $Root 'api'
            $jar = Join-Path $apiDir 'target\agent-ui-api.jar'
            $newest = Get-ChildItem -Path (Join-Path $apiDir 'src'), (Join-Path $apiDir 'pom.xml') -Recurse -File | Sort-Object LastWriteTime -Descending | Select-Object -First 1
            if (-not (Test-Path $jar) -or $newest.LastWriteTime -gt (Get-Item $jar).LastWriteTime) {
                Write-Host '  빌드 중 (소스가 바뀌었거나 jar 가 없음) ...'
                & (Join-Path $apiDir 'mvnw.cmd') -q -B -f (Join-Path $apiDir 'pom.xml') -DskipTests package *> (Join-Path $LogDir 'api-build.log')
                if ($LASTEXITCODE -ne 0) { Fail "백엔드 빌드 실패 (로그: $LogDir\api-build.log)" }
            }
            # Agent 목록은 설정 파일에서 → Spring 설정으로
            $list = @($agents | ForEach-Object { [ordered]@{ id = $_.id; name = $(if ($_.name) { $_.name } else { $_.id }); 'base-url' = $_.url } })
            $env:SPRING_APPLICATION_JSON = (@{ agents = @{ list = $list } } | ConvertTo-Json -Depth 6 -Compress)
            $p = Start-Bg 'api' $java (@('-jar', $jar) + $ApiArgs) $apiDir
        }
        $started['api'] = $p.Id
        if (-not (Wait-Http "http://localhost:$ApiPort/api/health" 60 $p)) { Fail "중계 서버 시작 실패 (로그: $LogDir\api.log, api.err.log)" }
        $health = Invoke-RestMethod "http://localhost:$ApiPort/api/health"
        $states = ($health.agents.PSObject.Properties | ForEach-Object { "$($_.Name)=$($_.Value)" }) -join ', '
        Write-Ok "중계 서버  http://localhost:$ApiPort  (Agent: $states)"
        if (@($health.agents.PSObject.Properties | Where-Object { $_.Value -ne 'UP' }).Count -gt 0) {
            Write-Host '    연결되지 않은 Agent 가 있습니다 (그 Agent 요청은 503). 테스트용으로는 -FakeAgent 를 쓰세요.' -ForegroundColor Yellow
        }
    }

    # ------------------------------------------------------------ 웹 UI
    Write-Step "웹 UI 실행 ($Mode 모드, :$WebPort)"
    $env:VITE_API_MODE = $Mode
    $env:VITE_API_PROXY = "http://localhost:$ApiPort"
    # vite 스크립트는 절대 경로로 (stop.ps1 이 명령줄로 이 폴더의 프로세스인지 알아본다)
    $p = Start-Bg 'web' $node @((Join-Path $webDir 'node_modules\vite\bin\vite.js'), '--port', "$WebPort", '--strictPort', '--bypass-lock') $webDir
    $started['web'] = $p.Id
    if (-not (Wait-Http "http://localhost:$WebPort/" 40 $p)) { Fail "웹 UI 시작 실패 (로그: $LogDir\web.log)" }
    Write-Ok "웹 UI      http://localhost:$WebPort"
} finally {
    if ($started.Count -gt 0) { $started | ConvertTo-Json | Set-Content -Path $PidFile -Encoding utf8 }
}

Write-Host ''
Write-Host "실행 완료 — 종료: .\stop.ps1   로그: $LogDir" -ForegroundColor Green
Write-Host "모션 미리보기: http://localhost:$WebPort/motion-lab"
if (-not $NoBrowser) { Start-Process "http://localhost:$WebPort/" }
