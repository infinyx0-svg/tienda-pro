# Tienda Pro 2.0

App de registros de ventas y deudas para una tienda familiar. React Native + Expo + Firebase.

**Versión 2.0.0** · paquete `com.tiendapro.app` · Android 8.0+

---

## Descargar el APK

**Release:** https://github.com/infinyx0-svg/tienda-pro/releases/tag/apk-latest

**Descarga directa:** https://github.com/infinyx0-svg/tienda-pro/releases/download/apk-latest/tienda-pro-2.0.0.apk

### Instalar en el teléfono

1. Abre el enlace de descarga **en el teléfono**.
2. Toca el archivo `tienda-pro-2.0.0.apk`.
3. Acepta **"Permitir instalar apps de esta fuente"**.
4. Pulsa **Instalar**. Si Play Protect avisa, elige **"Instalar de todos modos"**.
5. Abre **Tienda Pro**.

> Si tenías instalada una versión anterior con otra firma, desinstálala primero.

---

## Qué hace la app

### Registros por categoría y por fecha
- Creas categorías (Bebidas, Panadería, Limpieza…) y anotas dentro de cada una.
- Cada registro es solo **producto, cantidad y total**.
- Lo que anotas hoy aparece **solo en el día de hoy**. Al día siguiente desaparece de la vista del día y queda guardado en el calendario.
- La pantalla **Hoy** muestra la suma automática de todo lo vendido en el día.
- El **Calendario** deja elegir cualquier fecha y ver los registros y el total de ese día, más el total del mes.

### Ventas y sonido
- Al guardar un registro suena el **sonido de caja registradora** (`assets/sounds/cash.wav`).

### Deudas
- Misma estructura: producto, cantidad, total, más el nombre de la persona (opcional).
- Total general de todas las deudas.
- **Imprimir** o **guardar en PDF** con diseño de tabla tipo Excel: cabecera con el color de la tienda, filas alternadas blanco / color suave de la tienda, y el logo de la tienda en la cabecera.

### Personalización de la tienda
- Al entrar por primera vez se pide **nombre de la tienda**, **color** y **modo claro/oscuro**, y opcionalmente el **logo**.
- El **anfitrión** (quien creó la tienda) puede cambiar después el color de los iconos, el modo y el logo.
- Los demás miembros usan la app con normalidad, pero esos ajustes les aparecen bloqueados.

### Varios usuarios, misma tienda
- Cada usuario entra con su **cuenta de Google**.
- El anfitrión comparte el **código de tienda** (`TIENDA-XXXX`, visible en Ajustes).
- Los demás entran con ese código y desde ese momento **todo se sincroniza al instante** en todos los teléfonos (Firestore `onSnapshot`).

### Foto y cámara
- El logo se puede **tomar con la cámara** o **elegir de la galería**.
- Se piden los permisos en el momento y, si el usuario los bloqueó, se muestra un mensaje que explica cómo activarlos en Ajustes del teléfono.
- Las imágenes se comprimen a JPEG 720 px (~40-70 KB) para que quepan en Firestore.

---

## Configurar Firebase (obligatorio para sincronizar)

Sin configurar Firebase la app funciona en **modo demo**: todo va bien, pero los datos se guardan solo en ese teléfono y no hay cuentas ni sincronización.

### 1. Crear el proyecto

1. Entra en https://console.firebase.google.com y pulsa **Agregar proyecto**.
2. Ponle un nombre (por ejemplo `tienda-pro`) y crea el proyecto.

### 2. Activar Authentication con Google

1. Menú lateral → **Compilación → Authentication** → **Comenzar**.
2. Pestaña **Sign-in method** → habilita **Google**.
3. En **Dominios autorizados** añade el dominio desde el que uses la app web (si usas la web).

### 3. Crear la base de datos

1. Menú lateral → **Compilación → Firestore Database** → **Crear base de datos**.
2. Elige **modo producción** y la región más cercana.

### 4. Reglas de Firestore

Pega esto en la pestaña **Reglas** y publica:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /stores/{storeId} {
      // Cualquiera con sesión puede leer la tienda (para poder unirse con el código)
      allow read: if request.auth != null;
      // Crear: solo si el que crea queda como anfitrión
      allow create: if request.auth != null
                    && request.resource.data.hostUid == request.auth.uid;
      // Actualizar: el anfitrión siempre; un miembro solo para añadirse a sí mismo
      allow update: if request.auth != null && (
        resource.data.hostUid == request.auth.uid
        || request.resource.data.diff(resource.data).affectedKeys().hasOnly(['members'])
      );
      allow delete: if request.auth != null && resource.data.hostUid == request.auth.uid;

      match /{collection}/{docId} {
        allow read, write: if request.auth != null
          && get(/databases/$(database)/documents/stores/$(storeId)).data.members[request.auth.uid] != null;
      }
    }
  }
}
```

### 5. Registrar la app Android

1. En **Configuración del proyecto** → **Tus apps** → icono Android.
2. Paquete: `com.tiendapro.app`.
3. Descarga `google-services.json` y colócalo en la **raíz del proyecto** (junto a `app.json`).
4. Añade el SHA-1 de tu keystore en la consola (necesario para Google Sign-In nativo).

### 6. Credenciales en el código

Abre **`src/firebaseConfig.js`** y rellena:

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

Alternativa sin tocar el archivo: define las variables de entorno al compilar.

```bash
EXPO_PUBLIC_FIREBASE_API_KEY=... \
EXPO_PUBLIC_FIREBASE_PROJECT_ID=... \
EXPO_PUBLIC_FIREBASE_APP_ID=... \
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=... \
npx expo export
```

---

## Abrir y editar el proyecto en la computadora

Requisitos: **Node.js 20+** y **npm**.

```bash
# 1. Descargar el código
git clone https://github.com/infinyx0-svg/tienda-pro.git
cd tienda-pro

# 2. Instalar dependencias
npm install

# 3. Arrancar en el navegador
npx expo start --web

# o en el teléfono con la app Expo Go
npx expo start
```

### Compilar el APK tú mismo

```bash
npx expo prebuild --platform android
cd android
./gradlew assembleRelease
# APK en android/app/build/outputs/apk/release/app-release.apk
```

O simplemente sube un cambio a `main`: el workflow `.github/workflows/build-apk.yml` compila y publica la Release `apk-latest` automáticamente.

---

## Estructura del proyecto

```
App.js                      Pestañas y cabecera
app.json                    Configuración de Expo (versión, permisos, plugins)
src/
  firebaseConfig.js         ⚠️ ÚNICO archivo con las claves de Firebase
  theme.js                  Paletas, colores de tienda y modo claro/oscuro
  components/ui.js          Card, Button, Field, Sheet, Badge, Segmented…
  lib/
    firebase.js             Auth con Google, Firestore en tiempo real
    StoreContext.js         Estado global: usuario, tienda, roles, datos
    ThemeContext.js         Distribuye el tema activo
    images.js               Cámara y galería con permisos y compresión
    pdf.js                  HTML de la tabla de deudas + imprimir/compartir
    sound.js                Sonido de caja registradora
    format.js               Moneda, fechas, claves de día
    storage.js              AsyncStorage (modo demo)
  screens/
    LoginScreen.js          Entrar con Google
    OnboardingScreen.js     Crear tienda o unirse con código
    DayScreen.js            Registros de hoy por categoría
    CalendarScreen.js       Calendario y registros por fecha
    DebtsScreen.js          Deudas + PDF
    SettingsScreen.js       Tienda, logo, color, modo, código
assets/
  icon.png
  sounds/cash.wav
```

---

## Notas

- **Modo demo**: si `src/firebaseConfig.js` está vacío, la app arranca sin Firebase. Todo funciona salvo la sincronización entre teléfonos y el login real.
- **Moneda**: se configura en Ajustes (por defecto `Bs`).
- **Datos por día**: la fecha se guarda como `YYYY-MM-DD` en hora local del teléfono que anota.
