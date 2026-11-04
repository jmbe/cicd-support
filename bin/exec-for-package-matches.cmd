@echo off

rem Trailing slash will not be removed
SET scriptdir=%~dp0

node %scriptdir%exec-for-package-matches.ts %*
