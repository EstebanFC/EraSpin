Quiero desarrollar **EraSpin**, una aplicación web progresiva (PWA) diseñada estrictamente **Mobile-First** (optimizada para pantallas de celular en orientación vertical, de 360px a 430px de ancho, centrada si se abre en escritorio).

### Concepto del Juego

Es un juego social musical basado en la mecánica de *Hitster*: los jugadores escuchan un fragmento de 30 segundos de una canción sin ver el título ni el año, y deben colocarla cronológicamente en su propia línea del tiempo visual (antes, entre o después de las canciones que ya tienen).

### Arquitectura y Stack Tecnológico

- **Frontend:** Next.js (App Router) o React + Vite con Tailwind CSS y Framer Motion para animaciones fluidas tipo carta y drag-and-drop táctil (`@dnd-kit/core`).
- **Backend & Tiempo Real:** Node.js / Next.js API Routes + Socket.io (o WebSockets nativos) para sincronizar las salas multijugador en tiempo real.
- **Base de Datos:** MySQL local. El esquema se llama `eraspin`.
- **Audio API:** Integración con la API pública de iTunes Search (`https://itunes.apple.com/lookup?id={external_track_id}`) para obtener al vuelo la URL del preview de 30 segundos (`previewUrl`) y la carátula (`artworkUrl100`) usando el `external_track_id` guardado en nuestra BD.

### Modos de Juego a Implementar

1. **Modo "Pass & Play" (Local en 1 dispositivo, 2 a 8 jugadores):**
   - Los jugadores ingresan sus nombres en un solo celular y se lo van pasando por turnos.
   - El jugador activo escucha la canción, arrastra la carta misteriosa a la posición correcta en su línea del tiempo horizontal y confirma.
   - Si acierta, la carta se voltea mostrando carátula, título, artista y año real, y se queda en su línea del tiempo.
2. **Modo "Royal Rumble" (Multijugador en tiempo real, hasta 16 jugadores):**
   - Un dispositivo actúa como **Anfitrión (Host)** creando una sala con código de 4-6 caracteres y mostrando un código QR.
   - **Importante sobre el audio:** SOLO el dispositivo Anfitrión reproduce la música (para evitar ecos y bloqueos de autoplay en navegadores móviles). El anfitrión tiene un botón físico "Reproducir Ronda" que desbloquea el audio y dispara el inicio de ronda por WebSocket.
   - Los demás jugadores (hasta 16) entran desde sus propios celulares con el código/QR, eligen nickname/avatar y ven su propia línea del tiempo en su pantalla.
   - Todos juegan **simultáneamente** contra un temporizador de 25 segundos por canción.
   - Soportar dos variantes configurables por el Host:
     - *Supervivencia:* Todos empiezan con 3 vidas; fallar resta 1 vida; gana el último en pie.
     - *Carrera:* Gana el primero en acumular 10 cartas correctas en su línea del tiempo.

### Requisitos de UX/UI Móvil (Críticos)

- Usar `100dvh` en contenedores principales para evitar problemas con las barras de navegación de Safari/Chrome móvil.
- Aplicar `overscroll-behavior: none` durante las partidas para que arrastrar cartas horizontalmente no active el gesto de "volver atrás" del navegador.
- Implementar la `Screen Wake Lock API` para evitar que la pantalla del celular se apague durante una partida.
- Estética moderna de fiesta nocturna (modo oscuro vibrante con acentos neón, estilo tarjetas de vinilo/música).

### Tablas ya creadas

CREATE TABLE genres (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    slug VARCHAR(100) NOT NULL UNIQUE,
    icon VARCHAR(50) NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Catálogo curado de canciones
CREATE TABLE songs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    artist VARCHAR(255) NOT NULL,
    release_year SMALLINT NOT NULL, -- Año real de lanzamiento original
    api_provider ENUM('itunes', 'deezer') DEFAULT 'itunes',
    external_track_id VARCHAR(100) NOT NULL, -- ID para obtener el preview de 30s al vuelo
    preview_url TEXT NULL, -- Caché opcional de la URL del audio
    cover_url TEXT NULL,
    difficulty TINYINT DEFAULT 1, -- 1: Fácil, 2: Media, 3: Difícil
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_provider_track (api_provider, external_track_id),
    INDEX idx_release_year (release_year)
);

-- 3. Relación Muchos a Muchos: Canciones <-> Géneros
CREATE TABLE song_genres (
    song_id INT NOT NULL,
    genre_id INT NOT NULL,
    PRIMARY KEY (song_id, genre_id),
    FOREIGN KEY (song_id) REFERENCES songs(id) ON DELETE CASCADE,
    FOREIGN KEY (genre_id) REFERENCES genres(id) ON DELETE CASCADE
);

-- 4. Salas de juego (Pass & Play y Royal Rumble)
CREATE TABLE rooms (
    id INT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(6) NOT NULL UNIQUE, -- Código de sala (ej. "A4X9")
    game_mode ENUM('pass_and_play', 'royal_rumble') NOT NULL,
    rumble_variant ENUM('survival', 'race') DEFAULT 'survival',
    max_players TINYINT DEFAULT 16,
    initial_lives TINYINT DEFAULT 3, -- Para modo supervivencia
    target_cards TINYINT DEFAULT 10, -- Para modo carrera
    selected_genre_id INT NULL, -- NULL = Todos los géneros mezclados
    status ENUM('waiting', 'playing', 'finished') DEFAULT 'waiting',
    current_song_id INT NULL,
    round_number INT DEFAULT 0,
    round_started_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (selected_genre_id) REFERENCES genres(id) ON DELETE SET NULL,
    FOREIGN KEY (current_song_id) REFERENCES songs(id) ON DELETE SET NULL
);

-- 5. Jugadores dentro de cada sala
CREATE TABLE room_players (
    id INT AUTO_INCREMENT PRIMARY KEY,
    room_id INT NOT NULL,
    nickname VARCHAR(50) NOT NULL,
    avatar VARCHAR(50) DEFAULT '🎵',
    is_host BOOLEAN DEFAULT FALSE,
    lives TINYINT DEFAULT 3,
    score INT DEFAULT 0,
    is_eliminated BOOLEAN DEFAULT FALSE,
    timeline JSON NOT NULL, -- Array ordenado de objetos: [{"song_id": 1, "year": 1995, "title": "...", "artist": "..."}]
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
);

-- 6. Historial de canciones ya jugadas en una sala (para no repetirlas)
CREATE TABLE room_played_songs (
    room_id INT NOT NULL,
    song_id INT NOT NULL,
    played_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (room_id, song_id),
    FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
    FOREIGN KEY (song_id) REFERENCES songs(id) ON DELETE CASCADE
);
