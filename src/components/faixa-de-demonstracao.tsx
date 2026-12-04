"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { recomecarDemonstracao } from "@/app/acoes/demonstracao";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { mensagemDeFalha } from "@/lib/falha";

/**
 * Faixa no topo de todas as telas do site de demonstração. Numa apresentação
 * projetada, ninguém pode sair achando que aqueles nomes são de uma ala. Fica
 * dentro do cabeçalho fixo, para não sumir quando a lista rola. E avisa para
 * não digitar dados reais: quem visita é convidado a mexer, e tudo o que se
 * digita aqui fica visível para as outras visitas até o recomeço.
 */
export function FaixaDeDemonstracao() {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [recomecando, iniciarTransicao] = useTransition();

  function recomecar() {
    iniciarTransicao(async () => {
      try {
        await recomecarDemonstracao();
        setAberto(false);
        toast.success("Demonstração recomeçada.");
        router.push("/");
      } catch (e) {
        toast.error(mensagemDeFalha(e, "recomeçar a demonstração"));
      }
    });
  }

  return (
    <div
      role="note"
      className="bg-amber-100 text-amber-950 dark:bg-amber-950 dark:text-amber-50 border-b border-amber-300 dark:border-amber-800"
    >
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-1 text-sm">
        <p className="min-w-0 flex-1">
          <span aria-hidden="true">🎭 </span>
          <strong>Demonstração</strong> — dados fictícios
          {/* No celular a faixa fica curta, porque ela gruda no topo. O aviso
              completo aparece uma vez no começo da página (AvisoDaDemonstracao). */}
          <span className="hidden sm:inline">
            . Fique à vontade para mexer, mas não digite nomes nem telefones reais.
          </span>
        </p>

        <Dialog open={aberto} onOpenChange={setAberto}>
          <DialogTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              aria-label="Recomeçar dados"
              className="min-h-11 shrink-0 border-amber-400 bg-transparent hover:bg-amber-200 dark:border-amber-700 dark:hover:bg-amber-900"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              Recomeçar<span className="hidden sm:inline">&nbsp;dados</span>
            </Button>
          </DialogTrigger>

          <DialogContent>
            <DialogHeader>
              <DialogTitle>Recomeçar a demonstração?</DialogTitle>
              <DialogDescription>
                Os dados fictícios voltam ao estado inicial. O que foi mexido se perde.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setAberto(false)}
                disabled={recomecando}
                className="min-h-11"
              >
                Cancelar
              </Button>
              <Button onClick={recomecar} disabled={recomecando} className="min-h-11">
                {recomecando ? "Recomeçando..." : "Recomeçar"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

/**
 * O aviso completo, no celular: uma vez no começo da página, sem grudar no
 * topo — grudado, com a letra grande, a faixa ocupava metade da tela.
 */
export function AvisoDaDemonstracao() {
  return (
    <p className="text-muted-foreground mb-4 text-sm sm:hidden">
      Fique à vontade para mexer, mas não digite nomes nem telefones reais.
    </p>
  );
}
