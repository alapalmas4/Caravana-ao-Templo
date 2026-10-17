"use client";

import { toast } from "sonner";
import {
  atualizarCampoDaInscricao,
  definirAtividadeNoTemplo,
} from "@/app/acoes/inscricoes";
import { ChipDeStatus, type OpcaoDeChip } from "@/components/chip-de-status";
import type { InscritoSerializado } from "@/components/inscrito-serializado";
import {
  atividadeDaInscricao,
  ROTULO_NOMES_FAMILIA,
  ROTULO_ORDENANCA,
  ROTULO_PAGAMENTO,
  ROTULO_STATUS_RECOMENDACAO,
  ROTULO_STATUS_SIMPLES,
  type AtividadeNoTemplo,
} from "@/lib/dominio";
import type {
  NomesDeFamilia,
  Ordenanca,
  StatusPagamento,
  StatusRecomendacao,
  StatusSimples,
} from "@/generated/prisma/enums";

/**
 * Os chips de status de uma inscrição, usados na lista de inscritos e nos
 * diálogos dos cards do resumo. Um lugar só, para as duas telas mostrarem e
 * gravarem exatamente a mesma coisa.
 *
 * Cada chip é remontado quando o valor que vem do servidor muda (key = valor):
 * assim, se o dado for alterado em outro lugar, o chip não fica mostrando o
 * valor antigo.
 */

// --- Opções -----------------------------------------------------------------

export const OPCOES_ATIVIDADE: OpcaoDeChip<AtividadeNoTemplo>[] = [
  { valor: null, rotulo: "Pendente", tom: "atencao" },
  ...(Object.keys(ROTULO_ORDENANCA) as Ordenanca[]).map((o) => ({
    valor: o,
    rotulo: ROTULO_ORDENANCA[o],
    tom: "neutro" as const,
  })),
  { valor: "JARDINS", rotulo: "Só acompanha (jardins)", tom: "neutro" },
];

/**
 * Sem "Pendente": para quem está em "Precisam de atenção", apagar a ordenança
 * tiraria o aviso sem resolver nada — a pessoa só mudaria de quadrinho.
 */
export const OPCOES_ATIVIDADE_DEFINIDA = OPCOES_ATIVIDADE.filter((o) => o.valor !== null);

type TomDoChip = NonNullable<OpcaoDeChip<unknown>["tom"]>;

/** "Pendente" é a ausência de valor — não existe no banco, só na tela. */
const OPCAO_PENDENTE = { valor: null, rotulo: "Pendente", tom: "atencao" } as const;

/**
 * As opções saem dos rótulos do banco, não de uma lista à mão: se o schema
 * ganhar um valor novo, ele aparece no chip sozinho e o TypeScript cobra o tom
 * aqui. Lista escrita à mão é lista que esquece um valor.
 */
function opcoesDoEnum<T extends string>(
  rotulos: Record<T, string>,
  tons: Record<T, TomDoChip>,
): OpcaoDeChip<T>[] {
  return (Object.keys(rotulos) as T[]).map((valor) => ({
    valor,
    rotulo: rotulos[valor],
    tom: tons[valor],
  }));
}

const TOM_RECOMENDACAO: Record<StatusRecomendacao, TomDoChip> = {
  VALIDA: "positivo",
  VENCIDA: "critico",
  NAO_POSSUI: "critico",
  NAO_SE_APLICA: "neutro",
};

export const OPCOES_RECOMENDACAO: OpcaoDeChip<StatusRecomendacao | null>[] = [
  OPCAO_PENDENTE,
  ...opcoesDoEnum(ROTULO_STATUS_RECOMENDACAO, TOM_RECOMENDACAO),
];

const TOM_AGENDAMENTO: Record<StatusSimples, TomDoChip> = {
  SIM: "positivo",
  NAO: "atencao",
  NAO_SE_APLICA: "neutro",
};

export const OPCOES_AGENDAMENTO: OpcaoDeChip<StatusSimples | null>[] = [
  OPCAO_PENDENTE,
  ...opcoesDoEnum(ROTULO_STATUS_SIMPLES, TOM_AGENDAMENTO),
];

const TOM_NOMES: Record<NomesDeFamilia, TomDoChip> = {
  PROPRIOS_PRONTOS: "positivo",
  USARA_NOMES_DO_TEMPLO: "neutro",
  PRECISA_DE_AJUDA: "atencao",
};

export const OPCOES_NOMES: OpcaoDeChip<NomesDeFamilia | null>[] = [
  OPCAO_PENDENTE,
  ...opcoesDoEnum(ROTULO_NOMES_FAMILIA, TOM_NOMES),
];

const TOM_PAGAMENTO: Record<StatusPagamento, TomDoChip> = {
  PENDENTE: "atencao",
  PAGO: "positivo",
  ISENTO: "neutro",
  BENEFICIO_AREA: "neutro",
};

export const OPCOES_PAGAMENTO: OpcaoDeChip<StatusPagamento>[] = opcoesDoEnum(
  ROTULO_PAGAMENTO,
  TOM_PAGAMENTO,
);

// --- Chips individuais --------------------------------------------------------

type Props = { inscrito: InscritoSerializado };

type CampoSimples =
  | "recomendacaoStatus"
  | "agendamentoStatus"
  | "nomesDeFamilia"
  | "pagamentoStatus";

function salvarCampo(inscricaoId: string, campo: CampoSimples) {
  return async (valor: unknown) => {
    await atualizarCampoDaInscricao({ inscricaoId, campo, valor });
  };
}

/** Ordenança — ou "só acompanha nos jardins", para quem não entra no templo. */
export function ChipAtividade({
  inscrito,
  opcoes = OPCOES_ATIVIDADE,
}: Props & { opcoes?: OpcaoDeChip<AtividadeNoTemplo>[] }) {
  const valor = atividadeDaInscricao(inscrito);
  return (
    <ChipDeStatus
      key={String(valor)}
      rotuloDoCampo="Ordenança"
      valor={valor}
      opcoes={opcoes}
      aoMudar={async (atividade) => {
        const { acompanhadosDesfeitos } = await definirAtividadeNoTemplo({
          inscricaoId: inscrito.id,
          atividade,
        });
        if (acompanhadosDesfeitos.length > 0) {
          toast.warning(
            `${inscrito.membro.nomeCompleto} vai ficar nos jardins e deixou de ser acompanhante de ${acompanhadosDesfeitos.join(", ")}. Escolha outro acompanhante em Preparação.`,
            { duration: 10000 },
          );
        }
      }}
    />
  );
}

export function ChipRecomendacao({ inscrito }: Props) {
  return (
    <ChipDeStatus
      key={String(inscrito.recomendacaoStatus)}
      rotuloDoCampo="Recomendação"
      valor={inscrito.recomendacaoStatus}
      opcoes={OPCOES_RECOMENDACAO}
      aoMudar={salvarCampo(inscrito.id, "recomendacaoStatus")}
    />
  );
}

export function ChipAgendamento({ inscrito }: Props) {
  return (
    <ChipDeStatus
      key={String(inscrito.agendamentoStatus)}
      rotuloDoCampo="Agendamento"
      valor={inscrito.agendamentoStatus}
      opcoes={OPCOES_AGENDAMENTO}
      aoMudar={salvarCampo(inscrito.id, "agendamentoStatus")}
    />
  );
}

export function ChipNomes({ inscrito }: Props) {
  return (
    <ChipDeStatus
      key={String(inscrito.nomesDeFamilia)}
      rotuloDoCampo="Nomes"
      valor={inscrito.nomesDeFamilia}
      opcoes={OPCOES_NOMES}
      aoMudar={salvarCampo(inscrito.id, "nomesDeFamilia")}
    />
  );
}

/** Recebe id e status soltos: a tela de financeiro não tem a inscrição inteira. */
export function ChipPagamento({
  inscricaoId,
  status,
}: {
  inscricaoId: string;
  status: StatusPagamento;
}) {
  return (
    <ChipDeStatus
      key={status}
      rotuloDoCampo="Pagamento"
      valor={status}
      opcoes={OPCOES_PAGAMENTO}
      aoMudar={salvarCampo(inscricaoId, "pagamentoStatus")}
    />
  );
}

/**
 * Todos os chips da inscrição. Quem só acompanha nos jardins não entra no
 * templo: recomendação, agendamento e nomes não se aplicam, então somem.
 */
export function ChipsDaInscricao({ inscrito }: Props) {
  const nosJardins = inscrito.participacao === "ACOMPANHANTE_JARDINS";

  return (
    <div className="flex flex-wrap gap-1.5">
      <ChipAtividade inscrito={inscrito} />
      {nosJardins ? null : (
        <>
          <ChipRecomendacao inscrito={inscrito} />
          <ChipAgendamento inscrito={inscrito} />
          <ChipNomes inscrito={inscrito} />
        </>
      )}
      <ChipPagamento inscricaoId={inscrito.id} status={inscrito.pagamentoStatus} />
    </div>
  );
}
