import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowUp, Check, Heart, Monitor, ThumbsDown, ThumbsUp, Triangle, X } from "lucide-react";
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

type Step = { name: string; detail: string; icon: string; svg?: { viewBox: string; path: string } | undefined };
type Msg = { role: "user" | "assistant"; content: string; steps?: Step[]; html?: string; project?: NeocoProject | undefined; publishedUrl?: string | undefined; publishStatus?: string | undefined; publishError?: string | undefined };

const START = [
  "Crear una web de una cafetería para mi empresa",
  "Hazme un juego de carreras cómodo en Android",
  "Una tienda online con base de datos",
  "Portafolio para un fotógrafo",
];

const WORKSPACE_TIPS = [
  "Dile a NEOCO que cree una web para tu empresa.",
  "Describe los colores y el estilo que quieres para tu página.",
  "Puedes pedir una tienda online y explicar qué productos tendrá.",
  "Cuéntale para quién es tu web y qué objetivo debe cumplir.",
  "Pide que tu página se vea bien en móviles y tablets.",
  "Puedes solicitar cambios después de ver la primera versión.",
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
  const [workspaceTip, setWorkspaceTip] = useState(WORKSPACE_TIPS[0]);
  const [feedback, setFeedback] = useState<Record<number, "like" | "dislike">>({});
  const [credits, setCredits] = useState(10);
  const [creditsReady, setCreditsReady] = useState(false);
  const [vercelDancing, setVercelDancing] = useState(false);
  const [vercelPanelOpen, setVercelPanelOpen] = useState(false);
  const [vercelToken, setVercelToken] = useState("");
  const [vercelConnected, setVercelConnected] = useState(false);
  const [vercelCanPublish, setVercelCanPublish] = useState(false);
  const [vercelUsername, setVercelUsername] = useState("");
  const [vercelBusy, setVercelBusy] = useState(false);
  const [vercelError, setVercelError] = useState("");

  const getVercelDeviceId = () => {
    let id = window.localStorage.getItem("neoco-vercel-device-id");
    if (!id) {
      id = window.crypto.randomUUID();
      window.localStorage.setItem("neoco-vercel-device-id", id);
    }
    return id;
  };

  const getVercelAccessKey = () => window.localStorage.getItem("neoco-vercel-access-key") ?? "";
  
  const callVercelConnect = async (payload: { action: "connect" | "status" | "disconnect"; deviceId: string; token?: string; accessKey?: string }) => {
    const response = await fetch("https://dccnzocxqlsaspceprjo.supabase.co/functions/v1/vercel-connect", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRjY256b2N4cWxzYXNwY2VwcmpvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3ODQ0MDAsImV4cCI6MjExMjM2MDQwMH0.2kTFpzmPa24sB30T8RDWRxzBgrdqtrEvs_CfIIIdMU",
      },
      body: JSON.stringify(payload),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "No se pudo conectar con Vercel.");
    return result as { connected: boolean; username?: string | null; accessKey?: string; canPublish?: boolean };
  };

  useEffect(() => {
    try {
      const deviceId = getVercelDeviceId();
      void callVercelConnect({ action: "status", deviceId, accessKey: getVercelAccessKey() }).then((result) => {
        setVercelConnected(result.connected);
        setVercelCanPublish(result.canPublish === true);
        setVercelUsername(result.username ?? "");
      }).catch(() => {});
    } catch { /* Device storage may be unavailable. */ }
  }, []);

  const saveVercelToken = async () => {
    if (!vercelToken.trim()) {
      setVercelError("Pega tu token de Vercel.");
      return;
    }
    setVercelBusy(true);
    setVercelError("");
    try {
      const result = await callVercelConnect({
        action: "connect",
        deviceId: getVercelDeviceId(),
        token: vercelToken.trim(),
        accessKey: getVercelAccessKey(),
      });
      setVercelConnected(true);
      setVercelCanPublish(result.canPublish === true);
      if (result.accessKey) window.localStorage.setItem("neoco-vercel-access-key", result.accessKey);
      setVercelUsername(result.username ?? "");
      setVercelToken("");
      setVercelPanelOpen(false);
    } catch (error) {
      setVercelError(error instanceof Error ? error.message : "No se pudo conectar.");
    } finally {
      setVercelBusy(false);
    }
  };

  const disconnectVercel = async () => {
    setVercelBusy(true);
    setVercelError("");
    try {
      await callVercelConnect({ action: "disconnect", deviceId: getVercelDeviceId(), accessKey: getVercelAccessKey() });
      window.localStorage.removeItem("neoco-vercel-access-key");
      setVercelConnected(false);
      setVercelCanPublish(false);
      setVercelUsername("");
      setVercelToken("");
    } catch (error) {
      setVercelError(error instanceof Error ? error.message : "No se pudo desconectar.");
    } finally {
      setVercelBusy(false);
    }
  };

  useEffect(() => {
    try {
      const savedValue = window.localStorage.getItem("neoco-credits");
      const initialized = window.localStorage.getItem("neoco-credits-v4");
      const saved = savedValue === null ? null : Number(savedValue);
      let balance = initialized === "true" && saved !== null && Number.isFinite(saved) && saved >= 0
        ? saved
        : 10;

      const now = new Date();
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
      const refillDate = window.localStorage.getItem("neoco-credits-last-refill-date");
      const refillTimeReached = now.getHours() > 8 || (now.getHours() === 8 && now.getMinutes() >= 15);
      if (initialized !== "true" && refillTimeReached && refillDate !== today) {
        // On upgrade day, preserve the user's existing balance and start daily refills tomorrow.
        window.localStorage.setItem("neoco-credits-last-refill-date", today);
      } else if (refillTimeReached && refillDate !== today) {
        balance = 10;
        window.localStorage.setItem("neoco-credits-last-refill-date", today);
      }

      // One-time global credit adjustment: set every browser profile to 2 credits.
      if (window.localStorage.getItem("neoco-global-2-credits-2026-12-10") !== "true") {
        balance = 2;
        window.localStorage.setItem("neoco-global-2-credits-2026-12-10", "true");
      }

      // One-time extra 5 credits for each browser profile.
      if (window.localStorage.getItem("neoco-extra-5-credits-2026-12-10") !== "true") {
        balance += 5;
        window.localStorage.setItem("neoco-extra-5-credits-2026-12-10", "true");
      }

      setCredits(balance);
      window.localStorage.setItem("neoco-credits", String(balance));
      window.localStorage.setItem("neoco-credits-v4", "true");
    } catch { /* Local storage may be unavailable. */ }
    setCreditsReady(true);
  }, []);

  useEffect(() => {
    if (!creditsReady) return;
    try { window.localStorage.setItem("neoco-credits", String(credits)); } catch { /* Ignore storage restrictions. */ }
  }, [credits, creditsReady]);

  useEffect(() => {
    if (!creditsReady) return;
    const checkDailyRefill = () => {
      const now = new Date();
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
      const alreadyRefilled = window.localStorage.getItem("neoco-credits-last-refill-date") === today;
      if ((now.getHours() > 8 || (now.getHours() === 8 && now.getMinutes() >= 15)) && !alreadyRefilled) {
        setCredits(10);
        window.localStorage.setItem("neoco-credits-last-refill-date", today);
      }
    };
    const now = new Date();
    const next = new Date(now);
    next.setHours(8, 15, 0, 0);
    if (next <= now) next.setDate(next.getDate() + 1);
    const timer = window.setTimeout(checkDailyRefill, next.getTime() - now.getTime());
    const onFocus = () => checkDailyRefill();
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [creditsReady]);

  const callVercelPublish = async (payload: { deviceId: string; accessKey: string; name: string; framework: "html" | "react-ts" | "vue" | "svelte" | "python"; files: Record<string, string> }) => {
    const response = await fetch("https://dccnzocxqlsaspceprjo.supabase.co/functions/v1/vercel-publish", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRjY256b2N4cWxzYXNwY2VwcmpvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3ODQ0MDAsImV4cCI6MjExMjM2MDQwMH0.2kTFpzmPa24sB30T8RDWRxzBgrdqtrEvs_CfIIIdMU",
      },
      body: JSON.stringify({ action: "publish", ...payload }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "No se pudo publicar en Vercel.");
    return result as { url: string | null; readyState: string; deploymentId: string; errorMessage?: string | null };
  };

  const m = useMutation({
    mutationFn: (history: Msg[]) => {
      const latestWebIndex = history.map((x) => Boolean(x.html || x.project)).lastIndexOf(true);
      return ask({ data: { messages: history.map((x, i) => ({
        role: x.role,
        content: x.content,
        ...(i === latestWebIndex && x.html ? { html: x.html } : {}),
        ...(i === latestWebIndex && x.project ? { project: x.project } : {}),
      })) } });
    },
    onSuccess: (r, history) => {
      setShown(0);
      const previousArtifact = [...history].reverse().find((item) => item.html || item.project);
      const artifact = r.project ? { project: r.project } : r.html ? { html: r.html } : previousArtifact?.project ? { project: previousArtifact.project } : previousArtifact?.html ? { html: previousArtifact.html } : null;
      const assistantIndex = history.length;
      setMsgs((p) => [...p, { role: "assistant", content: r.reply, steps: r.steps, html: r.html, project: r.project }]);
      if (r.publishRequested) {
        if (!artifact) {
          setMsgs((current) => current.map((item, index) => index === assistantIndex ? { ...item, publishError: "No encontré una web lista para publicar." } : item));
        } else if (!vercelCanPublish) {
          setMsgs((current) => current.map((item, index) => index === assistantIndex ? { ...item, publishError: "Conecta o vuelve a conectar Vercel para activar la publicación." } : item));
        } else {
          const projectArtifact = "project" in artifact ? artifact.project : undefined;
          const htmlArtifact = "html" in artifact ? artifact.html : undefined;
          const framework = projectArtifact?.framework ?? "html";
          const files = projectArtifact
            ? Object.fromEntries(Object.entries(projectArtifact.files).map(([path, code]) => [path.replace(/^\/+/, ""), code]))
            : { "index.html": htmlArtifact ?? "" };
          const name = "neoco-" + getVercelDeviceId().slice(0, 8) + "-" + window.crypto.randomUUID().slice(0, 6);
          void callVercelPublish({ deviceId: getVercelDeviceId(), accessKey: getVercelAccessKey(), name, framework, files })
            .then((result) => setMsgs((current) => current.map((item, index) => {
              if (index !== assistantIndex) return item;
              if (["ERROR", "CANCELED"].includes(result.readyState)) {
                return { ...item, publishError: result.errorMessage || "Vercel no pudo completar la publicación." };
              }
              return { ...item, publishedUrl: result.url ?? undefined, publishStatus: result.readyState };
            })))
            .catch((error) => setMsgs((current) => current.map((item, index) => index === assistantIndex ? { ...item, publishError: error instanceof Error ? error.message : "No se pudo publicar." } : item)));
        }
      }
      if (r.suggestions.length) setSuggestions(r.suggestions);
    },
  });

  const last = msgs[msgs.length - 1];
  const workspaceArtifact = [...msgs].reverse().find((item) => item.html || item.project);
  const total = last?.steps?.length ?? 0;

  useEffect(() => {
    const changeTip = () => {
      setWorkspaceTip((current) => {
        const choices = WORKSPACE_TIPS.filter((tip) => tip !== current);
        const randomIndex = Math.floor(Math.random() * choices.length);
        return choices[randomIndex] ?? WORKSPACE_TIPS[0];
      });
    };
    const timer = window.setInterval(changeTip, 6000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (last?.role !== "assistant" || shown >= total) return;
    const t = setTimeout(() => setShown((s) => s + 1), 900);
    return () => clearTimeout(t);
  }, [last, shown, total]);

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
    <div className="flex h-dvh min-h-0 flex-col overflow-hidden bg-background text-foreground">
      <style>{`
        @keyframes vercel-dance {
          0%, 100% { transform: rotate(0deg) translateY(0); }
          18% { transform: rotate(-13deg) translateY(-3px); }
          36% { transform: rotate(11deg) translateY(1px); }
          54% { transform: rotate(-9deg) translateY(-2px); }
          72% { transform: rotate(7deg) translateY(1px); }
        }
        .vercel-dance { animation: vercel-dance 0.6s ease-in-out 5; }
      `}</style>
      <header className="flex items-center gap-3 px-5 py-4">
        <NeocoLogo className="h-9 w-9" />
        <span className="text-lg font-semibold tracking-wide">NEOCO</span>
        <button
          type="button"
          onClick={() => {
            setVercelDancing(true);
            window.setTimeout(() => setVercelDancing(false), 3000);
            setVercelPanelOpen((open) => !open);
            setVercelError("");
          }}
          aria-label="Conectar Vercel"
          aria-expanded={vercelPanelOpen}
          className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-foreground transition hover:bg-accent ${vercelDancing ? "vercel-dance" : ""}`}
        >
          <Triangle className="h-5 w-5 fill-current" aria-hidden />
          <Heart className="absolute -right-1 -top-1 h-3.5 w-3.5 fill-current text-rose-500" aria-hidden />
          {vercelConnected && <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-emerald-500" />}
        </button>
        <div className="ml-auto flex min-w-28 flex-col gap-1.5" aria-label={`Créditos: ${credits} de 10`}>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Créditos</span><span className="tabular-nums">{credits}/10</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-primary transition-all duration-300" style={{ width: `${Math.min(100, (credits / 10) * 100)}%` }} />
          </div>
        </div>
      </header>

      {vercelPanelOpen && (
        <div className="fixed right-4 top-20 z-40 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-border bg-card p-4 shadow-xl">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold">
              <Triangle className="h-4 w-4 fill-current" />
              <span>Conectar Vercel</span>
              <Heart className="h-3.5 w-3.5 fill-current text-rose-500" />
            </div>
            <button type="button" onClick={() => setVercelPanelOpen(false)} aria-label="Cerrar" className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary">
              <X className="h-4 w-4" />
            </button>
          </div>
          {vercelConnected && vercelCanPublish ? (
            <>
              <p className="text-sm text-muted-foreground">Conectado como <span className="font-medium text-foreground">{vercelUsername || "usuario de Vercel"}</span>.</p>
              <button type="button" onClick={disconnectVercel} disabled={vercelBusy} className="mt-3 w-full rounded-xl border border-border px-3 py-2 text-sm font-medium transition hover:bg-secondary disabled:opacity-50">
                {vercelBusy ? "Desconectando..." : "Desconectar cuenta"}
              </button>
            </>
          ) : (
            <>
              {vercelConnected && <p className="mb-3 text-sm text-muted-foreground">Tu conexión anterior sigue guardada, pero necesita actualizarse una vez para habilitar la publicación segura.</p>}
              <p className="mb-3 text-sm text-muted-foreground">Pega tu token personal de Vercel. Se guarda de forma segura en el servidor y no se envía a la IA.</p>
              <input
                type="password"
                autoComplete="off"
                value={vercelToken}
                onChange={(event) => setVercelToken(event.target.value)}
                placeholder="Token de Vercel"
                aria-label="Token de Vercel"
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
              {vercelError && <p role="alert" className="mt-2 text-sm text-red-500">{vercelError}</p>}
              <button type="button" onClick={saveVercelToken} disabled={vercelBusy || !vercelToken.trim()} className="mt-3 w-full rounded-xl bg-primary px-3 py-2.5 text-sm font-semibold text-primary-foreground transition disabled:opacity-50">
                {vercelBusy ? "Comprobando..." : "Save"}
              </button>
            </>
          )}
          {vercelConnected && vercelError && <p role="alert" className="mt-2 text-sm text-red-500">{vercelError}</p>}
        </div>
      )}

      <main className="mx-auto flex min-h-0 w-full max-w-none flex-1 flex-col gap-4 overflow-hidden px-4 pb-44 sm:flex-row sm:gap-5 sm:pb-36">
        <aside className="hidden min-h-0 min-w-0 flex-1 flex-col rounded-2xl border border-border bg-card p-4 shadow-sm sm:flex">
          <div className="mb-4 flex items-center gap-2">
            <Monitor className="h-4 w-4 text-muted-foreground" aria-hidden />
            <h2 className="text-sm font-semibold">Vista previa</h2>
          </div>
          <div className="flex min-h-[420px] flex-1 flex-col overflow-hidden rounded-xl border border-border bg-background">
            {workspaceArtifact?.project ? (
              <ProjectPreview project={workspaceArtifact.project} />
            ) : workspaceArtifact?.html ? (
              <iframe title="Vista previa de la web" srcDoc={workspaceArtifact.html} sandbox="allow-scripts" className="h-full min-h-[420px] w-full flex-1 bg-card" />
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
                <Heart key="workspace-heart" className="workspace-heart h-16 w-16 fill-current" aria-hidden />
                <p className="text-sm text-muted-foreground">Tu espacio de trabajo</p>
              </div>
            )}
          </div>
          <div className="mt-4 rounded-xl bg-secondary/70 px-4 py-3">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Tip</p>
            <p key={workspaceTip} className="rise-in min-h-10 text-sm leading-relaxed text-muted-foreground" aria-live="polite">{workspaceTip}</p>
          </div>
        </aside>

        <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {msgs.length === 0 && (
          <div className="rise-in flex flex-1 flex-col items-center justify-center py-16 text-center">
            <Heart className="heart-pulse mb-6 h-14 w-14 fill-current text-muted-foreground" aria-hidden />
            <h1 className="text-3xl font-semibold sm:text-4xl">Crea tu propia web</h1>
            <p className="mt-3 max-w-md text-lg text-muted-foreground">Sin saber programar, solo escribiendo. Dime qué necesitas y lo construyo por ti.</p>
          </div>
        )}

        <div className="flex min-h-0 flex-1 touch-pan-y flex-col gap-6 overflow-y-auto overscroll-y-contain pt-4">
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
                  {x.publishedUrl && (
                    <a href={x.publishedUrl} target="_blank" rel="noreferrer" className="inline-flex rounded-xl bg-secondary px-4 py-2.5 text-sm font-medium underline underline-offset-4">
                      {x.publishStatus === "READY" ? "Web publicada: " : "Despliegue en proceso: "}{x.publishedUrl}
                    </a>
                  )}
                  {x.publishError && <p role="status" className="text-sm text-red-500">{x.publishError}</p>}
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
        </div>
        </section>
      </main>

      <div className="fixed inset-x-0 bottom-0 bg-linear-to-t from-background via-background to-transparent px-4 pb-4 pt-8 sm:left-1/2">
        <div className="mx-auto w-full max-w-3xl sm:mx-0 sm:max-w-none">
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
            <Heart className="heart-fade h-6 w-6 fill-current" aria-label="NEOCO" />
            <button onClick={() => setPreview(null)} aria-label="Cerrar" className="rounded-lg p-2 hover:bg-secondary"><X className="h-5 w-5" /></button>
          </div>
          {preview.project ? <ProjectPreview project={preview.project} /> : <iframe title="Web creada" srcDoc={preview.html ?? ""} sandbox="allow-scripts" className="flex-1 rounded-xl border border-border bg-card" />}
        </div>
      )}
    </div>
  );
}
