"use server";

import { revalidatePath } from "next/cache";
import { exigirDemonstracao } from "@/lib/demonstracao";
import { recriarDemonstracao } from "@/lib/demonstracao-banco";

/**
 * "Recomeçar dados" da faixa. Só existe no site de demonstração: em qualquer
 * outro, a trava lança erro antes de tocar no banco.
 */
export async function recomecarDemonstracao(): Promise<void> {
  exigirDemonstracao();
  await recriarDemonstracao();
  revalidatePath("/", "layout");
}
