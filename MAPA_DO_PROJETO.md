# 🗺️ MAPA_DO_PROJETO — WatchList

> Cole este arquivo no começo de um chat novo. Use a tabela pra ir DIRETO no
> arquivo certo, sem reler o projeto todo.

**Stack:** Next.js 16 (App Router, TS) · Tailwind v4 · shadcn/ui · Supabase (auth + Postgres/RLS) · React Query · Zod · TMDB API · Vercel
**Versão atual:** v1.37.0 (2027-01-01) — definida em `lib/config.ts`

## Onde mexo pra…

| Funcionalidade | Arquivo |
|---|---|
| **Versão do app / regras de negócio / helpers de imagem TMDB** | `lib/config.ts` |
| Cores / tema / layout PWA (receita v3: body, tabs, safe-area) | `app/globals.css` |
| Meta tags PWA (viewport, theme-color, apple-*) | `app/layout.tsx` |
| Manifest PWA | `app/manifest.ts` |
| Ícones do app | `public/icons/` (gerados; fundo sólido #0c111b) |
| **Tela Home** (abas TV Shows/Movies/Must Watch em grade de 4: Up Next, Want to Watch, Upcoming Movies) | `app/(app)/page.tsx` |
| Tela de loading (splash de marca, cold start + `app/(app)/loading.tsx`) | `components/app-splash.tsx` |
| Indicador de carregamento ao lado de WatchList na abertura e na Home | `components/load-indicator.tsx` |
| **Tela Busca** | `app/(app)/search/page.tsx` |
| Listas recolhidas de lançamentos recentes (Busca) | `components/recent-releases.tsx` |
| **Tela My List** (filtro Progress + sort, estilo TV Time) | `app/(app)/library/page.tsx` |
| **Tela Profile** (stats, sign out, botão Atualizar, footer versão) | `app/(app)/profile/page.tsx` |
| **Detalhe de filme** (sinopse, elenco, Want to Watch/Watched) | `app/(app)/movie/[id]/page.tsx` |
| **Detalhe de série** (status, progresso, temporadas) | `app/(app)/tv/[id]/page.tsx` |
| **Episódios de uma temporada** (marcar assistido / mark all) | `app/(app)/tv/[id]/season/[season]/page.tsx` |
| Login / criar conta | `app/login/page.tsx` |
| Guard de auth: sem cookie de sessão → /login (ex-middleware) | `proxy.ts` |
| Guard de auth: sessão vencida/encerrada → limpa o cache e vai p/ /login | `components/auth-gate.tsx` |
| Renova a validade do cookie de sessão pelo servidor | `app/api/session/route.ts` |
| Limpar dados salvos no aparelho (troca de conta / sign out) | `lib/query-cache.ts` |
| Callback de confirmação de email | `app/auth/callback/route.ts` |
| **Chamadas ao TMDB (server, key escondida)** | `lib/tmdb.ts` + `app/api/tmdb/*/route.ts` |
| Tipos do TMDB | `lib/tmdb-types.ts` |
| **Hooks de dados (React Query + Supabase): library, episódios, toggles** | `lib/hooks.ts` |
| Clientes Supabase (browser / server) | `lib/supabase/client.ts` / `lib/supabase/server.ts` |
| **Schema do banco + RLS** | `supabase/schema.sql` (mudanças avulsas em `supabase/migrations/`) |
| Bottom nav (fixa, filha direta do body — NÃO mover pra dentro do #app) | `components/bottom-nav.tsx` |
| Topbar (sticky, com botão voltar e o X que sai de todas as telas abertas) | `components/topbar.tsx` |
| Quantas telas de detalhe estão abertas (usado pelo X) | `lib/trail.ts` + `components/trail-tracker.tsx` |
| Card de pôster (busca/home) | `components/poster-card.tsx` |
| Card grande com barra de progresso na borda (Home > Up Next) | `components/show-progress-card.tsx` |
| Botão da fileira de ações, ícone em cima do texto (detalhe de filme/série) | `components/action-tile.tsx` |
| Botão Must Watch (detalhe de filme/série; estilo em `app/globals.css`) | `components/must-watch-button.tsx` |
| Selo da chama Must Watch no canto dos pôsteres (Home, Busca) | `components/must-watch-badge.tsx` |
| Escolha dos streamings que você tem (Profile) | `components/streaming-services.tsx` |
| Ligar/desligar avisos de streaming (Profile) | `components/streaming-alerts.tsx` + `lib/push-client.ts` |
| Recebe e mostra os avisos no aparelho (sem cache, de propósito) | `public/push-sw.js` |
| **Checagem diária** dos filmes e envio dos avisos | `app/api/streaming-check/route.ts` (horário em `vercel.json`) |
| Quando um filme vira aviso, e o texto dele | `lib/streaming-alerts.ts` |
| Chaves e envio dos avisos (server) | `lib/push.ts` |
| Barra de progresso | `components/progress-bar.tsx` |
| Texto colorido da situação da série (Returning Series/Ended/Canceled) | `components/air-status.tsx` |
| Aviso "New version available" no topo das telas (dentro da Topbar) | `components/update-banner.tsx` (compara `APP_VERSION` com `GET /api/version`) |
| Botão "Update App" anti-cache (Profile) | `components/refresh-button.tsx` |
| O que os dois fazem pra atualizar o app | `lib/update-app.ts` |
| Header de detalhe (pôster + infos + selos ao lado; o título fica só na Topbar) | `components/detail-header.tsx` |
| Fileira de elenco (tocar abre a página do ator) | `components/cast-row.tsx` |
| **Página do ator** (foto, bio, filmes e séries) | `app/(app)/person/[id]/page.tsx` |
| Fileira da coleção na tela do filme ("Part 4 of 4") | `components/collection-row.tsx` |
| Badge da situação no pôster (marcador = Want to Watch, play = Watching, check = Completed, pausa = Stopped) | `components/status-badge.tsx` |
| Badge redondo com o número do filme na coleção | `components/part-badge.tsx` (busca: `useCollectionPart` em `lib/hooks.ts`) |
| Formatação de datas / labels SxEy | `lib/format.ts` |
| Env vars (modelo) | `.env.example` → copiar p/ `.env.local` |

## Rotas da API interna (proxy do TMDB)

| Rota | Retorna |
|---|---|
| `GET /api/tmdb/search?q=` | busca multi (filmes + séries) |
| `GET /api/tmdb/movie/[id]` | detalhes do filme + elenco + watch/providers + release_dates |
| `GET /api/tmdb/person/[id]` | ator: bio + filmes/séries em que atuou, mais conhecidos primeiro |
| `GET /api/tmdb/collection-parts?ids=` | número de cada filme na coleção dele (até 20 ids por vez) |
| `GET /api/tmdb/tv/[id]` | detalhes da série + elenco + next_episode_to_air + watch/providers (só EUA) |
| `GET /api/tmdb/tv/[id]/season/[n]` | episódios da temporada |
| `GET /api/tmdb/recent?media=movie\|tv` | lançamentos dos últimos `RECENT_DAYS` (10) dias nos EUA, por popularidade: filmes no cinema; séries novas e temporadas novas em streaming |
| `GET /api/tmdb/upcoming` | filmes por lançar nos próximos 120 dias (TMDB `/discover/movie`, popularidade → reordenado por data), usado em Home > Movies |

Fora do TMDB: `GET /api/version` → versão publicada (sem cache).

## Banco (Supabase)

- `library_items` — 1 linha por filme/série do usuário: `status` ∈ watchlist/watching/completed/dropped + cache de título/pôster. Único por (user, tmdb_id, media_type).
- `watched_episodes` — 1 linha por episódio assistido (show, season, episode).
- `library_items.must_watch` — destaque Must Watch, independente do status.
- `user_settings` — 1 linha por usuário: `streaming_services` (sem linha = Netflix, HBO Max, Prime Video, Disney+ e YouTube).
- `push_subscriptions` — 1 linha por aparelho com avisos ligados.
- `movie_alert_state` — o que a checagem já viu de cada filme. `push_config` — par de chaves dos avisos (criado sozinho no 1º uso) e dia da última checagem. As duas só o servidor acessa.
- RLS ativo em todas: cada usuário só vê as próprias linhas.

## Regras de negócio (v1)

- Filme "assistido" = status `completed` (sem tracking por episódio).
- Progresso de série = episódios assistidos ÷ total (specials/temporada 0 fora da conta, mas listadas e marcáveis).
- **Must Watch** (2026-12-23): destaque além do status, em Home > Must Watch.
  Marcar um título fora da lista salva como Want to Watch. Não aparece se o
  título está completed ou dropped (`isMustWatch` em `lib/config.ts`).
  Na tela do filme/série fica numa fileira só com os outros botões; com o
  título completed ele fica desativado no lugar, não some, pra tela não pular
  (2026-12-31). A linha da data do filme tem altura fixa pelo mesmo motivo.
  Em My List (Movies e TV Shows) tem filtro e badge de texto próprios (2026-12-24);
  o título continua aparecendo também em Haven't Started/Watching. Na Home e na
  Busca, o selo da chama fica no canto do pôster (menos na aba Must Watch).
- Stopped só aparece em série com 1+ episódio visto (ou que já está Stopped).
- **Avisos de streaming** (2026-12-23): filmes em Want to Watch/Must Watch,
  checados 1x por dia (17h UTC). Avisa 1 vez por filme quando entra em cada
  streaming (marcado ou não; se não for seu, o texto diz), quando fica grátis,
  pra alugar ou pra comprar. Exceção: se já está num streaming seu, entrar em
  outra assinatura não avisa. Na
  primeira checagem de um filme só anota onde ele já está, sem avisar. Mais de
  3 no mesmo dia viram um resumo. A rota é pública, mas só roda 1x por dia.
- Selo verde na tela do filme ou da série: conta assinatura e grátis nos EUA, não aluguel
  ou compra; comparação por id da TMDB (`STREAMING_SERVICES` em `lib/config.ts`).
- Série: só existem 3 botões manuais — Want to Watch / Completed / Stopped. `watching` é
  **derivado automaticamente**, nunca tocado direto (decidido em 2026-07-06):
  - Marca 1+ episódio regular sem estar em dia → status vira `watching` (mesmo se estava
    watchlist/completed/dropped).
  - Fica em dia com **tudo que já foi lançado** (não o total bruto do TMDB — ver
    `deriveTvLibraryStatus`/`releasedEpisodeCount` em `lib/config.ts`) → status vira
    `completed`, mesmo que a série ainda esteja no ar (decidido em 2026-07-06: "em dia"
    conta como completed até sair um episódio novo).
  - A marcação aparece na hora e salva em segundo plano (`useOptimisticEpisodes`
    em `lib/hooks.ts`, 2026-12-24); se falhar, desfaz e avisa. Animação em
    `app/globals.css` (`.episode-check`).
  - Desmarca 1 episódio de uma série `completed` → volta pra `watching` sozinho.
  - **Sem reconciliação em background** (tentamos um hook rodando 1x por load do app
    pra pegar séries que ganharam episódio novo enquanto `completed` — quebrou o app
    inteiro em 2026-07-06, removido). O status **salvo** de uma série `completed` só é recalculado
    quando você mexe em algo (marca/desmarca episódio na tela da temporada), então se
    sair um episódio novo ela continua "completed" no banco até você marcar algo.
    Mas **na exibição** (2027-01-01) My List, Home > Up Next, tela da série e badge dos pôsteres
    (`useDisplayStatus` em `lib/hooks.ts`) tratam como Watching
    a série `completed` com episódio lançado e não visto (`displayTvStatus` em
    `lib/config.ts`; não grava nada). Home > Upcoming Episodes também lista séries `completed` ainda no ar com `next_episode_to_air`.
  - Tocar em "Completed" manualmente marca como assistidos só os episódios que já
    foram ao ar (2027-01-01, `releasedInSeason` em `lib/config.ts`), pra série voltar
    a Watching quando sair o próximo. Pede confirmação (`app/(app)/tv/[id]/page.tsx`);
    fica desativado se nada foi ao ar ainda. "Mark all watched" da temporada segue a
    mesma regra; episódio não lançado só é marcado tocando nele.
  - "Stopped" mantém o histórico de episódios assistidos (não apaga `watched_episodes`).
  - Remover uma série da lista de vez é via botão dedicado "Remove from list" (com
    confirmação), já que não dá mais pra tocar num chip "Watching" pra tirar da lista.
- Tocar de novo num chip de status ativo (Want to Watch/Completed/Stopped) → remove da lista.
- Cor da barra de progresso (My List, tela da série, e Home > Up Next/Haven't
  Seen desde 2026-07-10): roxo `#9900FF` = encerrada sem mais episódios,
  verde `#66CC00` = ainda vai ter episódios novos, `#E50914` = Stopped
  (ver `showProgressColor` em `lib/config.ts`).
- Texto da situação da série (My List e tela da série, 2026-12-27): mesmo verde
  da barra = continua, roxo `#BB5CFF` (mais claro que o da barra, pra dar
  leitura) = Ended, vermelho claro `#F87171` = Canceled (a barra de Canceled
  continua roxa) (`airStatusColor` em `lib/config.ts`). Serve de
  legenda pras cores da barra.
- Home > Up Next: só mostra séries assistidas nos últimos 30 dias
  (`STALE_AFTER_MS` em `app/(app)/page.tsx`); as assistidas antes disso caem
  em "Haven't Seen in a While", ordenadas da mais abandonada pra menos.
  Séries nunca assistidas (status Watching sem nenhum episódio marcado)
  ficam fora da Home inteira — não aparecem em nenhuma das duas seções.
- My List (estilo TV Time, decidido em 2026-07-06): filtro por **Progress**, não mais
  por status bruto — TV: All/Watching/Haven't Started/Up to Date/Finished/Stopped;
  Filme: All/Haven't Started/Finished. "Up to Date" (completed, ainda no ar) e
  "Finished" (completed, `Ended`/`Canceled` de vez, ou qualquer filme) são calculados
  na hora de exibir a partir do status do TMDB (`progressCategory` em
  `app/(app)/library/page.tsx`) — nunca gravados no banco, só leitura.
  Sort: Last Watched / Last Added / Release Date / A-Z, iguais pra série e filme.
  Last Watched = `watched_at` mais recente da série (TV) ou data que o filme foi
  marcado completed (`updated_at`); sem histórico fica por último. Release Date =
  pra filme, `release_date` cacheado no item; pra série, `last_episode_to_air.air_date`
  do TMDB (episódio mais recente já ao ar, não a estreia) — cai pro `release_date`
  cacheado (estreia) enquanto os detalhes da série ainda não carregaram ou se não há
  episódio ao ar ainda (decidido em 2026-07-09: assim uma série antiga que ainda
  lança episódios novos sobe na lista junto com elas, não fica presa na data de
  estreia).
  "Last Watched" some da lista de sort quando o filtro Progress é "Haven't Started"
  (nada ali foi assistido ainda) — cai pra "Last Added" automaticamente se estava
  selecionado (decidido em 2026-07-09).
  Campo de busca por título (mesmo componente/estilo da tela Search) filtra a lista
  já ordenada, client-side (decidido em 2026-07-09).
- Profile > stats (estilo TV Time, `app/(app)/profile/page.tsx`): tempo assistido é
  aproximado — `episode_run_time` médio do TMDB por série (fallback 45min se a série
  não informar) × episódios assistidos (specials contam aqui, diferente do resto do
  app); filme usa `runtime` do TMDB (fallback 100min). "Remaining Episodes" soma
  episódios já lançados e não assistidos em toda série salva **exceto Stopped**.
  "Top Networks"/"Top Genres" contam em cima de **todas** as séries salvas, qualquer
  status (não exclui Stopped).
- **Coleções** (2026-12-28): o badge no pôster é o número do filme na coleção do
  TMDB, por ordem de lançamento (`collectionPart` em `lib/config.ts`); coleção
  com 1 filme só não mostra. Derivados podem estar fora da coleção no TMDB.
- **Página do ator** (2026-12-28): sem talk shows, reality, notícias e papéis
  como ele mesmo; se só tiver isso, mostra tudo. 30 títulos por vez.
- **Voltar** (2026-12-31): a seta volta uma tela; o X (da 2ª tela de detalhe em
  diante) volta direto pra aba de onde você saiu. A conta fica no
  `history.state` de cada tela (`lib/trail.ts`).
- Sem sistema de notas na v1 (decidido em 2026-07-04).
- UI em inglês; dados TMDB em `en-US`.
- Home espera só `library` carregar antes de renderizar (mostra `AppSplash`
  até lá, `app/(app)/page.tsx`); o feed de Upcoming Movies (TMDB) carrega à
  parte e mostra seu próprio skeleton em grade — não segura a tela toda,
  já que TV Shows nem depende dele.
- **Abertura rápida depois de um tempo sem usar** (decidido em 2026-12-20,
  substitui o cache de 60s + timeout de 400ms do proxy e o `getSession()` no
  layout):
  - Nada no servidor espera o Supabase. `proxy.ts` só olha se existe cookie de
    sessão; `app/(app)/layout.tsx` não usa `cookies()` nem `await`, então Home,
    Busca, My List e Profile são estáticas. **Não voltar a ler cookies nesse
    layout**: as telas voltam a ser dinâmicas e a tela vazia volta junto.
  - Quem renova o login é o navegador, em segundo plano. `AuthGate` manda pro
    /login se a sessão acabou (offline não conta). RLS protege os dados.
  - `/api/session` regrava o cookie pelo servidor porque o Safari pode limitar
    a 7 dias os cookies criados por JavaScript.
  - `components/providers.tsx` guarda no `localStorage` por 30 dias `library`,
    `watched-episodes` e `tv-summary` (`TvSummary`: só o que Home/My List/
    Profile usam). O detalhe completo (`/tmdb/*`) continua fora.
  - `gcTime` é `Infinity` de propósito: 30 dias estoura o limite do
    `setTimeout` (~24,8 dias) e apagaria o cache na hora.
  - Sem sessão válida, as queries dão erro em vez de receber lista vazia do
    RLS, pra não apagar a cópia boa salva no aparelho.
- Tela branca no boot do PWA iOS: `app/layout.tsx` define
  `appleWebApp.startupImage` (imagens em `public/splash/`, geradas de
  `public/icons/icon-512.png` com fundo `THEME_COLOR`) — sem isso o iOS
  ignora o manifest pra splash e mostra branco liso até o primeiro paint.
- Home (decidido em 2026-07-10, substitui a versão de 3 abas de 2026-07-09):
  2 abas em pílula — **TV Shows** (Up Next + Haven't Seen in a While +
  Upcoming Episodes, essa última em formato lista/linha, não em grade) e
  **Movies** (Upcoming Movies + Want to Watch); a 3ª, **Must Watch**, é de 2026-12-23. Upcoming Movies fica no topo,
  recolhida por padrão, igual a Upcoming Episodes (2026-12-23). Cards de TV (`ShowProgressCard`)
  e de filme (`PosterCard`) usam o mesmo tamanho fluido, em grade
  `grid-cols-4` (`POSTER_GRID` em `app/(app)/page.tsx`) — sem mais
  carrossel horizontal nessas seções.
  Home > Movies > Upcoming Movies junta dois grupos por `tmdb_id` (sem
  duplicar): o feed de lançamentos da TMDB (`/api/tmdb/upcoming`) + os
  filmes Want to Watch do usuário com `release_date` futura (cobre o caso
  de um filme já salvo que não apareceu no feed da TMDB). Cada card mostra
  o mesmo badge de check genérico da tela Search (`inLibrary` em
  `components/poster-card.tsx`) quando o filme já está na sua lista, sem
  distinguir o status (decidido em 2026-07-10: só interessa saber que já
  foi salvo).
  Aba selecionada persiste em `?tab=` na URL (mesmo padrão de My List) —
  necessário pra voltar de um detalhe (filme/série) e cair na aba em que
  você estava, não sempre em TV Shows (useState puro reseta no remount que
  a navegação de volta causa). A tela de Busca (`app/(app)/search/page.tsx`)
  ganhou o mesmo tratamento pra `?q=`/`?media=`, pelo mesmo motivo.
- Streaming de série (`tvStreamingNames` em `lib/config.ts`, 2026-12-24): até 2
  serviços dos EUA em My List e na tela da série (assinatura; se não houver,
  grátis/anúncios). Aluguel e compra não contam; sem dado, não mostra nada.
- Disponibilidade de filme (`movieAvailability` em `lib/config.ts`, região
  fixa `AVAILABILITY_REGION = "US"`, decidido em 2026-07-09): heurística
  best-effort mostrada em My List (linha do filme) e na tela de detalhe —
  `Releases {data}` se ainda não lançou; `Theaters` se tem release teatral
  nos EUA nos últimos ~60 dias e nenhum lançamento digital/TV ainda; nomes
  dos serviços de streaming (ex: `Netflix, HBO Max`) se a TMDB lista
  flatrate/rent/buy pra região; senão cai pra `Released {data}`. Sem dado de
  data nenhum, não mostra nada (cobertura da TMDB varia por título).
  Nomes de provedor passam por `cleanProviderName`/`uniqueProviderNames`
  (`lib/config.ts`, decidido em 2026-07-10) antes de exibir: a TMDB lista
  cada revenda/nível de assinatura como provedor separado (ex: "Netflix
  Standard with Ads", "HBO Max Amazon Channel", "Paramount Plus Premium")
  — isso remove sufixos de canal/revenda e nível de plano e normaliza
  "X Plus" → "X+", pra não repetir a mesma marca duas vezes no badge.

## Ao mudar qualquer coisa (checklist de entrega)

1. Subir `APP_VERSION` + `APP_RELEASE_DATE` em `lib/config.ts` (data REAL).
2. Atualizar este MAPA se criou/moveu arquivo.
3. `npm run build` pra validar.
4. Commit com mensagem clara + push → Vercel faz deploy sozinho.
