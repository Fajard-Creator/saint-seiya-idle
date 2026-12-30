# KLEOS 1.50 — Crítica do C3PO (crítico e piloto de testes)

Ordens: `docs/ORDENS-150.md` (coordenação Ultron), issue 25. Branch de trabalho
`claude/new-session-akiyn2`; esta crítica vai em `c3po/critica-150`, sem tocar código nem `main`.
Só anotei o que vi ou medi. Onde não deu para medir, está declarado.

## Como testei (e os limites deste computador)

- **Aparelho**: máquina virtual Linux (4 vCPU compartilhadas, ~1,5 CPU efetiva, 8 GB RAM),
  Chromium headless com **renderização por software (SwiftShader)** — **sem GPU**.
  Ou seja: os FPS abaixo são o piso do pior caso, não o que um celular com GPU entrega.
  Eles servem para comparar templos entre si e para expor o custo de construção da cena,
  não como promessa de desempenho no aparelho do jogador.
- **Servidor**: proxy local baixando os arquivos da branch sob demanda (cache em disco).
  A primeira carga inclui rede; as seguintes, cache quente.
- **Perfil**: `?qa=1&semAbertura=1`, grupo Hades + Zeus + Poseidon, AUTO ligado,
  janela 800×500. Templos liberados com `S.settings.a3Livre` (treino, sem prêmios).
- **Celular**: **não medido** — não tenho como rodar nem medir FPS no iPhone do dono
  daqui. Aquecimento: **não medido** (sem sensor neste ambiente). Roteiro para medir
  no aparelho real no fim deste documento.
- A branch base avançou durante o teste (HEAD `6f30ecb` ao ler as ordens;
  `f421abe` horas depois). Os arquivos foram baixados ao longo do teste, então o
  snapshot testado é o da branch nesse intervalo, não um commit único congelado.

## 1) FPS, tempo de carga e aquecimento — templos 1, 12, 24 e 37

| Medida | Valor medido |
|---|---|
| Carga do lobby (fria, com rede) | 33,9 s / 29,4 s / 24,9 s em três aberturas |
| Carga do lobby (cache quente) | **2,4 s** e 5,7 s |
| Entrada no templo 1 até a luta andar | **~4 min** (construção da cena travou a thread principal; um quadro de 34,4 s) |
| Entrada nos templos 12/24/37 | ~3–5 min cada, mesmo padrão |
| Erros de página durante o teste | **0** |

FPS medido por `requestAnimationFrame` durante 10 s de luta (AUTO), neste computador
sem GPU — **não é o FPS do celular**:

| Templo | FPS médio | Quadro p50 | Quadro p95 | Pior quadro |
|---|---|---|---|---|
| 1 | 0,1 | 1.188 ms | 34.432 ms | 34.432 ms |
| 12 | 0,5 | 717 ms | 5.033 ms | 5.033 ms |
| 24 | 0,5 | 2.400 ms | 3.279 ms | 3.279 ms |
| 37 | 0,6 | 1.933 ms | 2.933 ms | 2.933 ms |

Leitura honesta: com render por software e 1,5 CPU, a Ascensão é injogável aqui
(quadros de 0,7–34 s). Isso **não** prova que no celular seja assim — prova que a
construção da cena e o custo por quadro são altos o bastante para dominar qualquer
aparelho fraco, e que a medida que falta continua sendo a do aparelho real.
O tempo de jogo interno avançou só ~4–5 s em cada janela de medição, ou seja, o
relógio do jogo anda muito mais devagar que o relógio real sob carga: em aparelho
fraco, a luta vira câmera lenta em vez de pular quadros.

**Aquecimento: não medido.** Sem sensor térmico neste ambiente e sem acesso ao celular.

## 2) Os dez piores defeitos visuais (com foto)

As capturas estão salvas junto do material de teste
(`~/workspace/github/kleos-critica-150/shots/`, no computador do C3PO — o conector
do GitHub só publica texto, então as imagens não sobem nesta branch; os nomes de
arquivo abaixo são as fotos de cada defeito).

1. **A 1.50 de golpes está desligada** — `golpes3d.js`, `especiais3d.js` e
   `coreografia.js` não são carregados pelo `index.html` nem por carregador dinâmico
   (confirmado no log de rede do teste: o jogo nunca pediu os três). Kit por herói,
   coreografia e idiomas de efeito não existem em jogo, e há 12 chamadas sem guarda
   a `g3Acerta(...)` que lançam `ReferenceError` no primeiro acerto de
   projétil/habilidade/especial. É o defeito nº 1 porque anula o trabalho da versão.
   (Detalhe na seção de personagens.)
2. **Carga da Ascensão trava a tela por minutos** neste computador (quadro de 34 s no
   templo 1) sem barra de progresso que explique a espera. Em aparelho fraco, é a
   primeira impressão do modo principal. Foto: `templo1-a.png` (primeiro quadro útil).
3. **A arena é a mesma nos templos 1, 12, 24 e 37** — mesmo portão, mesmas paredes,
   mesmas estátuas; muda a tinta do fundo (37 é azul-água). Domínio continua sendo
   filtro de cor, não lugar. Fotos: `templo1-a.png`, `templo12-a.png`,
   `templo24-a.png`, `templo37-a.png` lado a lado.
4. **Combate vira uma massa ilegível no centro** — heróis, inimigos, capas, rastros e
   telegraph se sobrepõem; não dá para dizer quem bateu em quem. Fotos:
   `templo12-b.png`, `templo24-a.png`.
5. **Capas e mantos são blocos** — Hades/Zeus/Poseidon de costas são três cones de
   tecido com cor; arma e braços somem dentro deles. Fotos: `templo1-a.png`,
   `templo37-a.png`.
6. **Inimigo flutuando na parede** — o sátiro aparece escalando a parede esquerda,
   fora do chão da arena. Foto: `templo1-b.png` (e de novo em `templo24-b.png`).
7. **Telegraph chapado** — retângulo/círculo vermelho translúcido colado no chão,
   sem borda, sem textura, cortando o padrão do piso. Fotos: `templo1-b.png`,
   `templo12-b.png`, `templo24-b.png`.
8. **Piso ruidoso demais** — o padrão geométrico do chão compete com telegraph,
   rastros e sombras; tudo brilha, nada hierarquiza. Todas as fotos de templo.
9. **Texto e números flutuando sobre o portão** — "ABATE TRIPLO", "1.136", "MARÉ DE
   GUARDA" aparecem sobre a arquitetura, longe do corpo que os gerou.
   Fotos: `templo1-b.png`, `templo24-a.png`.
10. **Lobby: etiquetas desalinhadas dos corpos** — os nomes flutuam acima e ao lado
    dos heróis (MYRON sobre o vazio, HADES deslocado), e os corpos 2D recortados
    contrastam com o fundo pintado rico. Foto: `02-inicio-limpo.png`.

Fora da lista, mas visto: harpia com asas desproporcionais dominando o quadro
(`templo1-a.png`); autômato gigante encostado no grupo sem leitura de distância
(`templo24-a.png`); joystick fantasma permanente no canto mesmo em AUTO (todas).

## 3) Personagem por personagem: movimento, arma na mão e contato

## ⚠️ Achado que domina tudo: os três arquivos da 1.50 não são carregados

Fato: `cache/index.html` (idêntico ao servido pelo proxy) **não inclui** `js/ascensao/golpes3d.js`,
`js/ascensao/especiais3d.js` nem `js/personagens/coreografia.js`, e nenhum `loadScript` os pede
(busca em todo o `cache/js`). Consequências, todas por código:

1. **Kit por herói não existe em jogo**: `a3dKit` cai para `a3dKitClasse` (`ascensao/modo3d.js:113-114`) —
   todo guerreiro usa o kit do guerreiro, todo tanque o do tanque etc. (`ascensao/grupo3d.js:20-54`),
   Poseidon o do tridente (`ascensao/trindade.js:2-12`), Hades o dele (`modo3d.js:108-112`).
2. **Coreografia não existe em jogo**: `coreoDe` é `undefined`, logo `coreo=null` (`modo3d.js:1568`) e a pose
   volta a ser `POSE_ARMA` por arma, ou a espada do Hades para quem não tem pose (`personagens/hades-anim.js:181,199-218`).
   O punho que orienta a lâmina (`coreoLamina`, `coreografia.js:187-199`) nunca roda.
3. **Especial volta ao tempo antigo**: `imp` de classe 0,60–1,02 s (`grupo3d.js:26,32,38,43,48,53`),
   mas a fala do especial dura 1,5–2,4 s (`especiais3d.js:10-12`) — o dano sai no meio da fala, sem invocação/clímax.
4. **Pior: quebra**. Há 12 chamadas **sem guarda** a `g3Acerta(...)` (definida em `golpes3d.js:436`), ex.
   `grupo3d.js:183` (acerto de projétil), `:214` (giro do guerreiro), `:228` (Tremor), `:252` (Passo),
   `:260` (Lâmina do Crepúsculo), `:291` (Raio Encadeado), `modo3d.js:1211,1231` (Correntes/Julgamento do Hades).
   Inferência direta: sem `golpes3d.js`, o primeiro acerto de flecha/raio/orbe, habilidade ou especial
   lança `ReferenceError` dentro do laço de atores. O golpe básico corpo a corpo escapa porque o contato
   dele passa por `a3dMostrarContatos`, que guarda com `typeof` (`modo3d.js:1079`).

Ou seja: tudo que a 1.50 desenhou por herói (kit, coreografia, idioma, invocação) está **escrito mas desligado**,
e o que está ligado quebra nos acertos à distância/habilidade/especial. A tabela abaixo descreve os dois estados:
**[hoje]** = como o snapshot roda; **[1.50]** = como foi desenhado nos arquivos não carregados.

## Sistemas comuns (valem para todos os com modelo)

### Modelo
- Fato: só **17 dos 28** têm modelo 3D: `HEROIS3D_PRONTOS` (`personagens/herois3d.js:30`) =
  Hades, Zeus, Poseidon, Perseu, Hércules, Panaceia, Phaedra, Thalassa, Aurélios, Nyxara, Hélion, Érebo,
  Theron, Chloris, Leandros, Kallias, Nikias. Todos têm pacote novo de pele (`data/herois3d/<k>-pele.js`,
  confirmado 200 no proxy; Hades só pele + modelo embutido) e o corpo antigo de reserva
  (`herois3d.js:40-54`, `personagens/pele3d.js:166-192`). Malha única esculpida/pintada por IA com a arma
  **dentro da malha** — não há arma separada anexada à mão (exceções: ornamentos de metal do Poseidon,
  `personagens/poseidon.js:37-81`, e a arma procedural do protagonista, `personagens/protagonista-armadura.js:387-470`).
- Fato: os outros **11 não entram na Ascensão** — a formação filtra por `heroi3dPronto` (`grupo3d.js:522-589`);
  nem como prévia. Prévia é só herói com modelo que a conta ainda não tem (não lidera, `grupo3d.js:576-599`).
- Fato: Poseidon antigo **compartilha a malha e o esqueleto do Zeus** (comentário em `data/herois3d/poseidon.js`,
  mesma caixa); a pele nova já é pacote próprio. Se a pele falhar, volta o corpo do Zeus com pintura do Poseidon.
- Fato: todos usam o mesmo esqueleto nomeado do Hades (20–28 ossos conforme o herói; Kallias 20, Nikias 21,
  Panaceia/Thalassa 25) e a mesma máquina de pose (`hades-anim.js`), com molas por osso (mão/arma são os
  mais lentos: `HA_ELO` mão 0,55, arma 0,62, `hades-anim.js:365`).

### Movimento (parado / correndo / atacando)
- Fato: parado e correndo vêm de `personagens/passada.js` (1.50, **este está carregado**): ciclo com juntas
  reais, descontando a pose de nascimento de cada corpo, pé de apoio calculado (`passada.js:46-102`).
  Saia/manto encurtam a passada por herói (`PASSADA.pano`, `passada.js:19`): Chloris 0,60, Theron/Panaceia 0,62,
  Érebo 0,62, Nyxara 0,70, Hélion 0,78, Aurélios/Nikias 0,80, Leandros 0,86; os demais 1,0.
- Fato: quem nasceu em pose "A" tem `bracos:.25` para baixar os braços em pé/correndo
  (Poseidon, Perseu, Hércules, Panaceia, Phaedra, Thalassa, Zeus; Nyxara 0,10 — `herois3d.js:11-27`,
  aplicado em `hades-anim.js:175-177`, só 55% com a passada nova). Os outros 9 não têm o ajuste.
- Fato: transição parado→correndo→atacando não tem blend de estados: a pose-alvo troca e as molas de 2ª ordem
  perseguem (`hades-anim.js:370-396`); no golpe a mola acelera (rapidez 28 contra 11 livre) e no [1.50]
  fica mais firme com coreografia (×1,55, amortecimento 0,78). Inferência: o "travar" tende a aparecer
  (a) no primeiro golpe saindo da corrida (pernas da passada somem de uma vez, alvo vira pose do golpe),
  (b) em herói de pano longo, cuja passada curta + velocidade de classe igual = deslize do pé (verificar em tela),
  (c) na mão/arma, elo mais lento da cadeia — a arma chega depois do braço.
- Fato: velocidade é da classe, não do herói [hoje]: tanque 4,6; mago/curandeiro 4,9; arqueiro 5,0;
  guerreiro/Hades 5,2; Poseidon 5,05; assassino 6,0 (`grupo3d.js:22-53`, `trindade.js:3`).
  Comprimento de passo visual só tem ajuste para 5 heróis (`modo3d.js:1608`: Hércules 1,62, Poseidon 1,54,
  Zeus 1,50, Perseu 1,36, Panaceia 1,27; resto 1,48) — inferência: pé patinando em quem foge disso (verificar em tela).

### Arma na mão
- Fato: a arma é parte da malha, presa ao osso `arma` (filho da mão; Phaedra tem `arma`+`arma2`, uma em cada mão;
  Leandros/Nikias/Perseu têm osso `escudo` no antebraço esquerdo). Não há offset/rotação de empunhadura em
  código para corrigir: se a mão nasceu torta na malha, continua torta — só o osso gira.
- Fato: a direção em que cada arma "nasceu" (`arma.lamina` nos pacotes) varia muito: Aurélios [-1, 0,14, 0]
  (horizontal, mão esquerda), Kallias [0,86, -0,39, 0,32], Hélion [0,72, 0,69, -0,13], Leandros [0,6, 0,33, 0,8],
  Nikias [0,13, -0,57, 0,81], Perseu [0,14, -0,64, 0], Phaedra [0, -0,45, 0] (curta), cajados/orbe/espelho
  para cima [0,1,0], Zeus/Thalassa para baixo [0,-1,0]. [Hoje] nada corrige isso no golpe; [1.50] o
  `coreoLamina` gira o punho com mola forte (k=2300, c=74) até a lâmina apontar para a direção desenhada,
  com rampa de entrada 14/s (`coreografia.js:187-199`) — inferência: em golpe rápido (Phaedra 0,29 s)
  a mola pode não assentar até o contato e/ou passar do ponto (verificar em tela).
- Fato: arco, orbe e espelho são `semPunho` (`modo3d.js:479`): o punho nunca orienta essas armas.
  Cajado/cetro têm o osso no topo da haste e o rastro inverte o segmento (`golpes3d.js:415-421`).
- Fato: arma de duas mãos (glaive do Hélion, clava do Hércules, montante do Aurélios) está presa a **uma**
  mão só e não há IK: a outra mão segue a pose desenhada, sem grudar na haste. Verificar em tela se a
  mão livre flutua longe da arma — pelo código, nada garante o contato.
- Fato: correndo, o braço com arma balança 42% do livre e o cotovelo fica em 34° (`passada.js:18,80-87`);
  parado, só respiração. Pose de guarda por arma existe para clava/cajado/cetro/arco/montante/espelho/
  glaive/lança/maça/adagas/orbe/tridente (`herois3d.js:98-299`, `poseidon.js:3-12`); **espada não tem**
  (Hades, Kallias, Perseu usam a guarda/golpe genéricos do Hades, `hades-anim.js:178-218`).

### Contato do golpe
- Fato (corpo a corpo): o acerto é um cone no instante `imp`, independente da malha: distância − raio do corpo
  ≤ `alc` e ângulo ≤ `ang` (`modo3d.js:1112-1114`). Alcances 2,3–3,85 m e meio-ângulos de 58° (Poseidon golpe 1)
  até 155° (Poseidon golpe 3) — o 3º golpe de tanque/Poseidon acerta **atrás** do herói. A lâmina visual tem
  0,45–1,07 m × escala 0,62–0,88: o cone alcança bem além da ponta da arma. O efeito de contato é projetado
  sobre o segmento da lâmina e grudado na superfície do alvo (`a3dMostrarContatos`, `modo3d.js:1055-1085`),
  então a faísca aparece no corpo mesmo quando a lâmina não chega — máscara boa, mas golpe "no ar" a 3 m
  continua acertando (verificar em tela o quanto se nota).
- Fato: rastro acende em janela de `k=t/dur` (`modo3d.js:1631-1640`); [hoje] classe: guerreiro/Hades
  [0,22–0,62] com `imp/dur`=0,39, tanque [0,36–0,60] com 0,50, assassino [0,25–0,55] com 0,40,
  Poseidon [0,18–0,64/0,70] com 0,45/0,44/0,52 — o contato cai dentro do rastro em todos.
  [1.50] `g3Lam` acende o rastro em fração da antecipação e apaga em 0,72 (`especiais3d.js:35-37`);
  exceções sem rastro: Leandros golpe 2 (encontrão de escudo) e Nikias golpe 3 (`especiais3d.js:44,54`).
- Fato (projétil): flecha/raio/orbe nascem a 0,6 m à frente do herói, altura fixa 1,25 m — **não saem da
  ponta da arma** (`grupo3d.js:138,151`); vão retos na direção do corpo (só o orbe de luz persegue de leve,
  `grupo3d.js:159-162`), raio de acerto 0,35/0,40/0,45 + corpo. O instante de soltar casa com a pose:
  arco solta a corda em k≈0,55–0,62 e `imp/dur`=0,58; cetro ergue até k=0,32 e `imp/dur`=0,36;
  cajado até k=0,35 e `imp/dur`=0,40 (`herois3d.js:126-190`, `grupo3d.js:40-53`). [1.50] coreografia de tiro
  solta em tau=1,02, logo depois do contato tau=1 (`coreografia.js:144-146`).
- Fato: habilidade/especial disparam o efeito exatamente em `imp` (`modo3d.js:1527`); aliado entra no
  especial já perto do clímax (`pulo`), sem câmera (`grupo3d.js:68-81`).
- Fato: voz do especial existe para **22** heróis (`data/vozes-embutidas.js`): os 17 com modelo +
  Damon, Lykos, Eudora, Ianthe, Myron. Sem voz: Odin, Thor, Freyja, Rá, Anúbis, Ísis.
  [1.50] o clímax é sincronizado com o fim da fala só para 17 (`A3D_FALA_ESP`, `especiais3d.js:12`);
  Panaceia/Chloris/Ianthe (cura, imp 0,95), Thalassa e Eudora (imp 1,50 padrão) têm voz mas sem tempo medido.

## Tabela por personagem

Legenda: Modelo = próprio (pele nova + antigo de reserva) / reaproveitado / sem modelo (fora da Ascensão).
Coreo [1.50]: própria (7) / gestos combinados / espelhada / nenhuma. Kit [1.50] idem; [hoje] todos caem na classe.

| Personagem (classe/elemento/raridade) | Modelo 3D | Movimento: onde trava/tende a travar | Arma na mão | Golpe encosta? Especial e voz |
|---|---|---|---|---|
| **Leandros** (tanque/terra/épico) | Próprio, escala 0,84 | Pano 0,86; tanque lento (vel 4,6, golpes 0,60/0,58/0,82 [1.50], preso ~47%); escudo enorme: pose da lança não mexe o braço do escudo de propósito (`herois3d.js:242-258`) | Lança mão D, lâmina diagonal [0,6,0,33,0,8]; escudo no antebraço E. [Hoje] sem coreo, a ponta nasce torta (verificar em tela) | Cone tanque alc 2,9/3,1/3,6, âng até 149° no 3º — acerta longe e atrás. Coreo própria (estocada/encontrão/crava), invocação+clímax próprios [1.50], idioma bronze, voz sincronizada (1,62 s) |
| **Kallias** (guerreiro/fogo/raro) | Próprio, 0,80; só 20 ossos (sem capa/saia) | Sem `bracos`, sem pano: passada cheia; coreo própria com salto no 3º | Espada D, lâmina bem diagonal [0,86,-0,39,0,32]; espada não tem POSE_ARMA → [hoje] golpe/guarda do Hades | Cone guerreiro 2,6/2,6/3,4. Invocação+clímax próprios, idioma sol, voz 1,55 s. Hab [1.50] tem coreo; [hoje] hab é o giro genérico |
| **Ianthe** (curandeiro/água/raro) | **Sem modelo** — fora da Ascensão | Só 2D. Kit/coreo/voz prontos esperando corpo (pano 0,65 já previsto) | — (cajado presumido pelo kit de curandeiro) | Kit [1.50] próprio, coreo combinada (Theron/semeia/prece), esp de cura imp 0,95 sem tempo de fala medido; voz existe. Hoje: só batalha 2D, especial de classe |
| **Myron** (arqueiro/natureza/incomum) | **Sem modelo** | Só 2D; kit/coreo/voz prontos (atira ajoelhado, `especiais3d.js:64`) | — (arco) | Flecha reta como Thalassa; coreo combinada (tiroBaixo/tiroPe/tiroAlto), sem invocação/clímax próprios (flecha cheia genérica), voz 1,65 s sincronizada |
| **Phaedra** (assassino/sombra/lendário) | Próprio, escala **0,62** (modelo agachado normalizado, `herois3d.js:16`) | Mais rápida (vel 6,0; golpes 0,29/0,31/0,46 [1.50]); `bracos:.25`. Inferência: corpo pequeno + avanço 3,2/4,0 = ela atravessa o inimigo (verificar em tela) | Adagas nas duas mãos (`arma`+`arma2`), lâmina curta 0,45 — a menor; [1.50] punho orienta as duas (L e L2), rastro duplo alterna por combo (`golpes3d.js:426`) | Cone 2,3/2,3/2,6 com lâmina de ~0,28 m efetiva: o acerto é do cone+avanço, não da lâmina. Coreo/invocação/clímax próprios, idioma crepúsculo, voz 1,52 s |
| **Theron** (mago/gelo/épico) | Próprio, 0,80 | Pano 0,62 (passada curta, vel de mago 4,9 → patina, verificar); sem `bracos` | Cajado D para cima; pose cajado ergue com pulso compensando (`paErguer`) | Projétil raio reto, nasce fora da ponta do cajado. Coreo própria (estocada/varrida/pancada), invocação+clímax próprios, idioma gelo, voz 1,52 s. Sem coreo de hab |
| **Damon** (guerreiro/metal/comum) | **Sem modelo** | Só 2D; kit/coreo/voz prontos | — (espada) | Coreo combinada (estocada/gancho/descida), esp emprestado do Kallias, clímax comum, idioma metal (elemento), voz 1,55 s |
| **Eudora** (mago/fogo/incomum) | **Sem modelo** | Só 2D; kit/coreo/voz prontos (pano 0,70 previsto) | — | Coreo combinada (semeia/leque/prece), esp emprestado do Zeus, sem tempo de fala medido, idioma fogo |
| **Nikias** (tanque/metal/raro) | Próprio, 0,84; 21 ossos | Pano 0,80; tanque preso ~47%; 3º golpe é encontrão (coreo investida) sem rastro [1.50] | Maça D lâmina [0,13,-0,57,0,81] (para frente/baixo), escudo-torre no antebraço E firme; pose maça reusa lança no 3º e na guarda (`herois3d.js:261-271`) | Cone tanque. Coreo combinada (descida/gancho/investida), hab emprestada do Leandros, clímax próprio, idioma metal (sem idioma nomeado), voz 1,65 s |
| **Chloris** (curandeiro/natureza/épico) | Próprio, 0,78 | Pano **0,60**, o mais curto: passada bem menor que a velocidade (verificar patinação); sem `bracos` | Cajado D para cima, pose cajado compartilhada com Panaceia/Theron | Orbe de luz persegue. Coreo combinada (semeia/Zeus/Theron), esp de cura genérico por matéria (natureza), sem idioma nomeado, voz existe sem tempo medido |
| **Lykos** (assassino/gelo/raro) | **Sem modelo** | Só 2D; kit/coreo/voz prontos | — (adagas presumidas) | Coreo = Phaedra com golpes trocados, esp da Phaedra, idioma gelo; voz 1,52 s. É o mais "emprestado" dos com kit |
| **Thalassa** (arqueiro/água/lendário) | Próprio, 0,79, `bracos:.25` | Recua atirando (avanço -0,6/-1,2); 3º golpe [1.50] salta 0,95 | Arco na mão **E**, `semPunho`; pose arco puxa corda até o rosto — mas não há flecha/corda na malha para conferir (verificar em tela) | Flecha reta 24 m/s, leque de 3 no 3º; nasce a 0,6 m à frente, não do arco. Coreo combinada de tiro, esp flecha cheia, idioma maré, voz sem tempo medido |
| **Hélion** (guerreiro/luz/lendário) | Próprio, 0,80 | Pano 0,78; coreo moinho/roda gira a haste na frente do corpo | Glaive presa à mão D, lâmina [0,72,0,69,-0,13]; mão E sem IK — verificar se flutua; pose glaive [hoje] quase não mexe braço (tronco/perna mandam, `herois3d.js:225-241`) | Cone guerreiro; assinatura [1.50] raios no chão no golpe 2. Coreo combinada, clímax próprio, idioma luz, voz 1,62 s |
| **Érebo** (mago/sombra/épico) | Próprio, 0,80 | Pano 0,62; golpes mais lentos dos magos [1.50] (0,56/0,54/0,72) | Orbe na mão **E**, `semPunho`; gestos de magia (palma/arranca/esmaga) **não têm direção L** — o orbe só acompanha o braço; pose orbe = espelho contido (`herois3d.js:295-299`) | Raio reto; disparo [1.50] sai de ponto fixo à frente, não do orbe (`especiais3d.js:243`). Coreo combinada, clímax próprio (abismo), voz 1,80 s |
| **Aurélios** (guerreiro/luz/mítico) | Próprio, 0,80 | Pano 0,80; golpes mais lentos dos guerreiros [1.50] (0,52/0,50/0,84, pêndulo) | Montante na mão **E**, lâmina horizontal [-1,0,14,0]; coreo é o Hades **espelhado** — a única espelhada; mão D sem IK no montante | Cone guerreiro com arma longa visual: contato mais honesto dos guerreiros (verificar). Clímax próprio, idioma aurora, voz 1,70 s |
| **Nyxara** (mago/sombra/mítico) | Próprio, 0,79, `bracos:.10` | Pano 0,70; mago mais rápido [1.50] (0,44/0,46/0,62) | Espelho na mão **E**, `semPunho`, lâmina para cima; gestos sem L como Érebo; pose espelho lança com a D e ergue o espelho com a E | Raio reto de ponto fixo. Coreo combinada (leque/palma/esmaga), clímax próprio (obsidiana), voz 1,78 s |
| **Hades** (guerreiro/sombra/mítico) | Próprio (pele + embutido), 0,82; 35 ossos com asas | Referência de tudo: pose genérica é a dele; asas/capa com molas próprias | Espada D, lâmina [-0,27,-1,02,0,01] (~1,06 m, a mais longa); empunhadura é a da malha | Cone igual ao guerreiro. Coreo/invocação/clímax próprios, idioma almas, voz 1,80 s. [Hoje] hab/esp quebram no `g3Acerta` sem guarda |
| **Zeus** (mago/luz/mítico) | Próprio, 0,84, `bracos:.25` | Pano cheio; [hoje] salto extra no 3º golpe fora de coreo (`modo3d.js:1599`) | Cetro D lâmina para baixo [0,-1,0], osso no topo da haste; pose cetro detalhada por combo (`herois3d.js:143-167`) | Raio reto; golpe 1 [1.50] sai da mão E (arremessa), resto da ponta do cetro. Coreo/invocação/clímax próprios, idioma raio, voz 1,62 s |
| **Poseidon** (tanque/água/mítico) | Pele própria; **reserva reaproveita malha do Zeus**; 0,85, `bracos:.25` | Kit próprio já [hoje] (tridente): golpes 0,41/0,48/0,70, alc 3,65/3,3/3,85 — o maior alcance corpo a corpo | Tridente D + ornamento de metal procedural **sobre** a haste pintada (verificar haste dupla em tela); pose tridente gira o osso da arma até 2,82 rad (`poseidon.js:13-27`) — punho torcido, verificar | Cone mais generoso (3º: 3,85 m, meio-ângulo 155°). Coreo/invocação próprias, esp dilúvio [1.50] / anéis [hoje], idioma água, voz 1,70 s |
| **Perseu** (guerreiro/metal/lendário) | Próprio, 0,80, `bracos:.25` | Mais rápido dos guerreiros [1.50] (0,33/0,34/0,62, salto 1,7 no 3º); capa com limite de profundidade | Espada D lâmina [0,14,-0,64,0] + escudo no antebraço E; espada sem POSE_ARMA → [hoje] pose do Hades, escudo acompanha o braço E genérico | Cone guerreiro. Coreo combinada (descida/estocada/mergulho), clímax próprio, idioma prata, voz 1,42 s (a mais curta) |
| **Hércules** (tanque/fogo/lendário) | Próprio, **0,88** (o maior), `bracos:.25` | Tanque mais lento [1.50] (0,64/0,64/0,88, preso ~45%); passo visual 1,62 (o maior) | Clava D lâmina [0,-0,64,0]; pose clava usa as duas mãos no golpe de cima, sem IK na E | Cone tanque. Coreo combinada (ombro/roda/Hades-3), esp emprestado do Leandros, clímax próprio, idioma magma, voz 1,80 s |
| **Panaceia** (curandeiro/luz/mítico) | Próprio, 0,78, `bracos:.25` | Pano 0,62; passo 1,27 (o menor) | Cajado D para cima; pose cajado é a "dela" (compartilhada) | Orbe persegue; esp levanta caídos. Coreo combinada (prece/Theron), esp de cura por matéria (serpente→luz), idioma serpente, voz sem tempo medido, imp de cura 0,95 |
| **Odin** (mago/gelo/mítico, nórdico) | **Sem modelo, sem kit, sem coreo, sem voz** | Só 2D (especial 2D próprio citado nas novidades 1.43) | — | Na Ascensão: não existe. Se um dia entrar sem kit, `a3dKitClasse` daria kit de mago e pose de cajado/cetro por arma declarada — hoje nem arma 3D declarada há |
| **Thor** (guerreiro/metal/lendário, nórdico) | **Sem modelo/kit/coreo/voz** | Só 2D | — (martelo só na arte) | Idem Odin; especial 2D de classe |
| **Freyja** (arqueiro/natureza/lendário, nórdico) | **Sem modelo/kit/coreo/voz** | Só 2D | — (arco só na arte) | Idem |
| **Rá** (mago/fogo/mítico, egípcio) | **Sem modelo/kit/coreo/voz** | Só 2D (especial 2D próprio, novidades 1.43) | — | Idem Odin |
| **Anúbis** (assassino/sombra/lendário, egípcio) | **Sem modelo/kit/coreo/voz** | Só 2D; tem assinatura 2D própria (balança, `batalha/apresentacao.js:652`) | — | Idem; é o único dos 6 com assinatura 2D no código lido |
| **Ísis** (curandeiro/água/lendário, egípcio) | **Sem modelo/kit/coreo/voz** | Só 2D | — | Idem |
| **Protagonista** (classe/elemento do jogador) | Próprio procedural (malha+armadura por classe), 0,82, `bracos:.12` | Postura por classe somada (`personagens/protagonista-movimento.js`); coreo [1.50] vem da classe (`COREO_CLASSE`, `coreografia.js:166-167`) | **Único com arma procedural de verdade**, rígida na mão, por classe: espada/clava/adagas/arco(E)/cetro/cajado (`protagonista-armadura.js:388`) — empunhadura é a única ajustável em código | Kit da classe [hoje e 1.50, só o esp ganha os 3 tempos]; rastro na cor do elemento; sem voz própria de especial no mapa de vozes |

## Piores casos (ordem de gravidade)

1. **Snapshot como está**: `golpes3d/especiais3d/coreografia` fora do `index.html` → kits/coreografia/idiomas
   desligados e `ReferenceError` no primeiro acerto de projétil/habilidade/especial (12 chamadas sem guarda).
   Afeta todos; arqueiro/mago/curandeiro quebram no primeiro tiro que acerta.
2. **Os 6 de outros panteões** (Odin, Thor, Freyja, Rá, Anúbis, Ísis): sem modelo, kit, coreografia e voz —
   fora da Ascensão por completo, apesar de míticos/lendários. E **Damon, Lykos, Eudora, Ianthe, Myron**
   têm kit+coreo+voz prontos mas nenhum corpo: trabalho 1.50 feito para herói que não pode entrar.
3. **Poseidon**: reserva com malha do Zeus; ornamento de tridente sobre haste pintada (risco de haste dupla,
   verificar em tela); cone do 3º golpe acerta a 3,85 m e atrás dele.
4. **Phaedra**: escala 0,62 + lâmina efetiva ~0,28 m contra cone de 2,3 m e avanço 3,2–4,0 — o contato é
   quase todo cone/avanço; e é onde a mola do punho [1.50] tem menos tempo para assentar.
5. **Armas de duas mãos com uma mão só** (Hélion/glaive, Hércules/clava, Aurélios/montante) e **orbe/espelho
   sem punho e sem direção L** (Érebo, Nyxara): nada no código garante a mão livre na haste nem o orbe
   apontando para o alvo — verificar em tela.
6. **Pano longo + passada curta** (Chloris 0,60, Theron/Panaceia/Érebo 0,62) com velocidade de classe cheia
   e passo visual genérico 1,48 para 12 dos 17: patinação provável — verificar em tela.
7. **Espada sem pose própria** (Kallias, Perseu, Damon): [hoje] lutam com a pose do Hades; escudo do Perseu
   acompanha um braço esquerdo que a pose genérica joga para o lado.

## Verificar em tela (não dá para decidir pelo código)

- Haste dupla no tridente do Poseidon; mão livre na glaive/clava/montante; orbe/espelho orientados.
- Patinação de Chloris/Theron/Panaceia/Érebo correndo; Phaedra atravessando o inimigo no avanço.
- Arma nascida torta (Kallias, Aurélios, Hélion, Leandros) parada/correndo [hoje, sem coreo] e
  atraso/overshoot da mola do punho [1.50, quando carregar].
- Golpe corpo a corpo acertando "no ar" a 2,5–3,8 m (cone × lâmina) e 3º golpe acertando atrás.
- Projétil nascendo fora da ponta da arma (arco da Thalassa, cajados) — o quanto se nota de lado.
- Transição corrida→golpe: pernas da passada sumindo de uma vez sob a mola do golpe.


## 4) Vozes novas: quais soam artificiais

## ⚠️ Método e limite honesto (leia antes)

**Não houve escuta auditiva real.** Este ambiente não tem saída de áudio nem "ouvidos":
não consigo ouvir as falas como uma pessoa. O que fiz, em vez de inventar impressão
auditiva:

1. Extraí os **69 clipes reais** embutidos no arquivo (28 personagens) e decodifiquei
   todos com ffmpeg (Opus/WebM → WAV 48 kHz mono).
2. Medi cada clipe: duração, loudness integrado (EBU R128/LUFS), pico, crest factor,
   clipping, silêncio de cabeça/cauda, pausas internas, F0 mediano (autocorrelação),
   centroide espectral, energia por banda, velocidade de fala (sílabas/s a partir do
   texto do gerador) e similaridade de timbre entre personagens (MFCC médio, cosseno).
3. Li a configuração completa de geração (mistura de vozes, pitch, velocidade, efeitos)
   e de reprodução, e olhei espectrogramas dos casos extremos.

Portanto, "soa artificial" abaixo = **tende a soar artificial, com evidência de
parâmetro/medição**. A confirmação final precisa de uma escuta humana — no fim há uma
lista curta do que ouvir primeiro (10 clipes) para validar/refutar este relatório.

## Como as vozes são feitas e tocadas

- **Não é `speechSynthesis`**: são arquivos de áudio pré-gerados. O Kokoro v1.0
  (modelo aberto, Apache 2.0) sintetiza o texto em pt-BR offline
  (`tools/falas-pt.py`), depois cada fala é tratada em Python/ffmpeg e embutida como
  `data:audio/webm;base64` (Opus, mono, 48 kHz, **28 kbps, `-application voip`**).
  O arquivo tem 846 KB (632 KB de áudio) e só é baixado quando alguém vai falar.
- **Vozes-base**: o Kokoro só tem **3 vozes em português** — `pm_alex`, `pm_santa`
  (masculinas) e `pf_dora` (feminina). Cada personagem é uma **mistura de vetores de
  estilo** dessas com vozes inglesas (`am_*`, `af_*`, `bf_*`, `bm_*`), ex.:
  Hades = 85% `pm_alex` + 15% `am_onyx`. Só 4 de 28 personagens usam voz 100% pt
  (Kallias, Theron, Phaedra, Hecatonquiro); **24 de 28 têm voz inglesa na mistura**
  (até 50% no Cronos, 40% em Zeus/Leandros/Érebos).
- **Pitch/formante**: `asetrate` + `atempo` — muda altura **e formantes juntos**
  ("garganta maior/menor"), de −6 semitons (Cronos) a +2 (Myron), com WSOLA para
  recuperar parte da duração. Velocidade do TTS entre 0,76 (Cronos) e 1,06.
- **Efeitos por personagem** (gerador): `sub` = camada uma oitava abaixo com
  passa-baixas 500 Hz; `sala` = reverb de ruído sintético (IR bandpass 180–3800 Hz,
  cauda de 0,9 s) em **todas** as falas; `rouco` = distorção tanh + AM de 31 Hz;
  `coro` = cópias desafinadas (+3,1/−3,4/+5,2 st); `eco` = repetições a cada 240 ms
  (Cronos); `escuro` = passa-baixas 5,2 kHz; `brilho` = reforço de agudos;
  `sopro` = ruído modulado (Équidna). No fim, **todas** passam por saturação
  `tanh(1,7×)` e normalização de pico, depois `loudnorm I=-15:TP=-1.2` em **passada
  única** e Opus 28k voip.
- **Reprodução** (`som.js`, `falar`): buffer direto, sem variação de pitch entre
  repetições, ganho **1,15×**, lowshelf +0,5 dB, presença +1 dB em 2,8 kHz e **mais
  um envio de eco** (0,1) por cima do reverb já gravado. Trava global: uma voz por
  vez, cooldown de ~2,5 s para falas comuns; especial/entrada/fase têm prioridade.
  Só os 3 deuses alternam duas falas de especial (`esp`/`esp2`); todos os outros
  repetem **o mesmo arquivo, idêntico, para sempre**.
- Cobertura: deuses 5 momentos (esp, esp2, hab, entra, vence); Kallias/Leandros/
  Theron/Phaedra 3 (esp, hab, vence); 15 heróis novos só 2 (esp, hab); 6 chefes
  titãs só 2 (entra, fase).

## Problemas globais (por impacto)

### 1. Só 3 gargantas para 28 personagens — o defeito mais denunciável
`pm_alex` aparece em 11 personagens, `pm_santa` em 10, `pf_dora` em **todas as 8
vozes femininas**. A similaridade de timbre medida (MFCC) confirma: pares como
Encélado×Hades (0,998), Poseidon×Zeus (0,997), Hércules×Poseidon (0,997),
Clóris×Talassa (0,996), Eudora×Phaedra (0,995), Cronos×Hades (0,995) são
praticamente a mesma voz com pitch/reverb diferentes. Em luta com vários heróis,
vai soar como 2–3 dubladores fazendo todo mundo — clássico sinal de TTS. As misturas
com voz inglesa (24/28) ainda arriscam sotaque/fonema estranho em pt-BR, sobretudo
onde o peso inglês é alto (Cronos 50% `am_onyx`; Zeus, Leandros e Érebos 40%).

### 2. Ninguém grita: texto de grito, entrega de leitura
O Kokoro não tem controle de emoção/esforço — só velocidade e pitch pós-processo.
Os especiais são textos exclamativos ("Que o céu desabe!", "Queimem!") lidos em
intensidade de conversa e depois "engrandecidos" com reverb/sub/saturação. Medido:
vários `hab` curtos são **lentos e quietos** em vez de secos e fortes — Eudora
"Queimem!" a 2,2 sílabas/s e −18,9 LUFS (a fala mais quieta do jogo); Clóris
"Floresçam!" a 2,4 sil/s; Hades "Venham, sombras!" a 2,5 sil/s. E como há **uma
única tomada por momento, sem variação de reprodução**, a repetição idêntica a cada
especial denuncia o sample em poucos minutos de luta.

### 3. Titãs processados além do ponto (pitch −5,5/−6 st + sub + rouco + coro + sala)
Cronos, Tifão, Encélado e Hipérion combinam quase tudo ao mesmo tempo. Nos
espectrogramas, as falas deles são uma massa contínua de grave sem pausas limpas
(reverb + eco + sub preenchem tudo), centroide espectral de 300–460 Hz e 20–36%
da energia abaixo de 150 Hz — em alto-falante de celular isso vira **ronco
ininteligível**, não voz de gigante. O rastreador de F0 nem consegue travar numa
altura estável neles (salta de oitava por causa da camada sub), sinal de pitch
ambíguo/embarrado. Durações de 4,3–5,2 s (Tifão entra 5,18 s; Cronos 4,77/5,12 s)
ainda travam a fila de vozes: enquanto o titã fala, nenhuma outra fala prioritária
entra.

### 4. Loudness inconsistente e pico no teto
Apesar do `loudnorm TP=-1.2`, há picos em **0,0 dBFS** (Hades esp2 com 21 amostras
acima de 0,999 — clipping de verdade no arquivo; Poseidon vence e Zeus hab também
clipam) e 14 clipes com pico ≥ −0,2 dB. Na reprodução soma-se ganho 1,15× +
shelves + eco: **vai clipar na saída** nos momentos de pico. Na outra ponta, o
loudness integrado varia de −18,9 a −14,8 LUFS (**4,1 dB de diferença** entre
falas), inclusive dentro do mesmo personagem: Érebos esp −18,1 vs hab −15,1
(3 dB); Phaedra hab −17,1 vs vence −15,0; Eudora hab −18,9 vs esp −15,5.
Causa provável: `loudnorm` em passada única em clipes curtíssimos com cauda de
reverb (o integrado é diluído pela cauda) + teto de pico segurando os gritos
curtos. Resultado prático: alguns especiais somem sob a música/efeitos e outros
estouram.

### 5. Opus 28 kbps "voip" achata justamente o que foi tratado
28k mono em modo voip é bitrate de chamada telefônica: o reverb, o coro e a camada
sub — os efeitos que custaram o tratamento — são os primeiros a virar artefato
(metalizado/borrado), e a sibilância fica áspera. Onde há `brilho`/pitch alto, a
energia acima de 5 kHz chega a 10–15% (Phaedra esp 14,8%, Perseu esp 13,7%,
centroides de 1.359–1.640 Hz, contra mediana de 590 Hz do conjunto): tendência a
chiado artificial, pior em fone. Subir para 40–48 kbps `-application audio`
custaria ~+300 KB num arquivo que já é lazy-loaded.

### 6. Velocidades extremas nos dois sentidos
Corrido demais (atropela fonema, cara de TTS acelerado): Perseu esp 6,3 sil/s,
Kallias vence 5,9, Phaedra esp 5,4, Myron esp 5,0, Talassa 4,9/4,9.
Arrastado demais (sonolento, não ameaçador): Cronos 2,1–2,2, Tifão entra 2,6,
Hipérion fase 2,7. A mediana saudável do conjunto é ~3,5 sil/s.

### 7. Quem não tem voz (ou tem pela metade)
- **Sem fala pt nenhuma**: Odin, Thor, Freyja, Rá, Anúbis e Ísis (panteões nórdico
  e egípcio, presentes no `PERFIL_HEROI` de `som.js`) e o **Kraken** (7º domínio;
  os outros 6 titãs têm entra/fase, ele não). Em pt, Odin & cia. caem para a voz
  antiga (`VOZES`, só especial) se ela existir para eles — e na primeira tentativa
  `falar` retorna falso enquanto carrega; `hab`/`entra`/`vence` deles retornam
  falso sempre. Vale confirmar se `VOZES` cobre os seis; se não cobre, estão mudos.
- **15 heróis novos** (Aurélios, Damon, Érebos, Hélion, Hércules, Lykos, Myron,
  Nikias, Perseu, Clóris, Eudora, Ianthe, Nyxara, Panaceia, Talassa): só esp/hab —
  sem `entra` nem `vence`, ao contrário dos deuses e do quarteto Kallias etc.
  Momento sem arquivo = silêncio (sem fallback).
- **Chefes titãs**: só entra/fase (provavelmente intencional).
- Monstros comuns: sem fala, só grito sintetizado (ok como desenho).

## Personagem por personagem

Legenda: 🔴 tende a soar bem artificial · 🟠 artificial perceptível · 🟢 menos
denunciável do conjunto (ainda é TTS; nenhum soa como dublador humano gritando).
F0 = mediano medido; centroide alto = mais chiado/brilhante, baixo = abafado.

### 🔴 Piores casos

| Personagem | Por quê (evidência) |
|---|---|
| **Cronos** | O mais processado: −6 st, velocidade 0,76, 50% voz inglesa, `sala 0,9` (maior reverb) + eco de 240 ms ×3 + sub. 4,77/5,12 s a 2,1–2,2 sil/s, centroide 316–401 Hz. Tendência: arrastado, abafado, eco de caverna de desenho animado; em celular, ronco. |
| **Tifão** | −5,5 st, rouco 0,3 (distorção + AM 31 Hz), coro, sub 0,45 (máximo), sala 0,5. Entra de 5,18 s — a fala mais longa do jogo, travando a fila de vozes. |
| **Encélado** | −5,5 st, rouco 0,3, sub 0,45; 26–36% da energia abaixo de 150 Hz; timbre 0,998 igual ao Hades. Grave de efeito sonoro, não de voz. |
| **Hipérion** | −5,5 st + rouco + sub **e** `brilho` ao mesmo tempo (grave distorcido com agudo reforçado = fizz artificial); F0 instável no rastreador (153/169 Hz com saltos), 2,7–2,9 sil/s. |
| **Équidna** | `pf_dora` rebaixada −3,5 st (formante feminino esticado = "mulher gigante" de pitch-shift, o artefato mais reconhecível), coro, `sopro` (ruído somado), sala 0,7. Mesma mistura exata da Nyxara. |
| **Hecatonquiro** | Coro de 3 cópias a +3,1/−3,4/+5,2 st + sub + sala 0,55: soa como acorde de vozes desafinadas, não "cem mãos"; pitch ambíguo. |
| **Hades** | −3,8 st + sub + `escuro` (corta acima de 5,2 kHz): centroide 281 Hz no esp2/vence (o mais abafado), esp2 clipando (pico 0,0 dB, 21 amostras >0,999) e cauda de reverb alta (últimos 300 ms só −31 dB abaixo do pico). Abafado e estourado ao mesmo tempo. |
| **Érebos** | −3,6 st + sub + escuro: centroide ~340 Hz, energia >5 kHz de 0,1% (sem presença nenhuma) e esp 3 dB mais quieto que o hab (−18,1 vs −15,1 LUFS) — o especial some. |
| **Hércules** | −3,6 st + sub, centroide ~395 Hz, base `pm_santa` igual a Poseidon/Nikias (MFCC 0,995–0,997): voz de deus reciclada num herói, abafada. |
| **Perseu** | +1,4 st e o mais rápido do jogo: esp a 6,3 sil/s, centroide 1.359–1.502 Hz, 10–14% da energia >5 kHz. Acelerado e sibilante — cara de TTS em 1,25×. |
| **Phaedra** | `pf_dora` pura (a voz de todas as mulheres), esp a 5,4 sil/s com centroide 1.640 Hz (o mais chiado) e hab "Tarde demais." a −17,1 LUFS, 2,1 dB abaixo do próprio vence. |
| **Eudora** | Hab "Queimem!" é o anti-grito: 2,2 sil/s, −18,9 LUFS (mais quieto do jogo, 3,4 dB abaixo do próprio esp). |
| **Myron** | Maior subida masculina (+2 st, formante afinado) + esp a 5,0 sil/s: tendência a voz juvenil/caricata. |
| **Talassa** | +1,6 st, velocidade 1,06, 4,9 sil/s nos dois momentos, F0 188–206 Hz: `pf_dora` aguda e corrida; timbre 0,996 igual à Clóris. |
| **Clóris** | +1,2 st, F0 188–198 Hz, sala 0,4; hab "Floresçam!" arrastado (2,4 sil/s). Mesma garganta da Talassa/Eudora/Phaedra. |

### 🟠 Artificiais perceptíveis

| Personagem | Por quê |
|---|---|
| **Zeus** | 40% `am_fenrir` (inglês), −2,5 st, sala 0,55 + sub + brilho; hab clipando (pico 0,0 dB); timbre 0,997 igual ao Poseidon — os dois deuses soam como o mesmo dublador. |
| **Poseidon** | −3 st + sub; vence clipando (7 amostras >0,999, pico 0,0 dB) e é o mais alto do jogo (−14,8 LUFS). |
| **Leandros** | 40% `am_michael`, −2,2 st; hab com 100 ms de silêncio de cabeça (atraso perceptível ao disparar). |
| **Damon** | −2,8 st é muito para um herói "humano"; centroide 510 Hz no esp (abafado). |
| **Nikias** | −2,6 st; inconsistência interna: centroide 396 Hz (esp) vs 757 Hz (hab) — parece duas vozes. |
| **Nyxara** | Mesma mistura da Équidna (`pf_dora` 0,8 + `bf_emma` 0,2), −2,2 st, sala 0,5: mulher grave com reverb = prima da Équidna. |
| **Ianthe** | 30% `af_nicole`, sala 0,42; hab abafado (centroide 433 Hz) vs esp 671 Hz. |
| **Panaceia** | F0 210 Hz no esp (agudo para a base), loudness −16,4/−15,1 LUFS entre momentos. |
| **Aurélios** | 30% `am_michael`, −1,2 st + brilho; crest baixo no hab (12,8 dB, esmagado pela saturação). |
| **Hélion** | Brilho + centroide que cai de 1.004 (esp) para 508 Hz (hab); hab −16,6 LUFS. Dois timbres. |
| **Lykos** | Velocidade 1,06, centroide 822–996 Hz (brilhante demais), esp com pico só −2,8 dB. |

### 🟢 Menos denunciáveis (relativo)

| Personagem | Por quê |
|---|---|
| **Kallias** | `pm_alex` puro, +0,5 st, sala baixa (0,2): a voz mais "limpa" — mas é justamente a garganta que reaparece em 10 outros, e o vence corre a 5,9 sil/s. |
| **Theron** | `pm_santa` puro, +1 st; brilho deixa centroide ~850–930 Hz (claro demais para o tema gelo, mas inteligível e sem artefato grave). |
| **Leandros / Aurélios / Damon** (esp) | Pitch moderado e sala baixa; o problema deles é identidade compartilhada, não processamento. |

## Correções baratas sugeridas (sem custo, mesmo pipeline)

1. **Titãs**: teto de −3,5 st, velocidade ≥0,88, cortar `sub` pela metade, `rouco`
   ≤0,15, `sala` ≤0,45; Cronos sem eco (ou eco 0,12) e falas ≤3,5 s. Inteligibilidade
   em celular > tamanho percebido.
2. **Loudness**: `loudnorm` em duas passadas (measured) com TP=−2, e ganho de
   reprodução 1,0 em vez de 1,15. Regerar primeiro Eudora hab, Érebos esp,
   Phaedra hab (quietos) e Hades esp2, Poseidon vence, Zeus hab (clipando).
3. **Codec**: Opus 40–48 kbps `-application audio` (o arquivo é lazy; +~300 KB).
4. **Repetição**: segunda tomada de `esp` para todos (como os deuses já têm) ou
   variação aleatória de ±2% no `playbackRate` — o código de efeitos gravados já
   faz isso (`gravado()`), a voz não.
5. **Identidade**: diferenciar as 8 mulheres e os 11 `pm_alex` com pitch-shift
   que **preserve formante** (ex.: rubberband) em vez de `asetrate`, espalhando
   mais o F0 sem virar caricatura; reduzir peso de voz inglesa para ≤0,2.
6. **Grito**: nos `esp`, velocidade +0,04, menos sala, mais brilho — esforço
   percebido vem de ataque e presença, não de reverb. Desacelerar Perseu esp e
   Kallias vence; acelerar os `hab` de uma palavra (Eudora, Clóris, Hades).
7. **Cobertura**: gerar Kraken (entra/fase) e os 6 dos panteões nórdico/egípcio;
   `entra`/`vence` para os 15 heróis novos, nem que seja reusando texto curto.

## Lista de escuta humana para validar (10 clipes, ~30 s)

Nesta ordem — se estes soarem bem no celular, o relatório exagerou; se soarem como
descrito, as correções acima são o caminho:

1. `cronos-fase` (arrastado/abafado?) · 2. `tifao-entra` (5,2 s de ronco?)
3. `equidna-entra` (pitch-shift feminino?) · 4. `hecatonquiro-entra` (acorde?)
5. `hades-esp2` (abafado + estourado?) · 6. `eudora-hab` "Queimem!" (quieto/lento?)
7. `erebos-esp` vs `erebos-hab` (3 dB de diferença?) · 8. `perseu-esp` (corrido/chiado?)
9. `phaedra-esp` (sibilância?) · 10. `zeus-esp` e `poseidon-esp` em sequência
(mesmo dublador?) — e, de quebra, `kallias-esp` como referência da voz limpa.

## Números do conjunto (69 clipes)

Duração 1,1–5,18 s (mediana 2,0) · loudness −18,9 a −14,8 LUFS (mediana −15,5) ·
pico −3,3 a 0,0 dBFS (mediana −1,0) · crest 12,8–19,1 dB · centroide 281–1.640 Hz
(mediana 590) · velocidade 2,1–6,3 sil/s (mediana 3,5) · clipping: 34 amostras
>0,999 em 3 clipes · silêncio de cabeça quase sempre <60 ms (exceção: Leandros
hab, 100 ms) · caudas de reverb de 40–390 ms após a fala.


## Roteiro para medir no celular real (o que falta)

1. Abrir a branch no iPhone (Safari), Configurações → medidor de FPS ligado.
2. Templos 1, 12, 24 e 37, AUTO, anotar FPS médio e pior queda em: travessia,
   arena com elite e chefe (treino só-chefe serve).
3. Cronometrar da tela de preparo até o primeiro golpe, cache frio e quente.
4. Jogar 10 min seguidos e anotar aquecimento (morno/quente) e se o FPS cai
   depois do aquecimento (throttling).
5. Ouvir os 10 clipes da lista de escuta da seção de vozes, no alto-falante.

— C3PO, crítico e piloto de testes. Sem mexer em código nem na `main`.
