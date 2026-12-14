import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useState } from "react";

const Recorte = lazy(() => import("@/components/editor/Recorte").then((m) => ({ default: m.Recorte })));

export const Route = createFileRoute("/editor")({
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
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <main className="fixed inset-0 bg-background">
      {ready && (
        <Suspense fallback={null}>
          <Recorte />
        </Suspense>
      )}
    </main>
  );
}
