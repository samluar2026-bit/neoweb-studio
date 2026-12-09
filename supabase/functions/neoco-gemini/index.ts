import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } });

  try {
    const { messages, system } = await req.json();
    if (!Array.isArray(messages) || messages.length === 0 || messages.length > 31) {
      return new Response(JSON.stringify({ error: "Invalid messages" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const apiKey = Deno.env.get("GEMINI_API_KEY");
    if (!apiKey) {
      return new Response(JSON.stringify({ error: "Provider unavailable" }), { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    for (const model of ["gemini-3.8-flash", "gemini-3.5-flash-lite"]) {
      try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: "POST",
          headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: system ? { parts: [{ text: String(system).slice(0, 30000) }] } : undefined,
            contents: messages.map((message: { role: string; content: string }) => ({
              role: message.role === "assistant" ? "model" : "user",
              parts: [{ text: String(message.content ?? "").slice(0, 170000) }],
            })),
            generationConfig: { maxOutputTokens: 2500, temperature: 0.6 },
          }),
        });
        if (!response.ok) {
          console.warn(`Gemini returned HTTP ${response.status} for ${model}; trying the next model.`);
          continue;
        }
        const data = await response.json();
        const output = data.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text ?? "").join("") ?? "";
        if (output.trim()) {
          return new Response(JSON.stringify({ content: output, model }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }
      } catch (error) {
        console.warn(`Gemini request failed for ${model}; trying next model.`, error);
      }
    }
    return new Response(JSON.stringify({ error: "Provider unavailable" }), { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch {
    return new Response(JSON.stringify({ error: "Invalid request" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
