#!/usr/bin/env bash
set -e

# ─── Colors ─────────────────────────────────────────────────────────────────
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'
CYAN='\033[0;36m'; NC='\033[0m'; BOLD='\033[1m'

info()  { echo -e "${CYAN}ℹ${NC} $1"; }
ok()    { echo -e "${GREEN}✔${NC} $1"; }
warn()  { echo -e "${YELLOW}⚠${NC} $1"; }
err()   { echo -e "${RED}✘${NC} $1"; }
step()  { echo; echo -e "${BOLD}━━━ $1 ━━━${NC}"; }
prompt() { read -p "$(echo -e "${YELLOW}?${NC} ${BOLD}$1${NC} ${2:+[$2] }: ")" "${3:-REPLY}"; }

# ─── Config file ────────────────────────────────────────────────────────────
CONFIG_FILE="android-build-config.json"

# ─── Default values ─────────────────────────────────────────────────────────
load_defaults() {
  PACKAGE="com.lumina.finance"
  APP_NAME="Lumina Finance"
  APP_VERSION="1.0.0"
  KEY_ALIAS="my-key-alias"
  KEY_VALIDITY=10000
  KEY_ORG_UNIT="IT"
  KEY_ORG="Lumina Finance"
  KEY_NAME="Developer"
  KEY_CITY=""
  KEY_STATE=""
  KEY_COUNTRY=""
  USE_PROGUARD=true
  USE_SHRINK=true
  ABI_SPLIT=true
  ABI_ONLY_ARM64=true
  ABI_UNIVERSAL=false
  BUILD_FORMAT="apk"
}

load_defaults

# ─── Read app.json ──────────────────────────────────────────────────────────
read_app_json() {
  if [ -f "app.json" ]; then
    local pkg=$(node -e "console.log(JSON.parse(require('fs').readFileSync('app.json','utf8')).expo.android.package || '')" 2>/dev/null)
    local name=$(node -e "console.log(JSON.parse(require('fs').readFileSync('app.json','utf8')).expo.name || '')" 2>/dev/null)
    local ver=$(node -e "console.log(JSON.parse(require('fs').readFileSync('app.json','utf8')).expo.version || '')" 2>/dev/null)
    [ -n "$pkg" ] && PACKAGE="$pkg"
    [ -n "$name" ] && APP_NAME="$name"
    [ -n "$ver" ] && APP_VERSION="$ver"
  fi
}

# ─── JSON config persistence ────────────────────────────────────────────────
save_config() {
  cat > "$CONFIG_FILE" <<EOF
{
  "package": "$PACKAGE",
  "appName": "$APP_NAME",
  "version": "$APP_VERSION",
  "keyAlias": "$KEY_ALIAS",
  "keyValidityDays": $KEY_VALIDITY,
  "keyOrgUnit": "$KEY_ORG_UNIT",
  "keyOrg": "$KEY_ORG",
  "keyName": "$KEY_NAME",
  "keyCity": "$KEY_CITY",
  "keyState": "$KEY_STATE",
  "keyCountry": "$KEY_COUNTRY",
  "useProGuard": $USE_PROGUARD,
  "useShrinkResources": $USE_SHRINK,
  "abiSplit": $ABI_SPLIT,
  "abiOnlyArm64": $ABI_ONLY_ARM64,
  "abiUniversal": $ABI_UNIVERSAL,
  "buildFormat": "$BUILD_FORMAT",
  "lastBuild": "$(date +%Y-%m-%d)"
}
EOF
  ok "Configuración guardada en $CONFIG_FILE"
}

load_config() {
  if [ -f "$CONFIG_FILE" ]; then
    PACKAGE=$(node -e "const c=require('./$CONFIG_FILE');console.log(c.package||'$PACKAGE')" 2>/dev/null)
    APP_NAME=$(node -e "const c=require('./$CONFIG_FILE');console.log(c.appName||'$APP_NAME')" 2>/dev/null)
    APP_VERSION=$(node -e "const c=require('./$CONFIG_FILE');console.log(c.version||'$APP_VERSION')" 2>/dev/null)
    KEY_ALIAS=$(node -e "const c=require('./$CONFIG_FILE');console.log(c.keyAlias||'$KEY_ALIAS')" 2>/dev/null)
    KEY_VALIDITY=$(node -e "const c=require('./$CONFIG_FILE');console.log(c.keyValidityDays||$KEY_VALIDITY)" 2>/dev/null)
    KEY_ORG_UNIT=$(node -e "const c=require('./$CONFIG_FILE');console.log(c.keyOrgUnit||'$KEY_ORG_UNIT')" 2>/dev/null)
    KEY_ORG=$(node -e "const c=require('./$CONFIG_FILE');console.log(c.keyOrg||'$KEY_ORG')" 2>/dev/null)
    KEY_NAME=$(node -e "const c=require('./$CONFIG_FILE');console.log(c.keyName||'$KEY_NAME')" 2>/dev/null)
    KEY_CITY=$(node -e "const c=require('./$CONFIG_FILE');console.log(c.keyCity||'$KEY_CITY')" 2>/dev/null)
    KEY_STATE=$(node -e "const c=require('./$CONFIG_FILE');console.log(c.keyState||'$KEY_STATE')" 2>/dev/null)
    KEY_COUNTRY=$(node -e "const c=require('./$CONFIG_FILE');console.log(c.keyCountry||'$KEY_COUNTRY')" 2>/dev/null)
    USE_PROGUARD=$(node -e "const c=require('./$CONFIG_FILE');console.log(c.useProGuard??$USE_PROGUARD)" 2>/dev/null)
    USE_SHRINK=$(node -e "const c=require('./$CONFIG_FILE');console.log(c.useShrinkResources??$USE_SHRINK)" 2>/dev/null)
    ABI_SPLIT=$(node -e "const c=require('./$CONFIG_FILE');console.log(c.abiSplit??$ABI_SPLIT)" 2>/dev/null)
    ABI_ONLY_ARM64=$(node -e "const c=require('./$CONFIG_FILE');console.log(c.abiOnlyArm64??$ABI_ONLY_ARM64)" 2>/dev/null)
    ABI_UNIVERSAL=$(node -e "const c=require('./$CONFIG_FILE');console.log(c.abiUniversal??$ABI_UNIVERSAL)" 2>/dev/null)
    BUILD_FORMAT=$(node -e "const c=require('./$CONFIG_FILE');console.log(c.buildFormat||'$BUILD_FORMAT')" 2>/dev/null)
    return 0
  fi
  return 1
}

# ─── Prerequisites ──────────────────────────────────────────────────────────
check_prereqs() {
  step "Verificando herramientas necesarias"
  local all_ok=true

  for tool in java keytool node; do
    if ! command -v "$tool" &>/dev/null; then
      err "$tool no está instalado."
      case "$tool" in
        java|keytool)
          warn "Instalá OpenJDK: sudo apt install openjdk-21-jdk"
          ;;
        node)
          warn "Instalá Node.js: sudo apt install nodejs npm"
          ;;
      esac
      all_ok=false
    else
      ok "$tool encontrado"
    fi
  done

  if ! npx expo --version &>/dev/null; then
    err "Expo CLI no disponible. Instalá: npm install -g expo-cli"
    all_ok=false
  else
    ok "Expo CLI $(npx expo --version 2>/dev/null)"
  fi

  if [ -z "$ANDROID_HOME" ] || [ ! -d "$ANDROID_HOME" ]; then
    err "ANDROID_HOME no está configurado o no existe (actual: '$ANDROID_HOME')"
    info "Configurá Android Studio o instalá command-line tools:"
    info "  export ANDROID_HOME=\$HOME/Android/Sdk"
    all_ok=false
  else
    ok "ANDROID_HOME = $ANDROID_HOME"
  fi

  for tool in adb; do
    if ! command -v "$tool" &>/dev/null; then
      warn "adb no encontrado (opcional para instalación). sudo apt install adb"
    else
      ok "$tool encontrado"
    fi
  done

  if ! $all_ok; then
    err "Requisitos faltantes. Corregí los errores y ejecutá de nuevo."
    exit 1
  fi

  ok "Todos los requisitos cumplidos"
}

# ─── Interactive setup ──────────────────────────────────────────────────────
interactive_setup() {
  local from_quick=$1

  step "Configuración de la aplicación"
  if [ "$from_quick" != "quick" ]; then
    read -p "$(info "Package name [$PACKAGE]: ")" inp; PACKAGE="${inp:-$PACKAGE}"
    read -p "$(info "App name [$APP_NAME]: ")" inp; APP_NAME="${inp:-$APP_NAME}"
    read -p "$(info "Versión [$APP_VERSION]: ")" inp; APP_VERSION="${inp:-$APP_VERSION}"
  fi

  step "Directorio android/"
  if [ ! -d "android" ]; then
    prompt "Ejecutar npx expo prebuild (genera android/)?" "Y" do_prebuild
    if [ "${do_prebuild:-Y}" = "Y" ] || [ "${do_prebuild:-y}" = "y" ]; then
      info "Ejecutando npx expo prebuild --platform android..."
      npx expo prebuild --platform android
      ok "Directorio android/ generado"
    else
      err "Se requiere el directorio android/. Abortando."
      exit 1
    fi
  else
    ok "Directorio android/ ya existe"
  fi

  step "Keystore (clave de firma)"
  local ks_path="android/app/my-upload-key.keystore"
  if [ -f "$ks_path" ]; then
    ok "Keystore ya existe en $ks_path"
    prompt "¿Usar el existente?" "Y" use_existing_ks
    if [ "${use_existing_ks:-Y}" != "Y" ] && [ "${use_existing_ks:-y}" != "y" ]; then
      rm -i "$ks_path"
      create_keystore "$ks_path"
    fi
  else
    create_keystore "$ks_path"
  fi

  step "Firmado en Gradle"
  configure_gradle_signing

  step "ProGuard y optimización"
  configure_proguard

  step "División por arquitectura (ABI)"
  configure_abi

  step "Formato de build"
  prompt "Formato: [1] APK (instalación directa)  [2] AAB (Play Store)" "1" fmt_choice
  if [ "${fmt_choice:-1}" = "2" ]; then
    BUILD_FORMAT="aab"
  else
    BUILD_FORMAT="apk"
  fi
}

create_keystore() {
  local ks_path="$1"

  prompt "Alias del key" "$KEY_ALIAS" inp; KEY_ALIAS="${inp:-$KEY_ALIAS}"
  prompt "Validez en días (default 10000 ≈ 27 años)" "$KEY_VALIDITY" inp; KEY_VALIDITY="${inp:-$KEY_VALIDITY}"

  while true; do
    read -s -p "$(info "Contraseña del keystore: ")" KS_PASS; echo
    read -s -p "$(info "Confirmar contraseña: ")" KS_PASS2; echo
    [ "$KS_PASS" = "$KS_PASS2" ] && [ -n "$KS_PASS" ] && break
    warn "Las contraseñas no coinciden o están vacías. Intentá de nuevo."
  done

  prompt "Contraseña del key (Enter = misma que keystore)" "" inp
  KEY_PASS="${inp:-$KS_PASS}"

  read -p "$(info "Nombre y apellido [$KEY_NAME]: ")" inp; KEY_NAME="${inp:-$KEY_NAME}"
  read -p "$(info "Unidad organizativa [$KEY_ORG_UNIT]: ")" inp; KEY_ORG_UNIT="${inp:-$KEY_ORG_UNIT}"
  read -p "$(info "Organización [$KEY_ORG]: ")" inp; KEY_ORG="${inp:-$KEY_ORG}"
  read -p "$(info "Ciudad [$KEY_CITY]: ")" inp; KEY_CITY="${inp:-$KEY_CITY}"
  read -p "$(info "Estado/Provincia [$KEY_STATE]: ")" inp; KEY_STATE="${inp:-$KEY_STATE}"
  read -p "$(info "Código país (2 letras, ej: AR) [$KEY_COUNTRY]: ")" inp; KEY_COUNTRY="${inp:-$KEY_COUNTRY}"

  info "Generando keystore..."
  keytool -genkey -v \
    -keystore "$ks_path" \
    -alias "$KEY_ALIAS" \
    -keyalg RSA -keysize 2048 \
    -validity "$KEY_VALIDITY" \
    -storepass "$KS_PASS" \
    -keypass "$KEY_PASS" \
    -dname "CN=$KEY_NAME, OU=$KEY_ORG_UNIT, O=$KEY_ORG, L=$KEY_CITY, ST=$KEY_STATE, C=$KEY_COUNTRY" 2>/dev/null

  ok "Keystore creado en $ks_path"
}

configure_gradle_signing() {
  local gradle_props="android/gradle.properties"
  local ks_path="android/app/my-upload-key.keystore"

  if [ ! -f "$gradle_props" ]; then
    warn "$gradle_props no existe, creando..."
    touch "$gradle_props"
  fi

  if grep -q "MYAPP_UPLOAD_STORE_FILE" "$gradle_props" 2>/dev/null; then
    warn "Ya existen variables MYAPP_UPLOAD_* en $gradle_props"
    prompt "¿Sobrescribir?" "N" overwrite
    if [ "${overwrite:-N}" != "Y" ] && [ "${overwrite:-n}" != "y" ]; then
      info "Usando configuración existente"
      KS_PASS="${KS_PASS:-$(grep MYAPP_UPLOAD_STORE_PASSWORD "$gradle_props" | cut -d= -f2)}"
      KEY_PASS="${KEY_PASS:-$(grep MYAPP_UPLOAD_KEY_PASSWORD "$gradle_props" | cut -d= -f2)}"
      return
    fi
  fi

  if [ -z "$KS_PASS" ]; then
    while true; do
      read -s -p "$(info "Contraseña del keystore: ")" KS_PASS; echo
      read -s -p "$(info "Confirmar: ")" KS_PASS2; echo
      [ "$KS_PASS" = "$KS_PASS2" ] && [ -n "$KS_PASS" ] && break
      warn "No coinciden o vacía."
    done
  fi

  if [ -z "$KEY_PASS" ]; then
    prompt "Contraseña del key (Enter = misma que keystore)" "" inp
    KEY_PASS="${inp:-$KS_PASS}"
  fi

  cat >> "$gradle_props" <<EOF

# Android signing — agregado por build-android.sh
MYAPP_UPLOAD_STORE_FILE=$ks_path
MYAPP_UPLOAD_KEY_ALIAS=$KEY_ALIAS
MYAPP_UPLOAD_STORE_PASSWORD=$KS_PASS
MYAPP_UPLOAD_KEY_PASSWORD=$KEY_PASS
EOF
  ok "Variables de firma agregadas a $gradle_props"
  warn "No committees $gradle_props con contraseñas. Mejor: ~/.gradle/gradle.properties"

  # Agregar signingConfig en build.gradle
  local bg="android/app/build.gradle"
  if [ ! -f "$bg" ]; then
    err "$bg no existe. Ejecutá npx expo prebuild primero."
    exit 1
  fi

  if grep -q "signingConfigs" "$bg" 2>/dev/null && grep -q "MYAPP_UPLOAD" "$bg" 2>/dev/null; then
    ok "signingConfig ya configurado en build.gradle"
    return
  fi

  info "Agregando signingConfig.release a $bg..."

  # Buscar el bloque android { y agregar signingConfigs dentro
  if grep -q "signingConfigs" "$bg" 2>/dev/null; then
    info "signingConfigs ya existe, agregando release config..."
    # Buscar el cierre de signingConfigs y agregar antes
    sed -i '/signingConfigs {/a\        release {\n            storeFile file(MYAPP_UPLOAD_STORE_FILE)\n            storePassword MYAPP_UPLOAD_STORE_PASSWORD\n            keyAlias MYAPP_UPLOAD_KEY_ALIAS\n            keyPassword MYAPP_UPLOAD_KEY_PASSWORD\n        }' "$bg"
  else
    # Agregar signingConfigs dentro de android {
    awk '
    /android {/ {
      print
      print "    signingConfigs {"
      print "        release {"
      print "            storeFile file(MYAPP_UPLOAD_STORE_FILE)"
      print "            storePassword MYAPP_UPLOAD_STORE_PASSWORD"
      print "            keyAlias MYAPP_UPLOAD_KEY_ALIAS"
      print "            keyPassword MYAPP_UPLOAD_KEY_PASSWORD"
      print "        }"
      print "    }"
      next
    }
    { print }
    ' "$bg" > "${bg}.tmp" && mv "${bg}.tmp" "$bg"
  fi

  # Agregar signingConfig signingConfigs.release en buildTypes.release
  if grep -q "signingConfig signingConfigs.release" "$bg" 2>/dev/null; then
    ok "release signingConfig ya referenciado"
  else
    sed -i '/buildTypes {/,/release {/s/release {/release {\n            signingConfig signingConfigs.release/' "$bg"
  fi

  ok "Firmado configurado en build.gradle"
}

configure_proguard() {
  prompt "¿Habilitar ProGuard (minimiza código)?" "Y" inp_pro
  USE_PROGUARD=true
  [ "${inp_pro:-Y}" = "N" ] || [ "${inp_pro:-y}" = "n" ] && USE_PROGUARD=false

  prompt "¿Habilitar shrinkResources (elimina recursos no usados)?" "Y" inp_shrink
  USE_SHRINK=true
  [ "${inp_shrink:-Y}" = "N" ] || [ "${inp_shrink:-y}" = "n" ] && USE_SHRINK=false

  local bg="android/app/build.gradle"
  if [ "$USE_PROGUARD" = true ] || [ "$USE_SHRINK" = true ]; then
    # Agregar minifyEnabled, shrinkResources, proguardFiles en release
    local proguard_file="proguard-rules.pro"

    if ! grep -q "minifyEnabled" "$bg" 2>/dev/null; then
      info "Agregando configuración ProGuard a build.gradle..."
      if $USE_SHRINK; then
        sed -i '/buildTypes {/,/release {/s/release {/release {\n            minifyEnabled true\n            shrinkResources true\n            proguardFiles getDefaultProguardFile("proguard-android-optimize.txt"), "'$proguard_file'"\n/' "$bg"
      else
        sed -i '/buildTypes {/,/release {/s/release {/release {\n            minifyEnabled true\n            proguardFiles getDefaultProguardFile("proguard-android-optimize.txt"), "'$proguard_file'"\n/' "$bg"
      fi
      ok "Minificación configurada en build.gradle"
    else
      ok "ProGuard ya configurado en build.gradle"
    fi

    # Crear reglas ProGuard
    local pr_path="android/app/$proguard_file"
    if [ ! -f "$pr_path" ]; then
      cat > "$pr_path" <<'PRORULES'
# ─── Hermes ──────────────────────────────────────────────────────────
-keep class com.facebook.hermes.unicode.** { *; }
-keep class com.facebook.jni.** { *; }

# ─── React Native ────────────────────────────────────────────────────
-keep class com.facebook.react.turbomodule.** { *; }
-keep class com.facebook.react.bridge.** { *; }

# ─── Reanimated ──────────────────────────────────────────────────────
-keep class com.swmansion.reanimated.** { *; }
-keep class com.facebook.react.fabric.** { *; }

# ─── Gesture Handler ─────────────────────────────────────────────────
-keep class com.swmansion.gesturehandler.** { *; }

# ─── SafeAreaContext ─────────────────────────────────────────────────
-keep class com.th3rdwave.safeareacontext.** { *; }

# ─── expo-sqlite ─────────────────────────────────────────────────────
-keep class expo.modules.sqlite.** { *; }

# ─── expo-splash-screen ──────────────────────────────────────────────
-keep class expo.modules.splashscreen.** { *; }

# ─── expo-sharing ────────────────────────────────────────────────────
-keep class expo.modules.sharing.** { *; }

# ─── Keep JavaScript interfaces for native modules ───────────────────
-keep,includedescriptorclasses class ** { @com.facebook.react.bridge.ReactMethod *; }
-keep,includedescriptorclasses class ** { @com.facebook.react.bridge.ReactModule *; }
PRORULES
      ok "Reglas ProGuard creadas en $pr_path"
    else
      ok "Reglas ProGuard ya existen en $pr_path"
    fi
  else
    info "ProGuard y shrinkResources omitidos por elección del usuario"
  fi
}

configure_abi() {
  prompt "¿Dividir APK por arquitectura (APK más chico)?" "Y" inp_abi
  if [ "${inp_abi:-Y}" = "N" ] || [ "${inp_abi:-y}" = "n" ]; then
    ABI_SPLIT=false
    info "APK único con todas las arquitecturas"
    return
  fi
  ABI_SPLIT=true

  prompt "¿Incluir solo arm64-v8a (~99% dispositivos)?" "Y" inp_arm
  if [ "${inp_arm:-Y}" = "Y" ] || [ "${inp_arm:-y}" = "y" ]; then
    ABI_ONLY_ARM64=true
  else
    ABI_ONLY_ARM64=false
  fi

  prompt "¿Generar APK universal (todas las arquitecturas juntas)?" "N" inp_univ
  ABI_UNIVERSAL=false
  [ "${inp_univ:-N}" = "Y" ] || [ "${inp_univ:-y}" = "y" ] && ABI_UNIVERSAL=true

  local bg="android/app/build.gradle"
  if grep -q "splits" "$bg" 2>/dev/null && grep -q "abi {" "$bg" 2>/dev/null; then
    warn "Ya existe configuración ABI splits en build.gradle"
    prompt "¿Reemplazar?" "N" inp_replace_abi
    if [ "${inp_replace_abi:-N}" != "Y" ] && [ "${inp_replace_abi:-n}" != "y" ]; then
      info "Usando configuración ABI existente"
      return
    fi
  fi

  # Eliminar cualquier bloque splits anterior
  if grep -q "splits {" "$bg" 2>/dev/null; then
    awk '/splits {/,/}/ { next } { print }' "$bg" > "${bg}.tmp" && mv "${bg}.tmp" "$bg"
  fi

  # Generar lista de ABIs
  local abis=""
  if [ "$ABI_ONLY_ARM64" = true ]; then
    abis='"arm64-v8a"'
  else
    abis='"armeabi-v7a", "arm64-v8a", "x86", "x86_64"'
  fi

  local universal_line="universalApk $ABI_UNIVERSAL"

  # Agregar bloque splits dentro de android { (después de defaultConfig si existe)
  awk -v abis="$abis" -v universal="$universal_line" '
  /defaultConfig {/ {
    print
    print "    }"
    print "    splits {"
    print "        abi {"
    print "            enable true"
    print "            reset()"
    print "            include " abis
    print "            " universal
    print "        }"
    print "    }"
    next
  }
  { print }
  ' "$bg" > "${bg}.tmp" && mv "${bg}.tmp" "$bg"

  ok "ABI split configurado: $abis, universalApk=$ABI_UNIVERSAL"
}

# ─── Summary ────────────────────────────────────────────────────────────────
show_summary() {
  local ks_path="android/app/my-upload-key.keystore"
  local ks_size="N/A"
  [ -f "$ks_path" ] && ks_size=$(du -h "$ks_path" | cut -f1)

  echo
  echo -e "${BOLD}┌─────────────────────────────────────────────┐${NC}"
  echo -e "${BOLD}│        RESUMEN DE CONFIGURACIÓN             │${NC}"
  echo -e "${BOLD}├─────────────────────────────────────────────┤${NC}"
  printf "${BOLD}│${NC} %-20s %-20s ${BOLD}│${NC}\n" "Package:" "$PACKAGE"
  printf "${BOLD}│${NC} %-20s %-20s ${BOLD}│${NC}\n" "App:" "$APP_NAME"
  printf "${BOLD}│${NC} %-20s %-20s ${BOLD}│${NC}\n" "Versión:" "$APP_VERSION"
  printf "${BOLD}│${NC} %-20s %-20s ${BOLD}│${NC}\n" "Keystore:" "$ks_size"
  printf "${BOLD}│${NC} %-20s %-20s ${BOLD}│${NC}\n" "Key Alias:" "$KEY_ALIAS"
  printf "${BOLD}│${NC} %-20s %-20s ${BOLD}│${NC}\n" "ProGuard:" "$( [ "$USE_PROGUARD" = true ] && echo 'SÍ' || echo 'no')"
  printf "${BOLD}│${NC} %-20s %-20s ${BOLD}│${NC}\n" "Shrink:" "$( [ "$USE_SHRINK" = true ] && echo 'SÍ' || echo 'no')"
  printf "${BOLD}│${NC} %-20s %-20s ${BOLD}│${NC}\n" "ABI Split:" "$( [ "$ABI_SPLIT" = true ] && echo 'SÍ' || echo 'no')"
  if [ "$ABI_SPLIT" = true ]; then
    printf "${BOLD}│${NC} %-20s %-20s ${BOLD}│${NC}\n" "  Solo arm64:" "$( [ "$ABI_ONLY_ARM64" = true ] && echo 'SÍ' || echo 'no')"
    printf "${BOLD}│${NC} %-20s %-20s ${BOLD}│${NC}\n" "  Universal:" "$( [ "$ABI_UNIVERSAL" = true ] && echo 'SÍ' || echo 'no')"
  fi
  printf "${BOLD}│${NC} %-20s %-20s ${BOLD}│${NC}\n" "Formato:" "$(echo $BUILD_FORMAT | tr '[:lower:]' '[:upper:]')"
  echo -e "${BOLD}└─────────────────────────────────────────────┘${NC}"
}

# ─── Build ──────────────────────────────────────────────────────────────────
run_build() {
  step "Compilando"

  local total_start=$(date +%s)

  cd android
  info "Limpiando build anterior..."
  ./gradlew clean 2>&1 | tail -5
  ok "Clean completo"

  info "Iniciando build (esto puede tomar varios minutos)..."
  local build_start=$(date +%s)

  if [ "$BUILD_FORMAT" = "aab" ]; then
    ./gradlew app:bundleRelease 2>&1 | tail -20
  else
    ./gradlew app:assembleRelease 2>&1 | tail -20
  fi

  local build_end=$(date +%s)
  cd ..

  local total_duration=$((build_end - total_start))
  local build_duration=$((build_end - build_start))
  info "Tiempo total: $(date -ud @$total_duration '+%M:%S') (build: $(date -ud @$build_duration '+%M:%S'))"

  # Encontrar el APK/AAB generado
  if [ "$BUILD_FORMAT" = "aab" ]; then
    local out_dir="android/app/build/outputs/bundle/release"
    local files=("$out_dir"/*.aab)
  else
    local out_dir="android/app/build/outputs/apk/release"
    local files=("$out_dir"/*.apk)
  fi

  echo
  echo -e "${GREEN}${BOLD}━━━ Build completado ━━━${NC}"
  echo

  local found=false
  for f in "${files[@]}"; do
    if [ -f "$f" ]; then
      local size=$(du -h "$f" | cut -f1)
      echo -e "  ${GREEN}✔${NC} $(basename "$f")  —  ${BOLD}$size${NC}"
      echo -e "     ${CYAN}$(realpath "$f")${NC}"
      found=true
    fi
  done

  if [ "$found" = false ]; then
    warn "No se encontraron archivos de build en $out_dir"
    warn "Revisá los logs arriba por errores."
    return
  fi

  # Instalar APK
  if [ "$BUILD_FORMAT" = "apk" ]; then
    prompt "¿Instalar APK con adb?" "N" do_install
    if [ "${do_install:-N}" = "Y" ] || [ "${do_install:-y}" = "y" ]; then
      local apk=$(find "$out_dir" -name "*.apk" ! -name "*universal*" | head -1)
      [ -z "$apk" ] && apk=$(find "$out_dir" -name "*.apk" | head -1)
      if [ -n "$apk" ] && command -v adb &>/dev/null; then
        info "Instalando $apk ..."
        adb install -r "$apk" && ok "APK instalado" || err "Error al instalar (¿dispositivo conectado?)"
      else
        warn "adb no disponible o no se encontró APK"
      fi
    fi
  fi

  prompt "¿Abrir carpeta de salida?" "N" do_open
  if [ "${do_open:-N}" = "Y" ] || [ "${do_open:-y}" = "y" ]; then
    if command -v xdg-open &>/dev/null; then
      xdg-open "$(realpath "$out_dir")" 2>/dev/null || warn "No se pudo abrir la carpeta"
    fi
  fi
}

# ─── Main ───────────────────────────────────────────────────────────────────
main() {
  echo
  echo -e "${BOLD}╔══════════════════════════════════════════╗${NC}"
  echo -e "${BOLD}║      Build Android — Lumina Finance      ║${NC}"
  echo -e "${BOLD}╚══════════════════════════════════════════╝${NC}"
  echo

  read_app_json
  check_prereqs

  if load_config; then
    local last=$(node -e "try{console.log(require('./$CONFIG_FILE').lastBuild||'desconocida')}catch(e){console.log('desconocida')}" 2>/dev/null)
    prompt "Configuración encontrada del $last. ¿Usarla?" "Y" use_cached
    if [ "${use_cached:-Y}" = "Y" ] || [ "${use_cached:-y}" = "y" ]; then
      prompt "¿Querés modificar algún valor antes del build?" "N" do_edit
      if [ "${do_edit:-N}" = "Y" ] || [ "${do_edit:-y}" = "y" ]; then
        interactive_setup quick
      fi
    else
      interactive_setup full
    fi
  else
    info "No se encontró configuración previa ($CONFIG_FILE)"
    interactive_setup full
  fi

  show_summary
  prompt "¿Iniciar build con esta configuración?" "Y" do_build

  if [ "${do_build:-Y}" = "Y" ] || [ "${do_build:-y}" = "y" ]; then
    save_config
    run_build
  else
    warn "Build cancelado. La configuración se guardó igualmente."
    save_config
    info "Ejecutá de nuevo el script para continuar."
  fi
}

main
