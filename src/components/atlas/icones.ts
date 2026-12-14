// Ícones dos marcadores (SVG simples, traço branco). Um por tipo de lugar.
export type IconeId = "escola" | "campo" | "triathlon" | "bale" | "luta" | "caixa" | "cruz" | "praia" | "prancha" | "arvore" | "paleta" | "ponto";

const TRACOS: Record<IconeId, string> = {
  // ponto neutro (círculo com miolo): ícone padrão dos lugares criados no editor
  ponto: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.2"/>',
  // prédio com frontão e porta
  escola: '<path d="M3 10 12 4l9 6M5 10v9M19 10v9M3 19h18M9.5 19v-5h5v5"/>',
  // campo de futebol visto de cima
  campo: '<path d="M3 6h18v12H3zM12 6v12M3 9.5h2.5v5H3M21 9.5h-2.5v5H21"/><circle cx="12" cy="12" r="2.5"/>',
  // bicicleta (triathlon)
  triathlon: '<circle cx="6" cy="16.5" r="3.5"/><circle cx="18" cy="16.5" r="3.5"/><path d="M6 16.5 9.5 9h5l3.5 7.5M9.5 9l3 7.5L14.5 9M8.5 6.5H11"/>',
  // sapatilha de balé (de lado, com fita)
  bale: '<path d="M3.5 10.5C3.5 7.5 6 6.5 8.5 7.5L13.5 9.8C15.5 10.7 17.8 10.5 19.5 11.8C21 13 20.5 15 18.8 15.5L11 16.2C7 16.5 3.5 15 3.5 10.5Z"/><path d="M19.5 11.8V15.5M6 15.5C9 17.5 14 17.8 18.8 15.5"/><path d="M7.5 7.2C6 4.5 8 3 10.5 4M9.5 8C11 5.5 14 5 15 6.8"/>',
  // luva de boxe
  luta: '<path d="M7 15V9a6 6 0 0 1 6-6h1.5A4.5 4.5 0 0 1 19 7.5V12a4 4 0 0 1-4 4H7"/><path d="M7 11h3.5a1.5 1.5 0 0 1 0 3H7"/><path d="M7 16v5h8v-5"/>',
  // cruz latina
  cruz: '<path d="M12 3v18M6.5 9h11"/>',
  // paleta de pintura (centro cultural)
  paleta: '<path d="M12 3a9 9 0 1 0 0 18c1.500 0 2-1 1.500-2.100-.600-1.200.100-2.400 1.500-2.400H17a4 4 0 0 0 4-4c0-5-4-9.500-9-9.500Z"/><circle cx="7.500" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.500" r="1"/>',
  // árvore (praça)
  arvore: '<path d="M12 21v-7M12 17l3-3"/><path d="M12 14c-4 0-6.500-2.300-6.500-5.300S8 3 12 3s6.500 2.700 6.500 5.700S16 14 12 14Z"/>',
  // prancha de surfe
  prancha: '<g transform="rotate(38 13 10)"><path d="M13 1c2.2 2.9 3.1 7.3 2.8 11.4-.2 2.1-1.2 3.6-2.8 3.6s-2.6-1.5-2.8-3.6C9.900 8.300 10.800 3.900 13 1Z"/><path d="M13 3.500v10.500"/></g><path d="M2 21c1.700-2 3.300-2 5 0s3.300 2 5 0 3.300-2 5 0 3.300 2 5 0"/>',
  // guarda-sol de praia
  praia: '<path d="M3 12a9 9 0 0 1 18 0Z"/><path d="M12 12v8M8.5 20.5h7"/>',
  // caixa d'água (cilindro)
  caixa: '<ellipse cx="12" cy="5" rx="5" ry="2"/><path d="M7 5v14c0 1.1 2.2 2 5 2s5-.9 5-2V5"/><path d="M7 11c0 1.1 2.2 2 5 2s5-.9 5-2"/>',
};

export function svgIcone(id: IconeId): string {
  return `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${TRACOS[id]}</svg>`;
}

// Cor de cada símbolo (só o desenho dentro da gota, não a gota inteira).
export const COR_ICONE: Record<IconeId, string> = {
  ponto: "#475569",     // neutro: cinza-azulado
  luta: "#dc2626",      // Cria da Luta: vermelho
  campo: "#16a34a",     // Areninha (Polo): verde
  triathlon: "#f97316", // Atitude Atleta: laranja
  escola: "#16a34a",    // Moema: verde
  caixa: "#6b7280",     // Bingolão: cinza
  bale: "#ec4899",      // BJP: rosa
  cruz: "#7c3aed",      // Paróquia: roxo
  praia: "#eab308",     // Pocinhos: amarelo
  paleta: "#4338ca",    // Centro Cultural Chico da Silva: índigo
  arvore: "#65a30d",    // Pracinha do Chafariz: verde-limão
  prancha: "#0f766e",   // Ruan Gomes Surf: verde-azulado
};
