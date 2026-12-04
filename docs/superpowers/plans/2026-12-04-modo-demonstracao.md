# Modo demonstração — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Um deploy só de demonstração (variável `MODO_DEMONSTRACAO=1`) que abre com uma "Ala Exemplo" fictícia cobrindo todas as funções, recriada todo dia e pelo botão "Recomeçar dados".

**Architecture:** Uma função pura gera a carga fictícia a partir de "hoje". Um módulo de servidor apaga e regrava o banco com essa carga, numa transação com trava, sempre que a marca do dia está velha. O layout do app chama isso a cada requisição, e só quando a variável está ligada. Sem a variável, nenhum código novo roda.

**Tech Stack:** Next.js 16 (App Router, Server Actions), Prisma 7 + `@prisma/adapter-pg`, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-04-modo-demonstracao-design.md`

## Global Constraints

- Repositório: só `C:\Users\llucas8\Documents\GitHub\Caravana-ao-Templo`. Nada na CaravanaDaAla.
- O modo liga **somente** com `process.env.MODO_DEMONSTRACAO === "1"`. Qualquer outro valor = desligado.
- Toda escrita destrutiva passa antes por `exigirDemonstracao()`, que lança erro com o modo desligado.
- Sem migração nova: a marca do dia vive em `RegistroAuditoria` (`entidade: "Demonstracao"`), que nenhuma tela lê.
- Telefones fictícios no formato `(00) 9xxxx-xxxx`. Na demonstração, o link do WhatsApp não leva número.
- Texto da faixa, exato: `🎭 Demonstração — dados fictícios. Fique à vontade para mexer.` Botão: `Recomeçar dados`.
- Versão 1.5.0 em `src/lib/versao.ts` e `package.json`.
- Não commitar: o dono commita pelo GitHub Desktop. No fim, entregar título e descrição em PT-BR.
- Ler `node_modules/next/dist/docs/` antes de usar uma API do Next (regra do AGENTS.md).

## Review Focus

1. **Site real com o modo desligado:** o layout não pode chamar `garantirDemonstracaoDeHoje`, e `recriarDemonstracao` precisa lançar erro antes de qualquer `deleteMany`. Testado na Task 1 e conferido na Task 5.
2. **Duas pessoas abrindo na virada do dia:** a trava consultiva mais a nova checagem da marca dentro da transação evitam carga duplicada. Conferido na Task 5 com duas requisições simultâneas.
3. **Telas vazias:** todo quadrinho do resumo com número > 0 e todo código de aviso presente. Testado na Task 1 com `resumir` e `calcularAvisos` sobre a carga.
4. **Datas relativas:** a caravana principal fica sempre no futuro e a realizada no passado, e o "vencida" precisa vencer **antes** da caravana principal. Testado na Task 1 com dois "hojes" diferentes.
5. **WhatsApp:** nenhum link da demonstração contém número. Testado na Task 2.

---

### Task 1: Chave do modo e carga fictícia (puras, testadas)

**Files:**
- Create: `src/lib/demonstracao.ts` (chave do modo)
- Create: `src/lib/demonstracao-dados.ts` (geração da carga)
- Test: `src/lib/demonstracao.test.ts`, `src/lib/demonstracao-dados.test.ts`

**Interfaces — Produces:**
- `emDemonstracao(env?: Record<string, string | undefined>): boolean`. O padrão é `process.env`. Devolve verdadeiro só com `"1"`.
- `exigirDemonstracao(env?): void`. Lança `Error("Ação exclusiva do site de demonstração.")` quando desligado.
- `VERSAO_DA_CARGA = 1` e `marcaDoDia(hoje: Date): string`, que devolve `"1|AAAA-MM-DD"` (UTC).
- `ID_CARAVANA_PRINCIPAL = "demo-caravana-principal"`.
- `gerarDemonstracao(hoje: Date): CargaDaDemonstracao`, com `{ unidades, membros, caravanas, inscricoes, checklists, pedidos, vagas }`. Cada campo é um array de objetos prontos para o `createMany` do modelo correspondente, com ids fixos começando por `demo-`.

- [ ] **Step 1:** Testes da chave: `emDemonstracao({MODO_DEMONSTRACAO:"1"})` é verdadeiro; com `undefined`, `"0"`, `"true"` e `""` é falso. `exigirDemonstracao({})` lança erro; com `"1"` não lança. `marcaDoDia(new Date("2026-12-04T15:00:00Z"))` é igual a `"1|2026-12-04"`.
- [ ] **Step 2:** Testes da carga, com `hoje = 2026-12-04` e também com `2027-06-15` (as datas precisam ser relativas):
  - a caravana principal fica em hoje + 21 dias, com status `CONFIRMADA`;
  - a caravana realizada fica em hoje − 30 dias, com status `REALIZADA`;
  - `gerarDemonstracao(d)` chamada duas vezes dá resultados iguais (`toEqual`);
  - aparecem todas as 5 organizações e algum membro sem organização;
  - aparecem os 3 vínculos e os 4 tipos de recomendação;
  - todo telefone combina com `/^\(00\) 9\d{4}-\d{4}$/`;
  - na principal, as confirmadas são exatamente `capacidadeAssentos` e há ≥ 2 em `FILA_ESPERA`;
  - na principal há ≥ 1 `ACOMPANHANTE_JARDINS` e os 4 `StatusPagamento`;
  - há uma 1ª investidura com `acompanhanteId` e checklist parcial;
  - o check-in de ida está marcado em algumas inscrições e em outras não;
  - existe um pedido com `enviadoEm`, e cada vaga corresponde a uma ordenança do grupo.
- [ ] **Step 3:** Teste "nenhuma tela vazia". Monte as inscrições da principal com `membro` e aplique `calcularAvisos` (`src/lib/avisos.ts`). Devem aparecer os códigos `sem-recomendacao`, `recomendacao-incompativel`, `recomendacao-vencida`, `recomendacao-sem-data`, `recomendacao-vencendo`, `ordenanca-indefinida` e `agendamento-proprio`. Em seguida, `resumir(...)` (`src/lib/resumo.ts`) precisa dar `naFila`, `comAvisoAlto`, `ordenancaPendente`, `recomendacaoPendente`, `agendamentoPendente` e `pagamentoPendente` maiores que 0.
- [ ] **Step 4:** Rode `npx vitest run src/lib/demonstracao` e confira que FALHA (módulos inexistentes).
- [ ] **Step 5:** Implemente os dois módulos. Cerca de 30 membros fictícios com nomes comuns brasileiros, unidade "Ala Exemplo" / "Estaca Exemplo" (`ehPropria: true`) e templo "Templo do Rio de Janeiro". Datas em UTC à meia-noite, como o app já grava. Os `Decimal` entram como `number`.
- [ ] **Step 6:** Rode `npx vitest run` e confira que TUDO PASSA.

### Task 2: WhatsApp sem número na demonstração

**Files:** Modify `src/lib/mensagens.ts:89-96`, `src/app/(app)/caravanas/[id]/mensagens/page.tsx:105`; Test `src/lib/mensagens.test.ts`.

**Interfaces — Produces:** `linkDoWhatsApp(telefone, mensagem, opcoes?: { semNumero?: boolean }): string | null`. Com `semNumero`, devolve `https://wa.me/?text=<mensagem codificada>`, mesmo com o telefone nulo.

- [ ] **Step 1:** Teste: `linkDoWhatsApp("(00) 90000-0001", "Olá", { semNumero: true })` dá `"https://wa.me/?text=Ol%C3%A1"`. Sem a opção, o comportamento atual continua (os testes existentes seguem verdes).
- [ ] **Step 2:** Rode o teste e confira que FALHA.
- [ ] **Step 3:** Implemente e passe `{ semNumero: emDemonstracao() }` na página de mensagens.
- [ ] **Step 4:** Rode `npx vitest run src/lib/mensagens.test.ts` e confira que PASSA.

### Task 3: Recriar o banco com segurança

**Files:** Create `src/lib/demonstracao-banco.ts` (server-only: importa `@/lib/prisma`).

**Interfaces:**
- Consumes: `exigirDemonstracao`, `gerarDemonstracao`, `marcaDoDia`, `VERSAO_DA_CARGA` (Task 1).
- Produces:
  - `recriarDemonstracao(hoje?: Date): Promise<void>`. Chama `exigirDemonstracao()` **antes de tudo**. Depois, num `prisma.$transaction(async tx => …, { timeout: 30_000 })`: primeiro `SELECT pg_advisory_xact_lock(7212026)`; em seguida, `deleteMany` nesta ordem: RegistroAuditoria, VagaAgendamentoGrupo, PedidoAgendamento, ChecklistPrimeiraInvestidura, Inscricao, Caravana, Membro, Unidade; depois os `createMany` da carga (inscrições **sem** `acompanhanteId` primeiro e, depois, `update` dos acompanhantes); por fim, grava a marca `{ entidade: "Demonstracao", entidadeId: "carga", campo: "marca", valorNovo: marcaDoDia(hoje), autor: "Demonstração" }`.
  - `garantirDemonstracaoDeHoje(): Promise<void>`. Não faz nada com o modo desligado. Se a marca guardada for diferente de `marcaDoDia(new Date())`, recria. Dentro da transação, depois da trava, confere a marca de novo e sai se outra requisição já recriou. Para isso, `recriarDemonstracao` aceita `{ soSeVelha: boolean }`.

- [ ] **Step 1:** Implemente. Não há teste unitário (depende do banco); a guarda já está testada na Task 1, e o fluxo é verificado na Task 5.
- [ ] **Step 2:** `npx tsc --noEmit` passa.

### Task 4: Faixa, botão, ligação no layout, textos e versão

**Files:**
- Create: `src/app/acoes/demonstracao.ts` (`"use server"`) e `src/components/faixa-de-demonstracao.tsx` (`"use client"`).
- Modify: `src/app/(app)/layout.tsx`, `src/app/layout.tsx` (título), `src/app/(app)/ajuda/page.tsx`, `MANUAL.md`, `README.md`, `src/lib/versao.ts`, `package.json`.

**Interfaces:**
- Consumes: `emDemonstracao`, `recriarDemonstracao`, `garantirDemonstracaoDeHoje`.
- Produces: a action `recomecarDemonstracao(): Promise<void>`, que faz `exigirDemonstracao()`, depois `recriarDemonstracao()`, e por fim `revalidatePath("/", "layout")`.

- [ ] **Step 1:** No `(app)/layout.tsx`, com `emDemonstracao()`: `await garantirDemonstracaoDeHoje()` antes de ler preferências, e a `<FaixaDeDemonstracao />` acima do `<header>`. Sem o modo, nenhuma das duas acontece.
- [ ] **Step 2:** Faixa: o texto exato das Global Constraints, `role="note"`, contraste AA, quebra de linha em 375 px, botão ≥ 44 px. O botão abre o `Dialog` existente ("Recomeçar a demonstração?" / "Os dados fictícios voltam ao estado inicial. O que foi mexido se perde."). Ao confirmar, chama a action; em seguida `toast.success("Demonstração recomeçada.")` e `router.push("/")`. Falha usa `mensagemDeFalha(e, "recomeçar a demonstração")`.
- [ ] **Step 3:** No `src/app/layout.tsx`, com o modo ligado, o `title.default` vira `Demonstração — Caravana ao Templo` e o template vira `%s · Demonstração`.
- [ ] **Step 4:** Ajuda e MANUAL ganham um parágrafo sobre o site de demonstração. O README ganha a seção "Site de demonstração": um terceiro projeto na Vercel a partir deste repositório, Storage → Neon, variável `MODO_DEMONSTRACAO=1` e Redeploy. A versão vai para 1.5.0.
- [ ] **Step 5:** `npx tsc --noEmit`, `npx eslint .` e `npx vitest run` passam.

### Task 5: Verificação de ponta a ponta (banco local)

- [ ] **Step 1:** `npx prisma dev -n demo-teste -d`. Depois, `npm run build` com `DATABASE_URL` local: as migrações são aplicadas.
- [ ] **Step 2:** `next start -p 3300` **sem** a variável. `/` mostra o "Nenhuma caravana cadastrada", não aparece a faixa e o banco continua vazio (0 unidades).
- [ ] **Step 3:** Reinicie com `MODO_DEMONSTRACAO=1` e dispare duas requisições `/` ao mesmo tempo. O banco fica com exatamente 1 unidade e 1 marca; a faixa aparece, e as telas `/`, `/membros`, caravana, financeiro, mensagens, preparação, agendamento, embarque e presença respondem 200 com dados.
- [ ] **Step 4:** No navegador: altere algo e use "Recomeçar dados", que volta ao estado inicial. Confira que os links de mensagem são `wa.me/?text=`. Confira a faixa em 375 px.
- [ ] **Step 5:** Mude a marca para um dia anterior e recarregue: a carga é refeita.
- [ ] **Step 6:** Desligue o servidor e remova o banco local. Entregue título e descrição do commit e os passos da Vercel.
