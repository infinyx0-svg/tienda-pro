# Tienda Pro 2.1 — Proyecto actualizado

App de registros de ventas y deudas para una tienda familiar.
**React Native + Expo (SDK 52) + Firebase.**

| Dato | Valor |
|---|---|
| Versión | `2.1.0` (versionCode `3`) |
| Paquete Android | `com.tiendapro.app` |
| Requisitos del teléfono | Android 8.0 (API 26) o superior |
| Node.js necesario | 20 o superior |
| Repositorio | https://github.com/infinyx0-svg/tienda-pro |
| APK publicado | La versión 2.1.0 debe compilarse desde este código; el enlace anterior corresponde a la 2.0.0. |

Este ZIP es el proyecto completo y limpio: **código fuente, assets, `package.json`, configuración de Expo, el sonido de caja registradora y capturas**. No incluye `node_modules` ni carpetas de build (se generan al instalar).

---

## 1. Abrirlo en la computadora

### Requisitos

- **Node.js 20+** — https://nodejs.org (versión LTS)
- **npm** (viene con Node)
- Un editor: **VS Code** va bien — https://code.visualstudio.com

### Pasos

```bash
# 1. Descomprime el ZIP y entra en la carpeta
cd tienda-pro

# 2. Instala las dependencias (tarda unos minutos la primera vez)
npm install

# 3. Arranca la app
npx expo start
```

Al arrancar se abre una terminal con un código QR y varias teclas:

| Tecla | Qué hace |
|---|---|
| `w` | Abre la app en el navegador (lo más rápido para ver cambios) |
| `a` | Abre en un emulador de Android |
| `i` | Abre en el simulador de iOS (solo Mac) |
| `r` | Recarga la app |

Para verla en un **teléfono real** sin compilar nada: instala **Expo Go** desde Play Store y escanea el QR.

> Si el QR no conecta, arranca con `npx expo start --tunnel`.

### Comprobar que todo está bien

```bash
npx expo export --platform web
```

Si termina con `Exported: dist` y sin errores, el proyecto compila. Es la comprobación más rápida antes de tocar código.

---

## 2. Configurar Firebase

Sin configurar las credenciales, la app arranca en **modo demo local**: registros, categorías, deudas, PDF y sonido funcionan, pero los datos se quedan en ese teléfono; no se habilitan el login real ni la sincronización.

### 2.1 Crear el proyecto

1. Entra en https://console.firebase.google.com → **Agregar proyecto**.
2. Ponle un nombre (por ejemplo `tienda-pro`) y créalo.

### 2.2 Activar Authentication con Google

1. Menú lateral → **Compilación → Authentication** → **Comenzar**.
2. Pestaña **Sign-in method** → habilita **Google**.
3. En **Dominios autorizados** añade el dominio si vas a usar la versión web.

### 2.3 Crear Firestore

1. Menú lateral → **Compilación → Firestore Database** → **Crear base de datos**.
2. Elige **modo producción** y la región más cercana.

### 2.4 Reglas de Firestore

Publica el archivo [`firestore.rules`](firestore.rules) desde la pestaña **Reglas** de Firestore (o con Firebase CLI). Las reglas solo dan acceso a tiendas a sus miembros. El código se valida al crear la membresía y cada persona se registra con su propia cuenta. No uses reglas de prueba ni las antiguas reglas abiertas.

Con Firebase CLI, desde la carpeta del proyecto:

```bash
firebase deploy --only firestore:rules
```

### 2.5 Registrar la app Android

1. **Configuración del proyecto** → **Tus apps** → icono Android.
2. Paquete: `com.tiendapro.app`.
3. Descarga `google-services.json` y colócalo en la **raíz del proyecto** (junto a `app.json`).
4. Añade el **SHA-1** de tu keystore en la consola (obligatorio para Google Sign-In nativo).

### 2.6 Poner las credenciales

Abre **`src/firebaseConfig.js`** — es el **único** archivo con claves:

```js
export const firebaseConfig = {
  apiKey: 'AIza...',
  authDomain: 'tienda-pro.firebaseapp.com',
  projectId: 'tienda-pro',
  storageBucket: 'tienda-pro.appspot.com',
  messagingSenderId: '123456789',
  appId: '1:123456789:android:abc123',
};

export const googleAuth = {
  webClientId: '123456789-xxxx.apps.googleusercontent.com',
  iosClientId: '',
};
```

El `webClientId` sale de **Google Cloud Console → APIs y servicios → Credenciales → ID de cliente de OAuth 2.0** (tipo *Aplicación web*).

**Alternativa sin tocar el archivo** — variables de entorno:

```bash
EXPO_PUBLIC_FIREBASE_API_KEY=... \
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=... \
EXPO_PUBLIC_FIREBASE_PROJECT_ID=... \
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=... \
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=... \
EXPO_PUBLIC_FIREBASE_APP_ID=... \
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=... \
npx expo start
```

La función `isFirebaseConfigured()` de ese mismo archivo decide si la app entra en modo real o demo: devuelve `true` cuando hay `apiKey`, `projectId` y `appId`.

---

## 3. Dónde está cada cosa

### Estructura

```
App.js                      Pestañas, cabecera y arranque (login → onboarding → app)
app.json                    Configuración de Expo: versión, permisos, plugins, icono
index.js                    Punto de entrada (registerRootComponent)
babel.config.js             Preset de Babel
tsconfig.json               Config de TypeScript (el código es JS, no TS)
package.json                Dependencias y scripts
.github/workflows/          Compilación automática del APK
assets/
  icon.png                  Icono de la app
  sounds/cash.wav           Sonido de caja registradora
capturas/                   Capturas de las pantallas
firestore.rules              Reglas de acceso y membresías por invitación
firebase.json                Enlace de configuración de reglas Firestore
src/
  firebaseConfig.js         ⚠️ ÚNICO archivo con las claves de Firebase
  theme.js                  Paletas, 10 colores de tienda, modo claro/oscuro
  components/ui.js          Piezas reutilizables de interfaz
  lib/                      Lógica (sin interfaz)
  screens/                  Una pantalla por archivo
```

### Pantallas — `src/screens/`

| Archivo | Pantalla | Qué hace |
|---|---|---|
| `LoginScreen.js` | Entrar | Botón de Google Sign-In, estado de carga y errores |
| `OnboardingScreen.js` | Crear / unirse | Pide nombre de tienda, color, modo y logo; o unirse con código `TIENDA-XXXXXX` |
| `DayScreen.js` | **Hoy** | Registros del día por categoría, alta de registro, suma del día, botón de sonido |
| `CalendarScreen.js` | **Calendario** | Rejilla de mes, elige cualquier fecha y muestra sus registros y totales |
| `DebtsScreen.js` | **Deudas** | Lista de deudas, total general, imprimir y guardar PDF |
| `SettingsScreen.js` | **Ajustes** | Tienda, logo, color, modo, código de tienda, cerrar sesión |

### Lógica — `src/lib/`

| Archivo | Responsabilidad |
|---|---|
| `firebase.js` | Inicialización, `signInWithGoogle`, `logout`, `watchAuth`, y las funciones de Firestore (`subscribeStore`, `subscribeCollection`, `addDocTo`, `updateDocIn`, `deleteDocIn`) |
| `StoreContext.js` | **El corazón de la app.** Estado global: usuario, tienda, rol, categorías, registros, deudas, y las acciones (`addRecord`, `addDebt`, `createNewStore`, `joinStore`, `updateStoreSettings`…) |
| `ThemeContext.js` | Reparte el tema activo a toda la app |
| `images.js` | `takePhoto` y `pickFromGallery` con permisos y compresión a JPEG 720 px |
| `pdf.js` | `buildDebtsHTML` (tabla imprimible con importes y fechas por deuda), `printHTML`, `sharePDF` |
| `sound.js` | `playCashSound` — reproduce `assets/sounds/cash.wav` |
| `format.js` | Parser decimal, moneda, precios, fechas, `dayKey` (`YYYY-MM-DD`), `makeStoreCode` |
| `storage.js` | AsyncStorage: lo que se guarda en el teléfono en modo demo |

### Modelo de datos en Firestore

```
stores/{storeId}
  name, accent, mode, logo, currency, hostUid, code
  members/{uid}    { uid, name, email, role, joinedAt }
  categories/{id}  { name, color }
  records/{id}     { product, qty, unitPrice, total, categoryId, date, recordedAt, by, createdAt }
  debts/{id}       { product, qty, unitPrice, total, person, recordedAt, createdAt }
```

`date` se guarda como `YYYY-MM-DD` en la fecha local de la venta; `recordedAt` conserva la hora exacta en que se hizo el registro. El precio unitario se conserva y el total de línea se calcula como cantidad × precio, redondeado a dos decimales. La pantalla **Hoy** filtra por la fecha; el **Calendario** conserva el historial.

### Cambios típicos y dónde tocarlos

| Quiero… | Archivo |
|---|---|
| Cambiar los colores disponibles | `src/theme.js` → `ACCENTS` |
| Cambiar textos o iconos de las pestañas | `App.js` → `TABS` |
| Añadir un campo a un registro | `src/lib/StoreContext.js` (`addRecord`) + `src/screens/DayScreen.js` |
| Cambiar el diseño del PDF | `src/lib/pdf.js` → `buildDebtsHTML` |
| Cambiar el sonido | reemplaza `assets/sounds/cash.wav` (mismo nombre) |
| Cambiar el icono | reemplaza `assets/icon.png` (1024×1024) |
| Cambiar la versión | `app.json` → `expo.version` y `expo.android.versionCode` |
| Cambiar el nombre o paquete | `app.json` → `expo.name`, `expo.android.package` |

> ⚠️ Si cambias `expo.android.package`, tendrás que registrar la nueva app en Firebase y volver a descargar `google-services.json`.

---

## 4. Compilar el APK

### Opción A — GitHub Actions (lo que ya está montado)

`.github/workflows/build-apk.yml` compila y publica solo. Se dispara al subir un cambio a `main` (ignora cambios en `.md`) o a mano desde **Actions → Build APK → Run workflow**.

El workflow:
1. Lee `version` y `versionCode` de `app.json`.
2. Hace `expo prebuild` y `./gradlew assembleRelease`.
3. Comprueba que el archivo es un APK real (`AndroidManifest.xml` + `classes.dex`).
4. Publica la Release `apk-latest` con el APK adjunto y su SHA-256.

### Opción B — en tu computadora

Necesitas **JDK 17** y el **Android SDK**.

```bash
npx expo prebuild --platform android
cd android
./gradlew assembleRelease
# APK en android/app/build/outputs/apk/release/app-release.apk
```

> El APK de release se firma con la keystore de debug si no configuras una propia. Para publicar en Play Store necesitas una keystore de release y su SHA-1 registrado en Firebase.

---

## 5. Qué hace la app

### Registros por categoría y por fecha
- Creas categorías (Bebidas, Panadería, Limpieza…) y anotas dentro de cada una.
- Cada venta registra **producto, cantidad y precio unitario**; el total se calcula automáticamente y se redondea a dos decimales. Se aceptan comas y puntos decimales.
- Lo anotado hoy aparece **solo en el día de hoy**. Al día siguiente desaparece de la vista del día y queda en el calendario.
- **Hoy** muestra la suma automática de todo lo vendido en el día.
- El **Calendario** deja elegir cualquier fecha y ver sus registros y totales, más el total del mes.

### Ventas y sonido
- Al guardar una venta o una deuda nueva suena el **sonido de caja registradora**; editar o borrar no reproduce el sonido.

### Deudas
- Cada deuda registra producto, cantidad, precio unitario, total calculado y persona deudora.
- Al anotar una deuda se guarda la fecha y hora originales; ambas aparecen en la lista y en la impresión/PDF, junto con la fecha y hora en que se imprimió.
- Total general de todas las deudas.
- **Imprimir** o **guardar en PDF** en formato apaisado, con producto, persona, cantidad, precio unitario, total y fecha/hora por deuda; la suma total queda alineada con su columna.

### Personalización
- Al entrar por primera vez se pide **nombre de la tienda**, **color**, **modo claro/oscuro** y opcionalmente el **logo**.
- El **anfitrión** (quien creó la tienda) puede cambiar después color, modo y logo.
- Los demás miembros usan la app con normalidad, pero esos ajustes les aparecen bloqueados.

### Varios usuarios, misma tienda
- Cada persona entra con su **cuenta Google de Firebase Authentication**; la sesión se conserva en Android/iOS.
- El anfitrión comparte el código de tienda (`TIENDA-XXXXXX`, en Ajustes).
- Cada colaborador usa su propia cuenta e introduce el código una vez; las reglas verifican la invitación y Firestore sincroniza registros y deudas en tiempo real.
- Para aplicar el cambio, todos deben usar esta versión y el archivo `firestore.rules` actualizado. Quienes ya estaban en una tienda creada con la versión 2.0 tendrán que introducir de nuevo el código una vez para crear su membresía protegida.

### Foto y cámara
- El logo se puede **tomar con la cámara** o **elegir de la galería**.
- Los permisos se piden en el momento; si el usuario los bloqueó, se muestra un mensaje que explica cómo activarlos.
- Las imágenes se comprimen a JPEG 720 px (~40-70 KB) para que quepan en Firestore.

---

## 6. Notas y limitaciones conocidas

- **Modo demo**: si `src/firebaseConfig.js` está vacío, la app guarda datos en el dispositivo. Login Firebase, compartir tienda y sincronización requieren credenciales válidas y reglas publicadas.
- El acceso Google requiere que Authentication/Google esté habilitado, el dominio web autorizado (web) y el OAuth Web client ID + SHA-1 correctos (Android). No se incluyen credenciales privadas de proyecto en este ZIP.
- **Moneda**: se configura en Ajustes (por defecto `Bs`).
- **Fotos de producto**: la v2.0.0 guarda el logo de la tienda, pero **no** una foto por producto. Si quieres añadirla, el sitio es `addRecord` en `StoreContext.js` y el formulario de `DayScreen.js`, reutilizando `pickFromGallery`/`takePhoto` de `images.js`.
- **Google Sign-In nativo** necesita el SHA-1 correcto registrado en Firebase. Si el login falla en el APK pero funciona en web, casi siempre es eso.
- **El APK publicado** se compiló desde este mismo código (`main`, commit `2350236`), pero no se ha probado en un teléfono físico ni contra un proyecto de Firebase real.

---

## 7. Capturas

En la carpeta `capturas/`:

| Archivo | Pantalla |
|---|---|
| `01_hoy.png` | Registros de hoy |
| `02_calendario.png` | Calendario |
| `03_deudas.png` | Deudas |
| `04_ajustes.png` | Ajustes |
| `05_onboarding.png` | Crear tienda |
| `06_login.png` | Entrar con Google |
| `07_nueva_venta.png` | Alta de registro |
| `08_pdf_deudas.png` | PDF de deudas |
| `09_modo_oscuro.png` | Modo oscuro |
