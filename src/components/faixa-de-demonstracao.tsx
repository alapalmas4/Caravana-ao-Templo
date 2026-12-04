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
 * projetada, ninguém pode sair achando que aqueles nomes são de uma ala.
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
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-1.5 text-sm">
        <p>
          <strong>🎭 Demonstração</strong> — dados fictícios. Fique à vontade para mexer.
        </p>

        <Dialog open={aberto} onOpenChange={setAberto}>
          <DialogTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11 border-amber-400 bg-transparent hover:bg-amber-200 dark:border-amber-700 dark:hover:bg-amber-900"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              Recomeçar dados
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
