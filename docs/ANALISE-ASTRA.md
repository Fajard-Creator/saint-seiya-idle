# Análise do GPT-6.2-Astra — 2026-12-02

Revisão somente leitura feita pelo Astra (via tools\astra.ps1). Os itens ainda precisam ser conferidos pelo Claude antes de qualquer correção; os conferidos estão marcados no relatório da conversa.

---

# Hades 3D e Percurso

As capturas do visualizador mostram **1–2 FPS, 98,7 mil triângulos e 237 malhas**. O contador percorre as malhas de Hades, mas não mede chamadas de desenho, sombras nem pós-processamento (`js/personagens/hades-3d.js:506`). O gargalo dominante e o FPS do Percurso em PC e celular estão **a confirmar**. Há, porém, dois problemas que já prejudicam a avaliação visual: o modo Auto pode ignorar justamente os quadros mais lentos, e a animação desacelera quando o FPS cai.

## Bugs verificáveis no código

| Cenário | Causa e correção |
|---|---|
| **Auto fica preso em baixa taxa de quadros.** Com quadros consecutivos de 600 ms, nenhuma amostra entra na média. No sentido inverso, numa tela de 60 Hz estabilizada em 60 FPS, o Auto não recupera a resolução perdida, pois exige mais de 70,6 FPS para subir. | `js/core/desempenho.js:22` e `js/core/desempenho.js:27`. Descartar a amostra de retorno de uma aba oculta, contabilizar lentidão sustentada em primeiro plano e testar um pequeno aumento de resolução após vários segundos estáveis no alvo, com recuo se piorar. |
| **O ataque em câmera lenta involuntária mascara a qualidade da animação.** A 2 FPS, cada 500 ms reais avançam só 50 ms de pose. No Percurso, o relógio da expedição continua avançando enquanto combate e recargas ficam para trás. | `js/personagens/visualizador.js:106`, `js/personagens/hades-3d.js:589` e `js/percurso/motor.js:1237–1244`. No visualizador, calcular o progresso da ação pelo tempo decorrido e limitar apenas a física secundária. No Percurso, usar passos de simulação com recuperação limitada e explicitar qual relógio alimenta a duração da expedição. |
| **Trocar de herói durante Correntes transfere o golpe pendente.** A troca limpa `H.act`, mas o callback de 240 ms ainda executa. Dano, crítico e eventual XP passam a usar o herói que entrou. Durante Julgamento, a mesma troca pode cancelar o impacto final depois de consumir a energia. | `js/percurso/motor.js:887`, `js/percurso/motor.js:724`, `js/percurso/motor.js:760`, `js/percurso/motor.js:896`, `js/percurso/motor.js:940`, `js/percurso/motor.js:602` e `js/percurso/motor.js:1256`. A correção mais curta para esses dois casos é adiar a troca até concluir a ação. Para efeitos que sobrevivem à ação, guardar o autor e seus atributos no disparo. |
| **O chefe pode acertar fora do aviso no chão.** O disco fica no ponto calculado no começo da preparação. Enquanto ele está visível, o chefe continua girando e recalcula o centro do dano ao atacar. | `js/percurso/motor.js:1173`, `js/percurso/motor.js:1162–1166`. Salvar o centro anunciado em um vetor do inimigo e reutilizá-lo para disco, impacto e teste de distância. |
| **A interface permite atacar enquanto Hades ainda ressuscita.** A ação causa dano, mas a pose de ressurreição tem prioridade e esconde o golpe. | `js/percurso/motor.js:771`, `js/percurso/motor.js:831`, `js/percurso/motor.js:1054–1060` e `js/percurso/motor.js:1075`. Se o controle já está liberado, encerrar a pose de ressurreição ao iniciar a primeira ação aceita, tanto no manual quanto no Auto. |
| **Falhar na primeira geração de retratos impede nova tentativa na sessão.** Uma falha de `loadThree()` ou de criação do renderer retorna antes do `finally`. `gerandoRetratos` continua apontando para a promessa resolvida com `false`, inclusive ao forçar regeneração. | `js/personagens/retratos3d.js:24`, `js/personagens/retratos3d.js:28–32` e `js/personagens/retratos3d.js:69`. Limpar a trava em um `.finally()` aplicado à promessa inteira. |
| **O especial desenha texto dentro da textura.** O círculo usado por Julgamento recebe 24 chamadas a `fillText`. O caractere exato está **a confirmar** devido à codificação do trecho fornecido. | `js/percurso/motor.js:113–114` e `js/percurso/motor.js:326`. Substituir os caracteres por cortes radiais e arcos descontínuos originais. |

## Desempenho para 60 FPS

| Prioridade | Custo localizado e ajuste |
|---|---|
| **Desenho e sombras** | O visualizador força qualidade alta (`js/personagens/visualizador.js:85`). No procedural, baixa e média compartilham a mesma subdivisão de placas e a mesma quantidade de lâminas (`js/personagens/hades-3d.js:13`, `js/personagens/hades-3d.js:133`, `js/personagens/hades-3d.js:427–429`). Quase toda malha nasce projetando sombra, inclusive frisos (`js/personagens/hades-3d.js:123`, `js/personagens/hades-3d.js:146`). No perfil móvel, conservar os três pivôs de cada asa, fundir as lâminas rígidas por pivô/material e reservar sombras para as massas grandes. Preservar a seleção por peça do visualizador. |
| **Esquiva e Correntes** | A esquiva pode criar uma cópia de cada malha elegível a cada 50 ms, com cópias simultâneas por 300 ms. Quatro correntes acrescentam 64 malhas de elos, além das pontas (`js/percurso/motor.js:298`, `js/percurso/motor.js:855–856`, `js/percurso/motor.js:315–317`, `js/percurso/motor.js:883`). Testar uma única imagem residual simplificada por esquiva e uma fita texturizada por corrente. São bons casos para comparar chamadas de desenho com o repouso. |
| **Bloom, MSAA e resolução** | Há sombra de 1024² no móvel e 2048² no PC, MSAA configurado em 0/4 e um passe de bloom nos dois ambientes (`js/core/desempenho.js:13–17`, `js/personagens/visualizador.js:10–16`, `js/percurso/motor.js:38–45`). Comparar a mesma câmera com bloom desligado, depois com sombra desligada, mantendo o DPR fixo. No móvel, testar alvo simples quando `msaa === 0` e bloom em resolução reduzida. Diminuir apenas a intensidade do bloom mantém o passe ativo. |
| **Alocações por quadro** | A pose base é copiada, a interpolação cria arrays e o fade cria outra saída (`js/personagens/animacao.js:31–45`, `js/personagens/animacao.js:173–176`). O rastro vazio ainda avalia 22 arrays de seis zeros por atualização, percorre os buffers e os marca para envio. Quando ativo, usa `push` e `shift` (`js/personagens/hades-3d.js:577–582`). Reutilizar buffers de pose distintos para origem e saída do fade, usar buffer circular para o rastro e sair imediatamente quando já estiver vazio. Reutilizar também `velExtra` na caminhada do visualizador (`js/personagens/visualizador.js:118`). |
| **Cabelo, capa e matrizes** | Há atualização forçada da árvore, deformação do cabelo por vértice e recálculo completo das normais da capa (`js/personagens/hades-3d.js:535`, `js/personagens/hades-3d.js:544–548`, `js/personagens/hades-3d.js:554–560`). Atualizar só as cadeias necessárias aos marcadores, pular peças ocultas e testar a secundária a 30 Hz no móvel. Medir separadamente do custo de GPU. |

Para validar, registrar **tempo de quadro p95**, DPR e chamadas acumuladas de todos os passes em três situações repetíveis: Hades parado, esquiva e Julgamento com inimigos. Em uma tela de 60 Hz, a referência é **16,7 ms por quadro**. A captura isolada não permite atribuir os 1–2 FPS ao modelo, ao dispositivo ou ao renderer.

## Leitura do modelo nas capturas

- **Silhueta.** Na imagem 8, a capa carmesim e a diagonal da espada continuam reconhecíveis na miniatura. Nas imagens 1, 5 e 7, as dez lâminas de cada lado produzem muitas pontas de peso semelhante. No especial, elas se cruzam acima da cabeça e disputam espaço com a espada erguida. Testar **três lâminas superiores largas, duas médias e uma inferior** por lado no perfil distante, deixando uma abertura sobre a mão da espada. A escala de lobby já é `0,6`, portanto reduzir só a envergadura tende a comprimir ainda mais os intervalos. `js/personagens/hades-3d.js:425–429`, `js/personagens/modelos.js:44`.
- **Metal.** Na imagem 3, a prata dos ombros e das asas chega perto do branco do emblema. Na imagem 4, a separação entre fio prateado e núcleo escuro funciona melhor. Testar rugosidade da prata comum de `0,26` para `0,38` e intensidade do relevo de `0,45` para `0,25`, reservando a prata mais polida para o fio e o eclipse. A origem das faixas repetidas nas asas está **a confirmar**: comparar o mesmo quadro com mapa normal desligado e depois com a malha de borda oculta. `js/personagens/hades-3d.js:78–79`, `js/personagens/hades-3d.js:162–164`.
- **Rosto.** Na imagem 2, a base reta do nariz e o queixo pontudo dominam a expressão, enquanto a boca quase desaparece. Suavizar a junção da extrusão nasal com a face, testar o estreitamento inferior de `0,50` para `0,35` e reforçar o valor do lábio superior. Conferir primeiro no retrato de 256 × 256 e depois no tamanho real do HUD. `js/personagens/hades-3d.js:322`, `js/personagens/hades-3d.js:332`, `js/personagens/hades-3d.js:350–352`, `js/personagens/retratos3d.js:61`.

## Ritmo do combate de Hades

Valores abaixo são testes de apresentação. O dano básico já dispara em `k = 0,42` da duração real da ação, definida pelo kit (`js/percurso/motor.js:834–838`).

| Elemento | Mudança a testar |
|---|---|
| **Antecipação e contato** | No terceiro golpe, manter a espada alta até `k = 0,32`, chegar à pose baixa em `0,42` e sustentá-la até `0,47`. Hoje os três contatos visuais estão em `0,45`. Compartilhar o marcador de contato entre pose, arco e dano. `js/personagens/animacao.js:59`, `js/personagens/animacao.js:66`, `js/personagens/animacao.js:70–75`. |
| **Hit-stop e câmera** | O hit-stop atual ainda avança a simulação a 10%. Testar pausa visual de 33 ms nos dois primeiros acertos e 50 ms no terceiro, só quando `hitCone` retornar acerto. O terceiro hoje sacode a câmera mesmo no vazio. No especial, testar `shake` de `1` para `0,35` e pausa de `160` para `80 ms`. Aplicar um impulso direcional com decaimento de 100 ms, evitando sortear outra direção a cada quadro. `js/percurso/motor.js:739`, `js/percurso/motor.js:841`, `js/percurso/motor.js:899`, `js/percurso/motor.js:1216`, `js/percurso/motor.js:1226`, `js/percurso/motor.js:1240`. |
| **Continuação do movimento e rastro** | Após o contato do terceiro golpe, deixar o punho avançar até `k = 0,54` e a capa atingir a abertura máxima em `0,62`. Testar emissão do rastro entre `0,30` e `0,52`, com vida de 90 ms por amostra. Hoje visualizador e Percurso usam janelas diferentes, e as 22 amostras duram tempos diferentes a 30 e 120 FPS. `js/personagens/animacao.js:72–76`, `js/personagens/hades-3d.js:482`, `js/personagens/hades-3d.js:577–582`, `js/personagens/visualizador.js:118`, `js/percurso/motor.js:1082`. |

## Sprites de VFX propostos

Todos com composição original, **fundo opaco `#000000`**, bordas pretas e mistura aditiva. Manter o brilho localizado, sem texto, letras, assinatura ou névoa cobrindo o quadro. Os retratos continuam com alfa real, como no renderer de `js/personagens/retratos3d.js:30–33`.

| Asset | Tamanho | Desenho e aplicação |
|---|---:|---|
| Fio do Último Eclipse | 512 × 128 | Faixa longitudinal carmesim, com ponta marfim e cauda interrompida. Aplicar à geometria curva já existente do corte. |
| Impacto da lâmina | 256 × 256 | Núcleo branco pequeno, três lascas prateadas e um risco carmesim alinhado ao golpe. Exibir no alvo atingido. |
| Corrente do Estige | 256 × 64 | Dois elos alternados em prata e `#66D6C2`, com encaixe horizontal contínuo. Repetir ao longo de uma fita da mão ao alvo. |
| Alma ascendente | 128 × 256 | Chama estreita de duas pontas, núcleo claro e cauda teal assimétrica. Usar nas subidas do especial. |
| Selo do Julgamento | 512 × 512 | Anel carmesim cortado por três intervalos e crescente teal deslocado. Centro preto para manter o chão e os inimigos legíveis. |
| Pilar do Julgamento | 256 × 512 | Filamentos verticais carmesim com base clara e vãos pretos largos. Mapear no cilindro existente, com continuidade nas bordas laterais. |

## Top 5 ações

1. **Corrigir o Auto e medir o custo por passe** em repouso, esquiva e especial. Impacto alto, esforço baixo.
2. **Fixar o centro do aviso do chefe e proteger ações durante a troca.** São falhas reproduzíveis que alteram quem acerta e quem recebe crédito. Impacto alto, esforço baixo.
3. **Aplicar o perfil móvel ao visualizador e reduzir sombras de detalhes.** Comparar com bloom desligado em DPR fixo. Impacto potencial alto, esforço baixo.
4. **Reduzir as chamadas de desenho da esquiva e das Correntes**, depois eliminar alocações de pose e rastro. Impacto potencial alto em combate, esforço médio.
5. **Sincronizar o contato em `k = 0,42` e abrir espaço visual para a espada.** Validar o terceiro golpe a 30, 60 e 120 FPS e conferir a silhueta na miniatura da tela de equipamentos. Impacto visual alto, esforço médio.

---

# Batalha e interface

Os dois riscos de maior impacto estão no fim da batalha e na revelação do Oráculo. Na História, sair logo após vencer pode descartar a recompensa. No Oráculo, mudar de aba durante a revelação pode bloquear as próximas invocações até recarregar a página. Ambos aparecem no fluxo do código fornecido. A análise visual usa as seis capturas anexadas. Tempos de quadro e consumo de memória estão **a confirmar** em aparelho.

## Bugs verificados

| Onde | Cenário e consequência | Correção |
|---|---|---|
| `js/ui/historia.js:26`, `js/ui/historia.js:31`, `js/batalha/logica.js:354`, `js/batalha/apresentacao.js:204` | A luta já está encerrada, mas o prêmio só é processado 700 ms depois. Tocar em Sair nesse intervalo limpa `BT` e descarta a vitória. Se outra luta já estiver aberta, o callback antigo aceita o novo `BT`. | Registrar progresso e recompensa uma única vez no encerramento, com capítulo e fase da luta original. Atrasar apenas a apresentação e verificar a identidade da batalha antes de exibi-la. |
| `js/ui/historia.js:28`, `js/ui/historia.js:42`, `js/ui/historia.js:58` | Após vencer o desafio diário, **Repetir** chama `startStoryBattle` diretamente, contorna a verificação diária e permite receber a recompensa outra vez. | Validar a elegibilidade na entrada comum e na entrega do prêmio. Ocultar **Repetir** após a vitória diária. |
| `js/ui/gacha.js:21`, `js/ui/gacha.js:50`, `js/ui/gacha.js:55`, `js/ui/gacha.js:59` | Invocar e abrir **Histórico** em menos de 900 ms remove `#gres`. O callback falha antes de liberar `summoning`. Trocar só de banner também pode exibir os resultados no altar errado. | Vincular a revelação ao resultado e ao banner originais, verificar se a visualização continua ativa e liberar `summoning` em `finally`. |
| `js/batalha/apresentacao.js:205`, `js/main.js:15`, `js/batalha/logica.js:153` | Em **Abandonar batalha?**, tocar no fundo fecha o modal e deixa `BT.paused` ativo. O próximo turno fica parado sem o botão **Continuar lutando**. | Fazer o fechamento pelo fundo executar a mesma ação de **Continuar lutando**. |
| `js/batalha/logica.js:160`, `js/batalha/logica.js:328`, `js/batalha/apresentacao.js:92` | O ator já teve sua próxima ação reagendada quando a barra é desenhada. Durante o ataque de A, o retrato dourado de “agora” pode ser o de B. | Passar o ator atual à barra e acrescentar sete posições de previsão. Durante um especial manual, destacar quem efetivamente o executa. |
| `js/batalha/logica.js:188`, `css/20-hud.css:25`, `css/40-batalha.css:66` | Queimadura e veneno geram números com a classe `dot`, a mesma do indicador de notificação com `display:none`. O HP cai e as regras de `.num.dot` só alteram tamanho e cor. | Renomear a classe do dano periódico, por exemplo para `dano-periodico`, e reservar `.dot` ao HUD. |
| `js/batalha/logica.js:185`, `js/batalha/logica.js:192`, `js/batalha/logica.js:198` | Um golpe de 500 após o escudo contra 10 HP soma 500 ao relatório e calcula roubo de vida sobre 500. A perda efetiva foi 10. | Separar dano do golpe, absorção e HP efetivamente removido. Usar a perda efetiva no total de vida perdida e explicitar qual base vale para o roubo de vida. |
| `js/ui/cartas.js:48`, `js/batalha/logica.js:47`, `js/batalha/logica.js:104`, `js/batalha/logica.js:175`, `js/batalha/logica.js:293`, `js/batalha/logica.js:313` | A tela promete ganho de especial por estrela para todas as classes. O multiplicador `hab` só entra no dano. Escudo e cura especial ignoram esse componente, e `cura`, retornado por `heroStats`, nem chega à unidade. | Alinhar descrição e fórmulas por classe. Se o bônus também vale para suporte, transportar `cura` e aplicar os multiplicadores nas ações previstas, sem redefinir seus valores. |
| `js/ui/cartas.js:7`, `js/ui/detalhe-equipamentos.js:40`, `js/ui/detalhe-equipamentos.js:69` | Um herói com Equipamentos bloqueados ainda pode abrir a aba, equipar uma peça e salvar a alteração. O cadeado só muda a apresentação. | Renderizar o requisito, como a aba Cartas já faz, e validar o desbloqueio nas ações que alteram equipamento. |
| `js/ui/mercado-correio-config.js:19`, `js/ui/perfil.js:12`, `js/ui/perfil.js:30` | **Pré-visualizar evolução do cenário** grava o capítulo real. Espiar a Acrópole no capítulo 1 satisfaz a conquista de conclusão e pode registrá-la permanentemente. | Aplicar a prévia somente à cena, sem escrever em `S.chapter` nem acionar progressão. |
| `js/batalha/logica.js:331`, `js/batalha/logica.js:343`, `js/ui/afk.js:20` | O contador de ações atravessa as ondas AFK. Depois da 501ª ação, o laço encerra o treino como derrota. O AFK abre sem `onEnd`, deixando a arena aberta e sem novos turnos. | Restringir o limite às lutas finitas ou tratar o limite por onda com reinício explícito. |
| `js/ui/inventario.js:17`, `js/ui/equipe.js:49`, `js/ui/detalhe-equipamentos.js:4`, `js/ui/missoes.js:36` | Depois de **Limpar** a equipe, **Ir ao armazenamento** não abre nada e a missão de sinergia pode mostrar `-Infinity/2`. O atalho também pode abrir Estrelas se essa era a última aba usada. | Escolher um herói possuído elegível, selecionar explicitamente Equipamentos e só então definir o retorno. Na missão, calcular o máximo com zero como piso. |

## Ritmo e leitura da batalha

- **Sincronizar apresentação e impacto em 1×, 2× e 3×.** Em 3×, o JS retira o cut-in após 300 ms, mas faixa, arte e texto continuam definidos para 900 ms. A introdução também pode cobrir o primeiro ataque. Usar uma duração compartilhada entre CSS e JS e iniciar a ação quando a apresentação terminar. Para especiais repetidos em AUTO, usar uma faixa curta com nome e alvo. Reservar o cut-in completo de Hades para a primeira ativação ou para o comando manual. `js/batalha/apresentacao.js:25`, `js/batalha/apresentacao.js:195`, `css/40-batalha.css:94`, `css/40-batalha.css:111`
- **Dar uma posição estável a cada informação.** Hoje dano, escudo e status aparecem com deslocamento aleatório de apenas ±15 px. Usar o centro do alvo para o dano, uma linha acima para absorção e o espaço junto à barra para o status e sua duração. Suprimir `+0` e suas seis partículas quando a cura efetiva for zero, preservando a indicação de limpeza de status. `js/batalha/apresentacao.js:151`, `js/batalha/apresentacao.js:173`, `js/batalha/logica.js:203`, `js/batalha/logica.js:313`
- **Tornar o especial manual legível no celular.** O toque põe o herói na fila, mas o único retorno específico é um contorno e o nome da habilidade some abaixo de 900 px. Mostrar **Pronto** e depois **Na fila** no mesmo cartão. No impacto de Hades, concentrar o clarão verde-alma nos alvos no instante em que o HP cai. Para movimento reduzido, consultar a preferência também em `anim()` e substituir o tremor por um destaque estático. `js/batalha/apresentacao.js:67`, `js/batalha/apresentacao.js:96`, `js/batalha/logica.js:285`, `css/40-batalha.css:91`, `css/90-responsivo.css:9`, `css/00-tokens-base.css:20`

## Menus e uso no celular

| Tela | Mudança de maior retorno |
|---|---|
| **Lobby** | Na captura de 390 px com Missões abertas, o painel cobre o saldo de diamantes e vários heróis, e o atalho AFK encobre parte de Eventos. Organizar perfil e utilitários em uma linha, saldos na seguinte e abrir Missões como painel temporário abaixo do cabeçalho. O jogo já tenta recolher Missões na inicialização. O problema visível ocorre ao expandi-las. Dar nomes acessíveis aos três atalhos laterais, cujos rótulos somem no celular. `js/main.js:16`, `css/90-responsivo.css:14`, `index.html:84` |
| **Equipe e personagens** | Na captura móvel, tocar no `+` de uma vaga filtra um banco que começa abaixo do tabuleiro. Rolar até o banco filtrado e devolver o foco à vaga após preencher. Oferecer **Desfazer** após Limpar. Identificar os 11,6 mil como **Poder base** enquanto a soma excluir formação e sinergia. Na coleção, permitir abrir o detalhe de um herói já obtido, como ocorre em **Meus personagens**. `js/ui/equipe.js:7`, `js/ui/equipe.js:11`, `js/ui/equipe.js:49`, `js/batalha/logica.js:112`, `js/ui/personagens.js:15` |
| **Oráculo** | Colocar saldo do bilhete utilizável, custo e garantia restante junto aos botões. Usar rótulos explícitos como **Invocar 10** e **Trocar diamantes por 10 bilhetes**. No celular, a lista inteira de banners precede a ação. Compactá-la em um seletor e deixar taxas e catálogo disponíveis para expansão. `js/ui/gacha.js:26`, `js/ui/gacha.js:36`, `js/ui/gacha.js:43`, `css/95-v09.css:87` |
| **Cartas e estrelas** | Na comparação, mostrar a diferença por atributo entre **Equipada** e **Selecionada**. Ao evoluir, exibir cópias disponíveis/necessárias e o ganho da próxima estrela junto ao botão. Substituir a tabela fixa e o `/30` da coleção pelos mesmos dados usados nas ações. A divergência numérica com a configuração atual está **a confirmar**. `js/ui/cartas.js:17`, `js/ui/cartas.js:35`, `js/ui/cartas.js:46`, `js/ui/personagens.js:18`, `js/ui/cartas.js:75` |
| **Provação** | Antecipar na seleção a informação que hoje só aparece após a derrota: a tentativa é preservada. Transformar **Monte a equipe** em botão com retorno à Provação e oferecer **Ver cartas no inventário** no resultado. `js/ui/cartas.js:88`, `js/ui/cartas.js:92`, `js/ui/cartas.js:96` |
| **Perfil e inventário** | Na captura do Perfil, o nome aparece duas vezes e o formulário domina o resumo. Exibir **Editar nome** e abrir o campo sob demanda. No Inventário, identificar o uso de cada consumível e levar ao local correspondente quando implementado. Distinguir **Baú de fragmentos** do restante da aba Fragmentos também no contador do lobby, que hoje soma só três tipos. `js/ui/perfil.js:69`, `js/ui/inventario.js:12`, `js/ui/cartas.js:72`, `js/ui/lobby.js:40` |

## DOM e CSS

- **Primeiro, reduzir o trabalho por golpe.** `damage()` chama `gainE()`, que já atualiza a unidade, e chama `refresh()` novamente. Cada passagem busca barras no DOM e recompõe os ícones de status. Guardar as referências em `placeUnit()` e `buildCards()`, atualizar uma vez após concluir a mutação e trocar os ícones apenas quando o status mudar. `js/batalha/logica.js:146`, `js/batalha/logica.js:187`, `js/batalha/logica.js:191`, `js/batalha/apresentacao.js:72`
- **Separar medição e desenho nos ataques em área.** `center()` lê o retângulo do corpo e do campo. O especial de Hades intercala essas leituras com inserção de efeitos e atualização de barras para cada alvo. Medir o campo uma vez e todos os alvos antes de desenhar o impacto. Confirmar no profiler a redução de layouts síncronos. `js/batalha/apresentacao.js:97`, `js/batalha/apresentacao.js:103`, `js/batalha/logica.js:287`
- **Preservar os elementos com que o jogador interage.** A barra recria oito retratos por ação, o filtro da Equipe recria inclusive o carrossel, e o painel AFK substitui até o botão **Coletar** a cada cinco segundos. Reutilizar as posições da barra, atualizar só o banco ao filtrar e trocar apenas os valores do painel AFK. Isso também preserva foco e rolagem. `js/batalha/apresentacao.js:92`, `js/ui/equipe.js:15`, `js/ui/equipe.js:25`, `js/main.js:17`, `js/ui/afk.js:25`
- **Medir pintura no aparelho antes de simplificar a arte.** Os melhores candidatos são os 28 grãos de poeira com `will-change`, os raios com blur e mistura e a pulsação contínua de sombras dos itens Primevos. Testar o lobby com a cena pausada atrás dos menus e o inventário com brilho estático. O custo em FPS está **a confirmar**. `js/ui/lobby.js:6`, `css/95-v09.css:2`, `css/10-lobby.css:39`, `css/30-telas.css:66`

## Assets de interface sugeridos

Todos com desenho original, sem texto, letras, assinatura ou marca-d’água. Nomes, números e raridades continuam no HTML.

| Asset | Tamanho | Direção visual e entrega |
|---|---:|---|
| Ícones de bilhete, cópia, fragmento, escudo e energia | 96 × 96 px cada | Silhuetas distintas e legíveis a 24 px, com bronze, mármore e azul-noite. PNG com alfa real. |
| Moldura de carta | 240 × 336 px | Cantos de bronze e marcas de raridade distinguíveis pela forma. Centro transparente para reutilizar a arte existente. PNG com alfa real. |
| Moldura de avatar | 256 × 256 px | Aro circular com incisões originais e margem livre para o nível em HTML. Centro e exterior com alfa real. |
| Fundo do Oráculo | 1280 × 720 px | Altar de mármore sob luz noturna, centro livre para o orbe e composição que aceite recorte vertical. WebP opaco. |
| Recorte de Hades para o cut-in | 1024 × 1024 px | Busto com a identidade do piloto, regalia negra, prata, carmesim e fogo-alma `#66D6C2`. PNG com alfa real. |
| Impacto do Julgamento do Submundo | 512 × 512 px | Arcos estreitos de fogo-alma e faíscas carmesim concentradas no ponto de contato. Fundo **preto puro `#000000`** para mistura aditiva, com as bordas livres de névoa. |

## Top 5 ações

1. **Garantir a recompensa da luta e impedir a segunda coleta diária.** Gravar o resultado antes da espera visual e validar a elegibilidade na entrega.
2. **Destravar a revelação do Oráculo.** Vincular o resultado à invocação original e sempre liberar a próxima.
3. **Fechar o modal de abandono sem congelar o turno.** Usar o mesmo comportamento de **Continuar lutando** ao tocar no fundo.
4. **Proteger o progresso nos menus.** Separar a prévia de cenário do capítulo salvo e aplicar o bloqueio real de equipamentos.
5. **Corrigir a leitura do combate.** Mostrar o ator atual na barra, tornar o dano periódico visível e sincronizar o cut-in com a velocidade.

---

# Economia v0.9

**O banner Chama Eterna é o bloqueio mais urgente.** Com o catálogo atual, ele não consegue cumprir nenhuma das duas garantias de personagem que se aplicam a ele. Isso também distorce a simulação da renda gratuita.

### Invocações, rotação e benefícios diários

| Achado | Cenário verificado e correção |
|---|---|
| **Chama Eterna trava no pity 40 e não entrega múltiplas.** `js/config/economia.js:66`, `js/config/economia.js:83`, `js/data/catalogo.js:23`, `js/data/catalogo.js:29`, `js/core/invocacao.js:78`, `js/core/invocacao.js:99` | O catálogo de fogo contém apenas Kallias, raro, e Eudora, incomum. Na décima posição da múltipla falta um Épico+ elegível. Na individual 40 falta um Lendário. A falha restaura o pity anterior, então a próxima individual encontra a mesma garantia impossível. Não há débito pela tentativa. **Correção:** validar o catálogo contra todas as garantias antes de ativar o banner e suspender essa oferta até compatibilizar sua composição com a regra aprovada. |
| **O destaque volta a participar do sorteio residual.** `js/config/economia.js:93`, `js/core/invocacao.js:70` | Em Marés, entre os resultados raros, Ianthe pode sair tanto no ramo de destaque quanto no sorteio entre todos os raros. Sua chance condicional supera os 50% descritos. **Correção:** sortear entre os demais no ramo residual e tratar explicitamente a raridade que só contém destaques. |
| **O primeiro sazonal abre antes da estreia.** `js/core/invocacao.js:20`, `js/core/invocacao.js:44` | Uma data anterior a 01/12/2026 recebe índice zero e já expõe Senhor do Submundo. **Correção:** antes de `inicio`, retornar apenas os permanentes. |
| **Preço e consumo do benefício podem cair em dias diferentes.** `js/core/invocacao.js:61`, `js/core/invocacao.js:93`, `js/core/invocacao.js:105` | Se o sorteio atravessa o reset, a compra pode usar o desconto de ontem e marcar como usado o de hoje. Também pode concluir no banner anterior à rotação. **Correção:** usar o mesmo instante capturado na abertura para resolver banner, custo e registro do benefício. |
| **Há dois relógios diários.** `js/core/progressao.js:13`, `js/core/estado.js:50`, `js/core/estado.js:99` | Adiantar a data abre benefícios futuros e, ao corrigi-la, `ult` mantém banners e Provação presos no futuro. Já as missões recriam `claimed` no carregamento diante de qualquer diferença de data, inclusive retrocesso. **Correção:** unificar a chave diária e só avançar o último dia aceito. Uma fonte de tempo independente do aparelho é necessária para validar avanços entre sessões. |

O **pity por família** está coerente no caso sazonal. A rotação conserva a chave `sazonal`, o contador superior pausa nos banners sem superior e, na coincidência configurada, o Lendário continua devido após a entrega do Mítico. A transferência de estreias não superiores também ocorre após cada par completo. `js/core/invocacao.js:27`, `js/core/invocacao.js:44`, `js/core/invocacao.js:77`.

### Transações, lojas e migração

| Achado | Cenário verificado e correção |
|---|---|
| **O débito e o recibo são gravados separadamente.** `js/core/invocacao.js:12`, `js/core/invocacao.js:111`, `js/core/invocacao.js:129`, `js/core/estado.js:124` | Se a primeira gravação persistir e a do recibo falhar, a operação reaparece como inédita após recarregar. `save()` silencia a falha e o chamador recebe sucesso. Duas abas também podem gastar o mesmo saldo local e a última gravação sobrescrever a outra. **Correção:** persistir saldo, entrega e recibo em um único commit, verificar a revisão do save e só confirmar após a gravação. |
| **A proteção contra repetição expira e perde a resposta.** `js/core/invocacao.js:9`, `js/core/invocacao.js:13`, `js/core/invocacao.js:91` | Após 300 recibos posteriores, uma operação antiga pode executar de novo. Antes disso, repetir uma invocação devolve apenas `ok` e `resumo`, sem `res` nem custo. Reusar a chave para outro pedido também devolve o sucesso anterior. Sem chave, não há deduplicação. **Correção:** exigir uma chave estável por intenção, vinculá-la aos parâmetros, guardar o resultado e rejeitar pedidos expirados ou conflitantes. O uso de chaves pela interface está **a confirmar**. |
| **Compras aceitam entradas que corrompem saldos.** `js/core/invocacao.js:115`, `js/core/invocacao.js:123` | Um tipo de bilhete desconhecido produz preço `NaN`, passa pela comparação e corrompe as gemas. Uma quantidade textual pode concatenar com o saldo de bilhetes. Na loja de cartas, um modo desconhecido efetua compra aleatória. **Correção:** validar tipo e modo por lista fechada, exigir quantidade inteira positiva segura e preço finito antes do débito. |
| **A migração aceita saves incompatíveis ou incompletos.** `js/core/estado.js:14`, `js/core/estado.js:28`, `js/core/estado.js:99`, `js/core/invocacao.js:127` | Um save v5 é marcado como v4. Um save sem `daily` passa pelo `try` de migração e falha no carregamento. Um `pontos` parcial, sem `carta`, passa na comparação de saldo da loja e o débito produz `NaN`. **Correção:** detectar versão futura antes de alterar o save, validar estruturas dentro do fluxo de recuperação e completar cada saldo ausente individualmente, preservando zeros, fragmentos e cartas existentes. |

A tabela da loja de cartas respeita a ordem crescente das 12 modalidades. A loja de personagens valida elegibilidade e raridade nas escolhas. O fragmento específico comprado rende a quantidade anunciada de **5**. Os **10** pertencem ao seletor consumível, um item distinto. `js/config/economia.js:34`, `js/config/economia.js:96`, `js/core/invocacao.js:135`, `js/core/invocacao.js:145`, `js/core/progressao.js:65`.

### Estrelas, cartas, fragmentos e Provação

| Achado | Cenário verificado e correção |
|---|---|
| **O quinto espaço de carta é inalcançável.** `js/config/config.js:11`, `js/core/util.js:13`, `js/config/economia.js:43`, `js/core/progressao.js:76` | O requisito usa o nível do **herói**, limitado a 100. Mesmo com seis estrelas, ele nunca satisfaz nível 110. O nível da carta Primeva não interfere. **Correção:** sinalizar o espaço como futuro até reconciliar os dois limites e validar a alcançabilidade dos requisitos na configuração. |
| **A evolução pode destruir uma carta já desenvolvida.** `js/core/progressao.js:98`, `js/core/progressao.js:104`, `js/core/progressao.js:108` | Se a única duplicata livre estiver aprimorada, ela conta como uma cópia e é removida com todo o investimento. A ordenação só dá preferência às mais baratas. **Correção:** mostrar as instâncias que serão consumidas e exigir seleção explícita para uma carta aprimorada. O tratamento econômico desse investimento está **a confirmar**. |
| **Evoluções e conversões não distinguem repetição de nova intenção.** `js/core/progressao.js:42`, `js/core/progressao.js:48`, `js/core/progressao.js:91` | Com três cópias guardadas, repetir um pedido de evolução de um herói de 1★ pode levá-lo até 3★. Com fragmentos para duas formações, repetir o pedido consome os dois lotes. O nível da carta também pode subir duas vezes. **Correção:** vincular cada comando à intenção original e, nas evoluções, ao nível ou estrela de partida. |
| **Entradas inválidas geram exceção.** `js/core/progressao.js:45`, `js/core/progressao.js:49`, `js/core/progressao.js:76` | Formar um ID de personagem desconhecido acessa `.r` de `undefined`. Em herói com cartas liberadas, um índice de espaço fora da tabela passa requisito indefinido a `reqOk`. **Correção:** validar ID e índice inteiro dentro da faixa antes de consultar a configuração. |
| **A Provação identifica o desafio pelo valor bruto de `i`.** `js/core/invocacao.js:167`, `js/core/invocacao.js:169`, `js/core/invocacao.js:177` | Índice numérico e sua representação textual selecionam o mesmo estágio, mas `includes` os considera distintos. Assim, o mesmo estágio pode ocupar duas das três conclusões. Uma luta que atravessa o reset também registra a vitória no novo dia. **Correção:** validar um índice inteiro canônico e vincular a tentativa ao dia e ao estágio de abertura, conferindo ambos no commit. |

A curva de **1, 2, 3, 4 e 5 cópias** fecha em **16 obtenções** para 6★. Fragmentos formam o personagem ou uma cópia idêntica. Na Provação, Primevo tem peso explicitamente zero e o sorteador ignora esse peso com a tabela atual. Derrotas não consomem tentativa. Se “três desafios” significa três **entradas** ou três **vitórias**, está **a confirmar**. `js/config/economia.js:10`, `js/core/progressao.js:29`, `js/core/progressao.js:48`, `js/core/util.js:27`, `js/core/invocacao.js:161`, `js/core/invocacao.js:175`.

### Simulação econômica

| Limitação verificada | Efeito e correção |
|---|---|
| **A renda gratuita anunciada diverge da realizada.** `js/core/simulacao.js:20`, `js/core/simulacao.js:35`, `js/core/invocacao.js:101` | A saída conta três banners de personagem por dia. No cenário padrão, Chama Eterna para de entregar a partir da 40ª individual e a simulação ignora a falha. Isso também atrasa compras por pontos. Registrar tentativas, sucessos, falhas e pontos por família e invalidar a estimativa quando uma garantia falhar. |
| **40/120 medem volume sazonal.** `js/core/simulacao.js:21`, `js/core/simulacao.js:26`, `js/core/invocacao.js:78` | `invSaz` inclui Marés, onde o pity superior pausa, e não reflete reinícios por obtenção antecipada. O rótulo `invocacoes120` descreve volume corretamente. Para avaliar garantias, medir separadamente resultados elegíveis, primeira obtenção e disparos de `garantia`. |
| **Loja e evolução são atalhos aritméticos.** `js/core/simulacao.js:9`, `js/core/simulacao.js:15`, `js/core/simulacao.js:25` | Com `alvo:'hades'`, o modelo contabiliza uma compra pelo preço de Lendário embora Hades seja inelegível. Os marcos 4/7/16 estão corretos hoje, mas não exercitam a evolução. A coorte também começa sem heróis nem bilhetes de personagem, diferente do save inicial. Usar a compra e a evolução reais, validar o alvo e declarar a condição inicial no relatório. |
| **A mediana exclui quem não chegou ao marco.** `js/core/simulacao.js:30`, `js/core/simulacao.js:33`, `js/core/simulacao.js:37` | Se apenas um dos 30 jogadores atingir 6★, seu dia aparece como mediana. Com número par de concluintes, a função escolhe o central superior. Informar `atingiram/total`, distinguir mediana dos concluintes de mediana da coorte e indicar quando esta última não foi atingida no horizonte. |
| **As rodadas não são reproduzíveis.** `js/core/util.js:5`, `js/core/util.js:27`, `js/core/util.js:29`, `js/core/simulacao.js:7` | Os sorteios usam `Math.random()` apesar de existir `seeded`. Duas execuções com as mesmas premissas podem atribuir ao balanceamento uma diferença aleatória. Injetar e registrar a semente por jogador para comparar configurações com as mesmas sequências. |

### Top 5 ações

1. **Bloquear Chama Eterna enquanto suas garantias forem impossíveis** e acrescentar uma validação de catálogo para cada banner.
2. **Fechar as validações de entrada e de migração** que hoje permitem `NaN`, conclusão duplicada de estágio ou falha ao carregar.
3. **Gravar operação e recibo juntos**, com controle de revisão entre abas, resposta recuperável e chave estável também nas evoluções e conversões.
4. **Unificar o dia econômico** e fixar o instante de referência de cada invocação e tentativa de Provação.
5. **Corrigir a medição antes de ajustar o balanceamento** usando compras reais, garantias observadas, falhas explícitas, sementes e proporção da coorte que atingiu cada marco.
