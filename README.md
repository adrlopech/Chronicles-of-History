<p align="center">
  <img src="docs/og-image.png" alt="The Chronicles of History" width="760">
</p>

<h1 align="center">The Chronicles of History</h1>

<p align="center">
  <b>Historia real, dibujada con vida.</b> Historias de un minuto sobre gente real, trucos reales y giros reales.<br>
  <a href="https://www.youtube.com/@chroniclesofhistorytv">YouTube</a> ·
  <a href="https://www.tiktok.com/@chroniclesofhistorytv">TikTok</a> ·
  <a href="https://adrlopech.github.io/Chronicles-of-History/">Web</a>
</p>

---

Esta es la **V2** del canal: personajes 2D de cabeza redonda que actúan dentro de escenarios 3D entintados,
con un solo vuelo de cámara continuo, narración y subtítulos grandes de 1-2 palabras. Todo se renderiza en un PC de casa.
El motor parte del [Ricks Clips Style Kit](THIRD_PARTY_NOTICES.md) de @caesarscales (MIT) y sustituye al motor de Remotion de la V1.

## Esta semana (14-18 dic 2026)

| | Historia | Sale (UTC) |
|---|---|---|
| <img src="docs/assets/week/poyais.jpg" width="70"> | El hombre que vendió un país que no existía (Poyais, 1822) | lun 14, 16:00 |
| <img src="docs/assets/week/clever_hans.jpg" width="70"> | El caballo que engañó a los expertos de Berlín (Clever Hans) | lun 14, 22:00 |
| <img src="docs/assets/week/chess_turk.jpg" width="70"> | El robot de ajedrez con un hombre dentro (El Turco) | mié 16, 16:00 |
| <img src="docs/assets/week/moon_hoax.jpg" width="70"> | El periódico que encontró hombres-murciélago en la Luna (1835) | mié 16, 22:00 |
| <img src="docs/assets/week/roulette_computer.jpg" width="70"> | Dos profesores llevaron un ordenador a Las Vegas (1961) | vie 18, 16:00 |
| <img src="docs/assets/week/cottingley_fairies.jpg" width="70"> | Dos niñas engañaron al creador de Sherlock Holmes (1917) | vie 18, 22:00 |

## Cómo se hace un vídeo

```
historia real verificada → guion → una toma de voz (ElevenLabs) → tiempos palabra a palabra (Whisper)
→ reparto y escenarios 3D → render (Edge + three.js, o Blender EEVEE) → control de movimiento
→ mezcla a −14 LUFS → portada → subida programada a YouTube y TikTok
```

| Regla | Valor |
|---|---|
| Duración | 62-80 s (nunca menos de 61 s) |
| Cortes duros | 2 como máximo; el resto, transiciones por puertas, lentes o vuelos |
| Formato | 1080×1920, 30 fps |
| Sonido | −14 LUFS, pico real ≤ −1 dBTP |
| Calendario | lunes, miércoles y viernes, 16:00 y 22:00 UTC |

Las reglas completas están en [RULEBOOK.md](RULEBOOK.md), con la lista de comprobación antes de entregar.

## Estructura

| Carpeta | Qué hay |
|---|---|
| `characters/` | El dibujante de personajes (`rick.js`) y trajes, sombreros y accesorios de época (`rick_ext.js`) |
| `engine/` | Mundo three.js, tinta, desenfoque, etalonaje; `engine/parts/` se comparte entre vídeos |
| `blender/` | Escenarios 3D reales renderizados con EEVEE en la GPU |
| `tools/` | Voz, tiempos, subtítulos, mezcla, QA, portadas (`cover.py`) y el pipeline (`make_video.py`) |
| `projects/<slug>/` | Un vídeo: `src/world.js`, `src/state.js`, `web/story.js`, `video.json`, `meta.json` |
| `config/`, `services/`, `scripts/` | Canal: ajustes, subida a YouTube y TikTok con sus guardas, analíticas |
| `docs/` | Guías de estilo y estudio, y la web pública (GitHub Pages) |

## Puesta en marcha (Windows)

1. Instala **Python 3.11+**, **Node.js LTS**, **Git**, **Blender 4.5 LTS** y ffmpeg (`winget install ffmpeg`). Edge ya viene con Windows.
2. En esta carpeta:
   ```powershell
   python -m venv .venv
   .venv\Scripts\pip install -r requirements.txt
   npm install
   ```
3. Copia tus claves en `.env` y autoriza los canales:
   ```powershell
   .venv\Scripts\python scripts\authenticate_yt.py
   .venv\Scripts\python scripts\authenticate_tt.py
   ```

## Uso

Proyecto nuevo y pipeline (desde PowerShell):
```powershell
python tools\new_project.py <slug> --from tesla_boat
python tools\make_video.py <slug> voice
python tools\make_video.py <slug> look
python tools\make_video.py <slug> finish
```

Portada (1080×1920, junto al mp4 final):
```powershell
node tools\cover_chars.mjs <slug>
python tools\cover.py <slug>
```

Subida programada a YouTube (pone la portada como miniatura):
```powershell
.venv\Scripts\python scripts\upload.py projects\<slug>\Rendered\<nombre>.mp4 projects\<slug>\meta.json --publish-at 2026-12-14T16:00:00Z
```
Se niega a subir un vídeo de menos de 61 s o con el token de otro canal. Para poner portadas a vídeos ya subidos: `scripts\set_thumbnails.py`.
TikTok se programa desde TikTok Studio (pasos en [guide/publishing.md](guide/publishing.md)); `scripts\upload_tiktok.py` usa la API oficial.

## Secretos

`.env`, `client_secrets.json`, `token.json`, `data/token.json` y `data/tiktok_token.json` están en `.gitignore` y no se suben nunca.
La carpeta `reference/` (fotogramas de otros canales, solo para estudio) tampoco se publica.

## Licencia

MIT. Ver [LICENSE](LICENSE) y [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
