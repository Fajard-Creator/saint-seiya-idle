# KLEOS 0.61 · Alvorada

Base auditada em 23be930, v0.60 de Claude. Mantidos o editor de protagonista, perfis de qualidade, percurso encurtado, recuo de chefes, abertura animada e rigs preexistentes. A rodada adiciona cenário contínuo, GLB em instâncias, material de armadura, passada por distância, reação direcional, janela de revide e espaçamento entre avisos. Hipérion mantém a escala do elenco. O editor e os rigs ainda exigem revisão individual.

| Entrega | Estado e evidência |
|---|---|
| Templo 1 | Vitória automática em 92,32 s de simulação com 62 abates e seis vivos no ensaio anterior ao ajuste da Forja. |
| Testes | 41 de 41 verificações selecionadas passaram após ajustes. Outra execução passou em cinco casos, incluindo os 84 percursos, migração v6, Forja e Oráculo. Suíte integral da versão final pendente. |
| Toque | Pausa, quatro perfis e Hades → Poseidon em Chromium emulado, 960 × 540. |
| Desempenho | SwiftShader por CPU, 16 quadros por perfil com leitura síncrona após quatro de aquecimento. Baixa 2,62 FPS e alta 2,09 FPS em trechos consecutivos. Medição diagnóstica. Falta hardware real, memória e estabilidade. |
| Elenco e loja | Semideuses Lendários sem coringa. Hades permanente com o mesmo ID. Escolha Mítica por 1200 pontos provisórios. Conferir saldo e economia no longo prazo. |
| Forja | Fusão, proteção, refino garantido até +15, reforja, subatributos e tabelas de drops por capítulo. Custos experimentais. Falta calibrar 30 dias e fontes especiais. |
| Domínios | 7 grupos de 12, com seleção, estrelas, cores e patrulhas. Guardiões posteriores ainda usam o sistema anterior. Pendem seis finais próprios. Encéfalo e Encélado são distintos. |
| Arte e som | Emblema e árvore em Blender, trilhas por síntese local. HUD e formação orientados pelo Figma. Faltam revisão global de telas, Phaedra, outros modos e expansão mitológica. |
| Ferramentas | Tripo sem exportação disponível, fal sem saldo útil, Runway sem geração compatível no plano. Nenhuma compra externa nova. Saldo financeiro não verificado. |

Vídeo de validação em passos de 1/30 s, captura a 15 quadros por segundo simulado. Primeiro trecho em AUTO, segundo com câmera de teste e ataque de Hades reduzido a 35%, terceiro com entrada direta no encontro do templo 12. Música Marcha dos Seis adicionada ao vídeo. Repetir os ensaios de interrupção e dificuldade em diferentes formações antes do lançamento.

## Segunda rodada · 15 de dezembro

Conferência do documento mestre com 106 páginas. As páginas 1–9 prevalecem sobre os anexos. As imagens das páginas 31 e 32 mostram as repetidas travessias e a escala original do titã. Nesta rodada não houve geração de mídia ou despesa externa.

| Páginas | Situação e próximo aceite |
|---|---|
| 1–9, 10–29, 30–41, 102–106 | Parcial. Em b9df37c os inimigos se separam e respeitam o intervalo de recuperação. Cinco testes selecionados passaram, incluindo pressão contínua e os nove gestos. Faltam telemetria por dificuldade, modelos e finais individuais, otimização e testes físicos. |
| 42–52 | Parcial. Preservado o editor de Claude. Verificar as 48 combinações, 14 maestrias e persistência visual entre modos. |
| 53–61 | Parcial. Mercado, AFK, Escadaria e Ruínas passaram a seguir as faixas de campanha. O mercado mostra inclusive chances de 0%, com precisão de duas casas. Passaram 15 testes selecionados de economia e interface. Baús comuns usam o capítulo na abertura, inclusive os antigos. O amuleto fixo do kit do Festival continua garantido. Pendente separar estoque legado e medir a mediana do primeiro Primevo. |
| 62–74 | Parcial. Rever escala da Phaedra, filtros e acessibilidade em telas pequenas, Conquista e demais modos. |
| 75–89 | Parcial. Manter garantia e histórico. Medir impacto de quatro invocações gratuitas de personagens na economia. |
| 90–101 | Base histórica. Revalidar lobby, revives, mercado, campanhas e AFK sem substituir decisões posteriores. |

As baterias são parciais e têm casos em comum. Não houve execução integral da suíte final.

## Forja · reprodução do cenário da página 57

Execute `node tools/aurora/simular-forja.cjs` na raiz. Foram 20 mil contas por cenário durante 90 dias. As faixas A/B/C/D representam os dias 1–10, 11–20, 21–30 e 31–90 apenas na simulação. Cada conta guarda um exemplar por categoria e raridade e tenta até uma fusão por etapa e categoria por dia. Custos são contabilizados sem bloquear tentativas por falta de saldo.

| Peças diárias A/B/C/D | Primeiro Primevo P10 / mediana / P90 | Até o dia 30 | Média acumulada no dia 90 |
|---|---|---|---|
| 13 / 20 / 30 / 43 | 23 / 34 / 48 dias | 29,82% | 14,56 |
| 25 / 40 / 60 / 85 | 22 / 30 / 37 dias | 51,72% | 31,78 |
| 38 / 60 / 90 / 128 | 21 / 27 / 34 dias | 65,54% | 47,62 |

O cenário central exige aproximadamente 324.737 dracmas por conta até o dia 30 e 4.774.683 até o dia 90. A média no dia 60 foi 7,09 Primevos diretos e 6,96 por fusão. O risco de aceleração aparece sobretudo nas fusões tardias. Medir renda e volume de peças por atividade antes de ajustar os custos. A meta de 30 dias permanece uma hipótese de balanceamento.

## Ascensão · finais dos domínios

As fases 24, 36, 48, 60, 72 e 84 recebem Cronos, Tifão, Kraken, Encéfalo, Équidna e Hecatonquiro. A fase 12 preserva Hipérion. Os encontros usam malhas procedurais com pesos por vértice, de 19 a 93 ossos, preparações, contato e recuperação no motor de combate. A Caçada permanece independente.

No Chromium com SwiftShader e viewport de 960 × 540 passaram quatro casos selecionados de tests/testes.js (Marés, Jornada, Alvorada e Domínios). O último cria os seis chefes no mesmo mapa com seis heróis, avança o relógio até o contato de três ataques por chefe e verifica esquiva, limite de alvos, crias, fúria e resistência. As imagens de inspeção usam câmera controlada na arena do primeiro mapa.

Ainda são protótipos. Tifão tem oito apêndices serpentinos e o Hecatonquiro tem doze braços e sete rostos. Faltam revisão artística das silhuetas, balanceamento de cada fase completa, teste de memória e medição em aparelhos físicos. O ensaio isolado não mede FPS em celular.
