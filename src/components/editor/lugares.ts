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
  { id: "ponto", nome: "Ponto" },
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

// Caixa do Brasil (oeste, sul, leste, norte), com folga pequena.
export const BRASIL: [number, number, number, number] = [-74.5, -34.5, -27.5, 6.0];

export const dentroDoBrasil = (lat: number, lng: number) =>
  lng >= BRASIL[0] && lng <= BRASIL[2] && lat >= BRASIL[1] && lat <= BRASIL[3];

// Lê uma coordenada digitada ou colada: "-3.710877, -38.551330", "-3,710877; -38,551330",
// "-3.70556°, -38.55417°". A ordem é sempre latitude, longitude. Devolve null se não entender.
export function lerCoordenada(texto: string): { lat: number; lng: number } | null {
  const t = texto.replace(/[°º]/g, "").replace(/[\u2212\u2013]/g, "-").trim();
  const num = (x: string) => Number(x.replace(",", "."));
  let a: string | undefined;
  let b: string | undefined;
  if (t.includes(";")) {
    [a, b] = t.split(";").map((x) => x.trim());
  } else {
    const m = t.match(/^(-?\d+(?:[.,]\d+)?)\s*[,\s]\s*(-?\d+(?:[.,]\d+)?)$/);
    if (m) [, a, b] = m;
  }
  if (!a || !b) return null;
  const lat = num(a);
  const lng = num(b);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}
