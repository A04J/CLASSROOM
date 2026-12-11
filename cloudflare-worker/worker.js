/**
 * CLASSROOM - Cloudflare Worker + Workers AI
 * Binding required in Cloudflare dashboard: AI (Workers AI)
 * Model: @cf/meta/llama-3.2-11b-vision-instruct
 */
const MODEL = '@cf/meta/llama-3.2-11b-vision-instruct';
const ALLOWED_ORIGINS = new Set([
  'https://a04j.github.io',
  'http://localhost:5500',
  'http://127.0.0.1:5500'
]);

function corsHeaders(origin) {
  const allowed = ALLOWED_ORIGINS.has(origin) ? origin : 'null';
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}
function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders(origin) }
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      if (!ALLOWED_ORIGINS.has(origin)) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (request.method === 'GET' && (url.pathname === '/' || url.pathname === '/health') && !origin) {
      return Response.json({ ok: true, service: 'CLASSROOM Math OCR', model: MODEL });
    }
    if (!ALLOWED_ORIGINS.has(origin)) return json({ error: 'Origen no autorizado.' }, 403, origin);

    if (request.method === 'GET' && (url.pathname === '/' || url.pathname === '/health')) {
      return json({ ok: true, service: 'CLASSROOM Math OCR', model: MODEL }, 200, origin);
    }

    if (request.method !== 'POST') return json({ error: 'Método no permitido.' }, 405, origin);
    if (!env.AI || typeof env.AI.run !== 'function') {
      return json({ error: 'Falta configurar el binding Workers AI con el nombre AI en Cloudflare.' }, 503, origin);
    }

    if (url.pathname === '/activate-model') {
      try {
        // Primera llamada requerida para aceptar la licencia de Meta del modelo.
        const result = await env.AI.run(MODEL, { prompt: 'agree', max_tokens: 8 });
        return json({ ok: true, message: 'Solicitud inicial de aceptación enviada.', result }, 200, origin);
      } catch (error) {
        const message = String(error?.message || error || 'error desconocido');
        // Cloudflare puede responder con este mensaje después de registrar la aceptación.
        // En ese caso, la licencia ya quedó aceptada y se puede probar /math-ocr.
        if (/thank you for accepting this model.?s terms|you may now use the model/i.test(message)) {
          return json({ ok: true, accepted: true, message: 'Cloudflare confirmó la aceptación de los términos. Ya puedes probar el reconocimiento.' }, 200, origin);
        }
        return json({ error: 'No se pudo activar el modelo: ' + message }, 502, origin);
      }
    }

    if (url.pathname !== '/math-ocr') return json({ error: 'Ruta no encontrada.' }, 404, origin);
    const declaredLength = Number(request.headers.get('Content-Length') || 0);
    if (declaredLength > 1800000) return json({ error: 'La imagen es demasiado grande. Selecciona una expresión más pequeña.' }, 413, origin);

    try {
      const body = await request.json();
      const image = body?.image;
      if (typeof image !== 'string' || !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(image)) {
        return json({ error: 'La imagen enviada no tiene un formato PNG válido.' }, 400, origin);
      }
      if (image.length > 1700000) return json({ error: 'La imagen supera el tamaño permitido.' }, 413, origin);

      const prompt = [
        'Eres un transcriptor experto de escritura matemática manuscrita. Tu tarea es COPIAR lo que aparece en la imagen, no resolverlo.',
        'Lee toda la expresión de izquierda a derecha y respeta exactamente la posición espacial de cada símbolo.',
        'Devuelve una sola expresión en LaTeX válido. No incluyas explicaciones, razonamiento, Markdown, etiquetas ni delimitadores de ecuación.',
        'No cambies, completes, simplifiques, factorices ni corrijas matemáticamente lo escrito.',
        'No conviertas una expresión en fracción si no existe una barra horizontal de fracción visible.',
        'No conviertas un signo menos en una barra de fracción. No confundas una x manuscrita con el signo de multiplicación si el contexto gráfico indica una variable.',
        'Distingue con especial cuidado 4, 5, 6, 9, x, +, -, =, paréntesis y barras horizontales.',
        'Para fracciones, usa \\frac{numerador}{denominador} solo cuando se vea claramente numerador encima y denominador debajo de una barra.',
        'Para raíces, usa \\sqrt{} solo si se ve el símbolo radical. Para integrales, conserva el integrando, los límites superior e inferior y su posición.',
        'Conserva exponentes y subíndices únicamente cuando estén escritos en posición elevada o baja.',
        'Si un símbolo no se puede distinguir con seguridad, escribe \\text{?} en esa posición; no adivines.',
        'Antes de responder, comprueba visualmente que cada símbolo y su orden coincidan con la imagen.',
        'La salida final debe contener únicamente LaTeX.'
      ].join(' ');

      const result = await env.AI.run(MODEL, {
        prompt,
        image,
        max_tokens: 512,
        temperature: 0
      });
      const responseText = typeof result === 'string'
        ? result
        : (result?.response || result?.result || result?.output_text || '');
      if (!responseText) return json({ error: 'El modelo no devolvió texto. Inténtalo con trazos más claros.' }, 502, origin);
      return json({ latex: String(responseText).trim() }, 200, origin);
    } catch (error) {
      const message = String(error?.message || error || 'Error desconocido');
      const status = /limit|quota|neurons|rate/i.test(message) ? 429 : 502;
      return json({ error: status === 429
        ? 'Se alcanzó el límite gratuito diario de Workers AI. La pizarra sigue disponible; vuelve a intentar después del reinicio de la cuota.'
        : 'Error al reconocer la ecuación: ' + message }, status, origin);
    }
  }
};
