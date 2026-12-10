# HYDROHOME (HYDROINTELLIGENT 2.0)

![React](https://img.shields.io/badge/React-19.3-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8.3-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?logo=tailwindcss&logoColor=white)
![Capacitor](https://img.shields.io/badge/Capacitor-9.1-119EFF?logo=capacitor&logoColor=white)
![Android](https://img.shields.io/badge/Android-SDK_26--37-3DDC84?logo=android&logoColor=white)
![ESP32](https://img.shields.io/badge/IoT-ESP32_Wi--Fi-E7352C?logo=espressif&logoColor=white)

Aplicación **Web, PWA y Android nativa** para el monitoreo inteligente del agua en el hogar, telemetría hidráulica en tiempo real con **ESP32**, control automatizado de bombas, cálculo de autonomía hídrica, reportes exportables en PDF/Excel y asistente inteligente **HydroBot**.

---

## Tabla de contenidos

1. [Funcionalidades principales](#funcionalidades-principales)
2. [Estructura del proyecto](#estructura-del-proyecto)
3. [Dependencias y stack tecnológico](#dependencias-y-stack-tecnológico)
4. [Requisitos previos](#requisitos-previos)
5. [Instalación y ejecución local (Web / PWA)](#instalación-y-ejecución-local-web--pwa)
6. [Cómo convertir el proyecto a APK (Android)](#cómo-convertir-el-proyecto-a-apk-android)
7. [Integración IoT con ESP32](#integración-iot-con-esp32)
8. [Cuentas de demostración](#cuentas-de-demostración)
9. [Ramas de Git](#ramas-de-git)
10. [Solución de problemas comunes](#solución-de-problemas-comunes)

---

## Funcionalidades principales

### 1. Autenticación, Sesión y Activación de Cuenta
- Inicio de sesión, registro de nuevas cuentas y cierre de sesión con confirmación.
- Persistencia de sesión con control de expiración (`hydrohome_session`).
- Animación de transición post-login con **Lottie** (`PantallaTransicionLogin`).
- **Activación obligatoria de cuenta (`PantallaActivacionCuenta`)**: si una cuenta nueva aún no tiene sistemas vinculados, el acceso al tablero principal permanece protegido hasta registrar al menos un sistema hídrico.

### 2. Panel de Inicio y Telemetría Hidráulica en Vivo
- **Animación interactiva de nivel de cisterna** (`AnimacionNivelCisterna`) con representación visual dinámica del porcentaje de agua disponible.
- **Animación de flujo de agua** (`AnimacionFlujoAgua`) y **tarjeta de presión hidráulica** (`TarjetaPresionHidraulica`) en tiempo real (bar y L/min).
- **Interruptor de válvula general** (`InterruptorValvulaHidraulica`) con soporte para **Modo Vacaciones**.
- Selector rápido entre múltiples sistemas vinculados y conmutador de vista móvil/pantalla completa en escritorio.

### 3. Control Inteligente de Bomba
- Modal dedicado (`PanelControlBombaInteligente`) con persistencia local (`controlBombaStorage.js`).
- Operación en modos **Automático**, **Manual** y **Apagado**, junto con pruebas de pulso hacia el módulo ESP32.

### 4. Autonomía de Agua
- Vista especializada (`PantallaAutonomiaAgua`) para estimar días/horas restantes de reserva según capacidad de cisterna, nivel actual y ritmo de consumo.

### 5. Consumo, Gráficas y Exportación de Reportes
- Análisis de consumo histórico por periodo (`SelectorPeriodoConsumo`, `CalendarioConsumo`, `GraficaPeriodoInteractiva`, `GraficaConsumo` y `GraficaPresion`).
- Generación y descarga de reportes profesionales en **PDF** (`jspdf` + `jspdf-autotable`) y **Excel (.xlsx)** (`exceljs` / `xlsx`).
- En Android, guardado y compartido nativo de archivos mediante `@capacitor/filesystem` y `@capacitor/share`.

### 6. Gestión de Sistemas y Hardware ESP32
- Alta y administración de sistemas residenciales (`PantallaMisSistemas`, `PantallaNuevoSistemaFlujo`, `PantallaAgregarSistemaOContrasena`).
- Conexión HTTP local vía Wi-Fi con dispositivos **ESP32** para lectura de sensores y accionamiento remoto de bomba.

### 7. Asistente Inteligente HydroBot IA
- Botón flotante y chat interactivo (`BotonFlotanteSoporteIA`, `ChatAyudaInteligente`, `cerebroHydroBot.js`).
- Experiencia animada en 4 etapas (`home` → `intro_bot` → `chat` → `outro_bot`) impulsada por **Rive** (`@rive-app/react-canvas`) y partículas interactivas.

### 8. Notificaciones Nativas y Alertas
- Centro de notificaciones (`PantallaNotificaciones`, `PanelNotificaciones`) y notificaciones emergentes in-app (`NordToast`, `NordToastGroup`).
- Integración nativa en Android con `@capacitor/local-notifications`, canal propio de HydroHome, icono de barra de estado (`ic_stat_hydrohome`) y vibración.

### 9. Perfil, Personalización e Idioma
- Selección de avatares personalizables vía **DiceBear** (`PantallaEditarAvatar`, `ModalSelectorAvatar`).
- Soporte **bilingüe Español (MX) / Inglés** (`LanguageContext`).
- Cambio de contraseña, contacto con servicios técnicos (`PantallaContactarServicios`) y modo oscuro/claro.

---

## Estructura del proyecto

```text
HYDROINTELLIGENT/
├── android/                        # Proyecto nativo de Android (Capacitor + Gradle)
│   ├── app/
│   │   ├── build.gradle            # Configuración de appId, versionCode, minifyEnabled
│   │   ├── capacitor.build.gradle  # Plugins Capacitor y Java 21
│   │   └── src/main/
│   │       ├── AndroidManifest.xml # Permisos (INTERNET, POST_NOTIFICATIONS, VIBRATE)
│   │       └── res/                # Íconos, splash screens y strings nativos
│   ├── build.gradle                # Android Gradle Plugin 9.4.1
│   ├── variables.gradle            # minSdk 26, compileSdk/targetSdk 37
│   └── gradlew / gradlew.bat       # Gradle Wrapper (Gradle 9.8.2)
├── android-resources/              # Recursos maestros de branding e íconos Android
├── assets/                         # Recursos gráficos base (íconos foreground/background)
├── public/                         # Archivos públicos, manifest.json, animaciones y logos
├── scripts/
│   └── sync-android-branding.mjs   # Aplica íconos, strings y permisos al proyecto android/
├── src/
│   ├── components/
│   │   ├── animations/             # Cisterna, flujo, presión, válvula y microinteracciones
│   │   ├── charts/                 # Gráficas de consumo y presión
│   │   ├── common/                 # Botón IA, avatares, partículas, contenedores glow
│   │   ├── consumo/                # Calendario y selector de periodo
│   │   ├── layout/                 # Encabezado, barra de navegación y pie
│   │   ├── modals/                 # Control de bomba, login transition, avatares, alertas
│   │   ├── nord/                   # Componentes base UI (toast, drawer, progress, etc.)
│   │   └── notifications/          # Banners flotantes de alerta
│   ├── context/
│   │   ├── AuthContext.jsx         # Autenticación, cuentas, sistemas y sincronización ESP32
│   │   └── LanguageContext.jsx     # Traducciones ES/EN
│   ├── services/
│   │   ├── esp32Service.js         # Cliente HTTP para el módulo ESP32
│   │   ├── registroAguaService.js  # Telemetría, registros y exportación de reportes
│   │   └── reportsService.js       # Gestión de reportes
│   ├── utils/
│   │   ├── cerebroHydroBot.js      # Lógica conversacional del asistente IA
│   │   ├── controlBombaStorage.js  # Persistencia de reglas de bomba inteligente
│   │   └── notificacionesNativas.js# Bridge de notificaciones locales con Capacitor
│   └── views/                      # Pantallas principales y sub-vistas de la app
├── capacitor.config.json           # Configuración Capacitor (com.hydrohome.app / HYDROHOME)
├── package.json                    # Scripts y dependencias
└── vite.config.js                  # Configuración de Vite + React + Tailwind v4
```

---

## Dependencias y stack tecnológico

### Dependencias de producción (`dependencies`)

| Paquete | Versión | Uso principal |
| :--- | :--- | :--- |
| `react` / `react-dom` | `^19.3.1` | Librería base de interfaz de usuario. |
| `@tailwindcss/vite` / `tailwindcss` | `^4.3.5` | Framework CSS utilitario (Tailwind CSS v4). |
| `@capacitor/core` / `@capacitor/cli` / `@capacitor/android` | `^9.1.1` | Empaquetado híbrido para compilar la app web como aplicación nativa Android (APK/AAB). |
| `@capacitor/local-notifications` | `^9.0.0` | Notificaciones locales nativas con sonido, ícono y canal en Android. |
| `@capacitor/filesystem` | `^9.0.0` | Escritura y lectura de reportes exportados en el almacenamiento del dispositivo. |
| `@capacitor/share` | `^9.0.2` | Hoja nativa para compartir archivos PDF/Excel desde Android. |
| `motion` | `^14.10.1` | Transiciones fluidas entre vistas, pestañas y modales. |
| `gsap` / `@gsap/react` | `^3.15.1` / `^2.1.2` | Animaciones avanzadas de interfaz y métricas. |
| `@rive-app/react-canvas` | `^4.39.0` | Animaciones vectoriales interactivas del asistente **HydroBot**. |
| `lottie-web` | `^5.13.0` | Animación vectorial JSON de transición al iniciar sesión. |
| `animejs` | `^4.5.0` | Animaciones de microinteracciones y elementos hidráulicos. |
| `@react-spring/web` | `^10.1.2` | Animaciones basadas en física de resortes. |
| `@formkit/auto-animate` | `^0.10.2` | Animación automática al agregar/quitar elementos en listas. |
| `@tsparticles/react` / `@tsparticles/slim` | `^4.5.4` | Efectos visuales de partículas de agua y entorno del bot. |
| `canvas-confetti` | `^1.9.4` | Efectos de celebración al completar acciones clave. |
| `lucide-react` | `^1.70.0` | Paquete de íconos vectoriales modernos. |
| `jspdf` / `jspdf-autotable` | `^4.2.1` / `^5.0.9` | Generación de reportes de consumo y telemetría en PDF. |
| `exceljs` / `xlsx` | `^4.4.0` / `^0.18.5` | Exportación de registros históricos en formato Excel (`.xlsx`). |

### Dependencias de desarrollo (`devDependencies`)

| Paquete | Versión | Uso principal |
| :--- | :--- | :--- |
| `vite` | `^8.3.6` | Servidor de desarrollo rápido y empaquetador de producción (`dist/`). |
| `@vitejs/plugin-react` | `^6.1.2` | Integración oficial de React en Vite. |
| `eslint` + `@eslint/js` + `globals` | `^10.14.0` | Análisis estático y calidad de código JavaScript/JSX. |
| `eslint-plugin-react-hooks` / `eslint-plugin-react-refresh` | `^7.1.1` / `^0.5.7` | Validación de reglas de Hooks y Fast Refresh. |
| `@types/react` / `@types/react-dom` | `^19.3.0` | Tipado para autocompletado y soporte en editores. |

---

## Requisitos previos

### Para desarrollo Web / PWA
- **Node.js** `20.x` o superior (recomendado LTS) y **npm** `10+`.
- **Git** instalado.

### Adicionales para compilar el APK de Android
- **Java Development Kit (JDK) 21** (`JAVA_HOME` apuntando a JDK 21 — requerido por `capacitor.build.gradle` y Gradle 9.8.2).
- **Android Studio** (con **Android SDK Platform 37**, **Android SDK Build-Tools** y **Platform-Tools / `adb`**).
- Variable de entorno `ANDROID_HOME` (o `ANDROID_SDK_ROOT`) configurada hacia la ruta del SDK de Android.

---

## Instalación y ejecución local (Web / PWA)

1. **Clonar el repositorio:**
   ```bash
   git clone https://github.com/Hans23C/HYDROHOME.git
   cd HYDROHOME
   ```

2. **Instalar dependencias:**
   ```bash
   npm install
   ```

3. **Iniciar servidor de desarrollo:**
   ```bash
   npm run dev
   ```

4. **Otros scripts útiles:**
   ```bash
   # Compilar versión de producción en la carpeta dist/
   npm run build

   # Previsualizar el build de producción localmente
   npm run preview

   # Ejecutar revisión de lint
   npm run lint
   ```

---

## Cómo convertir el proyecto a APK (Android)

El proyecto ya integra **Capacitor 9** con la carpeta nativa `android/`, configuración en `capacitor.config.json` (`appId: com.hydrohome.app`, `appName: HYDROHOME`) y el script `scripts/sync-android-branding.mjs` para conservar íconos, nombres y permisos.

### Paso 1: Compilar la aplicación web
Genera los archivos optimizados en `dist/`:
```bash
npm run build
```

### Paso 2: Sincronizar el código web y plugins con Android
Copia `dist/` y actualiza los plugins nativos (`filesystem`, `local-notifications`, `share`) dentro de `android/`:
```bash
npx cap sync android
```

> **Nota:** Si alguna vez regeneras la carpeta `android/` desde cero, ejecuta primero `npx cap add android` y luego `npx cap sync android`.

### Paso 3: Aplicar íconos, branding y permisos nativos
Ejecuta el script incluido en el repositorio para aplicar `strings.xml`, íconos adaptativos (`mipmap-*`), ícono de notificación (`ic_stat_hydrohome.png`) y permisos (`POST_NOTIFICATIONS`, `VIBRATE`) en `AndroidManifest.xml`:
```bash
node scripts/sync-android-branding.mjs
```

### Paso 4: Generar el archivo APK

#### Opción A — APK de prueba / Debug desde la terminal (más rápido)

En **Windows (PowerShell / CMD)**:
```powershell
cd android
.\gradlew.bat assembleDebug
```

En **macOS / Linux**:
```bash
cd android
chmod +x gradlew
./gradlew assembleDebug
```

El APK generado quedará en:
```text
android/app/build/outputs/apk/debug/app-debug.apk
```

#### Opción B — APK de producción (Release) desde Android Studio (recomendado para distribuir)
1. Abre el proyecto Android en Android Studio:
   ```bash
   npx cap open android
   ```
2. Espera a que finalice la sincronización de **Gradle**.
3. Ve a **Build → Generate Signed App Bundle or APK → APK**.
4. Crea o selecciona tu archivo **Keystore** (`.jks`) con sus credenciales de firma.
5. Elige la variante **release** (ya cuenta con `minifyEnabled true` y reglas de optimización en `android/app/build.gradle`) y finaliza.

El APK firmado se generará en:
```text
android/app/build/outputs/apk/release/app-release.apk
```

*(También puedes compilar un release sin firmar desde terminal con `.\gradlew.bat assembleRelease` en Windows o `./gradlew assembleRelease` en macOS/Linux).*

### Paso 5: Instalar el APK en un teléfono Android
- **Por USB con ADB** (activando *Depuración por USB* en el dispositivo):
  ```bash
  adb install -r android/app/build/outputs/apk/debug/app-debug.apk
  ```
- **Manualmente:** copia `app-debug.apk` (o `app-release.apk`) al teléfono, ábrelo desde el gestor de archivos y habilita *Instalar aplicaciones de orígenes desconocidos* si el sistema lo solicita.

### Especificaciones de la build Android
| Parámetro | Valor configurado |
| :--- | :--- |
| **Application ID** | `com.hydrohome.app` |
| **Nombre de la app** | `HYDROHOME` |
| **Min SDK** | `26` (Android 8.0 Oreo o superior) |
| **Compile / Target SDK** | `37` |
| **Versión de Java** | `Java 21` |
| **Gradle Wrapper** | `9.8.2` (AGP `9.4.1`) |
| **Permisos declarados** | `INTERNET`, `POST_NOTIFICATIONS`, `VIBRATE` |

---

## Integración IoT con ESP32

La app se comunica con el microcontrolador **ESP32** en la misma red Wi-Fi local (IP configurable desde la app; por defecto `192.168.1.50`) mediante `src/services/esp32Service.js`:

| Método | Endpoint | Descripción |
| :--- | :--- | :--- |
| `GET` | `/api/status` | Devuelve telemetría actual (nivel, presión, caudal, estado de bomba, RSSI Wi-Fi). |
| `POST` | `/api/pump?state=on\|off` | Enciende o apaga la bomba hidráulica de forma remota. |
| `POST` | `/api/pump/test?ms=3000` | Ejecuta un pulso de prueba temporizado en la bomba (en milisegundos). |
| `GET` | `/api/welcome` | Envía señal de bienvenida / verificación al dispositivo y pantalla LCD del ESP32. |

---

## Cuentas de demostración

El proyecto incluye dos cuentas preconfiguradas para pruebas inmediatas (además de permitir crear nuevas cuentas que pasan por el flujo de activación):

| Rol | Correo | Contraseña | Sistemas incluidos |
| :--- | :--- | :--- | :--- |
| **Cuenta de Prueba (Residencial)** | `prueba@hydrohome.io` | `Prueba#2024` | Casa Principal + Casa de Campo / Vacacional |
| **Administrador del Sistema** | `admin@hydrohome.io` | `Admin#2024` | Residencia Central Admin + sistemas residenciales |

---

## Ramas de Git

El repositorio mantiene sincronizadas tres ramas principales en GitHub (`https://github.com/Hans23C/HYDROHOME.git`):
- `main`: versión principal estable del proyecto.
- `prueba`: entorno de pruebas funcionales y validación.
- `test`: rama de pruebas y verificación de compilaciones.

---

## Solución de problemas comunes

- **Error de versión de Java al ejecutar Gradle:** verifica con `java -version` que estés usando **JDK 21** y que `JAVA_HOME` apunte a esa instalación.
- **Error `SDK location not found`:** define la variable `ANDROID_HOME` o crea el archivo local `android/local.properties` (ignorado por Git) con `sdk.dir=C\:\\Users\\TU_USUARIO\\AppData\\Local\\Android\\Sdk`.
- **Las notificaciones no aparecen en Android 13+:** otorga el permiso `POST_NOTIFICATIONS` al abrir la app o desde *Ajustes → Aplicaciones → HYDROHOME → Notificaciones*.
- **No conecta con el ESP32 desde el teléfono:** asegúrate de que el teléfono y el ESP32 estén en la misma red Wi-Fi y que la IP configurada en la app coincida con la asignada al microcontrolador.
