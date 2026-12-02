import type { Feature, Polygon } from "geojson";

// Limites do mapa. Coordenadas no formato [longitude, latitude].
//
// Três camadas, de dentro para fora:
//  1. ÁREA DE FOCO (areaFoco): a área clara e navegável. Acompanha o trecho da Av. Presidente
//     Castelo Branco desenhado pelo Emanuel (linha ciano), a costa e o território do Pirambu,
//     incluindo o Polo.
//  2. ÁREA ESCURECIDA: logo ao redor do foco, ainda dá para ver, só mais escura.
//  3. ÁREA DOS DADOS (areaOcultaAnel): o limite do mapa. Além dele não há nada para ver.
//
// Para ajustar o contorno depois, edite os pontos abaixo (dá para desenhar em geojson.io e
// copiar as coordenadas). Mantenha o primeiro ponto repetido no fim de cada lista.

const foco: [number, number][] = [
  [-38.555619, -3.705724],
  [-38.556041, -3.706696],
  [-38.555769, -3.707461],
  [-38.555883, -3.708268],
  [-38.556072, -3.709613],
  [-38.556349, -3.710967],
  [-38.556464, -3.712701],
  [-38.556229, -3.714397],
  [-38.555242, -3.714423],
  [-38.554142, -3.714569],
  [-38.552768, -3.715216],
  [-38.551469, -3.715473],
  [-38.550495, -3.715897],
  [-38.549347, -3.717230],
  [-38.548247, -3.717376],
  [-38.547172, -3.717393],
  [-38.546572, -3.716798],
  [-38.545845, -3.715925],
  [-38.545307, -3.715470],
  [-38.544370, -3.715236],
  [-38.543310, -3.715175],
  [-38.542395, -3.715288],
  [-38.541421, -3.715712],
  // Praia da Leste: contorno desenhado pelo Emanuel, avançando sobre o mar a leste do Bingolão.
  [-38.539707, -3.717357],
  [-38.539164, -3.717213],
  [-38.538770, -3.716741],
  [-38.538399, -3.716287],
  [-38.538577, -3.715701],
  [-38.539028, -3.714826],
  [-38.539543, -3.714035],
  [-38.540004, -3.713370],
  [-38.540313, -3.712604],
  [-38.540897, -3.711925],
  [-38.541622, -3.711774],
  [-38.542676, -3.710551],
  [-38.543188, -3.710209],
  [-38.545461, -3.709527],
  [-38.547360, -3.708937],
  [-38.549334, -3.707958],
  [-38.551257, -3.707239],
  [-38.552856, -3.706352],
  [-38.553929, -3.705409],
];

// Contorno externo dos dados do mapa: o foco "engordado" cerca de 500 m, em forma convexa.
// Os dados em public/dados/pirambu.geojson são recortados por este contorno (veja scripts/).
// Entre o foco e este contorno o mapa aparece escurecido; fora dele não existe mapa.
const oculta: [number, number][] = [
  [-38.564354, -3.709467],
  [-38.5660, -3.7180],
  [-38.5576, -3.7210],
  [-38.5550, -3.7212],
  [-38.5446, -3.7210],
  [-38.540891, -3.719422],
  [-38.534436, -3.714542],
  [-38.54208, -3.706442],
  [-38.547351, -3.702342],
  [-38.552385, -3.69889],
  [-38.558656, -3.699726],
  [-38.562574, -3.70383],
];

const fechar = (anel: [number, number][]): [number, number][] => [...anel, anel[0] as [number, number]];

export const areaFocoAnel = fechar(foco);
export const areaOcultaAnel = fechar(oculta);

export const areaFoco: Feature<Polygon> = {
  type: "Feature",
  properties: {},
  geometry: { type: "Polygon", coordinates: [areaFocoAnel] },
};

// Caixa [oeste, sul, leste, norte] que envolve a área de foco.
export const caixaFoco = foco.reduce<[number, number, number, number]>(
  (b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)],
  [180, 90, -180, -90],
);

// Folgas (em graus) da caixa de navegação ao redor da área de foco.
export const OESTE = 0.0045;
export const LESTE = 0.0045;
export const SUL = 0.0050;
export const NORTE = 0.0045;

// O MapLibre só aceita caixa retangular para limitar o arraste e o afastamento (zoom out).
export const caixaLimite: [number, number, number, number] = [
  caixaFoco[0] - OESTE,
  caixaFoco[1] - SUL,
  caixaFoco[2] + LESTE,
  caixaFoco[3] + NORTE,
];

// Verdadeiro se o ponto [lng, lat] está dentro do anel.
export function dentroDoAnel(ponto: [number, number], anel: [number, number][]): boolean {
  const [x, y] = ponto;
  let dentro = false;
  for (let i = 0, j = anel.length - 1; i < anel.length; j = i++) {
    const [xi, yi] = anel[i] as [number, number];
    const [xj, yj] = anel[j] as [number, number];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
}

// Ponto mais próximo do anel quando o ponto está fora dele (usado para segurar o centro do mapa
// dentro da área de foco). Se o ponto já está dentro, devolve o próprio ponto.
export function limitarAoAnel(ponto: [number, number], anel: [number, number][]): [number, number] {
  if (dentroDoAnel(ponto, anel)) return ponto;
  const kx = Math.cos((-3.712 * Math.PI) / 180); // longitude "encolhe" com a latitude
  let melhor: [number, number] = ponto;
  let menor = Infinity;
  for (let i = 0; i < anel.length - 1; i++) {
    const [ax, ay] = anel[i] as [number, number];
    const [bx, by] = anel[i + 1] as [number, number];
    const dx = (bx - ax) * kx;
    const dy = by - ay;
    const comp = dx * dx + dy * dy;
    let t = comp === 0 ? 0 : (((ponto[0] - ax) * kx) * dx + (ponto[1] - ay) * dy) / comp;
    t = Math.max(0, Math.min(1, t));
    const qx = ax + (bx - ax) * t;
    const qy = ay + (by - ay) * t;
    const d = ((ponto[0] - qx) * kx) ** 2 + (ponto[1] - qy) ** 2;
    if (d < menor) {
      menor = d;
      melhor = [qx, qy];
    }
  }
  return melhor;
}
