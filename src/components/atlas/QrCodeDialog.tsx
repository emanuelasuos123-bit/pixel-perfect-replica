import { useEffect, useRef } from "react";
import { Download, ExternalLink, X } from "lucide-react";

const SITE_URL = "https://pirambu-atlas.lovable.app";
const QR_IMAGE = "/qr/qr-code-pirambu.png";

export function QrCodeDialog({ onClose }: { onClose: () => void }) {
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeButton.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="qr-code-title"
        aria-describedby="qr-code-description"
        onClick={(event) => event.stopPropagation()}
        className="max-h-[calc(100dvh-2rem)] w-full max-w-sm overflow-y-auto overscroll-contain rounded-2xl border border-border bg-card p-5 shadow-2xl animate-in fade-in zoom-in-95 duration-200 sm:p-6"
      >
        <button
          ref={closeButton}
          type="button"
          onClick={onClose}
          aria-label="Fechar QR Code"
          className="sticky top-0 z-10 -mb-11 -mr-2 ml-auto flex h-11 w-11 items-center justify-center rounded-full bg-card/90 text-muted-foreground hover:bg-secondary hover:text-foreground sm:-mr-3"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <p className="pr-10 font-mono text-[10px] uppercase tracking-[0.25em] text-primary">Atlas do Pirambu</p>
        <h2 id="qr-code-title" className="mt-2 pr-10 font-display text-2xl font-semibold">
          Leve o mapa com você
        </h2>
        <p id="qr-code-description" className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Aponte a câmera do celular para o código abaixo para abrir o atlas.
        </p>

        <div className="mx-auto mt-4 w-full max-w-60 rounded-xl bg-primary-foreground p-3 sm:max-w-72">
          <img
            src={QR_IMAGE}
            alt={`QR Code para acessar ${SITE_URL}`}
            width={820}
            height={820}
            className="h-auto w-full"
          />
        </div>
        <p className="mt-3 break-all text-center font-mono text-xs text-muted-foreground">{SITE_URL}</p>

        <a
          href={QR_IMAGE}
          download="qr-code-atlas-pirambu.png"
          className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
        >
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          Baixar QR Code
        </a>
        <a
          href={SITE_URL}
          target="_blank"
          rel="noreferrer"
          className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-full text-sm text-muted-foreground hover:text-foreground"
        >
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
          Abrir o site publicado
        </a>
      </section>
    </div>
  );
}
