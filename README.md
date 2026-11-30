# 🎵 EraSpin - Social Music Timeline Game

Juego musical social basado en la mecánica de *Hitster*, diseñado como una **PWA Mobile-First** ultra-rápida. Los jugadores escuchan un fragmento de 30 segundos sin ver título ni año, y deben ubicar la canción cronológicamente en su línea del tiempo interactiva.

---

## ⚡ Características Principales

1. **Pass & Play (Local en 1 dispositivo, 2 a 8 jugadores):**
   - Los jugadores ingresan sus nombres y avatares en un solo teléfono.
   - Pantalla de transición de turno con handoff seguro (*"Pásale el teléfono a..."*).
   - Reproducción automática del fragmento de 30s.
   - Colocación táctil en el timeline horizontal (`Antes de`, `Entre años`, `Después de`).
   - Animación 3D Flip de carta vinilo revelando carátula oficial de iTunes, artista, título y año con explosión de confeti.
2. **Royal Rumble (Multijugador en tiempo real con WebSockets):**
   - **Audio Centralizado en el Host:** El Anfitrión crea la sala y reproduce la música en su dispositivo / bocina para evitar eco y bloqueos de autoplay en móviles.
   - Botón maestro **"Reproducir Ronda"** que desbloquea el audio y dispara la ronda sincronizada.
   - Código de sala de 4 letras y **código QR escaneable** para unirse al instante desde cualquier teléfono en la misma red WiFi.
   - Temporizador sincronizado de **25 segundos** por ronda.
   - Dos variantes configurables:
     - **Supervivencia:** 3 vidas iniciales; fallar resta 1 vida; el último en pie gana.
     - **Carrera:** Gana el primero en acumular 10 cartas correctas.
3. **UX Mobile-First de Alta Fidelidad:**
   - Contenedor móvil restringido a 360px - 430px (iPhone / Android) centrado en desktop.
   - Altura dinámica con `100dvh` para evitar saltos con las barras del navegador móvil.
   - `overscroll-behavior: none` para evitar gestos de volver atrás al deslizar el timeline.
   - **Screen Wake Lock API:** evita que la pantalla del celular se apague durante la partida.
   - Estética nocturna neón con tarjetas estilo disco de vinilo y animaciones con Framer Motion.

---

## 🛠️ Stack Tecnológico

- **Frontend:** React 19 + Vite + TypeScript + Tailwind CSS v4 + Framer Motion + `vite-plugin-pwa` + `socket.io-client` + `qrcode.react`.
- **Backend:** Node.js + Express + Socket.io + `mysql2/promise`.
- **Base de Datos:** MySQL local (`eraspin`).
- **Audio & Covers:** Integración con iTunes Search API (`https://itunes.apple.com/lookup?id={external_track_id}`).

---

## 🚀 Cómo Ejecutar el Proyecto

### 1. Iniciar el Servidor Backend (Puerto 4000)
```bash
cd server
npm run dev
```

### 2. Iniciar el Cliente Frontend (Puerto 5173)
En otra terminal:
```bash
cd client
npm run dev
```

### 3. Probar en Teléfonos Móviles (Misma Red WiFi)
Vite está configurado con `host: true`. En tu consola verás la IP local (por ejemplo `http://192.168.1.15:5173`):
- Abre esa dirección en el navegador de tu celular (o escanea el código QR que genera la pantalla de Host).
- El backend en el puerto 4000 se conecta automáticamente con la misma IP.

### 4. Sembrar o actualizar canciones en MySQL
```bash
cd server
npm run seed
```
