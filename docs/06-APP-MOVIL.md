# 06 · App móvil

Una sola app, «Benehor», para los 13 perfiles en Android y iPhone. Al ingresar, cada persona ve las pestañas de su perfil. Usa la misma API y los mismos datos que la web. Qué hace cada uno: [03](03-USUARIOS-VISTAS-ACCIONES.md).

## Probarla desde Visual Studio Code

1. Con el servidor funcionando (`npm run dev`), instale: `npm run movil:instalar`.
2. Copie `movil/.env.example` como `movil/.env` y ponga la IP de su computadora: `EXPO_PUBLIC_API_URL=http://192.168.1.10:3000/api`. No use `localhost`: el teléfono no lo encuentra. Teléfono y computadora deben estar en la misma red.
3. `npm run movil`. Lea el código QR con **Expo Go**, o pulse `a` para abrirla en un emulador de Android Studio.

La app usa Expo SDK 54. Si la versión de Expo Go de la tienda ya no admite ese SDK, compile el APK (abajo) o una versión de desarrollo: `npx eas build -p android --profile development`.

En el navegador, solo para revisar pantallas: ponga `CORS_ORIGENES=http://localhost:8081` en el `.env` del servidor y ejecute `npm --prefix movil run web`.

## Generar el APK

Antes, el servidor debe estar en Railway con HTTPS: Android bloquea `http://` en una app instalada.

### Con expo.dev (recomendado)

```bash
cd movil
npm install -g eas-cli
eas login
eas init                       # crea el proyecto y muestra su identificador
```

1. En `eas.json`, reemplace `https://REEMPLACE-CON-SU-DOMINIO.up.railway.app/api` por su dirección, en los tres perfiles.
2. Registre el identificador que dio `eas init`: `eas env:create --name EAS_PROJECT_ID --value <identificador> --visibility plaintext --environment preview --environment production --environment development`.
3. `npm run build:android`. Al terminar, expo.dev da un enlace para descargar el APK.

### En su computadora

Requiere Android Studio y JDK 17.

```bash
cd movil
npx expo prebuild -p android    # crea la carpeta android/
cd android
./gradlew assembleRelease       # Windows: gradlew.bat assembleRelease
```

El APK queda en `android/app/build/outputs/apk/release/`. Toma la dirección del servidor de `movil/.env`. Queda firmado con la clave de prueba: sirve para instalarlo, no para la tienda.

**Tiendas:** `eas build --profile production` y luego `eas submit`. iPhone exige una cuenta de Apple Developer.

El identificador es `bz.benehor.app` (`app.config.ts`). Si quiere otro, cámbielo antes de la primera publicación.

## Notificaciones push

El servidor decide a quién avisar, guarda el mensaje en la bandeja y lo envía por Expo, que lo entrega con Firebase (Android) o Apple (iPhone). Sin configurar Firebase, la app funciona y la bandeja también; solo falta el aviso con la app cerrada. En Android no llegan dentro de Expo Go: pruébelas con el APK.

Configuración, una sola vez:

1. En [Firebase](https://console.firebase.google.com) cree un proyecto y agregue una app Android con el paquete `bz.benehor.app`. Descargue `google-services.json`.
2. Déjelo en `movil/google-services.json` para compilar en su computadora. Para expo.dev, cárguelo como variable:
   ```bash
   eas env:create --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json --visibility secret --environment preview --environment production --environment development
   ```
3. En Firebase, **Configuración → Cuentas de servicio → Generar nueva clave privada**.
4. `eas credentials` → Android → **Google Service Account** → suba esa clave para **FCM V1**.
5. Compile, instale, ingrese y permita las notificaciones. En la app, **Más → Notificaciones → Enviar una de prueba**.

Si no llegan, `GET /api/notificaciones/push` (super usuario) muestra el último error. `InvalidCredentials` significa que falta el paso 4.

## Cómo está hecha

| Carpeta | Contenido |
|---|---|
| `app/(auth)/ingresar.tsx` | Ingreso, con los usuarios de prueba si el servidor los ofrece |
| `app/(app)/_layout.tsx` | Pestañas según el perfil |
| `app/(app)/(grupo)/` | Una pantalla por archivo. Los paréntesis ordenan; no aparecen en la dirección |
| `src/modulos.ts` | Qué módulos existen en la app, su ícono y las pestañas de cada perfil |
| `src/api/` | Conexión, rutas y tipos |
| `src/datos/` | `useColeccion` para leer, `useGuardar` para escribir, fotos y PDF |
| `src/negocio/` | Cálculos de cada área, iguales a los de la web |
| `src/componentes/` | `Vista` (marco), `Formulario`, listas y gráficos |
| `src/notificaciones/` | Registro del teléfono, campana y apertura de avisos |
| `src/tema.ts` | Colores, tipografía y medidas |

Se trabajan solo en la web Fase 1 y crédito, Normativa, Aeródromo, Energía, Agua, Reportes y Asistente: son calculadoras e informes de escritorio. La app los abre en el navegador.
