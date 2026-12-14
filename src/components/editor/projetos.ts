// Projetos do editor guardados neste aparelho (IndexedDB do navegador, que aceita muitas fotos).
import type { Lugar, Ponto } from "./lugares";

export type Projeto = {
  id: string;
  nome: string;
  atualizado: number; // milissegundos desde 1970
  lugares: Lugar[];
  area: Ponto[] | null;
  sombra: "fora" | "dentro";
  opacidade: number;
  vista?: { centro: Ponto; zoom: number; pitch: number };
};

const BANCO = "narrativas";
const LOJA = "projetos";

function abrir(): Promise<IDBDatabase> {
  return new Promise((ok, erro) => {
    const r = indexedDB.open(BANCO, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(LOJA, { keyPath: "id" });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => erro(r.error);
  });
}

async function executar<T>(modo: IDBTransactionMode, fn: (loja: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await abrir();
  try {
    return await new Promise<T>((ok, erro) => {
      const req = fn(db.transaction(LOJA, modo).objectStore(LOJA));
      req.onsuccess = () => ok(req.result);
      req.onerror = () => erro(req.error);
    });
  } finally {
    db.close();
  }
}

export const salvarProjeto = (p: Projeto) => executar("readwrite", (l) => l.put(p)).then(() => undefined);
export const lerProjeto = (id: string) => executar<Projeto | undefined>("readonly", (l) => l.get(id));
export const listarProjetos = () => executar<Projeto[]>("readonly", (l) => l.getAll());
export const apagarProjeto = (id: string) => executar("readwrite", (l) => l.delete(id)).then(() => undefined);
