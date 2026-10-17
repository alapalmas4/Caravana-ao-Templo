"use client";

import { useMemo, useState, useTransition } from "react";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { atualizarValoresDoPagamento } from "@/app/acoes/inscricoes";
import { ChipPagamento } from "@/components/chips-da-inscricao";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ROTULO_PAGAMENTO } from "@/lib/dominio";
import {
  contarPorPagamento,
  filtrarPorPagamento,
  formatarDinheiro,
  type FiltroDePagamento,
  type ResumoFinanceiro,
} from "@/lib/financeiro";
import { cn } from "@/lib/utils";
import type { StatusPagamento } from "@/generated/prisma/enums";

export type LinhaFinanceira = {
  id: string;
  nome: string;
  pagamentoStatus: StatusPagamento;
  valorPago: number | null;
  valorBeneficioArea: number | null;
};

function Numero({
  rotulo,
  valor,
  detalhe,
  tom,
}: {
  rotulo: string;
  valor: string;
  detalhe?: string;
  tom?: "positivo" | "negativo";
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-muted-foreground text-sm">{rotulo}</p>
        <p
          className={cn(
            "text-2xl font-semibold tabular-nums",
            tom === "negativo" && "text-red-600 dark:text-red-400",
            tom === "positivo" && "text-emerald-600 dark:text-emerald-400",
          )}
        >
          {valor}
        </p>
        {detalhe ? <p className="text-muted-foreground text-xs">{detalhe}</p> : null}
      </CardContent>
    </Card>
  );
}

/**
 * "Todos" primeiro; depois os status, tirados dos rótulos do banco — assim um
 * status novo no schema aparece aqui sozinho, sem ninguém lembrar de incluir.
 */
const OPCOES_DE_FILTRO: Array<{ valor: FiltroDePagamento; rotulo: string }> = [
  { valor: "todos", rotulo: "Todos os pagamentos" },
  ...(Object.keys(ROTULO_PAGAMENTO) as StatusPagamento[]).map((status) => ({
    valor: status,
    rotulo: ROTULO_PAGAMENTO[status],
  })),
];

function paraNumero(texto: string): number | null {
  const limpo = texto.trim().replace(",", ".");
  if (!limpo) return null;
  const numero = Number(limpo);
  return Number.isFinite(numero) ? numero : null;
}

export function PainelFinanceiro({
  resumo,
  linhas,
  relatorio,
}: {
  resumo: ResumoFinanceiro;
  linhas: LinhaFinanceira[];
  relatorio: string;
}) {
  const [valores, setValores] = useState<Record<string, { pago: string; beneficio: string }>>(
    () =>
      Object.fromEntries(
        linhas.map((l) => [
          l.id,
          {
            pago: l.valorPago?.toString() ?? "",
            beneficio: l.valorBeneficioArea?.toString() ?? "",
          },
        ]),
      ),
  );
  const [salvando, iniciarTransicao] = useTransition();
  const [filtro, setFiltro] = useState<FiltroDePagamento>("todos");

  const contagem = useMemo(() => contarPorPagamento(linhas), [linhas]);
  const visiveis = useMemo(() => filtrarPorPagamento(linhas, filtro), [linhas, filtro]);

  /**
   * O que está escrito no campo. Sem login, outra pessoa pode mexer na mesma
   * caravana: quando a linha chega nova do servidor e ainda não foi digitada
   * aqui, vale o valor do servidor — não um campo vazio.
   */
  function campos(linha: LinhaFinanceira) {
    return (
      valores[linha.id] ?? {
        pago: linha.valorPago?.toString() ?? "",
        beneficio: linha.valorBeneficioArea?.toString() ?? "",
      }
    );
  }

  function salvar(linha: LinhaFinanceira) {
    const atual = campos(linha);
    iniciarTransicao(async () => {
      try {
        await atualizarValoresDoPagamento({
          inscricaoId: linha.id,
          valorPago: paraNumero(atual.pago),
          valorBeneficioArea: paraNumero(atual.beneficio),
        });
        toast.success(`Valores de ${linha.nome} salvos.`);
      } catch {
        toast.error(`Não deu para salvar os valores de ${linha.nome}.`);
      }
    });
  }

  async function copiarRelatorio() {
    try {
      await navigator.clipboard.writeText(relatorio);
      toast.success("Relatório copiado. É só colar para o secretário.");
    } catch {
      toast.error("Não deu para copiar. Selecione o texto e copie à mão.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Numero
          rotulo="Total em caixa"
          valor={formatarDinheiro(resumo.totalEmCaixa)}
          detalhe={`${resumo.pagantes} pagaram · ${resumo.comBeneficioDaArea} com benefício`}
        />
        <Numero
          rotulo="Custo do transporte"
          valor={formatarDinheiro(resumo.custoTotal)}
        />
        <Numero
          rotulo="Saldo"
          valor={formatarDinheiro(resumo.saldo)}
          tom={resumo.saldo < 0 ? "negativo" : "positivo"}
          detalhe={resumo.saldo < 0 ? "Falta cobrir o ônibus" : "Cobre o ônibus"}
        />
        <Numero
          rotulo="Ainda a receber"
          valor={formatarDinheiro(resumo.aReceber)}
          detalhe={`${resumo.pendentes} pendente(s) · ${resumo.isentos} isento(s)`}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Relatório para o secretário</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <pre className="bg-muted overflow-auto rounded-md p-3 text-sm whitespace-pre-wrap">
            {relatorio}
          </pre>
          <Button onClick={copiarRelatorio} className="min-h-11">
            <Copy className="size-4" aria-hidden="true" />
            Copiar relatório
          </Button>
        </CardContent>
      </Card>

      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold">
            Valores por pessoa{" "}
            <span className="text-muted-foreground font-normal">
              ({visiveis.length}
              {visiveis.length !== linhas.length ? ` de ${linhas.length}` : ""})
            </span>
          </h2>
          <p className="text-muted-foreground text-sm">
            Marcar &quot;Pago&quot; na lista da caravana já preenche o valor por
            pessoa. Ajuste aqui quem pagou diferente.
          </p>
        </div>

        <div>
          <Label htmlFor="filtro-pagamento" className="sr-only">
            Filtrar por situação do pagamento
          </Label>
          <select
            id="filtro-pagamento"
            value={filtro}
            onChange={(e) => setFiltro(e.target.value as FiltroDePagamento)}
            className="border-input bg-background h-11 w-full rounded-md border px-3 text-base sm:w-auto md:text-sm"
          >
            {OPCOES_DE_FILTRO.map((opcao) => (
              <option key={opcao.valor} value={opcao.valor}>
                {opcao.rotulo} ({contagem[opcao.valor]})
              </option>
            ))}
          </select>
        </div>

        {visiveis.length === 0 ? (
          <p className="text-muted-foreground rounded-lg border border-dashed p-6 text-center text-sm">
            {linhas.length === 0
              ? "Ninguém confirmado nesta caravana ainda — quem está na fila de espera não entra nas contas."
              : "Ninguém nesta situação de pagamento."}
          </p>
        ) : null}

        <ul className="space-y-2">
          {visiveis.map((linha) => (
            <li key={linha.id} className="bg-card rounded-lg border p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium break-words">{linha.nome}</span>
                {/* Editável aqui: filtrar os pendentes só ajuda se der para
                    marcar "Pago" na mesma tela. Marcar já preenche o valor. */}
                <ChipPagamento
                  inscricaoId={linha.id}
                  status={linha.pagamentoStatus}
                />
              </div>

              <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                <div className="space-y-1">
                  <Label htmlFor={`pago-${linha.id}`} className="text-xs">
                    Pagou (R$)
                  </Label>
                  <Input
                    id={`pago-${linha.id}`}
                    inputMode="decimal"
                    className="h-11"
                    value={campos(linha).pago}
                    onChange={(e) =>
                      setValores((v) => ({
                        ...v,
                        [linha.id]: { ...campos(linha), pago: e.target.value },
                      }))
                    }
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor={`beneficio-${linha.id}`} className="text-xs">
                    Benefício da Área (R$)
                  </Label>
                  <Input
                    id={`beneficio-${linha.id}`}
                    inputMode="decimal"
                    className="h-11"
                    value={campos(linha).beneficio}
                    onChange={(e) =>
                      setValores((v) => ({
                        ...v,
                        [linha.id]: { ...campos(linha), beneficio: e.target.value },
                      }))
                    }
                  />
                </div>

                <div className="flex items-end">
                  <Button
                    variant="outline"
                    onClick={() => salvar(linha)}
                    disabled={salvando}
                    className="min-h-11 w-full sm:w-auto"
                  >
                    Salvar
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
