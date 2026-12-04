import { prisma } from "@/lib/prisma";
import { gerarDemonstracao } from "@/lib/demonstracao-dados";
import {
  diaDaDemonstracao,
  emDemonstracao,
  exigirDemonstracao,
  marcaDoDia,
  podeApagarParaDemonstracao,
} from "@/lib/demonstracao";

// Sem `import "server-only"`: este módulo é carregado pelo proxy (src/proxy.ts),
// que não roda na condição "react-server", e o server-only lançaria erro lá.
// Ele nunca é importado por componente de cliente.

/**
 * Recria o banco do site de demonstração.
 *
 * APAGA TUDO. Por isso a primeira linha é a trava: com MODO_DEMONSTRACAO
 * desligado — num site de verdade — nada abaixo dela roda.
 *
 * A marca do dia mora em RegistroAuditoria (nenhuma tela lê o histórico), para
 * não precisar de tabela nova nos sites reais.
 */

const MARCA = { entidade: "Demonstracao", entidadeId: "carga", campo: "marca" } as const;

/** Número fixo da trava consultiva do Postgres: uma recriação de cada vez. */
const TRAVA = 7212026;

async function marcaGuardada(): Promise<string | null> {
  const registro = await prisma.registroAuditoria.findFirst({
    where: { entidade: MARCA.entidade, entidadeId: MARCA.entidadeId },
    select: { valorNovo: true },
  });
  return registro?.valorNovo ?? null;
}

/**
 * Apaga e regrava tudo, numa transação só. Duas pessoas abrindo o site na
 * virada do dia: a trava faz a segunda esperar e, com `soSeVelha`, ela vê a
 * marca nova e não recria de novo.
 */
export async function recriarDemonstracao(
  opcoes: { soSeVelha?: boolean; hoje?: Date } = {},
): Promise<void> {
  exigirDemonstracao();

  const agora = opcoes.hoje ?? new Date();
  const marca = marcaDoDia(agora);
  const carga = gerarDemonstracao(diaDaDemonstracao(agora));

  await prisma.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${TRAVA})`;

      const atual = await tx.registroAuditoria.findFirst({
        where: { entidade: MARCA.entidade, entidadeId: MARCA.entidadeId },
        select: { valorNovo: true },
      });
      if (opcoes.soSeVelha && atual?.valorNovo === marca) return;

      // Segunda trava: um banco com dados e sem a marca é de uma ala.
      if (!podeApagarParaDemonstracao({ unidades: await tx.unidade.count(), temMarca: Boolean(atual) })) {
        throw new Error(
          "Este banco tem dados que não são da demonstração. Nada foi apagado — confira a DATABASE_URL do site de demonstração.",
        );
      }

      // Um TRUNCATE só, e não um deleteMany por tabela: ele trava as tabelas
      // até o fim da transação, então quem consultar no meio espera e lê a
      // carga nova — e uma inscrição criada por outra visita no meio não
      // derruba a recriação pela chave estrangeira.
      await tx.$executeRawUnsafe(
        `TRUNCATE TABLE "registros_auditoria", "vagas_agendamento_grupo", "pedidos_agendamento", "checklists_primeira_investidura", "inscricoes", "caravanas", "membros", "unidades"`,
      );

      await tx.unidade.createMany({ data: carga.unidades });
      await tx.membro.createMany({ data: carga.membros });
      await tx.caravana.createMany({ data: carga.caravanas });
      // O acompanhante aponta para outra inscrição: entra depois que todas existem.
      await tx.inscricao.createMany({
        data: carga.inscricoes.map((i) => ({ ...i, acompanhanteId: null })),
      });
      for (const i of carga.inscricoes) {
        if (i.acompanhanteId && i.id) {
          await tx.inscricao.update({
            where: { id: i.id },
            data: { acompanhanteId: i.acompanhanteId },
          });
        }
      }
      await tx.checklistPrimeiraInvestidura.createMany({ data: carga.checklists });
      await tx.pedidoAgendamento.createMany({ data: carga.pedidos });
      await tx.vagaAgendamentoGrupo.createMany({ data: carga.vagas });

      await tx.registroAuditoria.create({
        data: { ...MARCA, valorNovo: marca, autor: "Demonstração" },
      });
    },
    { timeout: 30_000, maxWait: 30_000 },
  );
}

/**
 * Chamado a cada página do app. Fora da demonstração, não faz nada — nem
 * consulta o banco. Dentro, recria quando a marca é de outro dia (ou de outra
 * versão da carga).
 */
export async function garantirDemonstracaoDeHoje(): Promise<void> {
  if (!emDemonstracao()) return;
  if ((await marcaGuardada()) === marcaDoDia(new Date())) return;
  await recriarDemonstracao({ soSeVelha: true });
}
