// Python files only live inside React projects: the preview adds a helper
// module (/neoco-python.ts) that runs them with Pyodide from React code.
export type NeocoFiles = Record<string, string>;

export function hasPythonFiles(files: NeocoFiles) {
  return Object.keys(files).some((path) => path.endsWith(".py"));
}

export function pythonHelperModule(files: NeocoFiles) {
  const pyFiles = Object.fromEntries(Object.entries(files).filter(([path]) => path.endsWith(".py")));
  return `// Generado por NEOCO: ejecuta los archivos .py del proyecto con Pyodide.
const PY_FILES: Record<string, string> = ${JSON.stringify(pyFiles)};
let pyPromise: Promise<any> | null = null;

function loadPython(): Promise<any> {
  if (pyPromise) return pyPromise;
  pyPromise = new Promise((resolve, reject) => {
    const w = window as any;
    const start = () => w.loadPyodide().then((py: any) => {
      for (const [path, code] of Object.entries(PY_FILES)) {
        const clean = path.replace(/^\\/+/, "");
        const dir = clean.split("/").slice(0, -1).join("/");
        if (dir) py.FS.mkdirTree(dir);
        py.FS.writeFile(clean, code);
      }
      py.runPython("import sys; sys.path.insert(0, '.')");
      resolve(py);
    }, reject);
    if (w.loadPyodide) return start();
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/pyodide/v0.27.2/full/pyodide.js";
    s.onload = start;
    s.onerror = () => reject(new Error("No se pudo cargar Python"));
    document.head.appendChild(s);
  });
  return pyPromise;
}

export async function runPython(file = "/main.py", input: Record<string, unknown> = {}): Promise<{ output: string; result: unknown }> {
  const py = await loadPython();
  const code = PY_FILES[file] ?? PY_FILES["/" + file.replace(/^\\/+/, "")];
  if (code === undefined) throw new Error("No existe " + file);
  let output = "";
  py.setStdout({ batched: (t: string) => { output += t + "\\n"; } });
  py.setStderr({ batched: (t: string) => { output += t + "\\n"; } });
  py.globals.set("neoco_input", py.toPy(input));
  const value = await py.runPythonAsync(code);
  const result = value && typeof value.toJs === "function" ? value.toJs({ dict_converter: Object.fromEntries }) : value;
  return { output: output.trimEnd(), result };
}
`;
}

// Older replies may still be standalone Python projects: wrap them in a React app.
export function pythonProjectToReact(files: NeocoFiles): NeocoFiles {
  const entry = Object.keys(files).find((p) => /(^|\/)main\.py$/.test(p)) ?? Object.keys(files).find((p) => p.endsWith(".py")) ?? "/main.py";
  return {
    ...files,
    "/App.tsx": `import { useEffect, useState } from "react";
import { runPython } from "./neoco-python";

export default function App() {
  const [out, setOut] = useState("Cargando Python...");
  useEffect(() => {
    runPython(${JSON.stringify(entry)}).then((r) => setOut(r.output || String(r.result ?? ""))).catch((e) => setOut(String(e)));
  }, []);
  return <pre style={{ margin: 0, padding: 16, fontFamily: "ui-monospace, monospace", whiteSpace: "pre-wrap" }}>{out}</pre>;
}
`,
  };
}
