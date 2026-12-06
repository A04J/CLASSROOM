# Pizarra Matemática

Pizarra digital para escribir y dibujar matemáticas: lápiz, resaltador, formas, plano cartesiano, fórmulas (editor MathQuill + render KaTeX), imágenes de ecuaciones, varias hojas, historial con copias de seguridad y exportación a PNG/PDF.

Es una aplicación 100 % estática (HTML + CSS + JavaScript). No necesita compilar nada.

## Estructura

```
pizarra-matematica/
├── index.html              # Estructura de la página
├── css/
│   ├── katex.css           # Estilos de KaTeX
│   ├── base.css            # Estilos principales de la app
│   ├── mathquill.css       # Estilos de MathQuill + editor de fórmulas
│   ├── components.css      # Estilos extra (texto, zoom, historial, imágenes)
│   └── layout.css          # Distribución del espacio + tema oscuro

├── js/
│   ├── app.js              # Lógica de la pizarra
│   ├── shapes.js           # Catálogo de formas
│   ├── ui.js               # Tema, atajos, PDF por hojas, cuadros de texto
│   ├── pro.js              # Paleta, formas, resaltador, nombres, láser, temporizador
│   └── vendor/             # Librerías de terceros
│       ├── katex.min.js
│       ├── html2canvas-pro.min.js
│       ├── jspdf.umd.min.js
│       ├── jquery.min.js
│       └── mathquill.min.js
└── fonts/                  # Fuentes KaTeX y Symbola (.woff2)
```

> El orden de los `<link>` y `<script>` en `index.html` importa: no lo cambies.

## Novedades

- Hoja fija tipo A4 horizontal, siempre visible completa (se imprime bien).
- Texto en cuadros: se acomoda al ancho; arrastra el borde derecho para cambiar su forma.
- PDF: eliges qué hojas exportar.
- Historial: guarda cambios y borra solo lo que supera 48 horas.
- Siempre inicia en modo claro.

## Ejecutar en local

Abre `index.html` directamente, o mejor con un servidor local:

```bash
python3 -m http.server 8000
# luego visita http://localhost:8000
```

## Publicar en GitHub Pages

1. Sube el contenido de esta carpeta a un repositorio.
2. En **Settings → Pages**, elige la rama `main` y la carpeta `/ (root)`.
3. La pizarra quedará en `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/`.

## Nota sobre "Foto de una fórmula"

Esa función llama a un endpoint `/api/foto-latex` que necesita un servidor propio. En GitHub Pages (solo estático) o abriendo el archivo con `file://` no estará disponible y la app mostrará un aviso; todo lo demás funciona igual.

## Librerías de terceros

KaTeX (MIT), html2canvas-pro (MIT), jsPDF (MIT), jQuery (MIT), MathQuill (MPL 2.0), fuente Symbola.
