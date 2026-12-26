import { useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";

const ENTRY_SELECTOR = 'script[type="module"][src*="/assets/"]';
const CHECK_INTERVAL_MS = 5 * 60 * 1000;
const FOCUS_THROTTLE_MS = 30 * 1000;

export function extractEntryFromHtml(html: string): string | null {
  const match =
    html.match(/<script\b[^>]*type=["']module["'][^>]*src=["']([^"']*\/assets\/[^"']+)["']/i) ??
    html.match(/<script\b[^>]*src=["']([^"']*\/assets\/[^"']+)["'][^>]*type=["']module["']/i);
  if (!match) return null;
  try {
    return new URL(match[1], "http://local").pathname;
  } catch {
    return match[1];
  }
}

export function currentEntryPath(doc: Document = document): string | null {
  const src = doc.querySelector<HTMLScriptElement>(ENTRY_SELECTOR)?.getAttribute("src");
  if (!src) return null;
  try {
    return new URL(src, window.location.href).pathname;
  } catch {
    return src;
  }
}

export async function isNewVersionAvailable(fetchImpl: typeof fetch = fetch): Promise<boolean> {
  const current = currentEntryPath();
  if (!current) return false;
  try {
    const res = await fetchImpl("/", { cache: "no-store", credentials: "same-origin" });
    if (!res.ok) return false;
    const latest = extractEntryFromHtml(await res.text());
    return latest !== null && latest !== current;
  } catch {
    return false;
  }
}

/** Banner padrão Darckware (APP_UPDATE_BANNER_STANDARD.md) fixo no canto superior direito. */
export function NewVersionBanner() {
  const [available, setAvailable] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const lastCheckRef = useRef(0);

  useEffect(() => {
    let mounted = true;
    const check = async (force = false) => {
      const now = Date.now();
      if (!force && now - lastCheckRef.current < FOCUS_THROTTLE_MS) return;
      lastCheckRef.current = now;
      if (await isNewVersionAvailable()) {
        if (mounted) setAvailable(true);
      }
    };

    const timer = window.setInterval(() => void check(true), CHECK_INTERVAL_MS);
    const onVisibility = () => {
      if (document.visibilityState === "visible") void check(false);
    };
    const onFocus = () => void check(false);

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", onFocus);

    return () => {
      mounted = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  if (!available || dismissed) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-3 right-3 top-3 z-[90] flex items-start gap-3 rounded-[14px] border border-violet-500/45 bg-surface/95 p-3.5 text-sm shadow-2xl backdrop-blur-md sm:left-auto sm:right-4 sm:top-4 sm:w-[min(380px,calc(100vw-2rem))]"
    >
      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.8)]" />
      <div className="min-w-0 flex-1">
        <p className="m-0 font-semibold leading-snug text-text">Nova versão disponível</p>
        <p className="m-0 mt-0.5 text-xs leading-relaxed text-muted">
          Há uma nova versão do Duplica. Recarregue a página para continuar com os dados atualizados.
        </p>
        <div className="mt-2.5 flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-500"
          >
            <RefreshCw size={14} />
            Recarregar
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="rounded-lg px-2.5 py-1.5 text-xs text-muted hover:bg-surface-soft"
          >
            Agora não
          </button>
        </div>
      </div>
    </div>
  );
}
