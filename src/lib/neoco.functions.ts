import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Msg = z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(20000) });

const SYSTEM = `Eres NEOCO, un agente autónomo que crea webs para personas que no saben programar.
Tono: serio pero relajado. Responde siempre en el idioma del usuario. Nunca uses emojis.
Antes de construir, responde breve y propone algo como "Puedo hacerlo por ti: una interfaz de cafetería".
Empieza tu respuesta con un objeto JSON válido con esta forma:
{"reply":"texto corto para el chat","steps":[{"name":"nombre de la función","detail":"qué hiciste","icon":"heart|code|file|database|palette|gamepad|layout|script"}],"suggestions":["3 sugerencias cortas"]}
Si creas una web, después del JSON escribe una línea exacta <<<HTML>>> y debajo el documento HTML completo (fuera del JSON, sin comillas escapadas).
Si el usuario pide crear una web o juego, genera el HTML: un único documento HTML completo, moderno, responsive, cómodo en Android, con CSS y JavaScript embebidos, iconos solo en SVG inline (nunca emojis), títulos en blanco y subtítulos en gris sobre fondo oscuro salvo que pidan otra cosa. Elige 4 a 7 steps con nombres que decidas tú (por ejemplo "Crear index.html", "Componer Home.tsx", "Estilos styles.css", "Base de datos Neoxus Cloud", "Scripts .ts"). Si solo conversa, steps vacío y sin HTML.`;

export const askNeoco = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ messages: z.array(Msg).max(30) }).parse(d))
  .handler(async ({ data }) => {
    const key = process.env["GROQ_API_KEY"];
    if (!key) return { reply: "Falta conectar la clave de Groq para que pueda pensar.", steps: [], html: "", suggestions: [], error: true };
    try {
      let res: Response | null = null;
      for (const model of ["qwen/qwen3.8-27b", "openai/gpt-oss-120b"]) {
      res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          max_tokens: 8000,
          temperature: 0.6,
          ...(model.startsWith("qwen") ? { reasoning_format: "hidden" } : { include_reasoning: false, reasoning_effort: "low" }),
          messages: [{ role: "system", content: SYSTEM }, ...data.messages],
        }),
      });
        if (res.status !== 429 && res.status !== 413) break;
      }
      if (!res) throw new Error("no response");
      if (!res.ok) {
        console.error("groq", res.status, await res.text());
        return { reply: "No pude conectar con el servidor ahora mismo. Inténtalo de nuevo.", steps: [], html: "", suggestions: [], error: true };
      }
      const j = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const raw = j.choices?.[0]?.message?.content ?? "{}";
      let [head = "", htmlPart = ""] = raw.split("<<<HTML>>>");
      if (!htmlPart) {
        const at = raw.search(/<!DOCTYPE html|<html/i);
        if (at > 0) { htmlPart = raw.slice(at).replace(/\\n/g, "\n").replace(/\\"/g, '"'); head = raw.slice(0, at); }
      }
      const html = htmlPart.replace(/^\s*```(html)?/, "").replace(/```\s*$/, "").trim();
      let p: Record<string, unknown> = { reply: head.trim() };
      try { p = JSON.parse(head.slice(head.indexOf("{"), head.lastIndexOf("}") + 1)) as Record<string, unknown>; } catch {
        const r = /"reply"\s*:\s*"([^"]*)"/.exec(head);
        if (r?.[1]) p = { reply: r[1] };
      }
      const steps = Array.isArray(p["steps"]) ? (p["steps"] as { name?: string; detail?: string; icon?: string }[]) : [];
      return {
        reply: String(p["reply"] ?? ""),
        steps: steps.map((s) => ({ name: String(s.name ?? "Función"), detail: String(s.detail ?? ""), icon: String(s.icon ?? "heart") })),
        html,
        suggestions: Array.isArray(p["suggestions"]) ? (p["suggestions"] as unknown[]).map(String).slice(0, 4) : [],
        error: false,
      };
    } catch (e) {
      console.error(e);
      return { reply: "Algo falló al pensar la respuesta. Prueba otra vez.", steps: [], html: "", suggestions: [], error: true };
    }
  });
