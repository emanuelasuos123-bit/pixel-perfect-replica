import { COR_ICONE, svgIcone } from "./icones";
import { useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2, QrCode } from "lucide-react";
import type { Map as MLMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { places, type Place } from "@/data/atlas";
import { areaFoco, areaFocoAnel, caixaFoco as bounds, caixaLimite, limitarAoAnel } from "@/data/limites";
import { mapStyle } from "./mapStyle";
import { PlacePanel } from "./PlacePanel";
import { Link } from "@tanstack/react-router";
import { Welcome, markWelcomeSeen } from "./Welcome";
import { QrCodeDialog } from "./QrCodeDialog";

// ---- Ajustes de navegação (mude aqui, sem mexer no resto) ----
// Direção da câmera: sempre olhando do território para o mar.
const ORIENTACAO_BASE = -12;
// Quanto o usuário pode girar para cada lado (graus). Com 0 o giro fica travado.
// Girar muito mostraria a visão mar→cidade, que enxerga Fortaleza inteira e pesa.
const GIRO_MAXIMO = 35;
// Inclinação máxima (graus). Valores menores pesam menos.
const INCLINACAO_MAXIMA = 60;
// A inclinação permitida cresce com o zoom: afastado inclina um pouco menos (a vista alcança
// mais longe), aproximado inclina até o máximo. O centro do mapa já fica preso à área de foco.
const INCLINACAO_AFASTADO = 60;
const ZOOM_SEM_INCLINAR = 15.0; // até aqui vale só a inclinação do afastado
const ZOOM_INCLINACAO_TOTAL = 17.2; // a partir daqui, a inclinação máxima
// Zoom máximo: impede aproximar até ver uma única casa.
const ZOOM_MAXIMO = 17.5;
// Zoom ao abrir um lugar: perto o bastante para ver o lugar, longe o bastante para ver a vizinhança.
const ZOOM_LUGAR = 16.3;
const INCLINACAO_LUGAR = 45;
// Folga (em níveis de zoom) abaixo da vista que mostra o limite inteiro. 0 = exatamente essa vista.
const AFASTAMENTO_FOLGA = 0.1;
// Escurecimento da área ao redor do foco (0 = nada, 1 = preto).
const OPACIDADE_ESCURA = 0.62;

const MUNDO: [number, number][] = [[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]];
// Polígono "mundo inteiro" com um buraco no formato da área indicada.
const mascara = (buraco: [number, number][]) => ({
  type: "Feature" as const,
  properties: {},
  geometry: { type: "Polygon" as const, coordinates: [MUNDO, buraco] },
});

export function Atlas() {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<MLMap | null>(null);
  const markers = useRef<Record<string, HTMLDivElement>>({});
  const [active, setActive] = useState<Place | null>(null);
  const selectedId = useRef<string | null>(null);
  const requestVersion = useRef(0);
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenMessage, setFullscreenMessage] = useState<string | null>(null);
  const sliderRef = useRef<HTMLInputElement>(null);
  // Guarda a versão mais recente da ação "tocou no mapa", pois o mapa é criado uma única vez.
  const mapClickRef = useRef<() => void>(() => {});

  const closeWelcome = () => {
    markWelcomeSeen();
    setWelcomeOpen(false);
  };

  useEffect(() => {
    const update = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", update);
    update();
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);

  useEffect(() => {
    if (!fullscreenMessage) return;
    const timer = window.setTimeout(() => setFullscreenMessage(null), 8000);
    return () => window.clearTimeout(timer);
  }, [fullscreenMessage]);

  async function toggleFullscreen() {
    setFullscreenMessage(null);
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen({ navigationUI: "hide" });
      } else {
        setFullscreenMessage("No iPhone, toque em Compartilhar e depois em Adicionar à Tela de Início para abrir o atlas em tela cheia.");
      }
    } catch {
      setFullscreenMessage("O navegador bloqueou a tela cheia. No iPhone, use Compartilhar → Adicionar à Tela de Início.");
    }
  }

  const overview = () =>
    map.current?.fitBounds(bounds, { padding: 60, pitch: 20, bearing: ORIENTACAO_BASE, duration: 1600 });

  useEffect(() => {
    let cancelled = false;
    const created: Marker[] = [];
    import("maplibre-gl").then((mod) => {
      const ml = (mod as unknown as { default?: typeof mod }).default ?? mod;
      if (cancelled || !el.current) return;
      const m = new ml.Map({ container: el.current, style: mapStyle, bounds, maxBounds: caixaLimite, minZoom: 12.5, maxZoom: ZOOM_MAXIMO, fitBoundsOptions: { padding: 60 }, pitch: 20, bearing: ORIENTACAO_BASE, maxPitch: INCLINACAO_MAXIMA, attributionControl: { compact: true } });
      map.current = m;
      // Inclinar pode (dois dedos para cima/baixo no celular; botão direito no computador).
      // Girar fica limitado: a câmera nunca vira para o lado da cidade/mar aberto.
      m.touchZoomRotate.disableRotation();
      // No celular, dois dedos só dão zoom; a inclinação é feita pelo controle na tela (direita).
      m.touchPitch.disable();
      m.on("pitch", () => { if (sliderRef.current) sliderRef.current.value = String(Math.round(m.getPitch())); });
      m.keyboard.disableRotation();
      // Mantém o centro dentro da área de foco e o giro dentro do limite. Aplicado ao SOLTAR o gesto (e não durante o arrasto, o que
      // interromperia a inclinação): o mapa volta suavemente para dentro do permitido.
      m.on("moveend", (e) => {
        // Ignora o fim do movimento causado pelo próprio ajuste (evita repetir sem parar).
        if ((e as unknown as { atlasAjuste?: boolean }).atlasAjuste) return;
        const c = m.getCenter();
        const alvo = limitarAoAnel([c.lng, c.lat], areaFocoAnel);
        const foraDoFoco = Math.abs(alvo[0] - c.lng) > 1e-6 || Math.abs(alvo[1] - c.lat) > 1e-6;
        const b = m.getBearing();
        const giro = Math.min(ORIENTACAO_BASE + GIRO_MAXIMO, Math.max(ORIENTACAO_BASE - GIRO_MAXIMO, b));
        if (foraDoFoco || Math.abs(giro - b) > 0.01) {
          m.easeTo({ ...(foraDoFoco ? { center: alvo } : {}), bearing: giro, duration: 350 }, { atlasAjuste: true });
        }
      });
      // Tocar/clicar no mapa (sem arrastar) fecha o painel. Arrastar apenas move o mapa:
      // o MapLibre não dispara "click" quando houve arrasto.
      m.on("click", (e) => {
        const target = e.originalEvent?.target as HTMLElement | null;
        if (target?.closest?.(".atlas-marker")) return; // clique em um ponto não fecha
        mapClickRef.current();
      });
      // Afastamento máximo = a vista que mostra o limite inteiro (a mesma de "Voltar ao território").
      // Recalculado conforme o tamanho da tela, então vale para celular em pé, deitado e PC.
      const travarAfastamento = () => {
        const zoom = m.cameraForBounds(bounds, { padding: 60 })?.zoom;
        if (zoom !== undefined) m.setMinZoom(Math.max(12.5, zoom - AFASTAMENTO_FOLGA));
      };
      m.on("resize", travarAfastamento);
      let ultimoMaximo = -1;
      const limitarInclinacao = () => {
        const t = Math.min(1, Math.max(0, (m.getZoom() - ZOOM_SEM_INCLINAR) / (ZOOM_INCLINACAO_TOTAL - ZOOM_SEM_INCLINAR)));
        const maximo = INCLINACAO_AFASTADO + t * (INCLINACAO_MAXIMA - INCLINACAO_AFASTADO);
        if (Math.abs(maximo - ultimoMaximo) < 0.5) return;
        ultimoMaximo = maximo;
        m.setMaxPitch(maximo);
      };
      m.on("zoom", limitarInclinacao);
      m.on("load", () => {
        travarAfastamento();
        limitarInclinacao();
        // Área ao redor do foco: escura, mas ainda visível.
        m.addSource("mask", { type: "geojson", data: mascara(areaFocoAnel) });
        m.addLayer({ id: "mask", type: "fill", source: "mask", paint: { "fill-color": "#050a14", "fill-opacity": OPACIDADE_ESCURA } }, "road-labels");
        // Contorno luminoso do limite.
        m.addSource("territory", { type: "geojson", data: areaFoco });
        m.addLayer({ id: "territory-glow", type: "line", source: "territory", paint: { "line-color": "#6cc4ff", "line-width": 8, "line-blur": 8, "line-opacity": 0.35 } });
        m.addLayer({ id: "territory-line", type: "line", source: "territory", paint: { "line-color": "#8fd3ff", "line-width": 1.4 } });

        // Nome da Praia da Leste, deitado sobre o mar, em diagonal, paralelo à praia (acompanha o giro e a inclinação do mapa).
        m.addSource("praia-leste", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [-38.540011, -3.714343] } } });
        m.addLayer({
          id: "praia-leste", type: "symbol", source: "praia-leste",
          layout: {
            "text-field": "PRAIA DA LESTE", "text-font": ["Noto Sans Regular"], "text-letter-spacing": 0.35, "text-max-width": 40, "text-rotate": 25,
            "text-size": ["interpolate", ["linear"], ["zoom"], 12.5, 9, 15, 13, 17.5, 20],
            "text-pitch-alignment": "map", "text-rotation-alignment": "map", "text-allow-overlap": true, "text-ignore-placement": true,
          },
          paint: { "text-color": "#ffffff", "text-opacity": 0.95, "text-halo-color": "rgba(8,60,90,0.5)", "text-halo-width": 0.7, "text-halo-blur": 1 },
        });

        places.forEach((p) => {
          const d = document.createElement("div");
          d.className = "atlas-marker";
          d.dataset["centro"] = String(p.category === "centro");
          if (p.icon) { d.innerHTML = svgIcone(p.icon); d.style.setProperty("--icone", COR_ICONE[p.icon]); }
          d.title = p.name;
          d.setAttribute("aria-label", p.name);
          d.setAttribute("role", "button");
          d.tabIndex = 0;
          d.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(p); } });
          d.addEventListener("click", (e) => { e.stopPropagation(); select(p); });
          markers.current[p.id] = d;
          created.push(new ml.Marker({ element: d, offset: [0, window.matchMedia("(max-width: 767px)").matches ? -17 : -21] }).setLngLat(p.coords).addTo(m));
          // MapLibre define um rótulo genérico ao adicionar o marcador.
          d.setAttribute("aria-label", p.name);
        });
      });
    });
    return () => { cancelled = true; requestVersion.current += 1; created.forEach((x) => x.remove()); map.current?.remove(); map.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // marker visual states
  useEffect(() => {
    places.forEach((p) => {
      const d = markers.current[p.id];
      if (!d) return;
      d.dataset["state"] = active ? (p.id === active.id ? "active" : "dim") : "";
    });
  }, [active]);

  function select(p: Place) {
    requestVersion.current += 1;
    selectedId.current = p.id;
    setActive(p);
    setQrOpen(false);
    const desktop = window.innerWidth >= 768;
    map.current?.flyTo({
      center: p.coords, zoom: ZOOM_LUGAR, pitch: INCLINACAO_LUGAR, bearing: ORIENTACAO_BASE - 8, duration: 2000, essential: true,
      padding: desktop ? { right: window.innerWidth * 0.4, left: 0, top: 0, bottom: 0 } : { bottom: window.innerHeight * 0.5, top: 0, left: 0, right: 0 },
    });
  }

  function close() {
    requestVersion.current += 1;
    selectedId.current = null;
    setActive(null);
    map.current?.easeTo({ padding: { top: 0, bottom: 0, left: 0, right: 0 }, duration: 0 });
    overview();
  }

  // Toque no mapa: se houver painel aberto, fecha (igual ao X).
  mapClickRef.current = () => {
    if (selectedId.current) close();
  };

  return (
    <div className="fixed inset-0 overflow-hidden bg-background">
      <div className="absolute inset-0"><div ref={el} className="h-full w-full" /></div>

      {/* Degradê no topo: mantém o título legível sobre o mapa claro */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-[5] h-44 bg-gradient-to-b from-[#0a1830]/85 via-[#0a1830]/40 to-transparent" />

      {/* Assinatura */}
      <p className="pointer-events-none absolute bottom-[max(0.5rem,env(safe-area-inset-bottom))] left-3 z-10 font-mono text-[10px] uppercase tracking-[0.2em] text-white/75 [text-shadow:0_1px_4px_rgba(0,0,0,0.9)] md:left-6 md:text-[11px]">
        Feito por Emanuel Sousa
      </p>

      {/* Cabeçalho e acesso ao QR Code */}
      <div className="pointer-events-none absolute left-4 top-[max(1rem,env(safe-area-inset-top))] z-10 flex max-w-[calc(100%-5rem)] flex-col gap-2 md:left-6 md:top-[max(1.5rem,env(safe-area-inset-top))] md:max-w-[calc(100%-3rem)] md:gap-3">
        <div className="[text-shadow:0_1px_8px_rgba(0,0,0,0.85)]">
          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-primary">Mapa exemplar · Cybercartografia</p>
          <h1 className="font-display text-[1.75rem] font-semibold leading-tight md:text-4xl"><span className="md:hidden">Grande Pirambu</span><span className="hidden md:inline">Comunidade do Grande Pirambu</span></h1>
          <p className="text-sm font-medium text-foreground">Atlas do território, dos moradores e das histórias.</p>
        </div>
        <div className="pointer-events-auto flex gap-2">
          <Link
            to="/"
            className="glass flex min-h-11 items-center rounded-full px-4 text-xs font-semibold hover:text-primary"
          >
            ← Meus mapas
          </Link>
          <button
            type="button"
            onClick={() => setQrOpen(true)}
            aria-haspopup="dialog"
            className="glass flex min-h-11 items-center gap-2 rounded-full px-4 text-xs font-semibold text-accent ring-1 ring-accent/70 hover:text-foreground"
          >
            <QrCode className="h-4 w-4" aria-hidden="true" />
            QR Code
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className={`absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-4 z-10 flex-col items-start gap-2 md:left-6 ${active ? "hidden md:flex" : "flex"}`}>
        <div className="flex items-center gap-2">
          <button type="button" onClick={close} className="glass min-h-11 rounded-full px-4 text-xs font-medium hover:text-primary">Voltar ao território</button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? "Sair da tela cheia" : "Abrir em tela cheia"}
            title={isFullscreen ? "Sair da tela cheia" : "Tela cheia"}
            className="glass flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:text-primary"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" aria-hidden="true" /> : <Maximize2 className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {fullscreenMessage && (
        <p role="status" className="glass absolute bottom-[calc(max(1.5rem,env(safe-area-inset-bottom))+3.5rem)] left-4 right-4 z-20 rounded-xl px-4 py-3 text-xs leading-relaxed md:left-6 md:right-auto md:max-w-sm">
          {fullscreenMessage}
        </p>
      )}

      {/* Controle de inclinação (2.5D): funciona no celular e no computador */}
      <div className="glass absolute right-4 top-[calc(max(1rem,env(safe-area-inset-top))+3.25rem)] z-10 flex w-11 flex-col items-center gap-1 rounded-full py-2 md:right-6 md:top-[calc(max(1.5rem,env(safe-area-inset-top))+3.25rem)]">
        <span className="text-[10px] font-semibold leading-none">2.5D</span>
        <input
          type="range"
          min={0}
          max={INCLINACAO_MAXIMA}
          step={1}
          ref={sliderRef}
          defaultValue={20}
          aria-label="Inclinação do mapa"
          onChange={(e) => map.current?.easeTo({ pitch: Number(e.target.value), duration: 0 })}
          className="h-28 w-6 cursor-pointer accent-[#6cc4ff] [direction:rtl] [writing-mode:vertical-lr]"
        />
      </div>

      {/* Botão para rever as boas-vindas / sobre o projeto */}
      <button
        onClick={() => setWelcomeOpen(true)}
        aria-label="Sobre o projeto"
        className="glass absolute right-4 top-[max(1rem,env(safe-area-inset-top))] z-10 flex h-11 w-11 items-center justify-center rounded-full text-sm font-semibold hover:text-primary md:right-6 md:top-[max(1.5rem,env(safe-area-inset-top))]"
      >
        ?
      </button>

      {active && <PlacePanel key={active.id} place={active} onClose={close} />}

      {welcomeOpen && <Welcome onClose={closeWelcome} />}
      {qrOpen && <QrCodeDialog onClose={() => setQrOpen(false)} />}
    </div>
  );
}
