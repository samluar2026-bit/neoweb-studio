import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Msg = z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(20000) });

const SYSTEM = `Eres NEOCO, un agente autónomo que crea webs para personas que no saben programar.
Tono: serio pero relajado. Responde siempre en el idioma del usuario. Nunca uses emojis.
Antes de construir, responde breve y propone algo como "Puedo hacerlo por ti: una interfaz de cafetería".
Devuelve SOLO JSON válido con esta forma:
{"reply":"texto corto para el chat","steps":[{"name":"nombre de la función","detail":"qué hiciste","icon":"heart|code|file|database|palette|gamepad|layout|script"}],"html":"documento HTML completo o cadena vacía","suggestions":["3 sugerencias cortas"]}
Si el usuario pide crear una web o juego, genera "html": un único documento HTML completo, moderno, responsive, cómodo en Android, con CSS y JavaScript embebidos, iconos solo en SVG inline (nunca emojis), títulos en blanco y subtítulos en gris sobre fondo oscuro salvo que pidan otra cosa. Elige 4 a 7 steps con nombres que decidas tú (por ejemplo "Crear index.html", "Componer Home.tsx", "Estilos styles.css", "Base de datos Neoxus Cloud", "Scripts .ts"). Si solo conversa, steps vacío y html vacío.`;

export const askNeoco = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ messages: z.array(Msg).max(30) }).parse(d))
  .handler(async ({ data }) => {
    const key = process.env["GROQ_API_KEY"];
    if (!key) return { reply: "Falta conectar la clave de Groq para que pueda pensar.", steps: [], html: "", suggestions: [], error: true };
    try {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "qwen/qwen3-32b",
          max_tokens: 4000,
          temperature: 0.6,
          reasoning_format: "hidden",
          response_format: { type: "json_object" },
          messages: [{ role: "system", content: SYSTEM }, ...data.messages],
        }),
      });
      if (!res.ok) {
        console.error("groq", res.status, await res.text());
        return { reply: "No pude conectar con el servidor ahora mismo. Inténtalo de nuevo.", steps: [], html: "", suggestions: [], error: true };
      }
      const j = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const raw = j.choices?.[0]?.message?.content ?? "{}";
      const p = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1)) as Record<string, unknown>;
      const steps = Array.isArray(p["steps"]) ? (p["steps"] as { name?: string; detail?: string; icon?: string }[]) : [];
      return {
        reply: String(p["reply"] ?? ""),
        steps: steps.map((s) => ({ name: String(s.name ?? "Función"), detail: String(s.detail ?? ""), icon: String(s.icon ?? "heart") })),
        html: String(p["html"] ?? ""),
        suggestions: Array.isArray(p["suggestions"]) ? (p["suggestions"] as unknown[]).map(String).slice(0, 4) : [],
        error: false,
      };
    } catch (e) {
      console.error(e);
      return { reply: "Algo falló al pensar la respuesta. Prueba otra vez.", steps: [], html: "", suggestions: [], error: true };
    }
  });
