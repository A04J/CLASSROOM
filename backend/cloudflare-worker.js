/**
 * Backend seguro para GitHub Pages + Mathpix.
 *
 * Configura en Cloudflare Workers > Settings > Variables and Secrets:
 *   MATHPIX_APP_ID  (Secret o variable protegida)
 *   MATHPIX_APP_KEY (Secret)
 *   ALLOWED_ORIGIN  (opcional; por ejemplo https://TU-USUARIO.github.io)
 *
 * Despliega este archivo como Worker. La URL pública tendrá la forma:
 *   https://NOMBRE-WORKER.SUBDOMINIO.workers.dev
 *
 * Endpoint consumido por la pizarra: POST /math-ocr
 */
const corsHeaders = (origin, allowed) => ({
  "Access-Control-Allow-Origin": allowed === "*" ? "*" : (origin === allowed ? origin : allowed),
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Vary": "Origin"
});

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = env.ALLOWED_ORIGIN || "*";
    const headers = corsHeaders(origin, allowed);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }
    const url = new URL(request.url);
    if (url.pathname !== "/math-ocr" || request.method !== "POST") {
      return Response.json({ error: "Ruta no encontrada." }, { status: 404, headers });
    }
    if (allowed !== "*" && origin !== allowed) {
      return Response.json({ error: "Origen no autorizado." }, { status: 403, headers });
    }
    if (!env.MATHPIX_APP_ID || !env.MATHPIX_APP_KEY) {
      return Response.json({ error: "Faltan las credenciales de Mathpix en el backend." }, { status: 503, headers });
    }

    try {
      const body = await request.json();
      const image = body && body.image;
      if (typeof image !== "string" || !/^data:image\/(png|jpeg|jpg|webp);base64,/i.test(image)) {
        return Response.json({ error: "La imagen enviada no es válida." }, { status: 400, headers });
      }
      if (image.length > 2_000_000) {
        return Response.json({ error: "La imagen es demasiado grande." }, { status: 413, headers });
      }

      const upstream = await fetch("https://api.mathpix.com/v3/text", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "app_id": env.MATHPIX_APP_ID,
          "app_key": env.MATHPIX_APP_KEY
        },
        body: JSON.stringify({
          src: image,
          formats: ["latex_styled"],
          ocr: ["math"]
        })
      });
      const result = await upstream.json().catch(() => ({}));
      if (!upstream.ok) {
        return Response.json({
          error: result.error || result.message || "El proveedor de reconocimiento rechazó la solicitud."
        }, { status: upstream.status, headers });
      }
      return Response.json({
        latex_styled: result.latex_styled || result.text || "",
        confidence: result.confidence ?? null
      }, { headers });
    } catch (error) {
      return Response.json({ error: "No se pudo procesar la solicitud." }, { status: 500, headers });
    }
  }
};
