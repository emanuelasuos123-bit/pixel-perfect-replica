import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useState } from "react";

const Recorte = lazy(() => import("@/components/editor/Recorte").then((m) => ({ default: m.Recorte })));

export const Route = createFileRoute("/editor")({
  validateSearch: (s: Record<string, unknown>): { mapa?: string } => ({
    mapa: typeof s.mapa === "string" && s.mapa ? s.mapa : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Editor de narrativas — recorte e sombra" },
      { name: "description", content: "Desenhe a área de um território do Brasil e destaque-a no mapa." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Editor,
});

function Editor() {
  const { mapa } = Route.useSearch();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <main className="fixed inset-0 bg-background">
      {ready && (
        <Suspense fallback={null}>
          <Recorte key={mapa ?? "novo"} mapaId={mapa} />
        </Suspense>
      )}
    </main>
  );
}
