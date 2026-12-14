import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useState } from "react";
import { jaVisitou } from "@/lib/visita";

const MeusMapas = lazy(() => import("@/components/editor/MeusMapas").then((m) => ({ default: m.MeusMapas })));

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Pirambu — Mapa digital interativo" },
      { name: "description", content: "Atlas cybercartográfico do Pirambu, Fortaleza: lugares, pessoas, histórias, arte e projetos do território." },
      { property: "og:title", content: "Pirambu — Mapa digital interativo" },
      { property: "og:description", content: "Conhecer o Pirambu através do território, das pessoas e das histórias que existem nele." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

// Primeira visita: cai direto no Mapa exemplar (o Atlas). Nas próximas: "Meus mapas".
function Index() {
  const navigate = useNavigate();
  const [mostrar, setMostrar] = useState(false);
  useEffect(() => {
    if (jaVisitou()) setMostrar(true);
    else void navigate({ to: "/exemplo", replace: true });
  }, [navigate]);
  return (
    <main className="fixed inset-0 bg-background">
      {mostrar && (
        <Suspense fallback={null}>
          <MeusMapas />
        </Suspense>
      )}
    </main>
  );
}
