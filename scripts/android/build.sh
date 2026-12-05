#!/usr/bin/env bash
# Compila NUTRICA para Android localmente (sin EAS ni servicios pagos).
# Uso: bash scripts/android/build.sh        → APK release + AAB
# Requiere: JDK 17 y Android SDK/NDK (ver README).
set -euo pipefail
cd "$(dirname "$0")/../.."
# Windows limita las rutas a 260 caracteres y algunos módulos C++ (reanimated) las superan.
# Solución sin permisos de administrador: compilar desde una unidad virtual (subst) que apunta a la
# carpeta padre; conviene que la carpeta del proyecto tenga un nombre corto (por ejemplo C:/Users/vos/nd).
if [ -n "${WINDIR:-}" ] && [ -z "${NUTRICA_SUBST:-}" ]; then
  DRIVE="${NUTRICA_DRIVE:-N:}"
  NAME="$(basename "$PWD")"
  cmd //c "subst $DRIVE /d" >/dev/null 2>&1 || true
  cmd //c "subst $DRIVE $(cygpath -w "$(dirname "$PWD")")"
  trap 'cmd //c "subst $DRIVE /d" >/dev/null 2>&1 || true' EXIT
  export NUTRICA_SUBST=1
  ( cd "/${DRIVE%:}/$NAME" && bash scripts/android/build.sh )
  exit $?
fi
export JAVA_HOME="${JAVA_HOME:-/c/Users/facun/nutrica-toolchain/jdk/jdk-17.0.21.1+2}"
export ANDROID_HOME="${ANDROID_HOME:-$LOCALAPPDATA/Android/Sdk}"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export PATH="$JAVA_HOME/bin:$PATH"
export NODE_ENV=production

echo "== prebuild =="
npx expo prebuild --platform android --clean --no-install
echo "sdk.dir=$(cygpath -m "$ANDROID_HOME" 2>/dev/null || echo "$ANDROID_HOME")" > android/local.properties

cd android
echo "== assembleRelease (APK) =="
./gradlew assembleRelease --no-daemon -PreactNativeArchitectures=arm64-v8a,armeabi-v7a,x86_64
echo "== bundleRelease (AAB) =="
./gradlew bundleRelease --no-daemon -PreactNativeArchitectures=arm64-v8a,armeabi-v7a,x86_64
cd ..
mkdir -p dist-android
cp android/app/build/outputs/apk/release/app-release.apk dist-android/NUTRICA-1.0.0.apk
cp android/app/build/outputs/bundle/release/app-release.aab dist-android/NUTRICA-1.0.0.aab
ls -la dist-android
echo BUILD_OK
