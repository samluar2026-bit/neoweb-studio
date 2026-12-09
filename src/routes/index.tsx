import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, Check, Heart, Monitor, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { askNeoco } from "@/lib/neoco.functions";
import { NeocoLogo, StepIcon } from "@/components/neoco/icons";
import { ProjectPreview, type NeocoProject } from "@/components/neoco/project-preview";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "NEOCO — Crea tu propia web solo escribiendo" },
      { name: "description", content: "Un agente autónomo que crea webs y juegos por ti, sin saber programar." },
      { property: "og:title", content: "NEOCO — Crea tu propia web solo escribiendo" },
      { property: "og:description", content: "Un agente autónomo que crea webs y juegos por ti, sin saber programar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Step = { name: string; detail: string; icon: string; svg?: { viewBox: string; path: string } };
type Msg = { role: "user" | "assistant"; content: string; steps?: Step[]; html?: string; project?: NeocoProject };

const START = [
  "Crear una web de una cafetería para mi empresa",
  "Hazme un juego de carreras cómodo en Android",
  "Una tienda online con base de datos",
  "Portafolio para un fotógrafo",
];

function TypingText({ text }: { text: string }) {
  const [visible, setVisible] = useState(0);

  useEffect(() => {
    setVisible(0);
    if (!text) return;
    const interval = window.setInterval(() => {
      setVisible((current) => {
        const next = Math.min(current + Math.max(1, Math.ceil(text.length / 160)), text.length);
        if (next >= text.length) window.clearInterval(interval);
        return next;
      });
    }, 18);
    return () => window.clearInterval(interval);
  }, [text]);

  return (
    <span className={visible < text.length ? "typing-caret" : ""}>
      {text.slice(0, visible)}
    </span>
  );
}

function Index() {
  const ask = useServerFn(askNeoco);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [suggestions, setSuggestions] = useState(START);
  const [shown, setShown] = useState(0);
  const [preview, setPreview] = useState<{ html?: string; project?: NeocoProject } | null>(null);
  const [feedback, setFeedback] = useState<Record<number, "like" | "dislike">>({});
  const [credits, setCredits] = useState(10);
  const [creditsReady, setCreditsReady] = useState(false);

  useEffect(() => {
    try {
      const savedValue = window.localStorage.getItem("neoco-credits");
      const initialized = window.localStorage.getItem("neoco-credits-v2");
      const saved = savedValue === null ? null : Number(savedValue);
      // The previous initialization treated a missing value as 0 and saved it.
      // Restore the initial balance once for fresh installs and affected old installs.
      if (savedValue === null || (saved === 0 && initialized !== "true")) {
        setCredits(10);
        window.localStorage.setItem("neoco-credits", "10");
      } else if (saved !== null && Number.isFinite(saved) && saved >= 0 && saved <= 10) {
        setCredits(saved);
      }
      window.localStorage.setItem("neoco-credits-v2", "true");
    } catch { /* Local storage may be unavailable. */ }
    setCreditsReady(true);
  }, []);

  useEffect(() => {
    if (!creditsReady) return;
    try { window.localStorage.setItem("neoco-credits", String(credits)); } catch { /* Ignore storage restrictions. */ }
  }, [credits, creditsReady]);
  const end = useRef<HTMLDivElement>(null);

  const m = useMutation({
    mutationFn: (history: Msg[]) => {
      const latestWebIndex = history.findLastIndex((x) => Boolean(x.html || x.project));
      return ask({ data: { messages: history.map((x, i) => ({
        role: x.role,
        content: x.content,
        ...(i === latestWebIndex && x.html ? { html: x.html } : {}),
        ...(i === latestWebIndex && x.project ? { project: x.project } : {}),
      })) } });
    },
    onSuccess: (r) => {
      setShown(0);
      setMsgs((p) => [...p, { role: "assistant", content: r.reply, steps: r.steps, html: r.html, project: r.project }]);
      if (r.suggestions.length) setSuggestions(r.suggestions);
    },
  });

  const last = msgs[msgs.length - 1];
  const total = last?.steps?.length ?? 0;
  useEffect(() => {
    if (last?.role !== "assistant" || shown >= total) return;
    const t = setTimeout(() => setShown((s) => s + 1), 900);
    return () => clearTimeout(t);
  }, [last, shown, total]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, shown, m.isPending]);

  const send = (text: string) => {
    const t = text.trim();
    if (!t || m.isPending) return;
    if (credits <= 0) {
      setMsgs((current) => [...current, { role: "assistant", content: "No tienes créditos, vuelve después." }]);
      setInput("");
      return;
    }
    setCredits((current) => Math.max(0, current - 1));
    const next = [...msgs, { role: "user" as const, content: t }];
    setMsgs(next); setInput(""); m.mutate(next);
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="flex items-center gap-3 px-5 py-4">
        <NeocoLogo className="h-9 w-9" />
        <span className="text-lg font-semibold tracking-wide">NEOCO</span>
        <div className="ml-auto flex min-w-28 flex-col gap-1.5" aria-label={`Créditos: ${credits} de 10`}>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Créditos</span><span className="tabular-nums">{credits}/10</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-primary transition-all duration-300" style={{ width: `${credits * 10}%` }} />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 pb-44">
        {msgs.length === 0 && (
          <div className="rise-in flex flex-1 flex-col items-center justify-center py-16 text-center">
            <Heart className="heart-pulse mb-6 h-14 w-14 fill-current text-muted-foreground" aria-hidden />
            <h1 className="text-3xl font-semibold sm:text-4xl">Crea tu propia web</h1>
            <p className="mt-3 max-w-md text-lg text-muted-foreground">Sin saber programar, solo escribiendo. Dime qué necesitas y lo construyo por ti.</p>
          </div>
        )}

        <div className="flex flex-col gap-6 pt-4">
          {msgs.map((x, i) => {
            const isLast = i === msgs.length - 1;
            const visible = isLast ? shown : (x.steps?.length ?? 0);
            return x.role === "user" ? (
              <div key={i} className="rise-in self-end max-w-[85%] rounded-2xl bg-secondary px-4 py-3 glow-dark">{x.content}</div>
            ) : (
              <div key={i} className="rise-in flex gap-3">
                <Heart className="assistant-heart-cycle mt-1 h-5 w-5 shrink-0 fill-current" aria-hidden />
                <div className="min-w-0 flex-1 space-y-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-sm">
                  <p className="text-lg leading-relaxed text-muted-foreground"><TypingText text={x.content} /></p>
                  {x.steps && x.steps.length > 0 && (
                    <div className="space-y-2 rounded-2xl bg-panel p-3 glow-dark">
                      {x.steps.slice(0, Math.min(visible + 1, x.steps.length)).map((s, k) => {
                        const done = k < visible;
                        return (
                          <div key={k} className="rise-in grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-3 py-2">
                            <StepIcon name={s.icon} svg={s.svg} className={done ? "h-5 w-5 text-muted-foreground" : "h-5 w-5 text-heart"} />
                            <div className="min-w-0">
                              <div className={done ? "truncate font-medium text-foreground" : "shimmer-text truncate font-medium"}>{s.name}</div>
                              {done && <div className="truncate text-sm text-muted-foreground">{s.detail}</div>}
                            </div>
                            {done ? <Check className="h-4 w-4 text-muted-foreground" aria-hidden /> : <span className="h-2 w-2 animate-ping rounded-full bg-heart" />}
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {(x.html || x.project) && visible >= (x.steps?.length ?? 0) && (
                    <button onClick={() => setPreview(x.project ? { project: x.project } : { html: x.html ?? "" })} className="rise-in flex items-center gap-2 rounded-xl bg-secondary px-4 py-2.5 font-medium glow-dark transition hover:bg-accent">
                      <Monitor className="h-4 w-4 text-heart" aria-hidden /> Ver la web creada
                    </button>
                  )}
                  <div className="mt-3 flex items-center justify-between border-t border-border pt-2">
                    <span className="text-xs text-muted-foreground">¿Te sirvió esta respuesta?</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Me gusta"
                        aria-pressed={feedback[i] === "like"}
                        onClick={() => setFeedback((current) => {
                          const next = { ...current };
                          if (next[i] === "like") delete next[i];
                          else next[i] = "like";
                          return next;
                        })}
                        className={`rounded-lg border p-2 transition-colors ${feedback[i] === "like" ? "border-white bg-white text-gray-900" : "border-border bg-transparent text-muted-foreground hover:bg-secondary"}`}
                      >
                        <ThumbsUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="No me gusta"
                        aria-pressed={feedback[i] === "dislike"}
                        onClick={() => setFeedback((current) => {
                          const next = { ...current };
                          if (next[i] === "dislike") delete next[i];
                          else next[i] = "dislike";
                          return next;
                        })}
                        className={`rounded-lg border p-2 transition-colors ${feedback[i] === "dislike" ? "border-gray-300 bg-gray-200 text-gray-700" : "border-border bg-transparent text-muted-foreground hover:bg-secondary"}`}
                      >
                        <ThumbsDown className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {m.isPending && (
            <div className="rise-in flex flex-col items-center gap-3 py-6">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-secondary glow-dark">
                <Heart className="heart-pulse h-8 w-8 fill-current" aria-hidden />
              </div>
              <span className="shimmer-text text-xl font-medium">Pensando...</span>
            </div>
          )}
          <div ref={end} />
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 bg-linear-to-t from-background via-background to-transparent px-4 pb-4 pt-8">
        <div className="mx-auto max-w-3xl">
          <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
            {suggestions.map((s) => (
              <button key={s} onClick={() => send(s)} className="shrink-0 rounded-full border border-border bg-secondary px-3.5 py-1.5 text-sm text-muted-foreground transition hover:text-foreground">{s}</button>
            ))}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex items-end gap-2 rounded-2xl bg-secondary p-2 glow-dark">
            <textarea
              aria-label="Mensaje"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
              rows={1}
              placeholder="Escribe qué web quieres crear..."
              className="max-h-40 min-h-11 flex-1 resize-none bg-transparent px-3 py-2.5 text-foreground outline-hidden placeholder:text-muted-foreground"
            />
            <button type="submit" aria-label="Enviar" disabled={m.isPending || !input.trim()} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition disabled:opacity-40">
              <ArrowUp className="h-5 w-5" />
            </button>
          </form>
        </div>
      </div>

      {preview !== null && (
        <div className="fixed inset-0 z-50 flex flex-col bg-background/95 p-3 backdrop-blur-sm">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-medium">Vista previa</span>
            <button onClick={() => setPreview(null)} aria-label="Cerrar" className="rounded-lg p-2 hover:bg-secondary"><X className="h-5 w-5" /></button>
          </div>
          {preview.project ? <ProjectPreview project={preview.project} /> : <iframe title="Web creada" srcDoc={preview.html ?? ""} sandbox="allow-scripts" className="flex-1 rounded-xl border border-border bg-card" />}
        </div>
      )}
    </div>
  );
}
