import { useEffect, useRef, useState } from "react";
import type { Feature } from "geojson";
import type { GeoJSONSource, Map as MlMap, MapMouseEvent } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

// Editor de narrativas — fatia 1: recorte e sombra.
// A pessoa desenha uma área (contorno livre, retângulo ou círculo) e escolhe sombrear
// tudo o que está fora dela ou só o que está dentro. O mapa continua livre para olhar.
// Base: tiles vetoriais do OpenFreeMap (dados © colaboradores do OpenStreetMap), só o Brasil.

type Modo = "contorno" | "retangulo" | "circulo";
type Sombra = "fora" | "dentro";
type Ponto = [number, number];

const ESTILO = "https://tiles.openfreemap.org/styles/liberty";
// Caixa do Brasil (oeste, sul, leste, norte), com folga pequena.
const BRASIL: [number, number, number, number] = [-74.5, -34.5, -27.5, 6.0];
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

export function Recorte() {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<MlMap | null>(null);
  const [pronto, setPronto] = useState(false);
  const [modo, setModo] = useState<Modo>("contorno");
  const [sombra, setSombra] = useState<Sombra>("fora");
  const [opacidade, setOpacidade] = useState(0.55);
  const [desenhando, setDesenhando] = useState(false);
  const [rascunho, setRascunho] = useState<Ponto[]>([]);
  const [previa, setPrevia] = useState<Ponto | null>(null);
  const [area, setArea] = useState<Ponto[] | null>(null);

  // Os manipuladores do mapa são criados uma vez; os refs entregam o estado atual a eles.
  const ref = useRef({ modo, desenhando, rascunho });
  ref.current = { modo, desenhando, rascunho };

  const concluir = (anel: Ponto[]) => {
    setArea(anel);
    setRascunho([]);
    setPrevia(null);
    setDesenhando(false);
  };

  useEffect(() => {
    let cancelado = false;
    import("maplibre-gl").then((mod) => {
      const ml = (mod as unknown as { default?: typeof mod }).default ?? mod;
      if (cancelado || !el.current) return;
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
        const { modo: md, desenhando: ds, rascunho: rs } = ref.current;
        if (!ds) return;
        const p: Ponto = [e.lngLat.lng, e.lngLat.lat];
        if (md === "contorno") setRascunho([...rs, p]);
        else if (rs.length === 0) setRascunho([p]);
        else concluir(md === "retangulo" ? retangulo(rs[0], p) : circulo(rs[0], p));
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
      map.current?.remove();
      map.current = null;
    };
  }, []);

  // Enquanto desenha: cursor de mira e sem zoom por duplo clique.
  useEffect(() => {
    const m = map.current;
    if (!m || !pronto) return;
    m.getCanvas().style.cursor = desenhando ? "crosshair" : "";
    if (desenhando) m.doubleClickZoom.disable();
    else m.doubleClickZoom.enable();
  }, [desenhando, pronto]);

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
  const dica = !desenhando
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

  return (
    <div className="fixed inset-0 bg-background">
      <div ref={el} className="absolute inset-0" />
      <div className="absolute inset-x-0 bottom-0 z-10 max-h-[70vh] overflow-y-auto rounded-t-2xl border-t border-border bg-card/95 p-4 shadow-xl backdrop-blur md:inset-x-auto md:bottom-auto md:left-4 md:top-4 md:w-80 md:rounded-2xl md:border">
        <h1 className="text-base font-semibold">Recorte e sombra</h1>
        <p className="mt-1 text-xs text-muted-foreground">Desenhe a área sobre a qual você quer falar. Quem olha continua podendo ver o mapa todo.</p>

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

        <p className="mt-3 text-xs leading-relaxed text-muted-foreground" aria-live="polite">{dica}</p>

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
    </div>
  );
}
