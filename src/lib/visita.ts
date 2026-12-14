// Lembra se a pessoa já viu o Mapa exemplar: na primeira visita ela cai direto nele;
// nas seguintes, a página inicial mostra "Meus mapas".
const CHAVE = "narrativas-visitou-exemplo-v1";
let naSessao = false;

export function jaVisitou(): boolean {
  if (naSessao) return true;
  try {
    return localStorage.getItem(CHAVE) === "1";
  } catch {
    return false;
  }
}

export function marcarVisita() {
  naSessao = true;
  try {
    localStorage.setItem(CHAVE, "1");
  } catch {
    /* sem armazenamento: vale só nesta sessão */
  }
}
