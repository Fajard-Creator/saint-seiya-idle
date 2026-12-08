# KLEOS — Reformulação v0.15–v0.16.1 (acompanhamento do Prompt Mestre de 07/12/2026)

Cada item do documento do criador tem um estado:
- **implementado**: o código existe e roda;
- **testado**: tem teste automático ou captura verificada;
- **parcial**: parte foi feita e o restante está descrito;
- **pendente**: ainda não começou;
- **bloqueado**: depende de algo externo (conta, crédito, servidor) e o motivo está registrado.

Os valores de balanceamento, preços e recompensas continuam **provisórios**, aguardando aprovação.

Base: v0.14 enviada ao GitHub (commit 63bbc2f), 122/122 testes. Agora: 136/136 testes (v0.16.1).

## P0 — críticos

| Item | Estado | Notas |
|---|---|---|
| §11 Analógico da Ascensão 3D invertido no eixo X | testado | Causa: "direita" do controle ia para +x do mundo, mas a câmera fica atrás do Hades olhando para +z, e +x aparece à ESQUERDA da tela. Agora a entrada é convertida pela direção real da câmera (`a3dTelaParaMundo`), sem inverter eixos às cegas. O teclado A/D tinha o mesmo erro e também foi corrigido. Teste: 4 eixos e 4 diagonais medidos NA TELA, teclado, zona morta, magnitude, soltar para, perda de foco e convivência com o automático. |
| Zona morta / magnitude / soltar | testado | A zona morta agora é radial (0,15) e a magnitude é reescalada (inclinar pouco anda devagar). Soltar, `pointercancel`, `lostpointercapture` e a janela perder o foco zeram o movimento. Teclado e analógico não misturam eixos. |
| Navegação mobile sem rolagem horizontal | testado | Varredura automática de 15 telas em 390×844 e 844×390. As três que rolavam de lado foram corrigidas: Central de Atividades, banners do Oráculo, atalhos da História e formações da Equipe. |

## P1

| Item | Estado | Notas |
|---|---|---|
| §08 Central de Atividades | testado | Mapa vertical agrupado por finalidade: Cartas, Equipamentos, Armadura exclusiva, Evolução e Desafios especiais. Cada modo mostra descrição, recursos, tentativas, progresso, reinício e requisito de desbloqueio. Tocar abre o detalhe e "‹" volta ao mapa. Em tela larga, o mapa fica em coluna e o detalhe ao lado. Regras, limites e recompensas foram preservados. |
| §03 Sistema visual | parcial | v0.16.1: 36 ícones PINTADOS de habilidade (`assets/gerados/habs/`, Astra, revisados um a um): ataque básico, ativa e passiva de cada uma das 6 classes, os 8 elementos, Despertar, Esquiva e as habilidades próprias de Hades, Zeus e Poseidon. Formas por tipo: ataque/ativa redondos, passivas em medalhão quadrado, Especial = rosto do herói num halo do elemento. Na aba Habilidades, nas cartas do combate e nos botões da Escadaria/Conquista (o texto continua embaixo). Falta: revisar o restante do sistema visual (tipografia, cores e componentes) tela a tela. |
| §04 Inventário | testado | Coleção com abas (Todos, Baús, Fragmentos, Cartas, Kits, Consumíveis, Materiais), busca sem acento, ordenação (raridade, quantidade, nome), ícone pintado para cada item e ficha com uso, ação e "Onde conseguir" (atalho direto para o modo, com o motivo do bloqueio). Poção e elixir dizem com honestidade que ainda não têm uso no combate. Nada duplicado: os fragmentos aparecem uma vez só. |
| §05 Cartas (arte por carta, 6 raridades, Lendária animada, Primeva) | testado | 18 ilustrações pintadas, uma por nome (a Lira de Orfeu é uma lira). Moldura própria para cada uma das 6 raridades. A Lendária respira, tem brilho que varre e partículas. A Primeva tem moldura giratória iridescente, acima da Lendária. Os 5 espaços foram mantidos. Configuração → Desempenho → "Efeitos visuais: Reduzidos" desliga as animações (também respeita o "reduzir movimento" do sistema). |
| §06 Tela do personagem e armadura exclusiva de todos | testado | Os 19 heróis têm armadura exclusiva com nome, descrição e cor próprios, as mesmas 6 peças e os mesmos materiais universais. A aba mostra o retrato aprovado no centro com as 6 peças em volta, que acendem na cor da armadura quando forjadas, e uma prévia quando ainda está bloqueada. Ícones pintados novos para ombreiras, manoplas e cinturão. Abas em dois grupos, "o que veste" (Equipamentos, Cartas, Armadura) e "o que é" (Habilidades, Estrelas, Biografia), presas no topo ao rolar no celular. Nova aba Biografia: origem, em batalha, vínculos e a armadura, em PT e EN (textos provisórios). O nome da armadura do Hades foi unificado como "Regalia do Eclipse Eterno", igual ao do modelo 3D. |
| §14 Oráculo e loja de pontos | testado | Cada banner tem um cenário pintado próprio (7 no total: Submundo, Marés, Aurora, Noite, Templo do Oráculo, Chama Eterna e Observatório Arcano), uma cor e uma miniatura na lista. Banners de personagens mostram o herói em destaque grande (o do Hades é o modelo), com nome, epíteto, raridade, "Estreia" e duração. O banner de cartas tem outra identidade: leque de cartas ilustradas, paleta violeta, moldura e botões próprios. Palco em camadas: zoom lento do cenário, luz, partículas e o destaque respirando (desligável em "Efeitos reduzidos"). As chances ficam visíveis sem abrir "Detalhes", e o contador de garantia, o saldo e o grátis/desconto continuam à vista. Loja de pontos: moldura da raridade em cada item, "faltam N" e confirmação antes de qualquer compra, com o saldo antes e depois. As regras aprovadas não mudaram (grátis diário, múltipla 9/10, garantias 10/40/120, rotação de 14 dias, transferência a cada 28 dias). |

## P2

| Item | Estado | Notas |
|---|---|---|
| §10 Modo História em mapa | testado | Cada capítulo é um lugar com mapa pintado próprio (Planícies de Micenas, Cidade Alta, Margens do Estige; do 4º em diante os lugares se repetem com inimigos mais fortes, como antes). O mapa tem três regiões com nome, caminho que acende conforme o avanço, marcadores diferentes para fases bloqueadas, disponível (com o líder da equipe em cima) e conquistadas (com as estrelas), e chefes com retrato. Cada região termina num chefe próprio, com um marco narrativo: Ciclope, Górgona, Minotauro, Quimera e Hidra. Eles lutam com a mesma força do Ciclope de antes, então a dificuldade não mudou. Tocar numa fase abre a ficha: inimigos e chefe, dificuldade estimada pelo poder da equipe, objetivos (as mesmas três estrelas), recompensas (as mesmas) e o botão Batalhar/Repetir. No celular em pé a ficha fica presa embaixo; deitado, ao lado do mapa. Animação de entrada, fases surgindo em sequência e destaque da fase recém-conquistada. 30 fases por capítulo, chefe nas 10/20/30 e critérios das estrelas preservados. |
| §09 Escadaria: andares variados | testado | Cada um dos 12 templos tem um guardião próprio (nome, espécie e golpes-assinatura): esmagar, olhar petrificante (deixa lento), investida em linha, brasas em três pontos e mordidas em sequência; os de cima combinam dois ou três golpes. A força continua a da região, como antes. A última onda traz um subchefe de elite (maior, com aura). Os inimigos andam com passada animada na malha 2D (serpentes e harpias ondulam em vez de andar). |
| §15 Eventos com "Ir ao local" | testado | Três eventos reais: Festival Panatenaico (pontos na História e na Central), Destaque do Oráculo (segue o banner sazonal) e Forja do Tártaro (Ruínas; bloqueado até liberar as Ruínas, com o motivo e como liberar). Cada um tem estado, duração (edição de 14 dias, a mesma dos banners), progresso, marcos com resgate único e "Ir ao local", que leva direto ao conteúdo. O que foi alcançado e não resgatado numa edição vai para o Correio. Pontos e recompensas são provisórios. |
| §07 Animações e proporções | parcial | Feito: passada (pernas) e ondulação na malha 2D para heróis e monstros em movimento. v0.16.1: ícones de ataque básico, especial e habilidades diferenciados (ver §03), testado. Falta: animação própria por herói. |

## P3

| Item | Estado | Notas |
|---|---|---|
| §12 Hades 3D via Tripo 3D | bloqueado | Não há conta nem créditos Tripo disponíveis neste ambiente, e a regra do projeto é não gastar dinheiro. O modelo atual (Hunyuan3D-2mv local, gratuito, com rig próprio) foi mantido. O caminho de importação GLB/glTF já existe. |
| §13 Cenários e encontros 3D | parcial | Veja a seção 22 de DESENVOLVIMENTO.md: 9 monstros com ataques próprios, elites, subchefe e chefe, titã, panorama e terreno. |

## P4

| Item | Estado | Notas |
|---|---|---|
| §16 Conquista territorial (protótipo) | testado | Novo modo **Conquista do Vale** em Desafios especiais (pedido do criador: "algo que lembre Dynasty Warriors", só como referência de gênero; mapa, nomes, arte e regras são originais). Uma arena e uma missão: Vale de Argos. Usa o combate de ação da Escadaria (até 3 heróis, combos, habilidade, especial, esquiva, troca e AUTO) num campo longo de ida e volta, com minimapa. Postos aliado (acampamento que cura), neutro (Santuário de Ares: captura por presença, +15% de ataque) e inimigos (Paliçada do Vau e Forja de Bronze: captura derrotando o comandante; Torre de Vigia: captura por presença enquanto os reforços tentam impedir). Soldados fracos e numerosos, comandantes de elite com nome, contra-ataque com tempo (o posto pode ser perdido e retomado), portão da fortaleza que só abre com os três postos inimigos tomados e o general (Polemarco das Sombras) com escolta e reforços. Estrelas: vencer · nenhum posto perdido · menos de 4 min. Pelotões inimigos no caminho entre os postos. Arte nova pintada (capa, campo, paliçada, fortaleza e chão). Testes: ciclo completo de captura, contra-ataque, portão, general e resultado; derrota por tempo; missão inteira no AUTO. Simulação de equilíbrio no AUTO só com combos (sem habilidades, cenário pessimista) com Hades, Zeus e Poseidon: nível 22 vence em ~2min50 com 125 abates e 2 quedas; nível 12 cai no general. A simulação também achou um erro antigo da Escadaria (troca automática de herói no meio de um golpe), já corrigido. **Para aprovação (provisório):** força (Templo 4), limite de 10 min, 3ª estrela abaixo de 4 min, 3 vitórias com recompensa por dia (tentativa gasta só na vitória), 1ª vitória 💎100, cada estrela nova 💎30, cada vitória 6.000+2.000×estrelas dracmas, XP e metais de armadura. Ranking: só o recorde local (abates e tempo); ranking online depende de servidor. |
| §17 Mercado da Ágora | pendente | |
| §18 Monetização sem pay-to-win | pendente | Só proposta e compra simulada claramente identificada; nada de pagamento real. |
