// Tipos e ajudas do editor de narrativas: lugares marcados no mapa e suas fotos.
import type { IconeId } from "@/components/atlas/icones";

export type Ponto = [number, number];

export type Lugar = {
  id: string;
  nome: string;
  coords: Ponto;
  icone: IconeId;
  foto: string | null; // foto principal (imagem reduzida, guardada no próprio projeto)
  carrossel: string[];
  importancia: string;
  historia: string;
  fontes: string[];
};

export const ICONES: { id: IconeId; nome: string }[] = [
  { id: "escola", nome: "Escola" },
  { id: "campo", nome: "Campo" },
  { id: "triathlon", nome: "Bicicleta" },
  { id: "bale", nome: "Dança" },
  { id: "luta", nome: "Luta" },
  { id: "caixa", nome: "Caixa d'água" },
  { id: "cruz", nome: "Igreja" },
  { id: "praia", nome: "Praia" },
  { id: "prancha", nome: "Surfe" },
  { id: "arvore", nome: "Praça" },
  { id: "paleta", nome: "Arte" },
];

export const novoId = () => `l${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// Lê a foto escolhida e a reduz (lado maior de até 1200 px, JPEG) para o projeto ficar leve.
export async function lerFoto(file: File, max = 1200): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, erro) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => erro(new Error("Não consegui ler esta imagem."));
      i.src = url;
    });
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.naturalWidth * k));
    c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const ctx = c.getContext("2d");
    if (!ctx) throw new Error("Não consegui preparar a imagem.");
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}
