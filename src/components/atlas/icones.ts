// Ícones dos marcadores (SVG simples, traço branco). Um por tipo de lugar.
export type IconeId = "escola" | "campo" | "triathlon";

const TRACOS: Record<IconeId, string> = {
  // prédio com frontão e porta
  escola: '<path d="M3 10 12 4l9 6M5 10v9M19 10v9M3 19h18M9.5 19v-5h5v5"/>',
  // campo de futebol visto de cima
  campo: '<path d="M3 6h18v12H3zM12 6v12M3 9.5h2.5v5H3M21 9.5h-2.5v5H21"/><circle cx="12" cy="12" r="2.5"/>',
  // bicicleta (triathlon)
  triathlon: '<circle cx="6" cy="16.5" r="3.5"/><circle cx="18" cy="16.5" r="3.5"/><path d="M6 16.5 9.5 9h5l3.5 7.5M9.5 9l3 7.5L14.5 9M8.5 6.5H11"/>',
};

export function svgIcone(id: IconeId): string {
  return `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${TRACOS[id]}</svg>`;
}
