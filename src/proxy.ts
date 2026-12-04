import { NextResponse } from "next/server";
import { emDemonstracao } from "@/lib/demonstracao";

/**
 * Só tem função no site de demonstração: refaz os dados fictícios na virada
 * do dia ANTES de qualquer tela ser montada. No layout não dava — o Next monta
 * layout e página em paralelo, e a primeira visita do dia via a tela vazia ou
 * os dados de ontem.
 *
 * Nos sites das alas, emDemonstracao() é falso e a função sai na primeira
 * linha, sem nem carregar o módulo do banco.
 */
export async function proxy() {
  if (!emDemonstracao()) return NextResponse.next();

  try {
    const { garantirDemonstracaoDeHoje } = await import("@/lib/demonstracao-banco");
    await garantirDemonstracaoDeHoje();
  } catch (erro) {
    // Uma falha (banco fora do ar, trava contra apagar uma ala) não pode
    // derrubar o site: segue com os dados que já estão lá.
    console.error("[demonstração] não foi possível refazer os dados:", erro);
  }
  return NextResponse.next();
}

export const config = {
  // Páginas e ações do app. Fora: API, arquivos do Next e qualquer arquivo com
  // extensão (sw.js, manifest, ícones).
  matcher: ["/((?!api|_next/static|_next/image|.*\\..*).*)"],
};
