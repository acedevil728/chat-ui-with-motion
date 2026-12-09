@echo off
rem Start Agent UI (same options as start.ps1, e.g. -Mode live -FakeAgent)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start.ps1" %*
