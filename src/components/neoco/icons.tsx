import { Code2, Database, FileCode2, Gamepad2, Heart, LayoutTemplate, Palette, ScrollText, type LucideIcon } from "lucide-react";

const map: Record<string, LucideIcon> = {
  code: Code2, file: FileCode2, database: Database, palette: Palette,
  gamepad: Gamepad2, layout: LayoutTemplate, script: ScrollText, heart: Heart,
};
export function StepIcon({ name, className, svg }: { name: string; className?: string; svg?: { viewBox: string; path: string } | undefined }) {
  if (svg?.path && svg.path.length <= 3000) return <svg viewBox={svg.viewBox} className={className} aria-hidden focusable="false"><path d={svg.path} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
  const I = map[name] ?? Heart;
  return <I className={className} aria-hidden />;
}

export function NeocoLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-label="NEOCO">
      <rect width="64" height="64" rx="14" fill="var(--muted)" />
      <path d="M24 34V16a3 3 0 0 1 6 0v14V12a3 3 0 0 1 6 0v18V15a3 3 0 0 1 6 0v17-9a3 3 0 0 1 6 0v15c0 9-6 16-15 16-6 0-10-3-13-8l-6-10a3 3 0 0 1 5-3l5 6z" fill="var(--foreground)" stroke="var(--muted-foreground)" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}
