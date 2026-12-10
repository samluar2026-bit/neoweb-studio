import { hasPythonFiles, pythonHelperModule, pythonProjectToReact } from "@/lib/neoco-python";

export type NeocoProject = {
  framework: "react-ts" | "vue" | "svelte" | "python";
  files: Record<string, string>;
};

export function ProjectPreview({ project }: { project: NeocoProject }) {
  const baseFiles = project.framework === "python" ? pythonProjectToReact(project.files) : project.files;
  const files = hasPythonFiles(baseFiles) ? { ...baseFiles, "/neoco-python.ts": pythonHelperModule(baseFiles) } : baseFiles;
  const framework = project.framework === "python" ? "react-ts" : project.framework;
  const payload = JSON.stringify({ framework, files }).replace(/</g, "\\u003c");
  const srcDoc = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
html,body,#root{margin:0;width:100%;height:100%;min-height:100%;font-family:system-ui,sans-serif}
body{background:#fff;color:#111;overflow:hidden}
#root{position:relative;z-index:0;overflow:hidden}
*{scrollbar-width:none;-ms-overflow-style:none}
*::-webkit-scrollbar{display:none;width:0;height:0}
#loading{position:fixed;inset:0;z-index:10;display:flex;align-items:center;justify-content:center;background:#fff;opacity:1;visibility:visible;transition:opacity .75s cubic-bezier(.22,.8,.25,1),visibility .75s}
#loading.is-hidden{opacity:0;visibility:hidden;pointer-events:none}
.loader-card{width:min(280px,80%);display:flex;flex-direction:column;align-items:center;gap:14px;color:#64748b;animation:loader-enter .65s cubic-bezier(.2,.8,.2,1) both}
.loader-mark{width:38px;height:38px;border:3px solid #e2e8f0;border-top-color:#64748b;border-radius:50%;animation:loader-spin .9s linear infinite}
.loader-label{font-size:14px;letter-spacing:.01em}
.loader-track{width:100%;height:4px;overflow:hidden;border-radius:999px;background:#e2e8f0}
.loader-progress{display:block;width:100%;height:100%;background:#64748b;transform:scaleX(0);transform-origin:left;animation:loader-fill 5s cubic-bezier(.4,0,.2,1) forwards}
@keyframes loader-spin{to{transform:rotate(360deg)}}
@keyframes loader-fill{to{transform:scaleX(1)}}
@keyframes loader-enter{from{opacity:0;transform:translateY(9px)}to{opacity:1;transform:translateY(0)}}
@media(prefers-reduced-motion:reduce){.loader-mark{animation:none} .loader-progress{animation-duration:5s} #loading{transition:none}}
</style>
<script type="importmap">
{"imports":{"react":"https://esm.sh/react@19.2.0","react/":"https://esm.sh/react@19.2.0/","react-dom":"https://esm.sh/react-dom@19.2.0?external=react","react-dom/":"https://esm.sh/react-dom@19.2.0/","scheduler":"https://esm.sh/scheduler@0.27.0","@codesandbox/sandpack-react":"https://esm.sh/@codesandbox/sandpack-react@2.20.0?external=react,react-dom"}}
</script>
</head>
<body>
<div id="root"><div id="status" style="padding:16px;color:#666;font-size:14px">Preparando vista previa del proyecto...</div></div>
<div id="loading" role="status" aria-live="polite"><div class="loader-card"><div class="loader-mark" aria-hidden="true"></div><span class="loader-label">Cargando tu vista previa...</span><div class="loader-track"><span class="loader-progress"></span></div></div></div>
<script id="project-data" type="application/json">${payload}</script>
<script type="module">
const hideLoader = () => document.getElementById("loading")?.classList.add("is-hidden");
const loadModule = (promise, name) => Promise.race([
  promise,
  new Promise((_, reject) => window.setTimeout(() => reject(new Error("Tiempo de espera agotado al cargar " + name + ". Revisa tu conexión e inténtalo otra vez.")), 20000))
]);
try {
  const project = JSON.parse(document.getElementById("project-data").textContent || "{}");
  const React = await loadModule(import("react"), "React");
  const { createRoot } = await loadModule(import("react-dom/client"), "React DOM");
  const { SandpackProvider, SandpackLayout, SandpackPreview } = await loadModule(import("@codesandbox/sandpack-react"), "el compilador Sandpack");
  const templates = { "react-ts": "react-ts", "vue": "vue", "svelte": "svelte" };
  const files = Object.fromEntries(Object.entries(project.files || {}).map(([path, code]) => [path.startsWith("/") ? path : "/" + path, code]));
  // Sandpack starts React projects from /src/index.tsx. Normalize root-level
  // entry files so generated code is rendered instead of the template demo.
  files["/src/neoco-preview.css"] = "*{scrollbar-width:none!important;-ms-overflow-style:none!important}\n*::-webkit-scrollbar{display:none!important;width:0!important;height:0!important}\nhtml,body{overscroll-behavior:auto}";
  if (project.framework === "react-ts") {
    const sourceEntry = ["/src/index.tsx", "/src/index.jsx", "/src/index.js", "/index.tsx", "/index.jsx", "/index.js"].find((path) => typeof files[path] === "string");
    if (sourceEntry && sourceEntry.startsWith("/src/")) {
      if (!(files[sourceEntry] ?? "").includes("neoco-preview.css")) files[sourceEntry] = 'import "./neoco-preview.css";\n' + (files[sourceEntry] ?? "");
    } else if (sourceEntry) {
      files["/src/index.tsx"] = 'import "./neoco-preview.css";\nimport "../' + sourceEntry.slice(1) + '";';
    } else {
      const appPath = ["/src/App.tsx", "/src/App.jsx", "/src/App.js", "/App.tsx", "/App.jsx", "/App.js"].find((path) => typeof files[path] === "string");
      if (!appPath) throw new Error("El proyecto React no incluye un archivo de entrada ni App.tsx.");
      const appImport = appPath.startsWith("/src/") ? "./" + appPath.slice("/src/".length).replace(/\.(tsx|jsx|js)$/, "") : "../" + appPath.slice(1).replace(/\.(tsx|jsx|js)$/, "");
      files["/src/index.tsx"] = 'import "./neoco-preview.css";\nimport React from "react";\nimport { createRoot } from "react-dom/client";\nimport App from "' + appImport + '";\nconst root = document.getElementById("root");\nif (root) createRoot(root).render(<React.StrictMode><App /></React.StrictMode>);';
    }
  } else if (project.framework === "vue") {
    const appPath = files["/src/App.vue"] ? "/src/App.vue" : files["/App.vue"] ? "/App.vue" : null;
    if (!appPath) throw new Error("El proyecto Vue no incluye App.vue.");
    if (appPath === "/App.vue") files["/src/App.vue"] = files[appPath];
    if (!files["/src/main.js"] && !files["/src/main.ts"]) {
      const cssPath = files["/styles.css"] ? "../styles.css" : files["/src/style.css"] ? "./style.css" : null;
      files["/src/main.js"] = 'import { createApp } from "vue";\nimport App from "./App.vue";\n' +
        (cssPath ? 'import "' + cssPath + '";\n' : "") +
        'createApp(App).mount("#app");';
    }
  } else if (project.framework === "svelte") {
    const appPath = files["/src/App.svelte"] ? "/src/App.svelte" : files["/App.svelte"] ? "/App.svelte" : null;
    if (!appPath) throw new Error("El proyecto Svelte no incluye App.svelte.");
    if (appPath === "/App.svelte") files["/src/App.svelte"] = files[appPath];
    if (!files["/src/main.js"] && !files["/src/main.ts"]) {
      const cssPath = files["/styles.css"] ? "../styles.css" : files["/src/style.css"] ? "./style.css" : null;
      files["/src/main.js"] = 'import App from "./App.svelte";\n' +
        (cssPath ? 'import "' + cssPath + '";\n' : "") +
        'const app = new App({ target: document.getElementById("app") });\nexport default app;';
    }
  }
  if (project.framework !== "react-ts") {
    const frameworkEntry = files["/src/main.js"] ? "/src/main.js" : "/src/main.ts";
    if (files[frameworkEntry] && !files[frameworkEntry].includes("neoco-preview.css")) files[frameworkEntry] = 'import "./neoco-preview.css";\n' + files[frameworkEntry];
  }
  const app = React.createElement(SandpackProvider, { template: templates[project.framework], files, theme: "light" },
    React.createElement(SandpackLayout, { style: { height: "100%", width: "100%", minHeight: 0, flexDirection: "column" } },
      React.createElement(SandpackPreview, { showOpenInCodeSandbox: false, showRefreshButton: true, style: { height: "100%", width: "100%", minHeight: 0, flex: 1, overflow: "hidden" } })
    )
  );
  createRoot(document.getElementById("root")).render(app);

  // Mantiene la pantalla de carga al menos cinco segundos y espera a que Sandpack
  // inserte y cargue el iframe real antes de revelar el proyecto.
  const minimumLoad = new Promise(resolve => window.setTimeout(resolve, 5000));
  const previewReady = new Promise(resolve => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      observer.disconnect();
      resolve();
    };
    const watchFrame = () => {
      const frame = document.querySelector("#root iframe");
      if (!frame || frame.dataset.neocoLoadObserved) return;
      frame.dataset.neocoLoadObserved = "true";
      frame.addEventListener("load", finish, { once: true });
      try {
        if (frame.contentDocument?.readyState === "complete") finish();
      } catch { /* Sandpack may use a cross-origin preview frame. */ }
    };
    const observer = new MutationObserver(watchFrame);
    observer.observe(document.getElementById("root"), { childList: true, subtree: true });
    watchFrame();
    window.setTimeout(finish, 15000);
  });
  await Promise.all([minimumLoad, previewReady]);
  hideLoader();
} catch (error) {
  const root = document.getElementById("root");
  if (root) {
    const message = document.createElement("div");
    message.style.cssText = "padding:20px;font:14px system-ui,sans-serif;color:#475569;line-height:1.5";
    message.textContent = "No se pudo iniciar la vista previa: " + String(error);
    root.replaceChildren(message);
  }
  hideLoader();
}
</script>
</body>
</html>`;
  return (
    <iframe
      title="Vista previa del proyecto"
      srcDoc={srcDoc}
      sandbox="allow-scripts allow-forms allow-modals allow-popups"
      className="h-full min-h-0 w-full flex-1 rounded-xl border border-border bg-card"
      allow="clipboard-read; clipboard-write"
    />
  );
}
