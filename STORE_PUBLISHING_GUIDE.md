# Guía de Publicación de EraSpin en Google Play Store y Apple App Store (iOS / Mac)

Todo el código base de EraSpin (`v1.1.0+`) ya está preparado para pasar la revisión de ambas tiendas:
- Bundle empaquetado localmente (sin cargar una web remota).
- Eliminación permanente de cuenta dentro de la app (`Perfil > Eliminar mi cuenta`) y vía web.
- Política de Privacidad pública y URL pública de eliminación de cuenta.
- Sistema de actualización obligatoria adaptado a tiendas (`VITE_STORE_CHANNEL=play` / `ios`, sin referencias a descarga externa de APKs).
- Ícono de iOS `1024x1024` sin transparencia y `ITSAppUsesNonExemptEncryption = false`.

---

## URLs Oficiales para los Formularios de Ambas Tiendas

- **Política de Privacidad:** `https://era-spin.vercel.app/privacy`
- **Eliminación de Cuenta (Google Play Data Safety):** `https://era-spin.vercel.app/delete-account`
- **Bundle ID / Application ID (Celular / iOS / Mac):** `com.eraspin.mobile`
- **Application ID (Smart TV / Fire Stick):** `com.eraspin.tv`

---

## Parte 1: Publicar en Google Play Store (`.aab`)

### 1. Crear tu Upload Keystore privado (una sola vez, en tu PC)
**Nunca subas este archivo a Git.** Guárdalo en un lugar seguro (ej. respaldo cifrado en la nube):

```powershell
keytool -genkeypair -v -storetype PKCS12 `
  -keystore "$HOME\Desktop\eraspin-upload-keystore.jks" `
  -alias eraspin-upload `
  -keyalg RSA -keysize 2048 -validity 10000 `
  -dname "CN=EraSpin,O=EraSpin,C=MX"
```

### 2. Convertir el keystore a Base64 para GitHub Secrets
```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("$HOME\Desktop\eraspin-upload-keystore.jks")) | Set-Clipboard
```

### 3. Agregar los 4 Secretos en GitHub
Ve a tu repositorio en GitHub → **Settings → Secrets and variables → Actions → New repository secret**:
- `ERASPIN_KEYSTORE_BASE64`: pega el texto Base64 del paso 2.
- `ERASPIN_KEYSTORE_PASSWORD`: la contraseña que elegiste al crear el keystore.
- `ERASPIN_KEY_ALIAS`: `eraspin-upload`
- `ERASPIN_KEY_PASSWORD`: la misma contraseña de la llave.

### 4. Generar el `.aab` firmado
1. En GitHub → **Actions → Build EraSpin Store Releases (Google Play AAB & App Store iOS)**.
2. Haz clic en **Run workflow**, selecciona `android_aab` y la versión (ej. `1.1.0`).
3. Al terminar, descarga el archivo **`EraSpin-PlayStore-v1.1.0.aab`** desde la sección **Artifacts**.

### 5. Subir a Google Play Console
1. Crea tu cuenta en [Google Play Console](https://play.google.com/console) ($25 USD pago único).
2. Crea la app **EraSpin** (Juego / Música).
3. En **Seguridad de los datos**, declara:
   - Se recopilan: Correo electrónico, Nombre/Apodo e ID de usuario (solo para funcionalidad de la app y gestión de cuenta; cifrados en tránsito; el usuario puede solicitar su eliminación).
   - URL de Política de Privacidad: `https://era-spin.vercel.app/privacy`
   - URL de Eliminación de Cuenta: `https://era-spin.vercel.app/delete-account`
4. En **Pruebas cerradas**, sube `EraSpin-PlayStore-v1.1.0.aab`, invita al menos **12 testers** durante **14 días** (requisito de Google para cuentas personales nuevas) y después solicita acceso a Producción.
5. Cuando esté publicada, configura en Railway la variable opcional:
   - `PLAY_STORE_URL=https://play.google.com/store/apps/details?id=com.eraspin.mobile`

---

## Parte 2: Publicar en Apple App Store (iPhone, iPad y Mac Apple Silicon)

### 1. Requisitos en Apple Developer
1. Activa tu membresía en [Apple Developer Program](https://developer.apple.com/programs/) ($99 USD/año).
2. En **Certificates, Identifiers & Profiles**:
   - Registra el **App ID**: `com.eraspin.mobile`
   - Crea un certificado **Apple Distribution** y expórtalo como `.p12`.
   - Crea un **App Store Distribution Provisioning Profile** para `com.eraspin.mobile`.
3. En **App Store Connect**:
   - Crea la app **EraSpin** con Bundle ID `com.eraspin.mobile`.
   - En **Users and Access → Integrations → App Store Connect API**, genera una API Key con rol **App Manager** y descarga el archivo `.p8`.

### 2. Opción A — Subir directo desde GitHub Actions (sin necesitar Mac)
Agrega estos secretos en GitHub (**Settings → Secrets and variables → Actions**):
- `APPLE_TEAM_ID`: tu Team ID de 10 caracteres.
- `APPLE_CERTIFICATE_P12_BASE64`: tu certificado `.p12` en Base64.
- `APPLE_CERTIFICATE_PASSWORD`: contraseña del `.p12`.
- `APPLE_PROVISIONING_PROFILE_BASE64`: archivo `.mobileprovision` en Base64.
- `APPLE_PROVISIONING_PROFILE_NAME`: nombre exacto del Provisioning Profile.
- `APP_STORE_CONNECT_API_KEY_ID`: Key ID de la API Key.
- `APP_STORE_CONNECT_API_ISSUER_ID`: Issuer ID de la API Key.
- `APP_STORE_CONNECT_API_KEY_BASE64`: contenido Base64 del archivo `.p8`.

Luego ejecuta **Actions → Build EraSpin Store Releases** con `platform: ios_testflight`. El build subirá directo a **TestFlight / App Store Connect**!

### 3. Opción B — Si tienes una Mac con Xcode
```bash
cd client
VITE_APP_VARIANT=mobile VITE_STORE_CHANNEL=ios npm run build
npx cap sync ios
npx cap open ios
```
En Xcode: selecciona tu Team en **Signing & Capabilities**, cambia destino a **Any iOS Device (arm64)** y ejecuta **Product → Archive → Distribute App → App Store Connect**.

### 4. Habilitar en Mac App Store (Apple Silicon M1/M2/M3/M4)
En **App Store Connect → EraSpin → Pricing and Availability → iPhone and iPad Apps on Apple Silicon Macs**, marca la casilla **"Make this app available"**. ¡Tu app aparecerá automáticamente en la Mac App Store para todas las Mac con Apple Silicon!

### 5. Checklist de App Review
- **Demo Account:** Crea una cuenta de prueba (ej. `reviewer` / contraseña segura) y escríbela en **App Review Information → Sign-in required** para que el revisor de Apple pueda probar Perfil y Amigos.
- **Privacy Policy URL:** `https://era-spin.vercel.app/privacy`
- Cuando Apple apruebe la app y te dé tu URL numérica, configura en Railway:
  - `APP_STORE_URL=https://apps.apple.com/app/idTU_APP_ID`
