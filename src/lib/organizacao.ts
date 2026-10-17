import { ROTULO_ORGANIZACAO_CURTO } from "@/lib/dominio";
import type { Organizacao } from "@/generated/prisma/enums";

/**
 * Filtro de organização da lista de inscritos.
 *
 * Todas as organizações aparecem sempre, mesmo sem ninguém inscrito nelas: uma
 * opção que some faz a liderança achar que o app não tem aquela organização —
 * foi o que aconteceu com "Rapazes". "Sem organização" existe porque o
 * cadastro aceita membro sem nenhuma.
 */
export type FiltroDeOrganizacao = Organizacao | "todas" | "sem";

export const ORGANIZACOES = Object.keys(ROTULO_ORGANIZACAO_CURTO) as Organizacao[];

export function correspondeAOrganizacao(
  organizacaoDoMembro: Organizacao | null,
  filtro: FiltroDeOrganizacao,
): boolean {
  if (filtro === "todas") return true;
  if (filtro === "sem") return organizacaoDoMembro === null;
  return organizacaoDoMembro === filtro;
}

/**
 * Quantos inscritos há em cada organização — inclusive nas zeradas, que
 * continuam no filtro. Com a contagem ao lado, a liderança vê que "Rapazes
 * (0)" é ausência de gente, não defeito do app.
 */
export function contarPorOrganizacao(
  organizacoesDosMembros: Array<Organizacao | null>,
): Record<FiltroDeOrganizacao, number> {
  const contagem = {
    todas: organizacoesDosMembros.length,
    sem: 0,
  } as Record<FiltroDeOrganizacao, number>;
  for (const o of ORGANIZACOES) contagem[o] = 0;
  for (const o of organizacoesDosMembros) contagem[o ?? "sem"]++;
  return contagem;
}
