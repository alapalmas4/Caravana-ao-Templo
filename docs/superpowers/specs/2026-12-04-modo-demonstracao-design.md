# Modo demonstração — desenho

## Por quê

Mostrar o app a líderes de **outras unidades**, antes de adotarem, para entenderem o que ele faz. O
link é enviado livremente, então por trás dele não pode haver nenhum dado real. Inspiração: o `?demo`
do iSUD (faixa fixa, "Recomeçar dados", dados que saem de hoje), adaptado a um app sem login.

## Abordagens consideradas

- **`?demo` no site da ala, como no iSUD** — descartada: sem login, quem recebe o link apaga o `?demo`
  e vê os membros reais.
- **`?demo` + site próprio de demonstração** — descartada pelo dono: o `?demo` não entra nos sites
  das alas.
- **Site só de demonstração (escolhida)** — um terceiro deploy do mesmo código, com banco próprio e
  uma variável que liga o modo. Os sites reais não mudam.

## Como funciona

- Terceiro projeto na Vercel, a partir do repositório `alapalmas4/Caravana-ao-Templo`, com banco Neon
  próprio (pelo Storage) e a variável `MODO_DEMONSTRACAO=1`. Nos sites reais a variável não existe e
  nada muda. *(Escolha do construtor: este repositório porque o deploy dele já cria as tabelas
  sozinho, e um banco de demonstração nasce vazio.)*
- Com o modo ligado:
  - **Faixa fixa no topo de todas as telas:** "🎭 Demonstração — dados fictícios. Fique à vontade
    para mexer.", com o botão **Recomeçar dados** (pede confirmação). O título da aba ganha
    "Demonstração —".
  - **Dados recriados sozinhos** no primeiro acesso de cada dia, e quando a carga de exemplo mudar de
    versão. As datas saem de hoje, para a apresentação nunca abrir com a caravana no passado.
  - Todo mundo que estiver na demonstração vê os mesmos dados (fica no servidor, não no navegador).
    Por isso, o recomeço diário e o botão.
- **Dados fictícios que passam por todas as funções:**
  - Unidade "Ala Exemplo" / "Estaca Exemplo".
  - Cerca de 30 membros, cobrindo:
    - todas as organizações, inclusive Rapazes, e gente sem organização;
    - membro, pesquisador e convidado;
    - recém-converso e 1ª investidura;
    - recomendação de cada tipo, inclusive vencida e sem data.
  - Uma caravana daqui a umas 3 semanas, que é a principal. Nela aparecem:
    - lotação com fila de espera;
    - alguém só nos jardins;
    - todos os tipos de aviso;
    - pagamento em todos os status;
    - pedido ao templo registrado e acompanhante designado;
    - embarque de ida marcado pela metade.
  - Uma caravana já realizada, para o filtro "Inativas" e para o Duplicar.
- Telefones inventados, com DDD 00 (não existe), e na demonstração o botão do WhatsApp abre a
  mensagem **sem número** (`wa.me/?text=`), com a pessoa escolhendo o contato: a demonstração nunca
  pode abrir conversa com uma pessoa de verdade.
- *(Ajuste ao planejar: saiu o "histórico com autores de exemplo", porque o histórico não aparece em
  nenhuma tela do app.)*
- Versão 1.5.0. Ajuda e MANUAL.md ganham uma linha sobre a demonstração.

## Fora do escopo

- `?demo` nos sites reais.
- Dados separados por visitante.
- Tour guiado ou tutorial.

## O que não pode acontecer

- Qualquer dado real na demonstração, ou dado da demonstração num site real.
- O código da demonstração mudar o comportamento de um site real.
- Telas vazias ou com cara de defeito no meio de uma apresentação.

## Fica a cargo do construtor

Nomes e números exatos; como guardar a "marca do dia" no banco; recriar os dados com segurança
quando duas pessoas abrem a demonstração na virada do dia (a carga nova é montada inteira antes de
apagar a anterior, numa transação só).
