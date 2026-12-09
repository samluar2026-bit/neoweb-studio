import type { NeocoProject } from "./project-preview.types";

export type { NeocoProject } from "./project-preview.types";

export function ProjectPreview({ project }: { project: NeocoProject }) {
  const payload = JSON.stringify(project).replace(/</g, "\\u003c");
  const srcDoc = `<!doctype html>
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
