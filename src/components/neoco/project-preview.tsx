import { Sandpack } from "@codesandbox/sandpack-react";

export type NeocoProject = {
  framework: "react-ts" | "vue" | "svelte";
  files: Record<string, string>;
};

const templates = {
  "react-ts": "react-ts",
  vue: "vue",
  svelte: "svelte",
} as const;

export function ProjectPreview({ project }: { project: NeocoProject }) {
  const files = Object.fromEntries(
    Object.entries(project.files).map(([path, code]) => [
      path.startsWith("/") ? path : `/${path}`,
      code,
    ]),
  );

  return (
    <div className="h-full min-h-0 overflow-hidden rounded-xl border border-border bg-card">
      <Sandpack
        template={templates[project.framework]}
        files={files}
        options={{
          showNavigator: true,
          showTabs: true,
          showLineNumbers: true,
          showConsole: true,
          showRefreshButton: true,
          showOpenInCodeSandbox: false,
          editorHeight: "100%",
          visibleFiles: Object.keys(files),
          activeFile: Object.keys(files).find((path) => /App\.(tsx|vue|svelte)$/.test(path)) ?? Object.keys(files)[0],
        }}
        theme="auto"
      />
    </div>
  );
}
