import { describe, expect, it } from "vitest";
import {
  diaDaDemonstracao,
  emDemonstracao,
  exigirDemonstracao,
  marcaDoDia,
  podeApagarParaDemonstracao,
} from "./demonstracao";

describe("chave do modo demonstração", () => {
  it("liga só com MODO_DEMONSTRACAO=1", () => {
    expect(emDemonstracao({ MODO_DEMONSTRACAO: "1" })).toBe(true);
  });

  it("fica desligada com qualquer outro valor — inclusive nos sites reais, sem a variável", () => {
    for (const valor of [undefined, "", "0", "true", "sim", " 1"]) {
      expect(emDemonstracao({ MODO_DEMONSTRACAO: valor })).toBe(false);
    }
    expect(emDemonstracao({})).toBe(false);
  });

  it("recusa ação destrutiva fora do site de demonstração", () => {
    // É a trava que impede apagar o banco de uma ala de verdade.
    expect(() => exigirDemonstracao({})).toThrow("Ação exclusiva do site de demonstração.");
    expect(() => exigirDemonstracao({ MODO_DEMONSTRACAO: "0" })).toThrow();
    expect(() => exigirDemonstracao({ MODO_DEMONSTRACAO: "1" })).not.toThrow();
  });

  it("marca o dia com a versão da carga", () => {
    expect(marcaDoDia(new Date("2026-12-04T15:00:00Z"))).toBe("1|2026-12-04");
    expect(marcaDoDia(new Date("2026-12-04T23:59:59Z"))).toBe("1|2026-12-04");
  });

  it("não vira o dia no meio de uma apresentação à noite — só às 3h de Brasília", () => {
    // 21h30 em Brasília (00h30 UTC do dia seguinte): ainda é o dia 4.
    expect(marcaDoDia(new Date("2026-12-05T00:30:00Z"))).toBe("1|2026-12-04");
    expect(marcaDoDia(new Date("2026-12-05T05:59:00Z"))).toBe("1|2026-12-04");
    // 3h30 em Brasília: dia novo.
    expect(marcaDoDia(new Date("2026-12-05T06:30:00Z"))).toBe("1|2026-12-05");
    expect(diaDaDemonstracao(new Date("2026-12-05T00:30:00Z")).toISOString().slice(0, 10)).toBe(
      "2026-12-04",
    );
  });
});

describe("trava contra apagar o banco de uma ala", () => {
  it("só apaga banco vazio ou banco que já é da demonstração", () => {
    expect(podeApagarParaDemonstracao({ unidades: 0, temMarca: false })).toBe(true);
    expect(podeApagarParaDemonstracao({ unidades: 1, temMarca: true })).toBe(true);
  });

  it("recusa um banco com dados e sem a marca — o de uma ala ligado por engano", () => {
    expect(podeApagarParaDemonstracao({ unidades: 1, temMarca: false })).toBe(false);
    expect(podeApagarParaDemonstracao({ unidades: 3, temMarca: false })).toBe(false);
  });
});
