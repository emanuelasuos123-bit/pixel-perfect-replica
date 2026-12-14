import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { apagarProjeto, listarProjetos, type Projeto } from "./projetos";

// Página inicial de quem já conhece a plataforma: seus mapas e o Mapa exemplar.
export function MeusMapas() {
  const [mapas, setMapas] = useState<Projeto[] | null>(null);
  const [erro, setErro] = useState(false);

  const carregar = () =>
    listarProjetos()
      .then((l) => setMapas([...l].sort((a, b) => b.atualizado - a.atualizado)))
      .catch(() => {
        setMapas([]);
        setErro(true);
      });

  useEffect(() => {
    void carregar();
  }, []);

  const apagar = (p: Projeto) => {
    if (!window.confirm(`Apagar o mapa “${p.nome}” deste aparelho? Isso não pode ser desfeito.`)) return;
    void apagarProjeto(p.id).then(carregar);
  };

  return (
    <div className="fixed inset-0 overflow-y-auto bg-background text-foreground">
      <main className="mx-auto max-w-3xl px-5 pb-16 pt-10 md:pt-16">
        <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-primary">Cybercartografia</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight md:text-4xl">Meus mapas</h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
          Conte a história de um território do Brasil: marque os lugares, anexe fotos, textos e fontes. Seus mapas ficam guardados neste aparelho e só você vê.
        </p>

        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          <li>
            <Link
              to="/editor"
              className="flex min-h-36 h-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary/60 bg-card p-5 text-center hover:bg-primary/10"
            >
              <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-2xl leading-none text-primary-foreground">+</span>
              <span className="font-semibold">Novo mapa</span>
              <span className="text-xs text-muted-foreground">Escolher um lugar do Brasil e começar</span>
            </Link>
          </li>
          {mapas?.map((p) => (
            <li key={p.id} className="flex flex-col rounded-2xl border border-border bg-card p-5">
              <p className="truncate font-semibold">{p.nome}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {p.lugares.length} {p.lugares.length === 1 ? "lugar" : "lugares"} · atualizado em {new Date(p.atualizado).toLocaleDateString("pt-BR")}
              </p>
              <div className="mt-auto flex gap-2 pt-4">
                <Link to="/editor" search={{ mapa: p.id }} className="flex min-h-11 flex-1 items-center justify-center rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground">
                  Abrir
                </Link>
                <button type="button" onClick={() => apagar(p)} className="min-h-11 rounded-lg border border-border px-3 text-sm hover:bg-muted">
                  Apagar
                </button>
              </div>
            </li>
          ))}
        </ul>
        {mapas && mapas.length === 0 && !erro && (
          <p className="mt-3 text-xs text-muted-foreground">Você ainda não criou nenhum mapa.</p>
        )}
        {erro && (
          <p className="mt-3 text-xs text-destructive" role="status">Não consegui ler seus mapas guardados neste aparelho.</p>
        )}

        <h2 className="mt-10 font-display text-xl font-semibold tracking-tight">Mapa exemplar</h2>
        <p className="mt-1 text-sm text-muted-foreground">Veja como fica uma narrativa pronta.</p>
        <Link
          to="/exemplo"
          className="mt-3 flex min-h-32 flex-col justify-end rounded-2xl bg-gradient-to-br from-[#1a8fa5] to-[#0f4c5c] p-5 text-white shadow-lg"
        >
          <span className="text-xs uppercase tracking-[0.2em] text-white/80">Mapa exemplar</span>
          <span className="mt-1 font-display text-2xl font-semibold">Atlas do Pirambu</span>
          <span className="mt-1 text-sm text-white/90">Lugares, pessoas e histórias do Grande Pirambu, em Fortaleza.</span>
        </Link>

        <p className="mt-10 text-[11px] leading-relaxed text-muted-foreground">
          Mapa-base: dados © colaboradores do OpenStreetMap (licença ODbL), tiles do OpenFreeMap. Feito por Emanuel Sousa.
        </p>
      </main>
    </div>
  );
}
