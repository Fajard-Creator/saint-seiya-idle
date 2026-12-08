# KLEOS — Reformulação v0.15 (acompanhamento do Prompt Mestre de 07/12/2026)

Cada item do documento do criador tem um estado:
- **implementado**: o código existe e roda;
- **testado**: tem teste automático ou captura verificada;
- **parcial**: parte foi feita e o restante está descrito;
- **pendente**: ainda não começou;
- **bloqueado**: depende de algo externo (conta, crédito, servidor) e o motivo está registrado.

Os valores de balanceamento, preços e recompensas continuam **provisórios**, aguardando aprovação.

Base: v0.14 enviada ao GitHub (commit 63bbc2f), 122/122 testes. Agora: 127/127 testes.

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
| §03 Sistema visual | pendente | |
| §04 Inventário | testado | Coleção com abas (Todos, Baús, Fragmentos, Cartas, Kits, Consumíveis, Materiais), busca sem acento, ordenação (raridade, quantidade, nome), ícone pintado para cada item e ficha com uso, ação e "Onde conseguir" (atalho direto para o modo, com o motivo do bloqueio). Poção e elixir dizem com honestidade que ainda não têm uso no combate. Nada duplicado: os fragmentos aparecem uma vez só. |
| §05 Cartas (arte por carta, 6 raridades, Lendária animada, Primeva) | testado | 18 ilustrações pintadas, uma por nome (a Lira de Orfeu é uma lira). Moldura própria para cada uma das 6 raridades. A Lendária respira, tem brilho que varre e partículas. A Primeva tem moldura giratória iridescente, acima da Lendária. Os 5 espaços foram mantidos. Configuração → Desempenho → "Efeitos visuais: Reduzidos" desliga as animações (também respeita o "reduzir movimento" do sistema). |
| §06 Tela do personagem e armadura exclusiva de todos | testado | Os 19 heróis têm armadura exclusiva com nome, descrição e cor próprios, as mesmas 6 peças e os mesmos materiais universais. A aba mostra o retrato aprovado no centro com as 6 peças em volta, que acendem na cor da armadura quando forjadas, e uma prévia quando ainda está bloqueada. Ícones pintados novos para ombreiras, manoplas e cinturão. Abas em dois grupos, "o que veste" (Equipamentos, Cartas, Armadura) e "o que é" (Habilidades, Estrelas, Biografia), presas no topo ao rolar no celular. Nova aba Biografia: origem, em batalha, vínculos e a armadura, em PT e EN (textos provisórios). O nome da armadura do Hades foi unificado como "Regalia do Eclipse Eterno", igual ao do modelo 3D. |
| §14 Oráculo e loja de pontos | parcial | Por enquanto só a grade de banners sem rolagem lateral. |

## P2

| Item | Estado | Notas |
|---|---|---|
| §10 Modo História em mapa | pendente | |
| §09 Escadaria: andares variados | pendente | |
| §15 Eventos com "Ir ao local" | testado | Três eventos reais: Festival Panatenaico (pontos na História e na Central), Destaque do Oráculo (segue o banner sazonal) e Forja do Tártaro (Ruínas; bloqueado até liberar as Ruínas, com o motivo e como liberar). Cada um tem estado, duração (edição de 14 dias, a mesma dos banners), progresso, marcos com resgate único e "Ir ao local", que leva direto ao conteúdo. O que foi alcançado e não resgatado numa edição vai para o Correio. Pontos e recompensas são provisórios. |
| §07 Animações e proporções | pendente | |

## P3

| Item | Estado | Notas |
|---|---|---|
| §12 Hades 3D via Tripo 3D | bloqueado | Não há conta nem créditos Tripo disponíveis neste ambiente, e a regra do projeto é não gastar dinheiro. O modelo atual (Hunyuan3D-2mv local, gratuito, com rig próprio) foi mantido. O caminho de importação GLB/glTF já existe. |
| §13 Cenários e encontros 3D | parcial | Veja a seção 22 de DESENVOLVIMENTO.md: 9 monstros com ataques próprios, elites, subchefe e chefe, titã, panorama e terreno. |

## P4

| Item | Estado | Notas |
|---|---|---|
| §16 Conquista territorial (protótipo) | pendente | Recompensas, duração e ranking ficam para aprovação. |
| §17 Mercado da Ágora | pendente | |
| §18 Monetização sem pay-to-win | pendente | Só proposta e compra simulada claramente identificada; nada de pagamento real. |
