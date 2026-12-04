/**
 * Modo demonstração — chave e marca do dia.
 *
 * O site de demonstração é um deploy à parte, com banco próprio e a variável
 * MODO_DEMONSTRACAO=1. É o link que se manda a outras unidades: por trás dele
 * só existe a "Ala Exemplo", fictícia. Nos sites das alas a variável não
 * existe, e nada daqui roda.
 *
 * Módulo puro (sem banco), para a trava poder ser testada.
 */

type Ambiente = Record<string, string | undefined>;

/** Liga SOMENTE com "1". Qualquer outro valor — ou nenhum — é desligado. */
export function emDemonstracao(ambiente: Ambiente = process.env): boolean {
  return ambiente.MODO_DEMONSTRACAO === "1";
}

/**
 * Trava de tudo que apaga dados. Recriar a demonstração esvazia o banco
 * inteiro: num site de verdade, isso apagaria a ala.
 */
export function exigirDemonstracao(ambiente: Ambiente = process.env): void {
  if (!emDemonstracao(ambiente)) {
    throw new Error("Ação exclusiva do site de demonstração.");
  }
}

/**
 * Sobe quando a carga fictícia muda de forma: a marca guardada deixa de bater
 * e o site recria os dados no formato novo.
 */
export const VERSAO_DA_CARGA = 1;

/**
 * O "dia" da demonstração vira às 3h de Brasília (6h UTC), não à meia-noite
 * UTC — que seria 21h em Brasília, bem no meio de uma apresentação à noite,
 * apagando o que se mostrou para a sala.
 */
export function diaDaDemonstracao(agora: Date): Date {
  return new Date(agora.getTime() - 6 * 60 * 60 * 1000);
}

/** "versão|AAAA-MM-DD" do dia da demonstração. */
export function marcaDoDia(agora: Date): string {
  return `${VERSAO_DA_CARGA}|${diaDaDemonstracao(agora).toISOString().slice(0, 10)}`;
}

/**
 * Segunda trava, além da variável: só se apaga um banco vazio ou um que já é
 * da demonstração (tem a marca). Se o site de demonstração for ligado por
 * engano ao banco de uma ala — que tem unidade e nunca tem a marca —, nada é
 * apagado.
 */
export function podeApagarParaDemonstracao(banco: {
  unidades: number;
  temMarca: boolean;
}): boolean {
  return banco.unidades === 0 || banco.temMarca;
}
