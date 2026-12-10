# CLASSROOM — Pizarra matemática

Aplicación estática para GitHub Pages. Cada persona que abra el enlace utiliza su propia pizarra en su propio navegador; no hay cuentas ni sincronización entre usuarios.

## Reconocimiento matemático gratuito

La acción **Σ Reconocer escritura matemática** usa `ink-on` / CoMER con ONNX Runtime Web para procesar los trazos en el navegador. No utiliza Mathpix, claves API ni un backend propio.

Los tres archivos del modelo ya están incluidos en `models/comer/`:
- `encoder_int8.onnx`
- `decoder_int8.onnx`
- `vocab.json`

La aplicación los solicita desde el mismo origen de GitHub Pages para evitar la redirección 302/CORS de GitHub Releases. El motor `ink-on` y ONNX Runtime Web se cargan desde esm.sh, por lo que cada usuario necesita conexión a Internet durante la primera carga. Los archivos del modelo pueden quedar en la caché del navegador.

- Motor: https://github.com/kimseungdae/ink-on
- Publicación del modelo: https://github.com/kimseungdae/ink-on/releases/tag/v0.1.0
- Licencia del motor: Apache-2.0. Revisa los avisos y condiciones de los autores de los pesos del modelo antes de redistribuirlos comercialmente.

## Publicar en GitHub Pages

1. Descomprime el ZIP.
2. Sube **todo el contenido** de la carpeta `CLASSROOM-main` a la raíz del repositorio. Mantén `index.html`, `css/`, `js/`, `fonts/` y `models/`.
3. Comprueba que estos archivos estén en `models/comer/`: `encoder_int8.onnx`, `decoder_int8.onnx` y `vocab.json`.
4. Espera a que GitHub Pages termine el despliegue.
5. Abre la web, dibuja una expresión matemática, activa **Seleccionar**, marca los trazos y pulsa **Σ**.

## Uso

- Herramienta Seleccionar: marca trazos; usa Shift o selección por marco para varias partes de una expresión.
- **G**: agrupa dos o más elementos.
- **U**: desagrupa los elementos seleccionados.
- **Σ**: reconoce los trazos seleccionados y añade una fórmula digital LaTeX. El manuscrito original se conserva para compararlo y corregirlo.

## Privacidad y límites

Los trazos se procesan en el dispositivo; no se envían a un servidor de OCR. Cada usuario utiliza el procesador y la memoria de su propio dispositivo. La descarga inicial del motor y sus dependencias requiere conexión a Internet. La precisión puede variar según la caligrafía, los símbolos y la longitud de la expresión. Revisa el resultado antes de utilizarlo en cálculos o trabajos académicos.
