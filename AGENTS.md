<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Entrega do WatchList

Para cada alteração no app, salvo orientação diferente do usuário:

1. Confira a branch, o estado do Git e o checklist em `MAPA_DO_PROJETO.md`. Preserve alterações alheias.
2. Atualize `APP_VERSION` (versão semântica) e `APP_RELEASE_DATE` (data local real da entrega) em `lib/config.ts`. Atualize o mapa ao criar, mover ou remover arquivos.
3. Execute `npm run build` e o ESLint dos arquivos alterados. Teste o comportamento afetado no app, incluindo a visualização mobile quando houver mudanças de interface.
4. Revise o diff, faça commit com versão e mensagem clara apenas dos arquivos da tarefa e envie para `origin/main` no GitHub. Nunca inclua segredos, arquivos temporários ou dados pessoais. Se houver divergência, preserve o histórico e evite push forçado.
5. O push na main dispara o deploy automático da Vercel. Confira o status do commit e valide a versão publicada em produção. Informe versão, commit, testes e resultado do deploy, distinguindo simulações e verificações pendentes.
