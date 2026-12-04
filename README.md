# 🏪 Tienda Pro

App de **inventario, ventas y deudas** para una tienda de barrio. Funciona en Android y en el navegador, y sincroniza en tiempo real entre varios dispositivos con Firebase.

Hecha para usarse con el dedo, en el mostrador, sin manual.

---

## ✨ Qué hace

| Módulo | Qué puedes hacer |
|---|---|
| **Productos** | Registrar nombre, precio, cantidad en stock y **foto** (galería o cámara). Buscar, editar y borrar. Avisa de stock bajo y agotado. |
| **Ventas** | Armar una venta con varios productos, ajustar cantidades, ver subtotal por línea y **total**. Al registrar la venta **descuenta el stock** automáticamente. |
| **Factura** | Genera una factura limpia con número correlativo (`2026-0001`), cliente, líneas, subtotales y total. **Imprimir** o **compartir como PDF**. |
| **Deudas** | Lista aparte de fiados: nombre de la persona, monto, nota y estado (pendiente / pagada). Muestra el total por cobrar. |
| **Ajustes** | Nombre de la tienda, código de tienda compartido, moneda y configuración de Firebase. |

### Sincronización entre dispositivos

Todos los dispositivos que usen **el mismo código de tienda** ven los mismos productos, ventas y deudas **al instante**. Si tu mamá anota una venta en su teléfono, aparece en el tuyo sin recargar.

Esto lo hace Firestore con `onSnapshot`: cada cambio se empuja a todos los clientes conectados.

### Sin Firebase también funciona

Si no configuras Firebase, la app arranca en **modo local**: todo se guarda en el propio teléfono. Sirve para probar, pero no sincroniza. El indicador arriba a la derecha dice `Modo local` o `Sincronizado`.

---

## 🚀 Configurar Firebase (10 minutos, gratis)

### 1. Crear el proyecto

1. Entra a <https://console.firebase.google.com> con tu cuenta de Google.
2. **Agregar proyecto** → ponle un nombre (ej. `tienda-familiar`) → puedes desactivar Google Analytics → **Crear proyecto**.

### 2. Activar Firestore

1. Menú izquierdo → **Compilación → Firestore Database** → **Crear base de datos**.
2. Elige **Modo de producción** (las reglas las ponemos abajo) y la ubicación más cercana.
3. Ve a la pestaña **Reglas** y pega esto:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /stores/{storeId}/{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

> Esto permite leer y escribir a cualquier usuario **autenticado** (la app entra de forma anónima). Es lo mínimo para que varios teléfonos compartan la tienda. Si más adelante quieres cerrarlo, puedes exigir un UID concreto.

### 3. Activar el inicio de sesión anónimo

1. Menú izquierdo → **Compilación → Authentication** → **Comenzar**.
2. Pestaña **Sign-in method** → habilita **Anónimo** → **Guardar**.

La app usa esto para identificarse sin pedir contraseña.

### 4. Copiar la configuración

1. Engranaje ⚙️ arriba a la izquierda → **Configuración del proyecto**.
2. Baja hasta **Tus apps** → pulsa el icono **`</>`** (Web) → ponle un apodo → **Registrar app**.
3. Copia el objeto `firebaseConfig` que aparece. Se ve así:

```js
const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "tienda-familiar.firebaseapp.com",
  projectId: "tienda-familiar",
  storageBucket: "tienda-familiar.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef123456"
};
```

### 5. Pegarla en la app

Tienes dos formas — usa la que te resulte más cómoda:

**Opción A — desde el teléfono (la más fácil):**
Abre la app → pestaña **Ajustes** → sección **Firebase** → pega los seis campos → **Guardar y conectar**. El indicador debe pasar a `Sincronizado`.

**Opción B — en el código (para que venga ya configurada):**
Edita `src/firebaseConfig.js` y rellena los valores. Así el APK que repartas ya viene listo.

> ⚠️ La `apiKey` de Firebase **no es un secreto** — está diseñada para ir en el cliente. Lo que protege tus datos son las reglas de Firestore. Aun así, no subas claves de servicio (service account) al repositorio.

### 6. Elegir el código de tienda

En **Ajustes → Datos de la tienda**, pon un código que solo conozca la familia, por ejemplo `bodega-mama-2026`. **Todos los teléfonos deben usar exactamente el mismo código.** Cámbialo y la app se reconecta sola.

---

## 💻 Abrir y editar el proyecto en la computadora

### Requisitos

- **Node.js 20 o superior** — <https://nodejs.org>
- Un editor, por ejemplo **VS Code** — <https://code.visualstudio.com>

### Pasos

```bash
# 1. Descomprime el ZIP y entra a la carpeta
cd tienda-app

# 2. Instala las dependencias (una sola vez, tarda ~1 min)
npm install

# 3. Arranca en modo desarrollo
npx expo start
```

Se abre una terminal con un código QR:

- **En el teléfono:** instala **Expo Go** desde Play Store y escanea el QR. La app corre en tu teléfono al instante, sin compilar nada.
- **En el navegador:** pulsa `w`.
- **En Android Studio / emulador:** pulsa `a`.

### Estructura del código

```
tienda-app/
├── App.js                      # Navegación por pestañas y cabecera
├── app.json                    # Configuración de Expo (nombre, versión, permisos)
├── src/
│   ├── firebaseConfig.js       # ← pega aquí tu configuración de Firebase
│   ├── theme.js                # Colores, radios y sombras
│   ├── components/
│   │   └── ui.js               # Card, Button, Field, Sheet, Badge, EmptyState
│   ├── lib/
│   │   ├── firebase.js         # Init, auth anónima, suscripciones onSnapshot
│   │   ├── StoreContext.js     # Estado global + respaldo local
│   │   ├── invoice.js          # Generador del HTML de la factura
│   │   ├── images.js           # Cámara/galería + compresión a base64
│   │   ├── format.js           # Formato de moneda y fechas
│   │   └── storage.js          # AsyncStorage
│   └── screens/
│       ├── ProductsScreen.js
│       ├── SalesScreen.js
│       ├── DebtsScreen.js
│       └── SettingsScreen.js
└── assets/icon.png
```

### Dónde tocar cada cosa

| Quiero… | Archivo |
|---|---|
| Cambiar colores | `src/theme.js` |
| Cambiar el formato del dinero | `src/lib/format.js` → `money()` |
| Cambiar el diseño de la factura | `src/lib/invoice.js` |
| Añadir un campo al producto | `src/screens/ProductsScreen.js` + `src/lib/StoreContext.js` |
| Cambiar la calidad de las fotos | `src/lib/images.js` (resize 640, calidad 0.6) |

### Compilar el APK tú mismo

```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

O en local, con Android Studio instalado:

```bash
npx expo prebuild --platform android
cd android && ./gradlew assembleRelease
# APK en android/app/build/outputs/apk/release/
```

---

## 📲 Instalar el APK

1. Descarga el APK en el teléfono.
2. Tócalo y acepta **"Permitir instalar apps de esta fuente"**.
3. **Instalar** → si Play Protect avisa, **"Instalar de todos modos"**.
4. Abre **Tienda Pro**.

**Requisitos:** Android 8.0 (API 26) o superior.

---

## 🧠 Decisiones de diseño

- **Fotos como base64 comprimido** (640 px, JPEG 0.6 ≈ 30–60 KB). Así no hace falta Firebase Storage ni un plan de pago: la foto viaja dentro del documento del producto. Firestore admite 1 MB por documento, y con esta compresión sobra.
- **Respaldo local automático.** Si Firebase falla o no hay internet, la escritura cae a AsyncStorage y la app sigue usable. Cuando vuelve la conexión, Firestore retoma.
- **Número de factura guardado, no calculado.** Se asigna `year` + `seq` al crear la venta y se guarda en el documento. Así el número no cambia si borras una venta vieja.
- **Stock se descuenta al registrar la venta**, no al armar el carrito. Si cierras la app a medias, no se descuenta nada.
- **Sin login visible.** El usuario entra directo; por debajo se hace `signInAnonymously`. Cero fricción para una persona mayor.

---

## ⚠️ Límites conocidos

- **No hay control de concurrencia en el stock.** Si dos teléfonos venden el último producto al mismo tiempo, ambos descuentan y el stock puede quedar en 0 aunque se vendieron 2. Para una tienda familiar es aceptable; si lo necesitas, hay que mover el descuento a una transacción de Firestore.
- **Las fotos van dentro del documento.** Un producto con foto pesa ~50 KB. Con miles de productos conviene pasar a Firebase Storage.
- **Modo local no sincroniza.** Si ves `Modo local` en la cabecera, revisa la configuración de Firebase.
- **La factura no es fiscal.** Es un comprobante interno de la tienda, sin validez tributaria.

---

## 📄 Licencia

Uso libre para la familia. Hecho con cariño para que la tienda funcione mejor.
