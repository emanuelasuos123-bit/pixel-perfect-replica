import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Feature } from "geojson";
import type { GeoJSONSource, Map as MlMap, Marker, MapMouseEvent } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { COR_ICONE, svgIcone } from "@/components/atlas/icones";
import { Link } from "@tanstack/react-router";
import { PainelLugar } from "./PainelLugar";
import { lerProjeto, salvarProjeto } from "./projetos";
import { BRASIL, dentroDoBrasil, lerCoordenada, novoId, type Lugar, type Ponto } from "./lugares";

// Editor de narrativas.
//  - Aba "Área": desenhar uma área (contorno, retângulo ou círculo) e sombrear fora ou dentro.
//  - Aba "Lugares": colocar ícones no mapa e preencher o painel de cada um.
//  - Busca de lugares do Brasil (Nominatim, do OpenStreetMap).
// Base: tiles vetoriais do OpenFreeMap (dados © colaboradores do OpenStreetMap), só o Brasil.
// O projeto é salvo sozinho neste aparelho (IndexedDB) e reaberto em "Meus mapas".

type Modo = "contorno" | "retangulo" | "circulo";
type Sombra = "fora" | "dentro";
type Aba = "area" | "lugares";
type Resultado = { nome: string; lat: number; lng: number; caixa: [number, number, number, number] | null };

const ESTILO = "https://tiles.openfreemap.org/styles/liberty";
const MUNDO: Ponto[] = [[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]];
const VAZIO = { type: "FeatureCollection" as const, features: [] };

function retangulo(a: Ponto, b: Ponto): Ponto[] {
  return [[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [a[0], b[1]], [a[0], a[1]]];
}

// Círculo no globo: distância entre o centro e o ponto clicado vira o raio.
function circulo(c: Ponto, p: Ponto, n = 72): Ponto[] {
  const R = 6371008.8;
  const rad = Math.PI / 180;
  const dLat = (p[1] - c[1]) * rad;
  const dLng = (p[0] - c[0]) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(c[1] * rad) * Math.cos(p[1] * rad) * Math.sin(dLng / 2) ** 2;
  const ang = (2 * R * Math.asin(Math.min(1, Math.sqrt(a)))) / R;
  const lat1 = c[1] * rad;
  const lng1 = c[0] * rad;
  const pts: Ponto[] = [];
  for (let i = 0; i < n; i++) {
    const b = (2 * Math.PI * i) / n;
    const lat2 = Math.asin(Math.sin(lat1) * Math.cos(ang) + Math.cos(lat1) * Math.sin(ang) * Math.cos(b));
    const lng2 = lng1 + Math.atan2(Math.sin(b) * Math.sin(ang) * Math.cos(lat1), Math.cos(ang) - Math.sin(lat1) * Math.sin(lat2));
    pts.push([lng2 / rad, lat2 / rad]);
  }
  pts.push(pts[0]);
  return pts;
}

const fechar = (pts: Ponto[]): Ponto[] => [...pts, pts[0]];

export function Recorte({ mapaId }: { mapaId?: string }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<MlMap | null>(null);
  const mlRef = useRef<typeof import("maplibre-gl") | null>(null);
  const marcadores = useRef<Map<string, Marker>>(new Map());
  const [pronto, setPronto] = useState(false);
  const [aba, setAba] = useState<Aba>("area");

  // área
  const [modo, setModo] = useState<Modo>("contorno");
  const [sombra, setSombra] = useState<Sombra>("fora");
  const [opacidade, setOpacidade] = useState(0.55);
  const [desenhando, setDesenhando] = useState(false);
  const [rascunho, setRascunho] = useState<Ponto[]>([]);
  const [previa, setPrevia] = useState<Ponto | null>(null);
  const [area, setArea] = useState<Ponto[] | null>(null);

  // lugares
  const [lugares, setLugares] = useState<Lugar[]>([]);
  const [selecionado, setSelecionado] = useState<string | null>(null);
  const [adicionando, setAdicionando] = useState(false);

  // projeto (guardado neste aparelho)
  const idProjeto = useRef(mapaId ?? novoId());
  const [nome, setNome] = useState("Meu mapa");
  const [carregado, setCarregado] = useState(!mapaId);
  const [salvo, setSalvo] = useState<"" | "salvando" | "salvo" | "erro">("");

  // busca
  const [busca, setBusca] = useState("");
  const [resultados, setResultados] = useState<Resultado[] | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [erroBusca, setErroBusca] = useState("");

  // Os manipuladores do mapa são criados uma vez; o ref entrega o estado atual a eles.
  const ref = useRef({ modo, desenhando, rascunho, adicionando, total: lugares.length });
  ref.current = { modo, desenhando, rascunho, adicionando, total: lugares.length };
  const selecionarRef = useRef<(id: string) => void>(() => {});
  selecionarRef.current = (id) => {
    setSelecionado(id);
    setAba("lugares");
  };

  const concluir = (anel: Ponto[]) => {
    setArea(anel);
    setRascunho([]);
    setPrevia(null);
    setDesenhando(false);
  };

  useEffect(() => {
    let cancelado = false;
    const marcas = marcadores.current;
    import("maplibre-gl").then((mod) => {
      const ml = (mod as unknown as { default?: typeof mod }).default ?? mod;
      if (cancelado || !el.current) return;
      mlRef.current = ml;
      const m = new ml.Map({
        container: el.current,
        style: ESTILO,
        bounds: BRASIL,
        maxBounds: [[BRASIL[0] - 3, BRASIL[1] - 3], [BRASIL[2] + 3, BRASIL[3] + 3]],
        minZoom: 3,
        maxZoom: 18,
        pitch: 35,
        attributionControl: { compact: true },
      });
      map.current = m;
      m.addControl(new ml.NavigationControl({ visualizePitch: true }), "top-right");
      m.on("load", () => {
        m.addSource("rec-mascara", { type: "geojson", data: VAZIO });
        m.addSource("rec-rascunho", { type: "geojson", data: VAZIO });
        m.addLayer({ id: "rec-mascara", type: "fill", source: "rec-mascara", paint: { "fill-color": "#0b1424", "fill-opacity": 0.55 } });
        m.addLayer({
          id: "rec-contorno", type: "line", source: "rec-mascara",
          paint: { "line-color": "#ffffff", "line-width": 2.5, "line-dasharray": [2, 1.5] },
        });
        m.addLayer({
          id: "rec-rascunho-linha", type: "line", source: "rec-rascunho", filter: ["==", ["geometry-type"], "LineString"],
          paint: { "line-color": "#ffffff", "line-width": 2.5, "line-dasharray": [2, 1.5] },
        });
        m.addLayer({
          id: "rec-rascunho-ponto", type: "circle", source: "rec-rascunho", filter: ["==", ["geometry-type"], "Point"],
          paint: { "circle-radius": 5, "circle-color": "#ffffff", "circle-stroke-color": "#1a8fa5", "circle-stroke-width": 2 },
        });
        setPronto(true);
      });
      m.on("click", (e: MapMouseEvent) => {
        const { modo: md, desenhando: ds, rascunho: rs, adicionando: ad, total } = ref.current;
        const p: Ponto = [e.lngLat.lng, e.lngLat.lat];
        if (ds) {
          if (md === "contorno") setRascunho([...rs, p]);
          else if (rs.length === 0) setRascunho([p]);
          else concluir(md === "retangulo" ? retangulo(rs[0], p) : circulo(rs[0], p));
          return;
        }
        if (ad) {
          const l: Lugar = {
            id: novoId(), nome: `Lugar ${total + 1}`, coords: p, icone: "ponto",
            foto: null, carrossel: [], importancia: "", historia: "", fontes: [],
          };
          setLugares((ls) => [...ls, l]);
          setSelecionado(l.id);
          setAdicionando(false);
        }
      });
      m.on("dblclick", (e: MapMouseEvent) => {
        const { modo: md, desenhando: ds, rascunho: rs } = ref.current;
        if (!ds || md !== "contorno") return;
        e.preventDefault();
        // o duplo clique já somou um ponto repetido: tira antes de fechar
        const pts = rs.slice(0, -1);
        if (pts.length >= 3) concluir(fechar(pts));
      });
      m.on("mousemove", (e: MapMouseEvent) => {
        const { modo: md, desenhando: ds, rascunho: rs } = ref.current;
        if (ds && md !== "contorno" && rs.length === 1) setPrevia([e.lngLat.lng, e.lngLat.lat]);
      });
    });
    return () => {
      cancelado = true;
      marcas.forEach((mk) => mk.remove());
      marcas.clear();
      map.current?.remove();
      map.current = null;
    };
  }, []);

  // Mira no cursor enquanto desenha ou coloca ícone; sem zoom por duplo clique ao desenhar.
  useEffect(() => {
    const m = map.current;
    if (!m || !pronto) return;
    m.getCanvas().style.cursor = desenhando || adicionando ? "crosshair" : "";
    if (desenhando) m.doubleClickZoom.disable();
    else m.doubleClickZoom.enable();
  }, [desenhando, adicionando, pronto]);

  // Sombra: fora = o mundo com um buraco no formato da área; dentro = só a área.
  useEffect(() => {
    const m = map.current;
    if (!m || !pronto) return;
    const src = m.getSource("rec-mascara") as GeoJSONSource;
    if (!area) src.setData(VAZIO);
    else {
      const coordinates = sombra === "fora" ? [MUNDO, area] : [area];
      src.setData({ type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates } });
    }
    m.setPaintProperty("rec-mascara", "fill-opacity", opacidade);
  }, [area, sombra, opacidade, pronto]);

  // Rascunho: pontos já clicados e a prévia da forma enquanto o mouse se move.
  useEffect(() => {
    const m = map.current;
    if (!m || !pronto) return;
    const feicoes: Feature[] = rascunho.map((p) => ({ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: p } }));
    let linha: Ponto[] = rascunho;
    if (modo === "retangulo" && rascunho.length === 1 && previa) linha = retangulo(rascunho[0], previa);
    if (modo === "circulo" && rascunho.length === 1 && previa) linha = circulo(rascunho[0], previa);
    if (linha.length >= 2) feicoes.push({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: linha } });
    (m.getSource("rec-rascunho") as GeoJSONSource).setData({ type: "FeatureCollection", features: feicoes });
  }, [rascunho, previa, modo, pronto]);

  // Marcadores dos lugares: criados, atualizados e removidos conforme a lista muda.
  const assinatura = lugares.map((l) => `${l.id}|${l.icone}|${l.nome}|${l.coords[0]},${l.coords[1]}`).join("§");
  useEffect(() => {
    const m = map.current;
    const ml = mlRef.current;
    if (!m || !ml || !pronto) return;
    const vivos = new Set(lugares.map((l) => l.id));
    marcadores.current.forEach((mk, id) => {
      if (!vivos.has(id)) {
        mk.remove();
        marcadores.current.delete(id);
      }
    });
    lugares.forEach((l) => {
      let mk = marcadores.current.get(l.id);
      if (!mk) {
        const d = document.createElement("div");
        d.className = "atlas-marker";
        d.dataset["centro"] = "false";
        d.setAttribute("role", "button");
        d.tabIndex = 0;
        d.addEventListener("click", (e) => {
          e.stopPropagation();
          selecionarRef.current(l.id);
        });
        d.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            selecionarRef.current(l.id);
          }
        });
        const novo = new ml.Marker({
          element: d,
          draggable: true,
          offset: [0, window.matchMedia("(max-width: 767px)").matches ? -17 : -21],
        })
          .setLngLat(l.coords)
          .addTo(m);
        novo.on("dragend", () => {
          const p = novo.getLngLat();
          setLugares((ls) => ls.map((x) => (x.id === l.id ? { ...x, coords: [p.lng, p.lat] } : x)));
        });
        marcadores.current.set(l.id, novo);
        mk = novo;
      }
      mk.setLngLat(l.coords);
      const d = mk.getElement();
      d.innerHTML = svgIcone(l.icone);
      d.style.setProperty("--icone", COR_ICONE[l.icone]);
      d.title = l.nome;
      d.setAttribute("aria-label", l.nome);
      d.dataset["state"] = l.id === selecionado ? "active" : "";
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pronto, assinatura, selecionado]);

  // Abre um projeto guardado (quando a página vem de "Meus mapas").
  useEffect(() => {
    if (!pronto || !mapaId) return;
    let vivo = true;
    lerProjeto(mapaId)
      .then((p) => {
        if (!vivo) return;
        if (p) {
          setNome(p.nome);
          setLugares(p.lugares);
          setArea(p.area);
          setSombra(p.sombra);
          setOpacidade(p.opacidade);
          if (p.vista) map.current?.jumpTo({ center: p.vista.centro, zoom: p.vista.zoom, pitch: p.vista.pitch });
        }
        setCarregado(true);
      })
      .catch(() => {
        if (vivo) setCarregado(true);
      });
    return () => {
      vivo = false;
    };
  }, [pronto, mapaId]);

  // Salva sozinho, um instante depois da última mudança (só quando já há algo no mapa).
  useEffect(() => {
    if (!carregado || (lugares.length === 0 && !area)) return;
    setSalvo("salvando");
    const t = window.setTimeout(() => {
      const m = map.current;
      const c = m?.getCenter();
      salvarProjeto({
        id: idProjeto.current,
        nome: nome.trim() || "Meu mapa",
        atualizado: Date.now(),
        lugares,
        area,
        sombra,
        opacidade,
        vista: m && c ? { centro: [c.lng, c.lat], zoom: m.getZoom(), pitch: m.getPitch() } : undefined,
      })
        .then(() => {
          setSalvo("salvo");
          // se a página for recarregada, volta para este mesmo mapa
          if (!mapaId) window.history.replaceState(null, "", `/editor?mapa=${idProjeto.current}`);
        })
        .catch(() => setSalvo("erro"));
    }, 800);
    return () => window.clearTimeout(t);
  }, [carregado, lugares, area, sombra, opacidade, nome, mapaId]);

  const mudarLugar = (id: string, parcial: Partial<Lugar>) =>
    setLugares((ls) => ls.map((l) => (l.id === id ? { ...l, ...parcial } : l)));

  const trocarAba = (a: Aba) => {
    setAba(a);
    setDesenhando(false);
    setRascunho([]);
    setPrevia(null);
    setAdicionando(false);
  };

  const comecar = () => {
    setArea(null);
    setRascunho([]);
    setPrevia(null);
    setDesenhando(true);
  };
  const cancelar = () => {
    setRascunho([]);
    setPrevia(null);
    setDesenhando(false);
  };

  // Busca de lugares do Brasil: só ao enviar (o serviço pede uso leve, sem autocompletar).
  const buscar = async (ev: FormEvent) => {
    ev.preventDefault();
    const q = busca.trim();
    if (q.length < 3) return;
    const c = lerCoordenada(q);
    if (c) {
      if (!dentroDoBrasil(c.lat, c.lng)) {
        setResultados(null);
        setErroBusca("Essa coordenada está fora do Brasil. Use latitude e longitude, por exemplo: -3.710877, -38.551330.");
        return;
      }
      setErroBusca("");
      setResultados(null);
      map.current?.flyTo({ center: [c.lng, c.lat], zoom: 16, duration: 1200 });
      return;
    }
    setBuscando(true);
    setErroBusca("");
    try {
      const r = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=br&limit=5&accept-language=pt-BR&q=${encodeURIComponent(q)}`,
      );
      if (!r.ok) throw new Error();
      const dados = (await r.json()) as { display_name: string; lat: string; lon: string; boundingbox?: string[] }[];
      setResultados(
        dados.map((d) => {
          const bb = d.boundingbox?.map(Number);
          return {
            nome: d.display_name,
            lat: Number(d.lat),
            lng: Number(d.lon),
            // boundingbox vem como [sul, norte, oeste, leste]
            caixa: bb && bb.length === 4 && bb.every(Number.isFinite) ? [bb[2], bb[0], bb[3], bb[1]] : null,
          };
        }),
      );
    } catch {
      setResultados(null);
      setErroBusca("Não consegui buscar agora. Tente de novo em instantes.");
    } finally {
      setBuscando(false);
    }
  };

  const irPara = (r: Resultado) => {
    const m = map.current;
    if (!m) return;
    if (r.caixa) m.fitBounds([[r.caixa[0], r.caixa[1]], [r.caixa[2], r.caixa[3]]], { padding: 40, maxZoom: 16, duration: 1200 });
    else m.flyTo({ center: [r.lng, r.lat], zoom: 14, duration: 1200 });
    setResultados(null);
  };

  const atual = lugares.find((l) => l.id === selecionado) ?? null;

  const dicaArea = !desenhando
    ? area
      ? "Área definida. Você pode mudar a sombra, desenhar de novo ou continuar navegando."
      : "Escolha a forma e toque em “Desenhar área”."
    : modo === "contorno"
      ? `Toque no mapa para marcar os pontos (${rascunho.length}). Feche com duplo toque ou no botão.`
      : rascunho.length === 0
        ? modo === "retangulo" ? "Toque no primeiro canto." : "Toque no centro do círculo."
        : modo === "retangulo" ? "Toque no canto oposto." : "Toque num ponto da borda para definir o raio.";

  const botao = (ativo: boolean) =>
    `min-h-11 flex-1 rounded-lg border px-2 text-sm transition-colors ${ativo ? "border-primary bg-primary/15 font-semibold text-primary" : "border-border bg-background hover:bg-muted"}`;
  const aba_ = (ativa: boolean) =>
    `min-h-11 flex-1 border-b-2 px-2 text-sm ${ativa ? "border-primary font-semibold text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`;

  return (
    <div className="fixed inset-0 bg-background">
      <div ref={el} className="absolute inset-0" />

      <form onSubmit={buscar} role="search" className="absolute left-3 right-16 top-3 z-20 md:left-[21rem] md:right-auto md:w-96">
        <div className="flex gap-2 rounded-xl border border-border bg-card/95 p-1.5 shadow-lg backdrop-blur">
          <label htmlFor="busca" className="sr-only">Procure um lugar do Brasil ou digite uma coordenada (latitude, longitude)</label>
          <input
            id="busca"
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Procure um lugar ou cole uma coordenada"
            className="min-h-11 w-full rounded-lg bg-transparent px-3 text-sm outline-none"
          />
          <button type="submit" disabled={buscando || busca.trim().length < 3} className="min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50">
            {buscando ? "…" : "Buscar"}
          </button>
        </div>
        {erroBusca && <p className="mt-1 rounded-lg bg-card/95 px-3 py-2 text-xs text-destructive shadow" role="status">{erroBusca}</p>}
        {resultados && (
          <ul className="mt-1 max-h-64 overflow-y-auto rounded-xl border border-border bg-card/95 shadow-lg backdrop-blur">
            {resultados.length === 0 && <li className="px-3 py-3 text-sm text-muted-foreground">Nenhum lugar encontrado.</li>}
            {resultados.map((r, i) => (
              <li key={i}>
                <button type="button" onClick={() => irPara(r)} className="min-h-11 w-full px-3 py-2 text-left text-sm hover:bg-muted">{r.nome}</button>
              </li>
            ))}
          </ul>
        )}
      </form>

      <div className="absolute inset-x-0 bottom-0 z-10 max-h-[70vh] overflow-y-auto rounded-t-2xl border-t border-border bg-card/95 p-4 shadow-xl backdrop-blur md:inset-x-auto md:bottom-auto md:left-4 md:top-4 md:max-h-[calc(100vh-2rem)] md:w-80 md:rounded-2xl md:border">
        <div className="flex items-center gap-2">
          <Link to="/" className="flex min-h-11 items-center text-xs text-muted-foreground hover:text-foreground">← Meus mapas</Link>
          <span className="ml-auto text-[11px] text-muted-foreground" role="status">
            {salvo === "salvando" ? "Salvando…" : salvo === "salvo" ? "Salvo neste aparelho" : salvo === "erro" ? "Não consegui salvar" : ""}
          </span>
        </div>
        <label className="sr-only" htmlFor="nome-mapa">Nome do mapa</label>
        <input
          id="nome-mapa"
          type="text"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          className="mb-2 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm font-semibold"
        />
        <div className="flex border-b border-border" role="tablist" aria-label="Ferramentas">
          <button type="button" role="tab" aria-selected={aba === "area"} onClick={() => trocarAba("area")} className={aba_(aba === "area")}>Área</button>
          <button type="button" role="tab" aria-selected={aba === "lugares"} onClick={() => trocarAba("lugares")} className={aba_(aba === "lugares")}>Lugares ({lugares.length})</button>
        </div>

        {aba === "area" && (
          <div role="tabpanel">
            <p className="mt-3 text-xs text-muted-foreground">Desenhe a área sobre a qual você quer falar. Quem olha continua podendo ver o mapa todo.</p>

            <div className="mt-3 flex gap-2" role="group" aria-label="Forma da área">
              {(["contorno", "retangulo", "circulo"] as Modo[]).map((k) => (
                <button key={k} type="button" disabled={desenhando} onClick={() => setModo(k)} aria-pressed={modo === k} className={botao(modo === k)}>
                  {k === "contorno" ? "Contorno" : k === "retangulo" ? "Retângulo" : "Círculo"}
                </button>
              ))}
            </div>

            <div className="mt-2 flex gap-2" role="group" aria-label="Onde sombrear">
              <button type="button" onClick={() => setSombra("fora")} aria-pressed={sombra === "fora"} className={botao(sombra === "fora")}>Sombrear fora</button>
              <button type="button" onClick={() => setSombra("dentro")} aria-pressed={sombra === "dentro"} className={botao(sombra === "dentro")}>Sombrear dentro</button>
            </div>

            <label className="mt-3 block text-xs font-medium" htmlFor="opacidade">Intensidade da sombra</label>
            <input id="opacidade" type="range" min={0.1} max={0.9} step={0.05} value={opacidade} onChange={(e) => setOpacidade(Number(e.target.value))} className="mt-1 w-full" />

            <p className="mt-3 text-xs leading-relaxed text-muted-foreground" aria-live="polite">{dicaArea}</p>

            <div className="mt-3 flex flex-wrap gap-2">
              {!desenhando ? (
                <>
                  <button type="button" onClick={comecar} className="min-h-11 flex-1 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground">
                    {area ? "Desenhar de novo" : "Desenhar área"}
                  </button>
                  {area && (
                    <button type="button" onClick={() => setArea(null)} className="min-h-11 rounded-lg border border-border px-3 text-sm hover:bg-muted">Limpar</button>
                  )}
                </>
              ) : (
                <>
                  {modo === "contorno" && (
                    <>
                      <button type="button" disabled={rascunho.length < 3} onClick={() => concluir(fechar(rascunho))} className="min-h-11 flex-1 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground disabled:opacity-50">Fechar contorno</button>
                      <button type="button" disabled={rascunho.length === 0} onClick={() => setRascunho(rascunho.slice(0, -1))} className="min-h-11 rounded-lg border border-border px-3 text-sm hover:bg-muted disabled:opacity-50">Desfazer ponto</button>
                    </>
                  )}
                  <button type="button" onClick={cancelar} className="min-h-11 rounded-lg border border-border px-3 text-sm hover:bg-muted">Cancelar</button>
                </>
              )}
            </div>
          </div>
        )}

        {aba === "lugares" && (
          <div role="tabpanel" className="mt-3">
            {atual ? (
              <PainelLugar
                key={atual.id}
                lugar={atual}
                onChange={(p) => mudarLugar(atual.id, p)}
                onExcluir={() => {
                  setLugares((ls) => ls.filter((l) => l.id !== atual.id));
                  setSelecionado(null);
                }}
                onFechar={() => setSelecionado(null)}
                onCoordenada={(c) => {
                  mudarLugar(atual.id, { coords: c });
                  const m = map.current;
                  if (m) m.flyTo({ center: c, zoom: Math.max(m.getZoom(), 15), duration: 1000 });
                }}
              />
            ) : (
              <>
                <p className="text-xs text-muted-foreground">Coloque um ícone em cada lugar da sua narrativa e conte a história dele. Dá para arrastar o ícone depois.</p>
                <button
                  type="button"
                  onClick={() => setAdicionando((v) => !v)}
                  aria-pressed={adicionando}
                  className={`mt-3 min-h-11 w-full rounded-lg px-3 text-sm font-semibold ${adicionando ? "border border-primary bg-primary/15 text-primary" : "bg-primary text-primary-foreground"}`}
                >
                  {adicionando ? "Toque no mapa para colocar (cancelar)" : "Colocar ícone no mapa"}
                </button>
                {lugares.length > 0 && (
                  <ul className="mt-3 space-y-1.5">
                    {lugares.map((l) => (
                      <li key={l.id}>
                        <button type="button" onClick={() => setSelecionado(l.id)} className="flex min-h-11 w-full items-center gap-3 rounded-lg border border-border bg-background px-3 text-left text-sm hover:bg-muted">
                          <span aria-hidden="true" style={{ color: COR_ICONE[l.icone] }} dangerouslySetInnerHTML={{ __html: svgIcone(l.icone) }} />
                          <span className="truncate">{l.nome || "Sem nome"}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>
        )}

        <p className="mt-4 border-t border-border pt-3 text-[11px] leading-relaxed text-muted-foreground">
          Seu mapa é salvo sozinho neste aparelho e aparece em “Meus mapas”. Se você limpar os dados do navegador, ele se perde.
        </p>
      </div>
    </div>
  );
}
