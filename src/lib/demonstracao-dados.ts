import type { Prisma } from "@/generated/prisma/client";
import type {
  NomesDeFamilia,
  Ordenanca,
  Organizacao,
  RecomendacaoTipo,
  Sexo,
  StatusPagamento,
  StatusRecomendacao,
  StatusSimples,
  TipoVinculo,
} from "@/generated/prisma/enums";
import { normalizarNome } from "@/lib/normalizar";

/**
 * Dados fictícios do site de demonstração.
 *
 * TUDO AQUI É INVENTADO. Nenhum nome é de alguém da ala: o repositório é
 * público e o link da demonstração vai para outras unidades. Os telefones têm
 * DDD 00, que não existe — e, na demonstração, o WhatsApp abre sem número.
 *
 * Duas escolhas:
 *  - As datas saem de HOJE: a caravana principal fica sempre 3 semanas à
 *    frente. Uma carga presa a uma data abriria, meses depois, com a caravana
 *    no passado.
 *  - Cada pessoa existe para mostrar uma coisa do app (um aviso, um status, a
 *    fila…). O teste confere que nenhum quadrinho do resumo fica zerado.
 *
 * Função pura e determinística: mesmo dia, mesma carga. Os ids são fixos, para
 * um link salvo de uma caravana continuar funcionando no dia seguinte.
 */

export const ID_CARAVANA_PRINCIPAL = "demo-caravana-principal";
const ID_CARAVANA_REALIZADA = "demo-caravana-realizada";
const ID_UNIDADE = "demo-unidade";
const ID_PEDIDO = "demo-pedido";

const VALOR_POR_PESSOA = 60;
const DIA = 24 * 60 * 60 * 1000;

export type CargaDaDemonstracao = {
  unidades: Prisma.UnidadeCreateManyInput[];
  membros: Prisma.MembroCreateManyInput[];
  caravanas: Prisma.CaravanaCreateManyInput[];
  inscricoes: Prisma.InscricaoCreateManyInput[];
  checklists: Prisma.ChecklistPrimeiraInvestiduraCreateManyInput[];
  pedidos: Prisma.PedidoAgendamentoCreateManyInput[];
  vagas: Prisma.VagaAgendamentoGrupoCreateManyInput[];
};

/** Validade da recomendação, relativa ao dia da caravana principal. */
type Validade = "longa" | "vencida" | "vencendo" | "sem-data";

type Pessoa = {
  nome: string;
  apelido?: string;
  org: Organizacao | null;
  vinculo?: TipoVinculo;
  sexo: Sexo;
  /** Anos de idade no ano da caravana. */
  idade: number;
  rec: RecomendacaoTipo;
  validade?: Validade;
  recemConverso?: boolean;
  investido?: boolean;
};

/** O que a pessoa faz na caravana principal. */
type NaPrincipal = {
  /** null = ordenança ainda não definida. */
  atividade: Ordenanca | "JARDINS" | null;
  rec?: StatusRecomendacao | null;
  agendamento?: StatusSimples | null;
  nomes?: NomesDeFamilia | null;
  pagamento: StatusPagamento;
  embarcou?: boolean;
  fila?: boolean;
  /** Aparece no lembrete "marcar entrevista com o bispo" das mensagens. */
  entrevista?: boolean;
};

// Cada linha mostra algo do app. O comentário diz o quê.
const PESSOAS: Array<[Pessoa, NaPrincipal | null]> = [
  // Em dia, para os números do resumo não serem só pendência.
  [{ nome: "Ana Paula Ribeiro", org: "SOCIEDADE_SOCORRO", sexo: "FEMININO", idade: 41, rec: "MEMBRO_INVESTIDO", validade: "longa", investido: true },
    { atividade: "INVESTIDURA", rec: "VALIDA", agendamento: "SIM", nomes: "PROPRIOS_PRONTOS", pagamento: "PAGO", embarcou: true }],
  [{ nome: "Carlos Eduardo Ribeiro", org: "QUORUM_ELDERES", sexo: "MASCULINO", idade: 44, rec: "MEMBRO_INVESTIDO", validade: "longa", investido: true },
    { atividade: "INVESTIDURA", rec: "VALIDA", agendamento: "SIM", nomes: "PROPRIOS_PRONTOS", pagamento: "PAGO", embarcou: true }],
  [{ nome: "Marta Lúcia Fernandes", apelido: "Irmã Marta", org: "SOCIEDADE_SOCORRO", sexo: "FEMININO", idade: 63, rec: "MEMBRO_INVESTIDO", validade: "longa", investido: true },
    { atividade: "INICIATORIA", rec: "VALIDA", agendamento: "SIM", nomes: "USARA_NOMES_DO_TEMPLO", pagamento: "PAGO", embarcou: true }],
  [{ nome: "José Antônio Fernandes", org: "QUORUM_ELDERES", sexo: "MASCULINO", idade: 66, rec: "MEMBRO_INVESTIDO", validade: "longa", investido: true },
    { atividade: "INICIATORIA", rec: "VALIDA", agendamento: "SIM", nomes: "USARA_NOMES_DO_TEMPLO", pagamento: "BENEFICIO_AREA", embarcou: true }],
  [{ nome: "Beatriz Moreira Lima", org: "MOCAS", sexo: "FEMININO", idade: 15, rec: "USO_LIMITADO", validade: "longa" },
    { atividade: "BATISTERIO", rec: "VALIDA", agendamento: "SIM", nomes: "PROPRIOS_PRONTOS", pagamento: "PAGO", embarcou: true }],
  [{ nome: "Lucas Moreira Lima", org: "RAPAZES", sexo: "MASCULINO", idade: 13, rec: "USO_LIMITADO", validade: "longa" },
    { atividade: "BATISTERIO", rec: "VALIDA", agendamento: "SIM", nomes: "PRECISA_DE_AJUDA", pagamento: "PAGO", embarcou: true }],
  [{ nome: "Gabriel Souza Martins", org: "RAPAZES", sexo: "MASCULINO", idade: 16, rec: "USO_LIMITADO", validade: "longa" },
    { atividade: "BATISTERIO", rec: "VALIDA", agendamento: "SIM", nomes: "USARA_NOMES_DO_TEMPLO", pagamento: "PENDENTE" }],
  [{ nome: "Isabela Costa Nunes", org: "MOCAS", sexo: "FEMININO", idade: 14, rec: "USO_LIMITADO", validade: "longa" },
    { atividade: "BATISTERIO", rec: "VALIDA", agendamento: null, nomes: null, pagamento: "PENDENTE" }],
  // Menina que só faz 12 no ano que vem: aviso "idade-batisterio".
  [{ nome: "Laura Costa Nunes", org: "PRIMARIA", sexo: "FEMININO", idade: 11, rec: "USO_LIMITADO", validade: "longa" },
    { atividade: "BATISTERIO", rec: "VALIDA", agendamento: null, nomes: "USARA_NOMES_DO_TEMPLO", pagamento: "ISENTO" }],
  // 1ª investidura com acompanhante designado (o próximo da lista).
  [{ nome: "Rafael Almeida Prado", org: "QUORUM_ELDERES", sexo: "MASCULINO", idade: 19, rec: "ORDENANCAS_PROPRIAS", validade: "longa" },
    { atividade: "PRIMEIRA_INVESTIDURA", rec: "VALIDA", agendamento: "SIM", nomes: null, pagamento: "PAGO" }],
  [{ nome: "Marcos Vinícius Prado", org: "QUORUM_ELDERES", sexo: "MASCULINO", idade: 48, rec: "MEMBRO_INVESTIDO", validade: "longa", investido: true },
    { atividade: "INVESTIDURA", rec: "VALIDA", agendamento: "SIM", nomes: "PROPRIOS_PRONTOS", pagamento: "PAGO", embarcou: true }],
  // Recém-converso no batistério, sem acompanhante: aviso médio.
  [{ nome: "Tiago Henrique Barros", org: "QUORUM_ELDERES", sexo: "MASCULINO", idade: 27, rec: "USO_LIMITADO", validade: "longa", recemConverso: true },
    { atividade: "BATISTERIO", rec: "VALIDA", agendamento: "SIM", nomes: "PRECISA_DE_AJUDA", pagamento: "PENDENTE" }],
  // Sem recomendação e marcado para o batistério: "sem-recomendacao".
  [{ nome: "Fernanda Oliveira Rocha", org: "SOCIEDADE_SOCORRO", sexo: "FEMININO", idade: 35, rec: "NENHUMA" },
    { atividade: "BATISTERIO", rec: null, agendamento: null, nomes: null, pagamento: "PENDENTE", entrevista: true }],
  // Uso limitado marcado para investidura: "recomendacao-incompativel".
  [{ nome: "Pedro Henrique Santos", org: "RAPAZES", sexo: "MASCULINO", idade: 17, rec: "USO_LIMITADO", validade: "longa" },
    { atividade: "INVESTIDURA", rec: "VALIDA", agendamento: "SIM", nomes: "USARA_NOMES_DO_TEMPLO", pagamento: "PAGO", embarcou: true }],
  // Recomendação vence antes da caravana: "recomendacao-vencida".
  [{ nome: "Cláudia Regina Matos", org: "SOCIEDADE_SOCORRO", sexo: "FEMININO", idade: 52, rec: "MEMBRO_INVESTIDO", validade: "vencida", investido: true },
    { atividade: "INVESTIDURA", rec: null, agendamento: "SIM", nomes: "PROPRIOS_PRONTOS", pagamento: "PAGO", entrevista: true }],
  // Vence logo depois da caravana: "recomendacao-vencendo".
  [{ nome: "Roberto Carlos Matos", org: "QUORUM_ELDERES", sexo: "MASCULINO", idade: 55, rec: "MEMBRO_INVESTIDO", validade: "vencendo", investido: true },
    { atividade: "INICIATORIA", rec: "VALIDA", agendamento: "SIM", nomes: "PROPRIOS_PRONTOS", pagamento: "PAGO", embarcou: true }],
  // Tipo anotado, mas sem a data impressa: "recomendacao-sem-data".
  [{ nome: "Simone Aparecida Teixeira", org: "SOCIEDADE_SOCORRO", sexo: "FEMININO", idade: 46, rec: "MEMBRO_INVESTIDO", validade: "sem-data", investido: true },
    { atividade: "INVESTIDURA", rec: null, agendamento: null, nomes: null, pagamento: "PENDENTE" }],
  // Ordenança ainda não escolhida: "ordenanca-indefinida".
  [{ nome: "Juliana Mendes Carvalho", org: "MOCAS", sexo: "FEMININO", idade: 17, rec: "USO_LIMITADO", validade: "longa" },
    { atividade: null, rec: null, agendamento: null, nomes: null, pagamento: "PENDENTE" }],
  [{ nome: "André Luiz Carvalho", org: "QUORUM_ELDERES", sexo: "MASCULINO", idade: 39, rec: "MEMBRO_INVESTIDO", validade: "longa", investido: true },
    { atividade: null, rec: "VALIDA", agendamento: null, nomes: null, pagamento: "PAGO" }],
  // Selamento: ordenança própria, agendada à parte.
  [{ nome: "Patrícia Gomes Duarte", org: "SOCIEDADE_SOCORRO", sexo: "FEMININO", idade: 29, rec: "ORDENANCAS_PROPRIAS", validade: "longa", investido: true },
    { atividade: "SELAMENTO_CONJUGE", rec: "VALIDA", agendamento: "NAO", nomes: null, pagamento: "PAGO" }],
  [{ nome: "Felipe Augusto Duarte", org: "QUORUM_ELDERES", sexo: "MASCULINO", idade: 31, rec: "ORDENANCAS_PROPRIAS", validade: "longa", investido: true },
    { atividade: "SELAMENTO_CONJUGE", rec: "VALIDA", agendamento: "NAO", nomes: null, pagamento: "PAGO" }],
  // Só acompanham, nos jardins: um pesquisador e uma convidada.
  [{ nome: "Ricardo Alves Pinto", org: null, vinculo: "PESQUISADOR", sexo: "MASCULINO", idade: 33, rec: "NENHUMA" },
    { atividade: "JARDINS", pagamento: "ISENTO", embarcou: true }],
  [{ nome: "Helena Pinto Sales", org: null, vinculo: "CONVIDADO", sexo: "FEMININO", idade: 58, rec: "NENHUMA" },
    { atividade: "JARDINS", pagamento: "PENDENTE" }],
  [{ nome: "Daniela Freitas Souza", org: "SOCIEDADE_SOCORRO", sexo: "FEMININO", idade: 37, rec: "MEMBRO_INVESTIDO", validade: "longa", investido: true },
    { atividade: "INVESTIDURA", rec: "VALIDA", agendamento: "SIM", nomes: "PROPRIOS_PRONTOS", pagamento: "BENEFICIO_AREA", embarcou: true }],
  [{ nome: "Eduardo Freitas Souza", org: "QUORUM_ELDERES", sexo: "MASCULINO", idade: 40, rec: "MEMBRO_INVESTIDO", validade: "longa", investido: true },
    { atividade: "INVESTIDURA", rec: "VALIDA", agendamento: "SIM", nomes: "PROPRIOS_PRONTOS", pagamento: "PAGO" }],
  [{ nome: "Vitória Campos Reis", org: "MOCAS", sexo: "FEMININO", idade: 12, rec: "USO_LIMITADO", validade: "longa" },
    { atividade: "BATISTERIO", rec: "VALIDA", agendamento: "SIM", nomes: "USARA_NOMES_DO_TEMPLO", pagamento: "PAGO" }],
  // Fila de espera: o ônibus lotou.
  [{ nome: "Sérgio Nascimento Cruz", org: "QUORUM_ELDERES", sexo: "MASCULINO", idade: 50, rec: "MEMBRO_INVESTIDO", validade: "longa", investido: true },
    { atividade: "INVESTIDURA", rec: "VALIDA", agendamento: null, nomes: null, pagamento: "PENDENTE", fila: true }],
  [{ nome: "Rosana Cruz Nascimento", org: "SOCIEDADE_SOCORRO", sexo: "FEMININO", idade: 49, rec: "MEMBRO_INVESTIDO", validade: "longa", investido: true },
    { atividade: "INVESTIDURA", rec: "VALIDA", agendamento: null, nomes: null, pagamento: "PENDENTE", fila: true }],
  [{ nome: "Mateus Lopes Viana", org: "RAPAZES", sexo: "MASCULINO", idade: 14, rec: "USO_LIMITADO", validade: "longa" },
    { atividade: "BATISTERIO", rec: "VALIDA", agendamento: null, nomes: null, pagamento: "PENDENTE", fila: true }],
  // Cadastrada, mas fora desta caravana: a tela de membros não é só a lista
  // da caravana.
  [{ nome: "Teresa Cristina Viana", org: "PRIMARIA", sexo: "FEMININO", idade: 45, rec: "MEMBRO_INVESTIDO", validade: "longa", investido: true },
    null],
];

/** Quem foi na caravana de 30 dias atrás (índices em PESSOAS). */
const NA_REALIZADA = [0, 1, 2, 3, 4, 5, 10, 23, 24, 29];

/** O acompanhante da 1ª investidura (índice 9) é o índice 10. */
const ACOMPANHAMENTOS: Array<[number, number]> = [[9, 10]];

const idMembro = (i: number) => `demo-membro-${String(i + 1).padStart(2, "0")}`;
const idInscricao = (caravana: "p" | "r", i: number) =>
  `demo-insc-${caravana}-${String(i + 1).padStart(2, "0")}`;

/** (00) 9xxxx-xxxx: DDD 00 não existe, então não é o número de ninguém. */
function telefone(i: number): string {
  const n = String(1001 + i * 37).padStart(4, "0");
  const m = String((i * 7919) % 10000).padStart(4, "0");
  return `(00) 9${n}-${m}`;
}

export function gerarDemonstracao(hoje: Date): CargaDaDemonstracao {
  const h = Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth(), hoje.getUTCDate());
  const dia = (n: number) => new Date(h + n * DIA);
  const dataPrincipal = dia(21);
  const dataRealizada = dia(-30);
  const anoDaCaravana = dataPrincipal.getUTCFullYear();

  const validadeAte: Record<Validade, Date | null> = {
    longa: new Date(dataPrincipal.getTime() + 400 * DIA),
    vencida: new Date(dataPrincipal.getTime() - 10 * DIA),
    vencendo: new Date(dataPrincipal.getTime() + 20 * DIA),
    "sem-data": null,
  };

  const membros: Prisma.MembroCreateManyInput[] = PESSOAS.map(([p], i) => ({
    id: idMembro(i),
    nomeCompleto: p.nome,
    nomeNormalizado: normalizarNome(p.nome),
    apelido: p.apelido ?? null,
    unidadeId: ID_UNIDADE,
    organizacao: p.org,
    tipoVinculo: p.vinculo ?? "MEMBRO",
    sexo: p.sexo,
    anoNascimento: anoDaCaravana - p.idade,
    telefone: telefone(i),
    recemConverso: p.recemConverso ?? false,
    ehInvestido: p.investido ?? false,
    recomendacaoTipo: p.rec,
    recomendacaoValidaAte: p.rec === "NENHUMA" ? null : validadeAte[p.validade ?? "longa"],
  }));

  // Na caravana principal: confirmados na ordem da lista; a fila depois.
  const inscricoes: Prisma.InscricaoCreateManyInput[] = [];
  let ordem = 0;
  let posicaoFila = 0;
  PESSOAS.forEach(([, na], i) => {
    if (!na) return;
    const jardins = na.atividade === "JARDINS";
    const pago = na.pagamento === "PAGO";
    inscricoes.push({
      id: idInscricao("p", i),
      caravanaId: ID_CARAVANA_PRINCIPAL,
      membroId: idMembro(i),
      situacao: na.fila ? "FILA_ESPERA" : "CONFIRMADA",
      // Como no resto do app (src/lib/fila.ts): na fila, a ordem é 0.
      ordem: na.fila ? 0 : ++ordem,
      posicaoFila: na.fila ? ++posicaoFila : null,
      participacao: jardins ? "ACOMPANHANTE_JARDINS" : "ORDENANCA",
      ordenanca: na.atividade === "JARDINS" ? null : na.atividade,
      recomendacaoStatus: jardins ? null : (na.rec ?? null),
      agendamentoStatus: jardins ? null : (na.agendamento ?? null),
      nomesDeFamilia: jardins ? null : (na.nomes ?? null),
      precisaAjudaEntrevista: na.entrevista ?? false,
      pagamentoStatus: na.pagamento,
      valorPago: pago ? VALOR_POR_PESSOA : null,
      valorBeneficioArea: na.pagamento === "BENEFICIO_AREA" ? VALOR_POR_PESSOA : null,
      checkinIda: na.embarcou ? new Date(dataPrincipal.getTime() + 8.5 * 60 * 60 * 1000) : null,
    });
  });

  for (const [acompanhado, acompanhante] of ACOMPANHAMENTOS) {
    const alvo = inscricoes.find((x) => x.id === idInscricao("p", acompanhado))!;
    alvo.acompanhanteId = idInscricao("p", acompanhante);
  }

  NA_REALIZADA.forEach((i, n) => {
    const ida = new Date(dataRealizada.getTime() + 8.5 * 60 * 60 * 1000);
    inscricoes.push({
      id: idInscricao("r", i),
      caravanaId: ID_CARAVANA_REALIZADA,
      membroId: idMembro(i),
      situacao: "CONFIRMADA",
      ordem: n + 1,
      participacao: "ORDENANCA",
      ordenanca: PESSOAS[i][0].idade < 18 ? "BATISTERIO" : "INVESTIDURA",
      recomendacaoStatus: "VALIDA",
      agendamentoStatus: "SIM",
      nomesDeFamilia: "USARA_NOMES_DO_TEMPLO",
      pagamentoStatus: "PAGO",
      valorPago: VALOR_POR_PESSOA,
      checkinIda: ida,
      checkinVolta: new Date(ida.getTime() + 11 * 60 * 60 * 1000),
    });
  });

  return {
    unidades: [
      { id: ID_UNIDADE, nome: "Ala Exemplo", estaca: "Estaca Exemplo", tipo: "ALA", ehPropria: true },
    ],
    membros,
    caravanas: [
      {
        id: ID_CARAVANA_PRINCIPAL,
        titulo: "Caravana da Ala Exemplo",
        data: dataPrincipal,
        templo: "Templo do Rio de Janeiro",
        unidadeOrganizadoraId: ID_UNIDADE,
        horaSaida: "05:30",
        horaRetornoPrevista: "19:00",
        pontoEncontro: "Estacionamento da capela",
        capacidadeAssentos: inscricoes.filter(
          (x) => x.caravanaId === ID_CARAVANA_PRINCIPAL && x.situacao === "CONFIRMADA",
        ).length,
        valorPorPessoa: VALOR_POR_PESSOA,
        custoTotalTransporte: 1500,
        responsavel: "Irmão Exemplo",
        status: "CONFIRMADA",
      },
      {
        id: ID_CARAVANA_REALIZADA,
        titulo: "Caravana do mês passado",
        data: dataRealizada,
        templo: "Templo do Rio de Janeiro",
        unidadeOrganizadoraId: ID_UNIDADE,
        horaSaida: "05:30",
        capacidadeAssentos: 15,
        valorPorPessoa: VALOR_POR_PESSOA,
        custoTotalTransporte: 600,
        responsavel: "Irmão Exemplo",
        status: "REALIZADA",
      },
    ],
    inscricoes,
    checklists: [
      {
        inscricaoId: idInscricao("p", 9),
        requisitosVerificadosPeloBispo: true,
        entrevistaBispoFeita: true,
        entrevistaEstacaFeita: false,
        agendamentoProprioFeito: true,
        roupasDoTemploProvidenciadas: false,
        acompanhanteDesignado: true,
        orientacaoRecebida: false,
      },
    ],
    pedidos: [
      {
        id: ID_PEDIDO,
        caravanaId: ID_CARAVANA_PRINCIPAL,
        canal: "EMAIL",
        enviadoEm: dia(-3),
        confirmadoEm: dia(-1),
        referencia: "PROTOCOLO-EXEMPLO-0001",
      },
    ],
    vagas: (["BATISTERIO", "INICIATORIA", "INVESTIDURA"] as const).map((ordenanca) => ({
      id: `demo-vaga-${ordenanca.toLowerCase()}`,
      pedidoAgendamentoId: ID_PEDIDO,
      ordenanca,
      vagasConfirmadas: { BATISTERIO: 10, INICIATORIA: 4, INVESTIDURA: 8 }[ordenanca],
    })),
  };
}
