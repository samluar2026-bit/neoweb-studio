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
#root{position:relative;z-index:0;overflow:auto}
*{scrollbar-width:none;-ms-overflow-style:none}
*::-webkit-scrollbar{display:none;width:0;height:0}
</style>
<script id="project-data" type="application/json">${payload}</script>
</head>
<body>
<div id="root"><div id="status" style="padding:16px;color:#666;font-size:14px">Preparando vista previa del proyecto...</div></div>
<script>
(() => {
  const root = document.getElementById("root");
  const showError = (error) => {
    const box = document.createElement("pre");
    box.style.cssText = "box-sizing:border-box;margin:0;padding:20px;white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.55 ui-monospace,monospace;color:#b42318;background:#fff";
    box.textContent = "No se pudo iniciar la vista previa: " + (error && error.stack ? error.stack : String(error));
    root.replaceChildren(box);
  };
  window.addEventListener("error", (event) => {
    if (event.error) showError(event.error);
  });
  window.addEventListener("unhandledrejection", (event) => showError(event.reason));
  const loadScript = (url) => new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = url;
    script.onload = resolve;
    script.onerror = () => reject(new Error("No se pudo cargar el compilador desde " + url));
    document.head.appendChild(script);
  });
  const normalize = (path) => {
    const parts = [];
    for (const part of path.split("/")) {
      if (!part || part === ".") continue;
      if (part === "..") parts.pop();
      else parts.push(part);
    }
    return "/" + parts.join("/");
  };
  const readProject = () => JSON.parse(document.getElementById("project-data").textContent || "{}");
  const runReactProject = async (project) => {
    await loadScript("https://unpkg.com/@babel/standalone@7.28.5/babel.min.js");
    if (!window.Babel) throw new Error("Babel no se inicializó correctamente.");
    const [ReactModule, ReactDOMModule] = await Promise.all([
      import("https://esm.sh/react@19.2.0"),
      import("https://esm.sh/react-dom@19.2.0/client?external=react")
    ]);
    const React = ReactModule.default || ReactModule;
    const ReactDOM = ReactDOMModule;
    const sourceFiles = Object.fromEntries(Object.entries(project.files || {}).map(([path, code]) => [normalize(path), code]));
    const modules = new Map();
    const externalModules = new Map();
    const assetModules = new Map();
    const loadedCss = new Set();
    const resolveLocal = (from, specifier) => {
      let base;
      if (specifier.startsWith("@/")) base = normalize("/src/" + specifier.slice(2));
      else if (specifier.startsWith("/")) base = normalize(specifier);
      else base = normalize(from.slice(0, from.lastIndexOf("/") + 1) + specifier);
      const candidates = [base, base + ".tsx", base + ".ts", base + ".jsx", base + ".js", base + ".json", base + ".css", base + ".svg", base + ".png", base + ".jpg", base + ".webp", base + "/index.tsx", base + "/index.ts", base + "/index.jsx", base + "/index.js", base + "/index.css"];
      return candidates.find((candidate) => Object.prototype.hasOwnProperty.call(sourceFiles, candidate)) || null;
    };
    const isExternal = (specifier) => !specifier.startsWith(".") && !specifier.startsWith("/") && !specifier.startsWith("@/");
    const importPattern = /(?:from\\s*|import\\s*)["']([^"']+)["']|require\\(["']([^"']+)["']\\)/g;
    const loadExternal = async (specifier) => {
      if (externalModules.has(specifier)) return externalModules.get(specifier);
      let promise;
      if (specifier === "react") promise = Promise.resolve(ReactModule);
      else if (specifier === "react-dom/client") promise = Promise.resolve(ReactDOMModule);
      else if (specifier === "react-dom") promise = import("https://esm.sh/react-dom@19.2.0?external=react");
      else promise = import("https://esm.sh/" + specifier + "?external=react,react-dom");
      const namespace = await promise;
      const compatible = Object.assign({ __esModule: true }, namespace);
      externalModules.set(specifier, compatible);
      return compatible;
    };
    const preload = async (path, visited = new Set()) => {
      if (visited.has(path)) return;
      visited.add(path);
      const source = sourceFiles[path];
      if (typeof source !== "string") throw new Error("No se encontró el archivo " + path);
      for (const match of source.matchAll(importPattern)) {
        const specifier = match[1] || match[2];
        if (!specifier) continue;
        if (specifier.endsWith(".css")) {
          const cssPath = resolveLocal(path, specifier);
          if (cssPath && !loadedCss.has(cssPath)) {
            loadedCss.add(cssPath);
            const style = document.createElement("style");
            style.dataset.neocoFile = cssPath;
            style.textContent = sourceFiles[cssPath];
            document.head.appendChild(style);
          }
          continue;
        }
        if (isExternal(specifier)) await loadExternal(specifier);
        else {
          const localPath = resolveLocal(path, specifier);
          if (localPath) await preload(localPath, visited);
        }
      }
    };
    const findEntry = () => {
      const entries = ["/src/index.tsx", "/src/index.ts", "/src/index.jsx", "/src/index.js", "/src/main.tsx", "/src/main.ts", "/src/main.jsx", "/src/main.js", "/index.tsx", "/index.jsx", "/index.js", "/main.tsx", "/main.jsx", "/main.js"];
      return entries.find((path) => typeof sourceFiles[path] === "string") || null;
    };
    let entry = findEntry();
    if (!entry) {
      const appPath = ["/src/App.tsx", "/src/App.jsx", "/src/App.js", "/App.tsx", "/App.jsx", "/App.js"].find((path) => typeof sourceFiles[path] === "string");
      if (!appPath) throw new Error("El proyecto React no incluye un archivo de entrada ni App.tsx.");
      entry = "/__neoco_entry__.tsx";
      sourceFiles[entry] = 'import React from "react"; import { createRoot } from "react-dom/client"; import App from "' + appPath + '"; createRoot(document.getElementById("root")).render(React.createElement(App));';
    }
    await preload(entry);
    const execute = (path, stack = new Set()) => {
      if (modules.has(path)) return modules.get(path).exports;
      if (stack.has(path)) return {};
      const source = sourceFiles[path];
      if (typeof source !== "string") throw new Error("No se encontró el módulo " + path);
      if (/\\.(svg|png|jpe?g|gif|webp|avif|woff2?|ttf|mp4|webm)$/i.test(path)) {
        if (!assetModules.has(path)) {
          const mime = path.endsWith(".svg") ? "image/svg+xml" : "application/octet-stream";
          const url = URL.createObjectURL(new Blob([source], { type: mime }));
          assetModules.set(path, { __esModule: true, default: url });
        }
        return assetModules.get(path);
      }
      if (path.endsWith(".json")) {
        const parsed = JSON.parse(source);
        modules.set(path, { exports: parsed });
        return parsed;
      }
      const transformed = window.Babel.transform(source, {
        filename: path,
        presets: [
          ["env", { modules: "commonjs", targets: { esmodules: true } }],
          ["react", { runtime: "classic" }],
          ["typescript", { allExtensions: true, isTSX: /\\.tsx$/.test(path) }]
        ],
        sourceType: "module"
      }).code;
      const module = { exports: {} };
      modules.set(path, module);
      const localRequire = (specifier) => {
        if (specifier.endsWith(".css")) return {};
        if (isExternal(specifier)) {
          const external = externalModules.get(specifier);
          if (!external) throw new Error("Dependencia externa no preparada: " + specifier);
          return external;
        }
        const localPath = resolveLocal(path, specifier);
        if (!localPath) throw new Error("No se encontró el archivo importado " + specifier + " desde " + path);
        return execute(localPath, new Set([...stack, path]));
      };
      new Function("require", "module", "exports", "React", transformed)(localRequire, module, module.exports, React);
      return module.exports;
    };
    const exports = execute(entry);
    if (entry.endsWith("__neoco_entry__.tsx")) return;
    if (root.querySelector("#status") && exports && exports.default) {
      ReactDOM.createRoot(root).render(React.createElement(exports.default));
    }
  };
  const runOtherFramework = async (project) => {
    const ReactModule = await import("https://esm.sh/react@19.2.0");
    const ReactDOMModule = await import("https://esm.sh/react-dom@19.2.0/client?external=react");
    const Sandpack = await import("https://esm.sh/@codesandbox/sandpack-react@2.20.0?external=react,react-dom");
    const files = Object.fromEntries(Object.entries(project.files || {}).map(([path, code]) => [path.startsWith("/") ? path : "/" + path, code]));
    files["/src/neoco-preview.css"] = "*{scrollbar-width:none!important;-ms-overflow-style:none!important}*::-webkit-scrollbar{display:none!important;width:0!important;height:0!important}html,body{overscroll-behavior:auto}";
    const templates = { vue: "vue", svelte: "svelte" };
    const app = ReactModule.createElement(Sandpack.SandpackProvider, { template: templates[project.framework], files, theme: "light" },
      ReactModule.createElement(Sandpack.SandpackLayout, { style: { height: "100%", width: "100%", minHeight: 0, flexDirection: "column" } },
        ReactModule.createElement(Sandpack.SandpackPreview, { showOpenInCodeSandbox: false, showRefreshButton: true, style: { height: "100%", width: "100%", minHeight: 0, flex: 1, overflow: "hidden" } })
      )
    );
    ReactDOMModule.createRoot(root).render(app);
  };
  (async () => {
    try {
      const project = readProject();
      if (project.framework === "react-ts" || project.framework === "python") await runReactProject(project);
      else await runOtherFramework(project);
    } catch (error) {
      showError(error);
    }
  })();
})();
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
