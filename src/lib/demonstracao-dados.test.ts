import { describe, expect, it } from "vitest";
import { calcularAvisos } from "./avisos";
import { exigeAgendamentoProprio } from "./dominio";
import { resumir } from "./resumo";
import { ID_CARAVANA_PRINCIPAL, gerarDemonstracao } from "./demonstracao-dados";

const DIA = 24 * 60 * 60 * 1000;
const meiaNoiteUTC = (d: Date) =>
  new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));

for (const hojeISO of ["2026-12-04T15:00:00Z", "2027-06-15T03:00:00Z"]) {
  describe(`carga da demonstração (hoje = ${hojeISO.slice(0, 10)})`, () => {
    const hoje = new Date(hojeISO);
    const carga = gerarDemonstracao(hoje);
    const principal = carga.caravanas.find((c) => c.id === ID_CARAVANA_PRINCIPAL)!;
    const daPrincipal = carga.inscricoes.filter((i) => i.caravanaId === ID_CARAVANA_PRINCIPAL);
    const membroDe = (id: string) => carga.membros.find((m) => m.id === id)!;

    it("põe a caravana principal 3 semanas à frente e a realizada 30 dias atrás", () => {
      expect(principal.data).toEqual(new Date(meiaNoiteUTC(hoje).getTime() + 21 * DIA));
      expect(principal.status).toBe("CONFIRMADA");
      const realizada = carga.caravanas.find((c) => c.status === "REALIZADA")!;
      expect(realizada.data).toEqual(new Date(meiaNoiteUTC(hoje).getTime() - 30 * DIA));
    });

    it("é sempre a mesma carga para o mesmo dia", () => {
      expect(gerarDemonstracao(hoje)).toEqual(carga);
    });

    it("usa só ids próprios da demonstração", () => {
      const ids = [
        ...carga.unidades, ...carga.membros, ...carga.caravanas, ...carga.inscricoes,
        ...carga.pedidos, ...carga.vagas,
      ].map((x) => x.id);
      for (const id of ids) expect(id).toMatch(/^demo-/);
      expect(new Set(ids).size).toBe(ids.length);
    });

    it("cobre todas as organizações, vínculos e tipos de recomendação", () => {
      const orgs = new Set(carga.membros.map((m) => m.organizacao ?? null));
      for (const o of ["QUORUM_ELDERES", "SOCIEDADE_SOCORRO", "MOCAS", "RAPAZES", "PRIMARIA", null]) {
        expect(orgs).toContain(o);
      }
      expect(new Set(carga.membros.map((m) => m.tipoVinculo))).toEqual(
        new Set(["MEMBRO", "PESQUISADOR", "CONVIDADO"]),
      );
      expect(new Set(carga.membros.map((m) => m.recomendacaoTipo))).toEqual(
        new Set(["NENHUMA", "USO_LIMITADO", "MEMBRO_INVESTIDO", "ORDENANCAS_PROPRIAS"]),
      );
    });

    it("só usa telefones com DDD 00, que não existe", () => {
      const telefones = carga.membros.map((m) => m.telefone).filter(Boolean);
      expect(telefones.length).toBeGreaterThan(0);
      for (const t of telefones) expect(t).toMatch(/^\(00\) 9\d{4}-\d{4}$/);
    });

    it("segue a regra do app para a fila: ordem 0, posição 1, 2, 3", () => {
      const fila = daPrincipal.filter((i) => i.situacao === "FILA_ESPERA");
      for (const i of fila) expect(i.ordem).toBe(0);
      expect(fila.map((i) => i.posicaoFila)).toEqual(fila.map((_, n) => n + 1));
      const confirmados = daPrincipal.filter((i) => i.situacao === "CONFIRMADA");
      expect(confirmados.map((i) => i.ordem)).toEqual(confirmados.map((_, n) => n + 1));
    });

    it("tem alguém para o lembrete de entrevista na tela de mensagens", () => {
      const confirmados = daPrincipal.filter((i) => i.situacao === "CONFIRMADA");
      expect(confirmados.some((i) => i.precisaAjudaEntrevista)).toBe(true);
    });

    it("lota o ônibus e deixa gente na fila", () => {
      const confirmados = daPrincipal.filter((i) => i.situacao === "CONFIRMADA");
      expect(confirmados).toHaveLength(principal.capacidadeAssentos);
      expect(daPrincipal.filter((i) => i.situacao === "FILA_ESPERA").length).toBeGreaterThanOrEqual(2);
    });

    it("tem jardins, todos os status de pagamento e embarque pela metade", () => {
      expect(daPrincipal.some((i) => i.participacao === "ACOMPANHANTE_JARDINS")).toBe(true);
      expect(new Set(daPrincipal.map((i) => i.pagamentoStatus))).toEqual(
        new Set(["PENDENTE", "PAGO", "ISENTO", "BENEFICIO_AREA"]),
      );
      const confirmados = daPrincipal.filter((i) => i.situacao === "CONFIRMADA");
      const embarcados = confirmados.filter((i) => i.checkinIda);
      expect(embarcados.length).toBeGreaterThan(0);
      expect(embarcados.length).toBeLessThan(confirmados.length);
    });

    it("tem 1ª investidura com acompanhante e checklist pela metade", () => {
      const primeira = daPrincipal.find(
        (i) => i.ordenanca === "PRIMEIRA_INVESTIDURA" && i.acompanhanteId,
      )!;
      expect(daPrincipal.map((i) => i.id)).toContain(primeira.acompanhanteId);
      const checklist = carga.checklists.find((c) => c.inscricaoId === primeira.id)!;
      const marcas = Object.values(checklist).filter((v) => typeof v === "boolean");
      expect(marcas).toContain(true);
      expect(marcas).toContain(false);
    });

    it("tem pedido ao templo enviado, com vagas só de ordenanças do grupo", () => {
      const pedido = carga.pedidos.find((p) => p.caravanaId === ID_CARAVANA_PRINCIPAL)!;
      expect(pedido.enviadoEm).toBeTruthy();
      const vagas = carga.vagas.filter((v) => v.pedidoAgendamentoId === pedido.id);
      expect(vagas.length).toBeGreaterThan(0);
      for (const v of vagas) expect(exigeAgendamentoProprio(v.ordenanca)).toBe(false);
    });

    it("não deixa nenhuma tela vazia: todo aviso e todo quadrinho com gente", () => {
      const comAvisos = daPrincipal.map((i) => {
        const m = membroDe(i.membroId);
        const avisos = calcularAvisos(
          {
            participacao: i.participacao ?? "ORDENANCA",
            ordenanca: i.ordenanca ?? null,
            situacao: i.situacao ?? "CONFIRMADA",
            acompanhanteId: i.acompanhanteId ?? null,
            membro: {
              recomendacaoTipo: m.recomendacaoTipo ?? "NENHUMA",
              recomendacaoValidaAte: (m.recomendacaoValidaAte as Date | null) ?? null,
              anoNascimento: m.anoNascimento ?? null,
              recemConverso: m.recemConverso ?? false,
            },
          },
          principal.data as Date,
        );
        return {
          situacao: i.situacao ?? "CONFIRMADA",
          participacao: i.participacao ?? "ORDENANCA",
          ordenanca: i.ordenanca ?? null,
          recomendacaoStatus: i.recomendacaoStatus ?? null,
          agendamentoStatus: i.agendamentoStatus ?? null,
          pagamentoStatus: i.pagamentoStatus ?? "PENDENTE",
          valorPago: i.valorPago ?? null,
          avisos,
        };
      });

      const codigos = new Set(comAvisos.flatMap((i) => i.avisos.map((a) => a.codigo)));
      for (const codigo of [
        "sem-recomendacao", "recomendacao-incompativel", "recomendacao-vencida",
        "recomendacao-sem-data", "recomendacao-vencendo", "ordenanca-indefinida",
        "agendamento-proprio", "idade-batisterio", "recem-converso-sem-acompanhante",
      ]) {
        expect(codigos, codigo).toContain(codigo);
      }

      const resumo = resumir(comAvisos, {
        capacidadeAssentos: principal.capacidadeAssentos,
        custoTotalTransporte: principal.custoTotalTransporte ?? null,
      });
      expect(resumo.naFila).toBeGreaterThan(0);
      expect(resumo.comAvisoAlto).toBeGreaterThan(0);
      expect(resumo.ordenancaPendente).toBeGreaterThan(0);
      expect(resumo.recomendacaoPendente).toBeGreaterThan(0);
      expect(resumo.agendamentoPendente).toBeGreaterThan(0);
      expect(resumo.pagamentoPendente).toBeGreaterThan(0);
      expect(resumo.totalArrecadado).toBeGreaterThan(0);
    });
  });
}
