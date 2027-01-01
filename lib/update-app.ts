import { PUSH_SW } from "@/lib/push-client";

/**
 * Força a versão mais nova (Melhores Práticas §4), ignorando cache do
 * navegador: limpa Cache Storage + service workers e recarrega a mesma tela
 * com query param de cache-busting.
 */
export async function updateApp() {
  try {
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
    if ("serviceWorker" in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      // Keep the notifications worker: it caches nothing, and removing it
      // would silently turn off streaming alerts on this device.
      await Promise.all(
        regs.map((r) =>
          r.active?.scriptURL.endsWith(PUSH_SW) ? r.update() : r.unregister()
        )
      );
    }
  } catch {
    // best effort — the cache-busting reload below still runs
  }
  const url = new URL(location.href);
  url.searchParams.set("refresh", String(Date.now()));
  location.replace(url);
}
