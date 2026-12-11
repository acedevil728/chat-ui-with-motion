<#
.SYNOPSIS
  Agent UI 템플릿을 새 프로젝트에 맞춘다 — 설정 파일 하나를 쓰고, 이 저장소의 시연용 예시를 지운다.

.DESCRIPTION
  고치는 것: 설정 파일(-Out, 기본 template.config.json) 하나. 코드는 고치지 않는다.
  지우는 것: web\src\examples (Photo 알람·테스트 실패 시연용 mock 예시). -KeepExamples 면 남긴다.
  Agent 를 여러 개 붙이거나 실행 명령에 공백 든 경로가 있으면, 만든 설정 파일의 agents 를 직접 고친다.

.EXAMPLE
  .\init.ps1 -Title '주문 분석' -AgentId order -AgentName '주문 분석 Agent' -AgentCommand 'python -u service.py --port 8100' -AgentCwd ..\order-agent
  .\init.ps1 -AgentId order -AgentUrl http://10.0.0.5:8100 -Out ..\agent-ui.config.json   # 이미 떠 있는 Agent, 서브모듈로 쓸 때
#>
param(
    [string]$Title = 'Agent Console',
    [string]$Subtitle = '',
    [string]$AgentId = 'agent',
    [string]$AgentName = '',
    [string]$AgentUrl = 'http://127.0.0.1:8100',
    # Agent 실행 명령 (공백으로 나눔). 비우면 start.ps1 이 Agent 를 띄우지 않고 주소로만 연결
    [string]$AgentCommand = '',
    # 실행 명령의 작업 폴더 (설정 파일 위치 기준)
    [string]$AgentCwd = '.',
    [string]$Theme = 'dev',
    [string]$StoragePrefix = '',
    [ValidateSet('node', 'spring')][string]$Backend = 'node',
    [string]$Out = '',
    [switch]$KeepExamples,
    [switch]$Force
)

$ErrorActionPreference = 'Stop'
$Root = $PSScriptRoot
function Fail($msg) { Write-Host "  ✗ $msg" -ForegroundColor Red; exit 1 }

if ($AgentId -notmatch '^[A-Za-z0-9_-]{1,64}$') { Fail "-AgentId 는 [A-Za-z0-9_-] 1~64자: $AgentId" }
if (-not (Test-Path (Join-Path $Root "web\src\motion\themes\$Theme"))) {
    $have = (Get-ChildItem (Join-Path $Root 'web\src\motion\themes') -Directory).Name -join ', '
    Fail "-Theme $Theme 가 없습니다 (있는 테마: $have)"
}
try { [void][Uri]$AgentUrl } catch { Fail "-AgentUrl 형식: $AgentUrl" }
if (-not $Out) { $Out = Join-Path $Root 'template.config.json' }
if ((Test-Path $Out) -and -not $Force -and ((Resolve-Path $Out).Path -ne (Join-Path $Root 'template.config.json'))) {
    Fail "$Out 이 이미 있습니다 (덮어쓰려면 -Force)"
}

$agent = [ordered]@{ id = $AgentId; name = $(if ($AgentName) { $AgentName } else { $AgentId }); url = $AgentUrl }
if ($AgentCommand) { $agent.start = [ordered]@{ cwd = $AgentCwd; command = @($AgentCommand -split '\s+' | Where-Object { $_ }) } }

$cfg = [ordered]@{
    _doc       = 'Agent UI 설정 — init.ps1 이 만듦. 이 파일 하나만 고치면 된다 (계약: contract/CONTRACT.md)'
    app        = [ordered]@{ title = $Title; subtitle = $Subtitle; storagePrefix = $(if ($StoragePrefix) { $StoragePrefix } else { $AgentId }) }
    motion     = [ordered]@{ defaultTheme = $Theme }
    backend    = $Backend
    ports      = [ordered]@{ web = 5173; api = 8080 }
    agents     = @($agent)
    fakeAgents = @([ordered]@{ id = 'fake-alarm'; port = 8100; profile = 'alarm' }, [ordered]@{ id = 'fake-test'; port = 8101; profile = 'test' })
}
# Node 가 읽으므로 BOM 없는 UTF-8 로
[IO.File]::WriteAllText($Out, ($cfg | ConvertTo-Json -Depth 6), (New-Object Text.UTF8Encoding $false))
Write-Host "  ✓ 설정 파일: $Out" -ForegroundColor Green

$examples = Join-Path $Root 'web\src\examples'
if (-not $KeepExamples -and (Test-Path $examples)) {
    Remove-Item $examples -Recurse -Force
    Write-Host '  ✓ 시연용 예시(web\src\examples) 삭제 — mock 모드는 기본 예시 Agent 하나를 보여 줌' -ForegroundColor Green
}

Write-Host ''
Write-Host '다음:'
Write-Host '  .\start.ps1 -Mode mock                              # 화면만 확인'
Write-Host "  python contract\check_agent.py $AgentUrl --no-analyze   # Agent 가 계약을 지키는지"
Write-Host '  .\start.ps1                                         # Agent + 중계 서버 + 웹'
