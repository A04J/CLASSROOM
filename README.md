# Pizarra Matemática

Pizarra digital para escritura y dibujo matemático: lápiz, resaltador, formas, plano cartesiano, editor de fórmulas (MathQuill + KaTeX), imágenes, varias hojas, historial, exportación PNG/PDF y nuevas herramientas para agrupar elementos y reconocer escritura matemática.

La aplicación principal sigue siendo estática (HTML + CSS + JavaScript). Las funciones existentes siguen funcionando sin servidor. El reconocimiento con Mathpix necesita un backend pequeño para proteger las credenciales.

## Novedades de esta versión

- **Agrupar selección:** selecciona dos o más elementos y pulsa `G` en la barra flotante. Al seleccionar un miembro del grupo, se seleccionará y moverá el grupo completo.
- **Desagrupar:** selecciona un elemento del grupo y pulsa `U`.
- **Reconocimiento matemático:** selecciona uno o varios trazos manuscritos y pulsa `Σ`. La pizarra envía una imagen recortada de esos trazos a tu backend (Mathpix v3/text, OCR matemático) y recibe LaTeX para insertarlo como una fórmula editable.
- **Configuración de IA:** botón “IA matemática” en la cabecera para guardar la URL del backend en este navegador.
- **Conserva el manuscrito:** la fórmula reconocida se inserta junto a la escritura original para que puedas comprobarla. Puedes borrar el manuscrito manualmente después de verificar el resultado.
- La versión `pizarra-matematica-mejorada.html` también incluye las funciones nuevas.

## Ejecutar la pizarra

Abre `index.html` directamente o, preferiblemente, utiliza un servidor local:

```bash
python3 -m http.server 8000
# Visita http://localhost:8000
```

## Publicar en GitHub Pages

1. Sube el contenido de esta carpeta a un repositorio.
2. En **Settings → Pages**, elige la rama `main` y la carpeta `/ (root)`.
3. La pizarra quedará en `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/`.

No necesitas comprar un dominio. GitHub Pages seguirá alojando el frontend.

## Activar el reconocimiento de escritura matemática

La agrupación funciona localmente y no requiere IA. Para el reconocimiento automático se necesita conectar un backend. Se incluye una plantilla para Cloudflare Workers.

### 1. Crear el Worker

1. Crea una cuenta gratuita en [Cloudflare](https://dash.cloudflare.com/).
2. Entra a **Workers & Pages** y crea un Worker.
3. Copia el contenido de `backend/cloudflare-worker.js` en el editor del Worker y despliega.
4. En **Settings → Variables and Secrets**, agrega:
   - `MATHPIX_APP_ID`
   - `MATHPIX_APP_KEY`
   - Opcional: `ALLOWED_ORIGIN`, por ejemplo `https://TU-USUARIO.github.io`
5. Obtén una credencial de API en [Mathpix](https://mathpix.com/).

### 2. Configurar la pizarra

1. Abre tu pizarra publicada.
2. Pulsa **IA matemática**.
3. Pega la URL `https://...workers.dev` de tu Worker.
4. Selecciona uno o varios trazos manuscritos con la herramienta de selección.
5. Pulsa `Σ` en la barra flotante.
6. Revisa la fórmula LaTeX que se inserta en la pizarra.

La clave de Mathpix se configura únicamente como secreto del Worker. **No la escribas en `index.html`, `advanced.js`, ni en ningún archivo público del repositorio.**

## Limitaciones importantes

- El reconocimiento está preparado para imágenes de trazos seleccionados. En esta primera integración no convierte automáticamente toda la hoja ni reconoce cada trazo en tiempo real.
- Para obtener mejores resultados, selecciona una sola expresión matemática y evita mezclarla con dibujos u otras fórmulas.
- El resultado debe revisarse: los reconocedores pueden confundir símbolos manuscritos similares.
- La agrupación es una agrupación lógica de objetos. Se guarda con los datos de la pizarra y funciona con selección, movimiento, duplicación y deshacer/rehacer.
- El endpoint de Mathpix puede tener costos y límites según el plan de la cuenta. Consulta las condiciones vigentes antes de utilizarlo ampliamente.
- La plantilla del Worker permite CORS abierto por defecto para facilitar la primera prueba. Para publicar, configura `ALLOWED_ORIGIN` con el origen exacto de tu GitHub Pages.

## Estructura relevante

```text
CLASSROOM-main/
├── index.html
├── pizarra-matematica-mejorada.html
├── css/
├── js/
│   ├── app.js
│   ├── ui.js
│   ├── pro.js
│   ├── shapes.js
│   └── advanced.js
└── backend/
    └── cloudflare-worker.js
```

## Nota sobre funciones anteriores

La función preexistente “Foto de una fórmula” puede requerir su propio endpoint. Esta nueva integración utiliza el endpoint `/math-ocr` del Worker incluido y no sustituye automáticamente la función anterior.
