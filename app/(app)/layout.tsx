import { Suspense } from "react";
import AuthGate from "@/components/auth-gate";
import BottomNav from "@/components/bottom-nav";
import TrailTracker from "@/components/trail-tracker";

/**
 * Authed area. Estrutura da receita Melhores Práticas v3:
 * conteúdo dentro de #app (max-width), nav FORA do #app —
 * filha direta do <body> para o position:fixed ancorar na janela.
 *
 * Keep this layout free of cookies()/awaits: that's what lets Next prerender
 * the screens so they open instantly. Auth lives in proxy.ts (no cookie →
 * /login) and AuthGate (session expired/revoked → /login).
 */
export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AuthGate />
      <Suspense fallback={null}>
        <TrailTracker />
      </Suspense>
      <div id="app">{children}</div>
      <BottomNav />
    </>
  );
}
