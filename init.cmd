@echo off
rem Fit the template to a new project (writes the config file). Same options as init.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0init.ps1" %*
