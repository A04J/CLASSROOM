# CLASSROOM — Pizarra matemática con IA visual

Esta edición cambia el botón Σ para reconocer los trazos seleccionados mediante Cloudflare Workers AI (modelo `@cf/meta/llama-3.2-11b-vision-instruct`). La pizarra recorta los trazos seleccionados y envía esa imagen al Worker para obtener LaTeX. Se conservan las herramientas originales, agrupación y desagrupación.

## Archivos
- `index.html`, `js/`, `css/`: aplicación GitHub Pages.
- `cloudflare-worker/worker.js`: código que debe instalarse en tu Worker de Cloudflare.
- `cloudflare-worker/LEEME-Cloudflare.txt`: pasos de configuración.
- `cloudflare-worker/wrangler.toml`: configuración de binding `AI` si despliegas con Wrangler.

## IMPORTANTE: son dos despliegues separados
1. **Cloudflare:** configura el binding Workers AI llamado exactamente `AI` en el Worker existente y reemplaza su código con `cloudflare-worker/worker.js`. Sigue `cloudflare-worker/LEEME-Cloudflare.txt`.
2. **GitHub Pages:** sube el contenido de `CLASSROOM-main` al repositorio que publica la pizarra. Conserva las carpetas.

El endpoint configurado en `js/advanced.js` es `https://pizarra-matematica-api.corre8850.workers.dev/math-ocr` y el origen permitido es `https://a04j.github.io`. Si cambias el repositorio o el dominio, ajusta `ALLOWED_ORIGINS` en `worker.js`.

## Cuota y costos
Workers AI documenta una asignación gratuita de 10.000 Neurons por día en Workers Free. Al agotarla, las solicitudes fallan hasta el reinicio diario. Para evitar cargos, mantén la cuenta en Workers Free y no habilites Workers Paid ni facturación. La cuota se comparte entre todos los usuarios del Worker.

## Privacidad y límites
Los trazos seleccionados se convierten en una imagen PNG recortada y se envían a Cloudflare para el reconocimiento. El resto de la pizarra no se envía. El resultado es una transcripción automática: revisa los signos, números y exponentes antes de usar la ecuación. La precisión no está garantizada.

## Prueba
1. Despliega el Worker y comprueba `/health`.
2. Ejecuta una vez el endpoint `/activate-model` desde la consola de la página para aceptar la licencia del modelo.
3. Despliega GitHub Pages.
4. Escribe una ecuación, selecciona sus trazos y pulsa Σ.
