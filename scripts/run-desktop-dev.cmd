@echo off
setlocal

if defined NODE_OPTIONS (
  set "NODE_OPTIONS=%NODE_OPTIONS% --max-old-space-size=8192"
) else (
  set "NODE_OPTIONS=--max-old-space-size=8192"
)
if not defined NEXT_DISABLE_TURBOPACK set "NEXT_DISABLE_TURBOPACK=1"

set "VCVARSALL=%TRIXTY_VCVARSALL%"
if defined VCVARSALL goto have_vcvars

set "VCVARSALL=%ProgramFiles(x86)%\Microsoft Visual Studio\2022\BuildTools\VC\Auxiliary\Build\vcvarsall.bat"
if exist "%VCVARSALL%" goto have_vcvars

set "VCVARSALL=%ProgramFiles(x86)%\Microsoft Visual Studio\2022\Community\VC\Auxiliary\Build\vcvarsall.bat"
if exist "%VCVARSALL%" goto have_vcvars

set "VCVARSALL=%ProgramFiles(x86)%\Microsoft Visual Studio\2022\Professional\VC\Auxiliary\Build\vcvarsall.bat"
if exist "%VCVARSALL%" goto have_vcvars

set "VCVARSALL=%ProgramFiles(x86)%\Microsoft Visual Studio\2022\Enterprise\VC\Auxiliary\Build\vcvarsall.bat"
if exist "%VCVARSALL%" goto have_vcvars

echo No se encontro vcvarsall.bat. Ejecutando Tauri sin cargar el entorno de MSVC.
pnpm --filter @trixty/desktop tauri dev
exit /b %errorlevel%

:have_vcvars
set "TRIXTY_VCVARS_VER=%TRIXTY_VCVARS_VER%"
if not defined TRIXTY_VCVARS_VER set "TRIXTY_VCVARS_VER=14.16"

call "%VCVARSALL%" x64 -vcvars_ver=%TRIXTY_VCVARS_VER% >nul
if errorlevel 1 exit /b %errorlevel%

pnpm --filter @trixty/desktop tauri dev
exit /b %errorlevel%
