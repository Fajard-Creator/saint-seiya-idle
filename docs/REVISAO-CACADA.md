# KLEOS — Revisão de jogabilidade e progressão

Base de comparação `a8b1c4b`. A edição de teste mantém o combate por turnos da Central. Os oito minijogos experimentais continuam desativados. O progresso continua local no navegador. Para testar sem alterar uma partida existente, use outro perfil do navegador.

## Caçada aos Titãs

O problema mais importante estava na progressão. Vida, defesa e ataque dos chefes cresciam com o nível médio do grupo. Com os mesmos equipamentos, subir do nível 40 ao 90 reduzia a parcela da vida do chefe que a equipe conseguia tirar em 12 turnos. Isso diminuía a recompensa mesmo quando o dano absoluto aumentava.

A nova curva mantém a fórmula de nível até a média 20. Depois, cada nível médio adicional acrescenta 0,28 ao nível de referência do titã, antes do arredondamento. O multiplicador de vida passou de 28 para 25. Hipérion, Tifão, Kraken e Equidna receberam ajustes adicionais por regeneração, invocações ou controle de heróis. Os parâmetros estão em `js/config/atividades.js`.

### Comparação com a mesma equipe

Dano médio acumulado como porcentagem da vida máxima, limitado a 100% por luta, conforme a regra das faixas. Cada célula compara a versão anterior com a atual. A última coluna conta apenas vitórias na versão nova. Na anterior, nenhuma das 350 tentativas com seis estrelas terminou em vitória.

| Titã | Grupo inicial | Nível 40, 1★ | Nível 90, 1★ | Vitórias no nível 90, 6★ |
|---|---:|---:|---:|---:|
| Hipérion | 27 → 38% | 25 → 57% | 19 → 77% | 7/50 |
| Cronos | 26 → 29% | 26 → 45% | 19 → 63% | 13/50 |
| Tifão | 17 → 22% | 17 → 40% | 12 → 60% | 18/50 |
| Hecatonquiro | 27 → 31% | 26 → 45% | 20 → 64% | 20/50 |
| Kraken | 24 → 30% | 22 → 43% | 17 → 60% | 6/50 |
| Equidna | 9 → 14% | 11 → 37% | 7 → 60% | 29/50 |
| Encélado | 24 → 27% | 25 → 44% | 19 → 61% | 10/50 |

Método reproduzível em `tests/simular-titas.js`. São 50 sementes por chefe em quatro situações, totalizando 1.400 lutas por versão. A formação de teste usa Phaedra, Ianthe, Myron, Theron, Leandros e Hades, com os equipamentos iniciais. O modo rápido não ativa a Égide. A simulação mede a curva para essa equipe. A diferença entre Kraken e Equidna ainda exige testes com outras classes, cartas e equipamentos. Hipérion pode regenerar, por isso atingir a faixa máxima e derrotá-lo são resultados distintos.

### Decisões durante a luta

- A Égide tem duas cargas. Prepará-la antes da vez do titã reduz em 40% o dano direto dele naquele turno, inclusive o especial. Cancelar a preparação ou impedir que o chefe aja preserva a carga. A proteção não cobre crias nem dano periódico.
- Contra Hipérion, mantenha o dano contínuo. Contra Cronos, reserve uma carga para a fúria. Em Tifão e Equidna, compare o desempenho de heróis de área no treino livre. Para Hecatonquiro, varie os elementos. Contra o Kraken, distribua o ataque pelo grupo. Para Encélado, use cura e remoção de queimaduras.
- O treino também fica disponível para o chefe de hoje antes de gastar tentativas. Ele não entrega prêmios nem altera recordes. O relatório mostra a contribuição de cada herói e quanto faltou para a próxima faixa.
- O combate termina com a queda do titã, inclusive se houver crias. O bilhete identifica o chefe original na mudança do dia. O limite de quatro caçadas, as faixas e a tabela de recompensas permanecem iguais. A progressão mais rápida pode aumentar a entrada de diamantes e cartas. Convém medir essa entrada antes da publicação geral.

## Ascensão

Em Escadaria do Olimpo → Ascensão, os 12 templos tinham a mesma sequência de patrulhas. Agora a composição varia a partir do segundo templo sem aumentar o número de monstros ou de elites. O Minotauro, a Quimera e as três fases do chefe foram preservados.

| Bênção do grupo | Efeito | Uso recomendado |
|---|---|---|
| Atena | 12% menos dano recebido | Primeira subida ou grupo com pouca cura |
| Ares | 25% de dano extra durante a quebra de postura | Concentrar habilidades na janela de vulnerabilidade |
| Hermes | 25% menos recarga da esquiva | Controle manual e ataques consecutivos |

Atena vem selecionada inicialmente. Cada escolha fica salva. O painel mostra arenas concluídas, tempo e vida do grupo. Uma estrela vem da vitória, uma exige mais de 50% da vida total e outra exige menos de 4min30s. O recorde de tempo é individual por templo. A pausa pelo botão, P ou Esc permite consultar os comandos e abandonar sem um toque acidental. O resultado de uma partida antiga não pode mais abrir sobre a nova.

As Provações de Ascensão da Central são independentes. A ficha mostra o nível inimigo e o resultado permite avançar diretamente à próxima dificuldade disponível. A derrota preserva a tentativa. Dificuldades fracionárias são recusadas.

## Revisão dos outros sistemas

| Sistema | Diagnóstico e ação |
|---|---|
| História e combate | A ficha inferia os objetivos pela quantidade de estrelas. Agora guarda quais objetivos foram cumpridos na melhor vitória. Partidas antigas com uma ou duas estrelas mantêm o total, sem inventar quais metas foram atingidas. Dano excedente deixa de inflar estatísticas e roubo de vida. |
| Equipe, heróis e equipamentos | Desfazer restaura a última formação e seus membros. Equipar uma peça que já pertence a outro herói ou tentar melhorar um item que desapareceu é bloqueado. |
| Cartas, estrelas e habilidades | Preservadas as regras de cópias, raridades, passivas e habilidades. A comparação entre uma e seis estrelas verifica o efeito da progressão sobre a Caçada. Ainda falta comparar composições otimizadas. |
| AFK | Coletas curtas descartavam o avanço parcial de minério, diamantes e XP. As frações agora passam para a coleta seguinte e a barra usa o teto configurado. |
| Inventário e Ágora | O aviso inclui baús de materiais e fragmentos. Abrir baús rejeita itens comuns e registra corretamente a origem do prêmio. |
| Missões, presença, correio e eventos | As diárias viram com a partida aberta. O correio permite coletar em lote. Ganhos de missões e correio entram no histórico de diamantes. Permanecem os ciclos de presença e eventos. |
| Oráculo, loja e mercado | A confirmação de compra de bilhetes revalida a oferta e a quantidade necessária. O mercado mostra o saldo posterior ou a diferença que falta. Probabilidades e preços foram preservados. |
| Perfil | Mostra templos, estrelas da Ascensão e quantos titãs já chegaram à faixa Titânica. |
| Escadaria e Conquista | Os controles da Escadaria são liberados ao perder o foco. Conquista mantém captura de postos e missão atual. Uma arena ainda oferece pouca variedade para repetição diária. |
| Provação de Equipe, Forja e Torre | Mantidos os desbloqueios e limites. O encerramento compartilhado das batalhas agora remove bilhetes abandonados. Vale comparar o rendimento da Torre com o AFK em contas avançadas. |
| Defesa, Ruínas, Fendas, Infinito e Guardiões | Mantidas as regras específicas de ondas, rotas, bênçãos, recordes e heróis de teste. As mudanças compartilhadas de dano e encerramento também alcançam as batalhas por turnos. |
| Som, vídeos, idioma e desempenho | O jogo libera os vídeos ao encerrar a Caçada, compartilha o carregamento simultâneo do motor 3D e traduz os principais controles novos. Não há medição de FPS em aparelho físico. |
| Persistência e distribuição | Há aviso de falha ao salvar. O pacote agora inclui os seis aliados 3D carregados sob demanda. O salvamento, a hora e as recompensas ainda dependem do cliente. Para uma economia competitiva, será necessário validar resultados no servidor. |

## Conferência da entrega

Abra o arquivo `kleos.html` com as pastas `assets` e `js` ao lado. O motor 3D depende de internet. O arquivo da distribuição no GitHub usa a opção `-DadosExternos`. A opção padrão do script de construção continua disponível para embutir os scripts principais.

Os 189 testes passaram no Chromium em ambiente isolado. O pacote reproduziu os mesmos resultados das 1.400 lutas da nova curva. A suíte inclui simulações da subida automática, controles, chefes, transições, recompensas e compatibilidade do progresso. O teste de interface em 390 × 844 verificou a escolha de Ares, o carregamento com dois aliados, a pausa e a ativação da Égide. A execução usou Three.js r128 local para os testes, sem o pós-processamento opcional de brilho. Não substitui testes de toque e desempenho em iOS e Android.
