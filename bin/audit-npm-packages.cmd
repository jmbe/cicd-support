@echo off

rem Trailing slash will not be removed
SET scriptdir=%~dp0

node %scriptdir%audit-npm-packages.ts %*
