export type NeocoProject = {
  framework: "react-ts" | "vue" | "svelte" | "python";
  files: Record<string, string>;
};

function pythonDoc(payload: string) {
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />
<style>body{margin:0;font-family:system-ui,sans-serif;background:#fff;color:#111}#out{white-space:pre-wrap;font-family:ui-monospace,monospace;padding:16px;font-size:14px}#status{padding:16px;color:#666;font-size:14px}</style>
<script src="https://cdn.jsdelivr.net/pyodide/v0.27.2/full/pyodide.js"></script></head>
<body><div id="app"></div><div id="status">Cargando Python...</div><pre id="out"></pre>
<script id="project-data" type="application/json">${payload}</script>
<script>
(async () => {
  const status = document.getElementById("status");
  const out = document.getElementById("out");
  try {
    const project = JSON.parse(document.getElementById("project-data").textContent || "{}");
    const py = await loadPyodide();
    py.setStdout({ batched: (t) => { out.textContent += t + "\\n"; } });
    py.setStderr({ batched: (t) => { out.textContent += t + "\\n"; } });
    const files = project.files || {};
    for (const [path, code] of Object.entries(files)) {
      const clean = path.replace(/^\\/+/, "");
      const dir = clean.split("/").slice(0, -1).join("/");
      if (dir) py.FS.mkdirTree(dir);
      py.FS.writeFile(clean, code);
    }
    py.runPython("import sys; sys.path.insert(0, '.')");
    const entry = files["/main.py"] ?? files["main.py"] ?? Object.entries(files).find(([p]) => p.endsWith(".py"))?.[1] ?? "";
    status.remove();
    await py.runPythonAsync(entry);
  } catch (error) {
    status.textContent = "";
    out.textContent += String(error);
  }
})();
</script></body></html>`;
}

export function ProjectPreview({ project }: { project: NeocoProject }) {
  const payload = JSON.stringify(project).replace(/</g, "\\u003c");
  const srcDoc = project.framework === "python" ? pythonDoc(payload) : `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
html,body,#root{margin:0;width:100%;height:100%;min-height:100%;font-family:system-ui,sans-serif}
body{background:#fff;color:#111}
#status{padding:16px;color:#666;font-size:14px}
</style>
<script type="importmap">
{"imports":{"react":"https://esm.sh/react@19.2.0","react-dom/client":"https://esm.sh/react-dom@19.2.0/client?external=react","@codesandbox/sandpack-react":"https://esm.sh/@codesandbox/sandpack-react@2.20.0?external=react,react-dom"}}
</script>
</head>
<body>
<div id="root"><div id="status">Preparando vista previa del proyecto...</div></div>
<script id="project-data" type="application/json">${payload}</script>
<script type="module">
try {
  const project = JSON.parse(document.getElementById("project-data").textContent || "{}");
  const React = await import("react");
  const { createRoot } = await import("react-dom/client");
  const { SandpackProvider, SandpackLayout, SandpackPreview } = await import("@codesandbox/sandpack-react");
  const templates = { "react-ts": "react-ts", "vue": "vue", "svelte": "svelte" };
  const files = Object.fromEntries(Object.entries(project.files || {}).map(([path, code]) => [path.startsWith("/") ? path : "/" + path, code]));
  const app = React.createElement(SandpackProvider, { template: templates[project.framework], files, theme: "auto" },
    React.createElement(SandpackLayout, null,
      React.createElement(SandpackPreview, { showOpenInCodeSandbox: false, showRefreshButton: true })
    )
  );
  createRoot(document.getElementById("root")).render(app);
} catch (error) {
  const status = document.getElementById("status");
  status.textContent = "No se pudo iniciar el compilador de vista previa: " + String(error);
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
