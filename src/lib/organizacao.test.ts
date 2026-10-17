import { describe, expect, it } from "vitest";
import {
  contarPorOrganizacao,
  correspondeAOrganizacao,
  ORGANIZACOES,
  type FiltroDeOrganizacao,
} from "./organizacao";

describe("filtro de organização", () => {
  it("lista todas as organizações do banco — nenhuma fica de fora", () => {
    // O defeito original: "Rapazes" não aparecia porque o filtro só mostrava
    // as organizações que já tinham alguém inscrito.
    expect(ORGANIZACOES).toEqual([
      "QUORUM_ELDERES",
      "SOCIEDADE_SOCORRO",
      "MOCAS",
      "RAPAZES",
      "PRIMARIA",
    ]);
  });

  it("\"todas\" não exclui ninguém, nem quem está sem organização", () => {
    expect(correspondeAOrganizacao("RAPAZES", "todas")).toBe(true);
    expect(correspondeAOrganizacao(null, "todas")).toBe(true);
  });

  it("filtra pela organização escolhida", () => {
    expect(correspondeAOrganizacao("RAPAZES", "RAPAZES")).toBe(true);
    expect(correspondeAOrganizacao("MOCAS", "RAPAZES")).toBe(false);
    expect(correspondeAOrganizacao(null, "RAPAZES")).toBe(false);
  });

  it("\"sem\" acha justamente quem não tem organização", () => {
    expect(correspondeAOrganizacao(null, "sem")).toBe(true);
    expect(correspondeAOrganizacao("PRIMARIA", "sem")).toBe(false);
  });

  it("toda organização do banco é um filtro válido e acha quem é dela", () => {
    for (const o of ORGANIZACOES) {
      const filtro: FiltroDeOrganizacao = o;
      expect(correspondeAOrganizacao(o, filtro)).toBe(true);
    }
  });
});

describe("contarPorOrganizacao", () => {
  it("conta cada organização, inclusive as zeradas e quem está sem", () => {
    expect(
      contarPorOrganizacao(["MOCAS", "MOCAS", null, "QUORUM_ELDERES"]),
    ).toEqual({
      todas: 4,
      QUORUM_ELDERES: 1,
      SOCIEDADE_SOCORRO: 0,
      MOCAS: 2,
      RAPAZES: 0,
      PRIMARIA: 0,
      sem: 1,
    });
  });

  it("a contagem de cada filtro é a mesma que o filtro devolve", () => {
    const membros = ["RAPAZES", null, "PRIMARIA", "RAPAZES"] as const;
    const contagem = contarPorOrganizacao([...membros]);
    for (const filtro of [...ORGANIZACOES, "sem", "todas"] as FiltroDeOrganizacao[]) {
      const pelaRegra = membros.filter((m) => correspondeAOrganizacao(m, filtro)).length;
      expect(contagem[filtro]).toBe(pelaRegra);
    }
  });
});
