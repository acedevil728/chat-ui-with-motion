@echo off
rem Start Agent UI: real agents + backend + web (same options as start.ps1, e.g. -FakeAgent, -Mode mock)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start.ps1" %*
