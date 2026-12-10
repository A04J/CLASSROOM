# CLASSROOM — Pizarra matemática

Aplicación estática para GitHub Pages. Cada persona que abra el enlace utiliza su propia pizarra en su propio navegador; no hay cuentas ni sincronización entre usuarios.

## Reconocimiento matemático gratuito

La acción **Σ Reconocer escritura matemática** usa `ink-on` / CoMER con ONNX Runtime Web para procesar los trazos en el navegador. No utiliza Mathpix, claves API ni un backend propio. La primera vez cada dispositivo descarga el motor y los modelos (aprox. 7,2 MB) desde la publicación pública de `ink-on`; después el navegador puede conservar recursos en caché. Se necesita conexión para la primera descarga.

- Motor: https://github.com/kimseungdae/ink-on
- Publicación del modelo: https://github.com/kimseungdae/ink-on/releases/tag/v0.1.0
- Licencia del motor: Apache-2.0. Los pesos CoMER se distribuyen en la publicación indicada; revisa el aviso y las condiciones de sus autores antes de redistribuirlos comercialmente.

**Importante:** GitHub Pages solo aloja la aplicación. El reconocimiento se ejecuta localmente en cada dispositivo, así que las seis personas pueden usar el mismo enlace sin compartir recursos de cálculo. El rendimiento depende del navegador y del equipo. Se recomienda Chrome o Edge actualizado.

## Publicar en GitHub Pages

1. Descomprime el ZIP.
2. Sube el contenido de `CLASSROOM-main` a la raíz del repositorio (mantén `index.html`, `css/`, `js/` y `fonts/`).
3. Espera a que GitHub Pages termine el despliegue.
4. Abre la web, dibuja una expresión matemática, activa **Seleccionar**, marca los trazos y pulsa **Σ**.
5. La primera carga del motor puede tardar más por la descarga de modelos.

## Uso

- Herramienta Seleccionar: marca trazos; usa Shift o selección por marco para varias partes de una expresión.
- **G**: agrupa dos o más elementos.
- **U**: desagrupa los elementos seleccionados.
- **Σ**: reconoce los trazos seleccionados y añade una fórmula digital LaTeX. El manuscrito original se conserva para que puedas compararlo y corregirlo.

## Privacidad y límites

Los trazos se procesan en el dispositivo; no se envían a un servidor de OCR. La descarga inicial del modelo se realiza desde GitHub/esm.sh. La precisión puede variar con la caligrafía, símbolos y expresiones extensas. El resultado debe revisarse antes de usarlo en cálculos o trabajos académicos.
