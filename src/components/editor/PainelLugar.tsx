import { useEffect, useState } from "react";
import { COR_ICONE, svgIcone } from "@/components/atlas/icones";
import { dentroDoBrasil, ICONES, lerCoordenada, lerFoto, type Lugar, type Ponto } from "./lugares";

const MAX_CARROSSEL = 12;

type Props = {
  lugar: Lugar;
  onChange: (parcial: Partial<Lugar>) => void;
  onExcluir: () => void;
  onFechar: () => void;
  onCoordenada: (coords: Ponto) => void;
};

const campo = "mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm";
const botaoFoto =
  "flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-dashed border-border bg-background px-3 text-center text-sm text-muted-foreground hover:bg-muted focus-within:ring-2 focus-within:ring-ring";

// Painel de edição de um lugar: mesmos campos que o visitante vê no Atlas.
const formatar = (c: Ponto) => `${c[1].toFixed(6)}, ${c[0].toFixed(6)}`;

export function PainelLugar({ lugar, onChange, onExcluir, onFechar, onCoordenada }: Props) {
  const [aviso, setAviso] = useState("");
  const [coord, setCoord] = useState(formatar(lugar.coords));
  // acompanha o ícone quando ele é arrastado no mapa
  useEffect(() => setCoord(formatar(lugar.coords)), [lugar.coords]);

  const aplicarCoord = () => {
    if (coord.trim() === formatar(lugar.coords)) return;
    const c = lerCoordenada(coord);
    if (!c) {
      setAviso("Não entendi a coordenada. Use latitude e longitude, por exemplo: -3.710877, -38.551330.");
      return;
    }
    if (!dentroDoBrasil(c.lat, c.lng)) {
      setAviso("Essa coordenada está fora do Brasil.");
      return;
    }
    setAviso("");
    onCoordenada([c.lng, c.lat]);
  };

  const anexarPrincipal = async (arquivos: File[]) => {
    if (!arquivos[0]) return;
    try {
      onChange({ foto: await lerFoto(arquivos[0]) });
      setAviso("");
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Não consegui ler esta foto.");
    }
  };

  const anexarCarrossel = async (arquivos: File[]) => {
    const livres = Math.max(0, MAX_CARROSSEL - lugar.carrossel.length);
    const novas: string[] = [];
    for (const a of arquivos.slice(0, livres)) {
      try {
        novas.push(await lerFoto(a));
      } catch {
        /* foto ilegível: segue com as outras */
      }
    }
    if (novas.length) onChange({ carrossel: [...lugar.carrossel, ...novas] });
    setAviso(arquivos.length > livres ? `O carrossel aceita até ${MAX_CARROSSEL} fotos.` : "");
  };

  const mudarFonte = (i: number, v: string) => onChange({ fontes: lugar.fontes.map((f, j) => (j === i ? v : f)) });

  return (
    <div>
      <button type="button" onClick={onFechar} className="min-h-11 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
        ← Voltar à lista
      </button>

      <label className="mt-1 block text-xs font-medium" htmlFor="l-nome">Nome do lugar</label>
      <input id="l-nome" type="text" value={lugar.nome} onChange={(e) => onChange({ nome: e.target.value })} className={campo} />

      <label className="mt-3 block text-xs font-medium" htmlFor="l-coord">Coordenada (latitude, longitude)</label>
      <input
        id="l-coord"
        type="text"
        inputMode="decimal"
        value={coord}
        onChange={(e) => setCoord(e.target.value)}
        onBlur={aplicarCoord}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            aplicarCoord();
          }
        }}
        className={campo}
      />

      <p className="mt-3 text-xs font-medium">Ícone</p>
      <div className="mt-1 grid grid-cols-6 gap-1.5" role="group" aria-label="Ícone do lugar">
        {ICONES.map((i) => (
          <button
            key={i.id}
            type="button"
            title={i.nome}
            aria-label={i.nome}
            aria-pressed={lugar.icone === i.id}
            onClick={() => onChange({ icone: i.id })}
            className={`flex h-10 items-center justify-center rounded-lg border ${lugar.icone === i.id ? "border-primary bg-primary/15" : "border-border bg-background hover:bg-muted"}`}
            style={{ color: COR_ICONE[i.id] }}
            dangerouslySetInnerHTML={{ __html: svgIcone(i.id) }}
          />
        ))}
      </div>

      <p className="mt-3 text-xs font-medium">Foto principal</p>
      {lugar.foto && <img src={lugar.foto} alt="Foto principal do lugar" className="mt-1 h-32 w-full rounded-lg object-cover" />}
      <label className={`${botaoFoto} mt-1`}>
        {lugar.foto ? "Trocar foto" : "Anexar foto"}
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => {
            const arq = Array.from(e.target.files ?? []);
            e.target.value = "";
            void anexarPrincipal(arq);
          }}
        />
      </label>

      <label className="mt-3 block text-xs font-medium" htmlFor="l-imp">Importância para a comunidade</label>
      <textarea id="l-imp" rows={4} value={lugar.importancia} onChange={(e) => onChange({ importancia: e.target.value })} placeholder="Anexar texto" className={campo} />

      <label className="mt-3 block text-xs font-medium" htmlFor="l-hist">História</label>
      <textarea id="l-hist" rows={4} value={lugar.historia} onChange={(e) => onChange({ historia: e.target.value })} placeholder="Anexar texto" className={campo} />

      <p className="mt-3 text-xs font-medium">Carrossel ({lugar.carrossel.length}/{MAX_CARROSSEL})</p>
      {lugar.carrossel.length > 0 && (
        <ul className="mt-1 grid grid-cols-4 gap-1.5">
          {lugar.carrossel.map((src, i) => (
            <li key={i} className="relative">
              <img src={src} alt={`Foto ${i + 1} do carrossel`} className="h-14 w-full rounded-md object-cover" />
              <button
                type="button"
                aria-label={`Remover foto ${i + 1} do carrossel`}
                onClick={() => onChange({ carrossel: lugar.carrossel.filter((_, j) => j !== i) })}
                className="absolute right-0.5 top-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-background/90 text-xs shadow"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <label className={`${botaoFoto} mt-1`}>
        Anexar foto ao carrossel
        <input
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={(e) => {
            const arq = Array.from(e.target.files ?? []);
            e.target.value = "";
            void anexarCarrossel(arq);
          }}
        />
      </label>

      <p className="mt-3 text-xs font-medium">Fontes</p>
      <p className="mt-0.5 text-xs text-muted-foreground">Indique de onde vem cada informação: título, autor ou link.</p>
      {lugar.fontes.map((f, i) => (
        <div key={i} className="mt-1 flex gap-1.5">
          <input type="text" aria-label={`Fonte ${i + 1}`} value={f} onChange={(e) => mudarFonte(i, e.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" />
          <button type="button" aria-label={`Remover fonte ${i + 1}`} onClick={() => onChange({ fontes: lugar.fontes.filter((_, j) => j !== i) })} className="min-h-11 rounded-lg border border-border px-3 text-sm hover:bg-muted">×</button>
        </div>
      ))}
      <button type="button" onClick={() => onChange({ fontes: [...lugar.fontes, ""] })} className={`${botaoFoto} mt-1 w-full`}>Anexar fonte</button>

      {aviso && <p className="mt-2 text-xs text-destructive" role="status">{aviso}</p>}

      <button type="button" onClick={onExcluir} className="mt-4 min-h-11 w-full rounded-lg border border-destructive/40 px-3 text-sm text-destructive hover:bg-destructive/10">
        Excluir este lugar
      </button>
    </div>
  );
}
