@echo off
setlocal
title Relay - Keep this window open
pushd "%~dp0" || exit /b 1
where node.exe >nul 2>&1
if errorlevel 1 (
  echo Install Node.js LTS from https://nodejs.org then reopen Start Relay.
  pause
  exit /b 1
)
node.exe launch.js
if errorlevel 1 pause
popd
