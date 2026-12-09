@echo off
rem Stop Agent UI
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0stop.ps1" %*
