export default {
  async fetch(request, env, ctx) {
    // Setup Header CORS agar proxy bisa diakses dari frontend/backend mana saja
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, HEAD, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "*",
    };

    // Handle Preflight Request dari Browser
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    const url = new URL(request.url);
    const targetUrl = url.searchParams.get("url");

    if (!targetUrl) {
      return new Response(JSON.stringify({ status: false, message: "No URL provided" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    try {
      // Salin semua header asli dari client kamu (termasuk Content-Type multipart)
      const newHeaders = new Headers(request.headers);
      newHeaders.delete("host");
      newHeaders.delete("cf-connecting-ip");
      newHeaders.delete("cf-worker");

      // Tembak langsung ke web target menggunakan stream body asli
      const response = await fetch(targetUrl, {
        method: request.method,
        headers: newHeaders,
        body: ["GET", "HEAD"].includes(request.method) ? undefined : request.body
      });

      // Ambil data respons mentah (Bisa berupa JSON, Teks, atau Gambar)
      const responseBody = await response.arrayBuffer();

      return new Response(responseBody, {
        status: response.status,
        statusText: response.statusText,
        headers: {
          ...corsHeaders,
          "Content-Type": response.headers.get("content-type") || "application/octet-stream"
        }
      });

    } catch (err) {
      return new Response(JSON.stringify({ status: false, message: err.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }
  },
};
