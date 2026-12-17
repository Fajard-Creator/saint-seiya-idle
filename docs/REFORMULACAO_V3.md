# KLEOS — Reformulação V3 (acompanhamento do Documento Mestre V3, 15/12/2026)

Registro obrigatório do requisito 18. **Leia este arquivo no início de cada sessão e continue pela "próxima ação" do primeiro item aberto.**

Status possíveis:
- **não iniciado**: nada foi feito ainda;
- **em execução**: há trabalho começado, sem o aceite completo;
- **integrado**: o código está no jogo, mas falta parte dos testes ou das capturas exigidos;
- **testado**: tem teste automático e capturas reais, e aguarda a aprovação do proprietário;
- **aprovado**: só o proprietário marca;
- **bloqueado**: depende de algo externo ou pago, com o motivo registrado.

Regras que valem para todas as linhas:
- O custo adicional é R$ 0,00 em todas.
- Os valores de balanceamento e as metas de tempo continuam **provisórios**.
- Nada foi copiado de outros jogos.

Base V3: `e40897b` (v0.42), 208/208 testes. Branch de trabalho: `claude/kleos-continuacao`.

## Marcos (requisito 18)

| Marco | Escopo | Status | Próxima ação |
|---|---|---|---|
| A | Sincronizar a base e capturar a linha de base | testado | — |
| B | Corrigir o terreno e reduzir o percurso da primeira fase | testado | Aguarda aprovação do proprietário. Capturas de entrada e chefe no T01 pelo jogador real. |
| C | Herói de referência, os seis integrantes e 3 espécies de mob com moveset próprio | em execução | Mobs com esqueleto e moveset próprios: Lobo (v0.46), Autômato (v0.47) e Harpia (v0.48), além de Minotauro e Quimera. Falta o herói de referência e os seis integrantes. |
| D | Hipérion (malha, materiais, animação), arena, demais guardiões, VFX | em execução | Reações e queda já entregues (v0.42). Falta a malha e os materiais. |
| E | Paridade PC/celular e desempenho | em execução | Presets medidos (v0.42). HUD do PC integrado (v0.44). Carregamento medido e reduzido (v0.81). Falta o PC de verdade (notebook). |
| F | Os doze templos, as demais regiões e os heróis | em execução | O encurtamento já vale nos 12 (gerador comum). Capturas por templo feitas em 17/12 (v0.92): T01–T12 terminam no automático com vitória e sem erros (T01 97 s → T12 288 s de jogo, com o Hipérion). Falta repetir no celular de verdade. |
| G | HUD, menus, abertura, Noite do Oráculo e áudio | em execução | Abertura viva e Noite viva já entregues (v0.42). Trilha por domínio (v0.84). |
| H | QA final e documentação | não iniciado | — |


## KLEOS_Work_Final (106 páginas, 15/12/2026) — matriz das páginas 1–9

As páginas 1–9 prevalecem sobre os anexos. "Work" = rodada do ChatGPT Work (v0.61, `7db31ef`, ver `ALVORADA.md`); "Claude" = este registro. Custo externo nesta matriz: R$ 0,00 (nenhuma operação paga foi feita ou pedida).

| ID | Página | Requisito | Status | Quem/commit | Evidência / teste | Próxima ação |
|---|---|---|---|---|---|---|
| W01 | 1 | Orçamento; toda operação paga só com aprovação expressa | em execução | todos | nenhum gasto; ferramentas locais (ComfyUI, Blender) | Manter. Silêncio não autoriza. |
| W02 | 3 | Auditoria: matriz requisito × status | integrado | Claude (esta tabela) | — | Atualizar a cada envio. |
| W03 | 7 | Combate: recuo reduzido, IA com estados, sem trava em atordoamento, risco real | em execução | Claude v0.60 (recuo); Work `b9df37c` (separação e revide) | testes "Alvorada · patrulha…", "v0.82 · Telemetria de derrota…" | Telemetria local por templo e bloco feita (v0.82); falta juntar dados de jogadores reais para calibrar. |
| W04 | 7 | Hipérion mais monstruoso na mesma escala | em execução | Work v0.61 (`hiperion.js`) | — | Revisão visual do titã. |
| W05 | 7–8 | Titãs finais: Cronos, Tifão, Kraken, Encéfalo (inseto), Équidna, Hecatonquiro | integrado (protótipos) | Work `7db31ef` | teste "Domínios · seis finais…" | Revisão artística e balanceamento por fase. |
| W06 | 8 | Ascensão 7 arcos × 12 = 84 fases | integrado | Work v0.61 (`dominios.js`) | teste dos 84 percursos | Guardiões posteriores no sistema novo. |
| W07 | 4 | Hierarquia divina: semideuses Lendários, migração versionada | testado | Work v0.61 (SAVE_VERSION 6) | testes de migração v6 | Aprovação do proprietário. |
| W08 | 4 | Banner permanente de Hades | testado | Work v0.61 | testes do Oráculo | — |
| W09 | 4 | Revisão dos banners de deuses (arte, identidade, taxas, garantia) | em execução | Work v0.61; Claude v0.63 (banners novos); Claude v0.85 (revisão por banner, selo e celular) | capturas `oraculo-celular-v085.png`; tabela em DESENVOLVIMENTO v0.85 | Chama Eterna "em breve" até existir Épico de fogo (decisão de 17/12). Falta o Épico de fogo. |
| W10 | 4 | Deuses e semideuses de outras mitologias, com arte, ficha, habilidades e banner | feito (1º lote) | Claude v0.63: Odin, Thor, Freyja, Rá, Anúbis, Ísis + 2 banners com cenário | teste v0.63 + capturas | Outras mitologias depois da aprovação destas. |
| W11 | 4 | Loja de pontos: Mítico à escolha | testado | Work v0.61 (1200 pontos, provisório) | testes da loja | Conferir economia no longo prazo. |
| W12 | 5 | Revisão de interface ponta a ponta (ícones, moedas, inventário, configurações) | em execução | Claude v0.63: Configurações (2 colunas, deslizantes dourados), baú das missões, coruja do Mercado | capturas PC e celular; v0.86: 12 telas no celular (tabela em DESENVOLVIMENTO) | Celular (v0.86) e PC (v0.87) revisados. |
| W13 | 6 | Escala da Phaedra | testado | Claude v0.62 | altura 1,40 × 1,78–1,98; teste v0.62 | Aprovação. |
| W14 | 6 | Armas empunhadas e animações coerentes | testado | Claude v0.66: auditoria dos heróis 3D; golpes próprios de montante, espelho, glaive, orbe, lança e maça com escudo | `docs/imagens/auditoria-armas-v066.jpg`; testes v0.65/v0.66 | Repetir a cada herói 3D novo. |
| W15 | 6 | Protagonista: editor bom, prévia, aparência coerente com o elenco | integrado | Claude v0.62 (arte pintada) | teste v0.62; capturas | Poses de ataque pintadas quando a cota do Astra voltar (20/12). |
| W16 | Anexo III | Forja de Hefesto | integrado | Work v0.61 (`hefesto.js`); tela na Ágora v0.71 (`forja-hefesto.js`) | 15 testes + simulação de 60 mil contas + teste v0.71 | Atividades de Hefesto feitas na v0.79 (aba Desafios: diário, chefe e semanal); falta calibrar a meta de 30 dias. |
| W17 | 9 | Validação: FPS em PC e celular reais, log de evidências e custos | em execução | Work (SwiftShader), Claude (Iris Xe) | — | Medir em aparelho físico. |
## Requisitos 01–19

| ID | Requisito | Prioridade | Status | Arquivo/commit | Evidência | Teste | Custo | Bloqueio | Próxima ação |
|---|---|---|---|---|---|---|---|---|---|
| 01 | Missão, autoridade e regras | P0 | em execução | este arquivo | — | — | R$ 0 | — | Seguir as regras a cada sessão. |
| 02 | Sincronização e auditoria técnica | P0 | testado | `e40897b` | main = branch = e40897b no início | 208/208 | R$ 0 | — | — |
| 03 | Referências e direção artística | P1 | integrado | quadro abaixo | Cada linha aponta o arquivo e o teste que já mostram a decisão no jogo | — | R$ 0 | Referências citadas como direção; nada copiado | Capturas comparáveis por linha quando a reformulação de malha avançar. |
| 04 | Protocolo de programas e plugins | P1 | em execução | `CLAUDE.md` | Plugins avaliados no registro de memória | — | R$ 0 | Tripo sem gratuidade comprovada | Usar só ferramentas locais e gratuitas. |
| 05 | Tripo 3D e Blender | P1 | bloqueado (Tripo) / não iniciado (Blender) | — | — | — | R$ 0 | Custo do Tripo não comprovado como zero | Pipeline Blender local para a malha de Hipérion. |
| 06 | Figma, fal, Runway e ferramentas locais | P2 | em execução | `tools/*` | Wan 2.2 local nos vídeos (abertura, Oráculo) | testes v0.42 | R$ 0 | Figma: plano Starter, assento View | Ferramentas locais primeiro. |
| 07 | Mapas e ritmo da Ascensão | P0 | testado (T01) | `js/ascensao/jornada.js` (v0.43); talude em `modo3d.js` (v0.45) | Tabelas abaixo; `rota-antes/depois.txt`; capturas | "Ascensão v0.43 (PDF V3)…" + "Jornada · variedade…" | R$ 0 | — | Aprovação do proprietário. Capturas por templo, T02 a T12. |
| 08 | Doze templos e domínios | P0 | em execução | fichas abaixo | — | teste v0.43 cobre os 12 | R$ 0 | — | Capturas por templo, T02 a T12. |
| 09 | Heróis, armaduras e fidelidade | P1 | em execução | ficha abaixo (gerada dos dados do jogo) | 17 de 34 heróis com modelo 3D (v0.65: Aurélios, 1º feito só com ferramentas locais: giro Wan I2V → Hunyuan3D → rig; v0.66: Nyxara e Hélion; v0.67: Érebo e Theron; v0.68: Chloris e Leandros; v0.69: Kallias e Nikias); 17 só em pintura 2D | testes v0.65 e v0.66 | R$ 0 | — | Repetir o caminho local herói a herói (DESENVOLVIMENTO §96). |
| 10 | Movimentação e formação | P1 | em execução | `grupo3d.js` (formação de seis, separação .85 m, desencalhe); passada presa ao deslocamento (`modo3d.js`) | Auditoria de seis heróis no AUTO em T01, T06 e T12 (abaixo) | — | R$ 0 | — | Troca de líder no meio da luta; escadas estreitas. |
| 11 | Inimigos, IA e movesets | P1 | em execução | `lobo3d.js` (v0.46), `automato3d.js` (v0.47) + `js/data/rig-*.js` | Lobo (20 ossos) e autômato (19 ossos) com moveset próprio; capturas `lobo-folha.png`, `auto-folha.png` | "Ascensão v0.46… o Lobo…", "Ascensão v0.47… o Autômato…" | R$ 0 | — | Harpia com esqueleto; matriz completa. |
| 12 | Hipérion: reformulação artística | P0 | em execução | `js/ascensao/hiperion.js` (v0.42) | Reações e queda em três tempos; busto gerado no Tripo (créditos grátis) | "Ascensão v0.42: Hipérion…" | R$ 0 | Escala aprovada: não mexer. O plano grátis do Tripo gera o modelo, mas não permite baixá-lo (`feature_not_entitled`). | Baixar o modelo pelo site do Tripo (o proprietário) ou esculpir no Blender local. |
| 13 | Combate, câmera, luz e efeitos | P1 | em execução | v0.42 (aviso circular com borda, câmera); v0.83 (sincronia do golpe, `a3dTiroAcerto`) | Tabela de tempos em DESENVOLVIMENTO v0.83 | testes v0.42, v0.83 | R$ 0 | — | — |
| 14 | PC, notebook e celular | P0 | testado (HUD do PC) / em execução (resto) | v0.42 (vistas de celular nos 12 templos); `modo3d.js` `a3dEntradaPC` + `99r-olimpo.css` (v0.44) | Capturas 1280×720 (PC) e 852×393 (toque) | "Ascensão v0.44 (PDF V3): HUD do PC…" | R$ 0 | — | Teste num notebook real com touchpad. HUD do PC na Escadaria 2D feito na v0.80. |
| 15 | Abertura, Noite do Oráculo e interfaces | P1 | integrado | `js/ui/abertura.js`, `js/ui/gacha.js` (v0.42) | Vídeos `assets/abertura/*.webm`, `noite-vivo.webm` | "Abertura v0.42…" | R$ 0 | — | HUD e menus (marco G). |
| 16 | Trilha sonora e efeitos sonoros | P2 | testado | `js/core/som.js` (v0.64: `camadaPasso`, chefe com faixa própria) | Conferência no jogo: arena fechada → camada ativa na grade da marcha (0,51 s) | "v0.64 · Ascensão com dois estados musicais…" | R$ 0 | — | Ouvir no aparelho do proprietário. |
| 17 | Desempenho, carregamento e qualidade | P1 | testado | `js/ascensao/ritmo.js` (v0.42) | Iris Xe, celular emulado: 60/60/84–104/62–81 FPS | "gráficos Baixa/Média/Alta/Ultra" | R$ 0 | — | Carregamento medido (v0.81): PC 14,5 s na 1ª entrada e 4,3 s com cache; celular ×4 25,4 s. Falta reduzir os 4,8 s de shaders da 1ª vez. |
| 18 | Validação, etapas e entrega | P0 | em execução | este arquivo | — | — | R$ 0 | — | Atualizar a cada envio. |
| 19 | Checklist de aceite | P0 | em execução | seção abaixo | — | — | R$ 0 | — | — |

## Requisito 07 — percurso antes e depois (marco B)

**Método.**
- A distância vem de `a3Jornada(n)`: a corrida real ao longo das curvas e dos aclives, a mesma que o HUD mostra.
- O tempo de corrida é a distância dividida por 5,2 m/s, a velocidade base do herói. A velocidade **não mudou**.
- A subida real roda o AUTO com seis heróis, só a lógica, em passos de 1/30 s, com o Chrome sem janela.
- "Antes" é o clone em `e40897b`; "depois" é a v0.43.

**O que mudou.**
- As sete vias de travessia de cada templo ficaram 40% mais curtas.
- A curva de cada via encolheu na mesma proporção, então a inclinação das curvas é a mesma de antes (o teste confere).
- Não mudaram de tamanho: arenas, escadarias, o pátio de entrada, a esplanada final e a arena do chefe.
- Cada via mantém o número de emboscadas do comprimento antigo, um posto a cada 34 m antigos.

| Templo | Rota (m) | Vias repetitivas (m) | Corrida sem combate | Encontros | Subida AUTO, 6 heróis (combate real) | AUTO com combate instantâneo |
|---|---|---|---|---|---|---|
| T01 antes | 907 | 630 | 174 s | 30 | 207 s, venceu, 6 vivos | 186 s |
| T01 depois | 654 | 377 | 126 s | 32 | 161 s, venceu, 6 vivos | 137 s |
| Média dos 12, antes | 926 | 648 | 178 s | 31–32 | — | — |
| Média dos 12, depois | 667 | 388 | 128 s | 31–32 | — | — |

Resumo:
- As vias repetitivas ficaram **40%** mais curtas e a rota inteira, **28%**.
- A corrida sem combate caiu 50 s.
- A subida real do T01 caiu de 207 s para 161 s (−22%).

**Meta de tempo (3ª estrela).**
- Passou de 540 s para **480 s**, um valor provisório.
- O AUTO com seis heróis leva 161 s; a meta continua folgada para grupos menores e para o modo manual.
- Os saves não quebram: os recordes (`tempos`) e as estrelas já ganhas continuam guardados, e um recorde antigo, feito numa rota mais longa, só fica mais fácil de bater.

**Capturas** (no rascunho da sessão; ainda não estão no repositório):
- `reg/via-comparacao.png`: celular em pé, os mesmos pontos (45% da primeira via curva e da primeira ponte bifurcada), antes e depois;
- `reg/via-pc.png`: PC, 1280×720;
- `terreno/folha-v3-t1.png`: auditoria de terreno do T01 encurtado, com vistas aéreas, rasantes e de longe.

**Partida manual com seis heróis no T01 (v0.44).**
- Com o AUTO desligado, um "jogador" simples conduz o líder pelo analógico, no eixo da tela, como um dedo faria.
- Ele ataca, usa habilidade e especial e esquiva dos golpes preparados.
- Script: `rota-manual.ps1` no rascunho. Só lógica, 1/30 s por passo.

| T01 manual | Tempo | Resultado | Heróis vivos | Abates |
|---|---|---|---|---|
| antes (v0.42) | 210 s | venceu | 6/6 | 103 |
| depois (v0.44) | 162 s | venceu | 6/6 | 105 |

Queda de 23%. Nos dois casos o jogador passou pela entrada, pelas arenas, pelo subchefe (Portão do Guardião) e pelo guardião, até a finalização, sem ficar preso.

**Fundações (v0.45).**
- De longe, a base sob arenas e escadas era uma caixa reta de 30 m que escurecia no pé: parecia um bloco solto.
- Agora só os 8% de cima ficam como cantaria lisa, rente ao piso. Abaixo disso a base se alarga até 2,7× no pé, e as faces ganham até 2,6 m de irregularidade, fixa para cada templo: vira um esporão de rocha que nasce da encosta.
- A borda do piso, as colisões e a vista normal de jogo não mudaram.
- Capturas: `terreno/talude-zoom2.png` (antes/depois, de longe, rasante e aérea) e `reg/via-talude-comp.png` (vista de jogo igual).

## Requisito 08 — fichas T01–T12

Guardiões, regiões e nomes vêm do código (`a3Guardiao`, `A3_AURORA`), sem nada inventado. As distâncias seguem o mesmo método da seção anterior.

| Templo | Região | Guardião (lugar) | Rota antes → depois (m) | Encontros | Status | Próxima ação |
|---|---|---|---|---|---|---|
| T01 | Vale da Alvorada | Quimera do Templo (Santuário da Quimera) | 907 → 654 | 30 → 32 | testado (AUTO) | Partida manual com seis heróis |
| T02 | Passo das Harpias | Ciclope das Ruínas (Pedreira dos Gigantes) | 933 → 670 | 32 → 32 | testado (AUTO) | Partida manual |
| T03 | Terraços de Âmbar | Medusa (Jardim de Pedra) | 949 → 688 | 32 → 32 | testado (AUTO) | Partida manual |
| T04 | Penhascos de Cobre | Hidra de Lerna (Abismo das Sete Bocas) | 945 → 678 | 31 → 32 | testado (AUTO) | Partida manual |
| T05 | Forjas do Oriente | Talos, o Gigante de Bronze — Colossal (Bastião de Creta) | 933 → 676 | 32 → 32 | testado (AUTO) | Partida manual (chefe colossal) |
| T06 | Jardim dos Reflexos | Hidra de Lerna (Abismo das Sete Bocas) | 911 → 654 | 31 → 31 | testado (AUTO) | Partida manual |
| T07 | Aquedutos de Ouro | Talos, o Gigante de Bronze (Bastião de Creta) | 936 → 682 | 32 → 32 | testado (AUTO) | Partida manual |
| T08 | Muralhas de Bronze | Quimera do Templo (Santuário da Quimera) | 928 → 661 | 32 → 32 | testado (AUTO) | Partida manual |
| T09 | Altares da Luz | Medusa (Jardim de Pedra) | 911 → 660 | 32 → 32 | testado (AUTO) | Partida manual |
| T10 | Passagem do Eclipse | Ciclope das Ruínas — Colossal (Pedreira dos Gigantes) | 921 → 661 | 32 → 32 | testado (AUTO) | Partida manual (chefe colossal) |
| T11 | Cidadela Incandescente | Hidra de Lerna (Abismo das Sete Bocas) | 909 → 652 | 32 → 32 | testado (AUTO) | Partida manual |
| T12 | Estrada do Sol (domínio solar) | Hipérion (Coroa do Sol) | 931 → 669 | 31 → 31 | testado (AUTO) | Partida manual; escala do titã intocada |

**Por que o encurtamento já vale nos 12.**
- As rotas saem de um gerador comum (`a3Jornada`). Encurtar só o T01 criaria templos com ritmos diferentes sem motivo.
- O teste automático confere os 12: corte entre 30% e 50%, arenas, esplanada e chefe iguais, encontros iguais ou maiores e curvas que não ficam mais fechadas.
- Só o T01 tem a subida AUTO medida e capturas antes/depois, por isso os outros estão como **integrado**, não como testado.
- Os templos depois do 12 usam o mesmo gerador. Nenhuma amostra deles foi executada ainda.

## Requisito 11 — espécies de mob (ponto de partida da matriz)

Cada espécie já tem uma IA própria em `A3D.mobs`:
- esqueleto: corte;
- hoplita: lança com escudo;
- lobo: bote;
- sátiro: pulo;
- autômato: pisão, pesado;
- harpia: mergulho;
- górgona: olhar, à distância;
- sacerdote: orbe, à distância;
- ciclope: pedra, pesado.

Status: **em execução**. Matriz por espécie, começando pelas que já têm esqueleto:

| Criatura | Locomoção | Alcance | Preparo | Golpe | Recuperação | Reação e derrota | Status |
|---|---|---|---|---|---|---|---|
| Lobo (v0.46) | trote em pares diagonais | 4 m, bote em linha | peito baixo, patas de trás em mola, mandíbula aberta, tremor | patas da frente esticadas, boca fecha no contato | recua 0,55 s de cabeça baixa | encolhe e vira a cabeça; atordoado de cabeça pendente; tomba de lado | integrado e testado |
| Minotauro (v0.41) | passo alternado | machado em círculo; investida | machado acima da cabeça | machado desce com o tronco; chifres baixos | — | cai de joelhos | integrado e testado |
| Quimera (v0.26) | passo de quadrúpede | chuva de brasas | — | — | — | — | integrado |
| Autômato (v0.47) | marcha de joelho firme, pé plano, tranco a cada pisada | 2,7 m em volta (pisão) | joelho direito e machado acima da cabeça, trava e treme | pé e machado batem juntos, quadril afunda | volta devagar, como peso morto | tranco seco; falha de servo; desliga de joelhos | integrado e testado |
| Harpia (v0.48) | voo parado: asas batendo com a ponta atrasada, corpo sobe na batida, pernas pendem | garras em cone (perto) ou mergulho em linha | asas no alto, garras recolhidas, cabeça mirando, tremor | corpo deitado, asas varridas para trás, garras esticadas que fecham no contato | volta a bater as asas | encolhe as asas; atordoada com batida torta; asas murcham e tomba | integrado e testado |


## Adendo V3.1 — Sistema do Protagonista (PDF de 15/12/2026)

O adendo complementa o Documento Mestre V3; nenhuma tarefa da V3 foi congelada. Narrativa (origem, linhagem, destino, nome canônico, falas finais) **não** foi inventada: só infraestrutura, e os textos provisórios aparecem marcados. Números de balanceamento ficam em `PROT_CFG` (`js/data/protagonista.js`), todos provisórios.

| ID | Tarefa (ordem do adendo) | Status | Arquivo / commit | Evidência | Teste | Próximo passo |
|---|---|---|---|---|---|---|
| P-A | Auditoria: V3, branch, saves, heróis e assets | testado | `estado.js`, `catalogo.js`, `logica.js`, `util.js`, `historia.js`, `equipe.js` | O jogo já tem as 6 classes e os 8 elementos; `C(id)` lia só o ROSTER; a luta da História começa em `startStoryBattle`; o gacha sorteia só do ROSTER (`poolPermanente`) | — | — |
| P-B1 | Dados versionados do protagonista no save | testado | `js/data/protagonista.js`; save v4 → v5 (`MIGRATIONS[4]`) | `S.protagonista` (v1: identidade, classe, elemento, aparência, 6+8 maestrias, habilidades, armadura) + `S.owned.protagonista` (nível, equipamento) | "Protagonista · save v4 → v5…" (idempotente, completa dados parciais, remove registro órfão) | — |
| P-B2 | ID permanente, fora do gacha, não é 7º membro | testado | `C()` em `util.js`; `PROT_ID = 'protagonista'` | Fora do ROSTER, do pool de invocação e da loja | "Protagonista · não é herói do gacha e a criação é atômica" | — |
| P-B3 | Criação no 1º acesso (antes de tudo) e oferta aos saves antigos antes da próxima luta da História | testado | `js/ui/protagonista.js`, `main.js` (`depoisDaAbertura`) | Tela com nome, classe e elemento; validação de nome; "Agora não" segue o jogo | idem + capturas 390×844 e 844×390 | Etapa C troca a prévia 2D pelo modelo 3D |
| P-B4 | Obrigatório só na História: bloqueia, explica e oferece a correção | testado | `startStoryBattle` (`historia.js`) | Sem protagonista: "Criar protagonista"; fora da equipe: "Colocar e lutar" (entra na linha da classe; sai o aliado mais fraco dessa linha). Desafios e outros modos seguem livres | "Protagonista · obrigatório SÓ na História…" | — |
| P-B5 | Opcional nos demais modos, ocupando 1 das 6 vagas | testado | Equipe comum (`S.team`) | Aparece no banco da Equipe como qualquer herói possuído | "…as 48 combinações…" (linha correta em toda classe) | — |
| P-C | Editor de aparência com modelo 3D real (girar, zoom, restaurar, confirmar, cancelar), editável na Ágora sem custo | testado | `tools/protagonista-blender.py` → `js/data/protagonista3d.js`; `js/personagens/protagonista3d.js`; `js/ui/protagonista.js`; botão "Seu protagonista" na Ágora | Corpo humano real (MakeHuman CC0) com os ossos do Hades: 2 tipos de corpo, altura e porte contínuos, 10 rostos, 8 tons de pele, 6 cores de olho, 7 penteados + raspado, 8 cores de cabelo, 5 barbas, 5 marcas místicas (brilham na cor do elemento); arrastar gira, pinça/roda aproxima, toque duplo volta; Restaurar / Confirmar / Cancelar. Roupa-base provisória até a armadura (P-E) | "Protagonista · aparência…" + capturas 390×844 e 844×390 | Ligar a mesma malha às lutas 3D (P-E3) |
| P-D1 | Troca de classe/elemento grátis, fora de combate, atômica, sem perder progresso | testado | `trocarProtagonista`; tela do protagonista (Identidade / Aparência / Progresso) pelo botão "Seu protagonista" na Ágora | Edição tudo ou nada (nome, classe, elemento, aparência), bloqueada em luta; maestrias ficam guardadas por classe e elemento | "Protagonista · troca grátis fora de combate…" | — |
| P-D2 | Nível permanente + 6 maestrias de classe + 8 de elemento | testado | `ganharMaestria`, `protagonistaPosLuta` (`finish` em `logica.js`), `bonusProtagonista` (`heroStats`) | Cada luta com o protagonista em campo dá XP à classe e ao elemento atuais (vitória 20, derrota 6; curva 100 × nível; até 20); cada nível dá bônus pequeno. Tudo em `PROT_MAESTRIA` / `PROT_CFG.maestria`, provisório. Simulações não contam | "Protagonista · maestrias…" | Curva definitiva com o balanceamento |
| P-D3 | Árvore de habilidades com pré-requisitos | testado | `PROT_ARVORE`, `abrirNoProtagonista`, `redistribuirProtagonista`; aba Progresso | 14 nós em 5 ramos (Vigor, Força, Guarda, Precisão, Domínio) com pré-requisitos e custo; pontos = 1 a cada 2 níveis (provisório); redistribuição grátis; bloqueado em luta | "Protagonista · árvore de habilidades…" | Habilidades ativas por classe com os golpes (P-E3) |
| P-E1 | Seis Estágios da Armadura (Comum → Mítico), não raridade, com troca real de modelo 3D | testado | `PROT_ESTAGIO`, `forjarEstagio`, `checarForjaEstagio` (`js/data/protagonista.js`); `js/personagens/protagonista-armadura.js` | Cada estágio tem forma 3D própria (couro → bronze → aço com friso → elmo com crista → dourado → mítico com halo), medida sobre o corpo de cada jogador. Forja na aba Armadura: nível + dracmas + materiais, tudo ou nada, bloqueada em luta. Bônus de vida/ataque/defesa por estágio (provisório) | "Protagonista · Estágio da Armadura…" + capturas 390×844 | Valores definitivos no balanceamento |
| P-E2 | Peças (arma, elmo, peitoral, ombreiras, manoplas, cinto, botas, capa) e transmog | testado | `trocarVisualPeca`, `visualArmadura`; aba Armadura; `PA_CLASSE`, `PA_ELEM` (`protagonista-armadura.js`) | 8 peças. **36 estruturas** (classe × estágio): tanque com placas grossas, escudo e elmo fechado; assassino leve com capuz e máscara; arqueiro com uma ombreira e aljava; mago com túnica, gola e diadema; curandeiro com túnica clara, capuz e faixa; guerreiro equilibrado. **8 tratamentos de elemento**: tecidos e crina na cor do elemento e um ornamento próprio do Raro em diante (chamas, ondas, cristais, louros, placas de pedra, cravos, raios de sol, farrapos); cada uma pode mostrar o estágio atual, qualquer estágio já forjado, ou ficar oculta (transmog só visual). Elmo esconde o cabelo. Arma por classe: espada, clava, adagas, arco, cetro, cajado | "Protagonista · armadura: 36 estruturas…" + capturas no editor e na Ascensão | — |
| P-E3 | Movesets por classe com malha e rig reais; validar ao lado do Hipérion | testado | `criarProtagonista3DLuta` (`js/personagens/protagonista3d.js`); `HEROIS3D.protagonista`, `carregarHeroi3D`/`criarHeroi3D` (`herois3d.js`); `a3Tintas` (`modo3d.js`) | O protagonista entra na escolha do grupo da Ascensão (como líder ou aliado) com a malha do editor, a armadura do estágio (ou transmog) e a arma da classe. Usa os golpes da arma (POSE_ARMA) e o kit da classe (A3D_KITS); o rastro do corte segue a lâmina dele; o botão do especial mostra o nome do especial dele. Pisca de dano, cura e pedra em todos os materiais | "Protagonista · P-E3…" + capturas no Templo 12 (Hipérion), 412×915 e 915×412: guerreiro épico, arqueiro mítico, mago lendário | Habilidades próprias do protagonista (hoje usa as do kit da classe; os nomes de algumas citam o herói de origem, provisório) |
| P-F | Refinar modelos/movesets, interface, efeitos, controles e desempenho | testado | `js/personagens/protagonista-movimento.js` (`POSTURA_CLASSE`); `protComparaForja` (`js/ui/protagonista.js`); `op.leve` na armadura | Feito: aparência complementar (sardas, cicatriz em 4 lugares, heterocromia, costeletas com e sem bigode; aba "Detalhes" no editor); aprimoramento individual por peça (`PROT_APRIMORA`, `aprimorarPeca`, seção "Aprimorar peças" recolhida), teto pelo estágio, forja mantém peças e transmog; postura própria por classe (parado, corrida, esquiva, golpe recebido, vitória) por cima da animação comum, também no visor do editor; forja com custo item a item (tem/precisa) e comparação de vida/ataque/defesa antes → depois; aviso cita só o que falta; gráficos Baixa tiram os ornamentos do elemento. Capturas de corrida e esquiva das 6 classes na Ascensão (Templo 1, 412×915), sem erros; capa com dobras e barra arredondada | "Protagonista · aparência complementar…", "Protagonista · aprimoramento por peça…", "Protagonista · movimento por classe…", forja e P-E3 (gráficos Baixa) + capturas 390×844 | Etapa G |
| P-G | Validar (testes, capturas, celular/PC) | em execução | `tests/testes.js` | 16 testes do protagonista (inclui luta real em 7 modos); 229/229 | — | — |

**Decisão em aberto (proprietário):** o adendo chama um elemento de "Pedra"; o jogo usa "Terra" (mesma chave `terra`). Mantido "Terra" até a decisão.
**Ferramentas usadas:** etapas A e B — nenhuma externa (código local). Etapa C (v0.50) — Blender 4.5.17 LTS (download oficial, sha256 conferido), extensão MPFB 2.0.18 (GPLv3, extensions.blender.org; usada só como ferramenta, nada do código vai para o jogo) e "MakeHuman system assets" (CC0: corpo, olhos, sobrancelhas, 7 cabelos e texturas). Tudo local e gratuito; custo R$ 0,00. Gerador reprodutível: `tools/protagonista-blender.py`.

## Checklist de aceite (requisito 19)

| Item | Status |
|---|---|
| HEAD remoto/local identificados; saves preservados; branch própria | testado |
| Referências traduzidas em decisões verificáveis | não iniciado |
| Linha de base real, sem rollback | testado |
| Percursos encurtados e medidos, sem apoios invisíveis nem vazios | testado no T01 (v0.43 + talude v0.45) |
| Primeira fase funcional e expansão aos doze templos | em execução |
| Ficha e status de cada domínio | em execução (fichas acima) |
| Seis heróis: modelos, armaduras, materiais, rig e movimentos | não iniciado |
| Fichas de heróis e mobs, sem movesets genéricos | em execução (heróis: `docs/FICHAS-GOLPES.md`, v0.77 — classe + especial + marca do elemento; protagonista com técnicas em 3 graus, v0.75–v0.76; mobs: golpe por espécie e efeito por domínio na v0.80) |
| Hipérion na escala aprovada: modelagem, materiais, animações, arena, selo | em execução |
| Demais chefes e guardiões avaliados | testado (v0.81: colossos T24, T36, T72, T84 vencidos no AUTO, sem erros) |
| Combos, impactos, reações, esquiva, hitboxes, VFX, câmera e som sincronizados | em execução (v0.83: tempos auditados em todos os kits; tiro com som e hit-stop) |
| Manual/AUTO, troca de líder, colisões, transições, vitória e derrota | em execução (AUTO medido no T01) |
| PC com controles e HUD próprios; mobile responsivo; paridade | em execução (HUD do PC na Ascensão testado, v0.44) |
| Presets, carregamento e desempenho medidos | testado (presets v0.42; carregamento v0.81) |
| Progressão, estrelas, recompensas, classes, gacha, equipamentos, saves e modo Dynasty Warriors preservados | testado (suíte completa) |
| Abertura viva, Noite do Oráculo, interfaces e HUD | em execução |
| Trilhas e efeitos sonoros | em execução (14 faixas gravadas; v0.84: uma por domínio de chefe final) |
| Tripo, Figma, fal e Runway avaliados; Blender e ferramentas locais | em execução |
| Licenças, assets, custo e chamadas registrados | em execução |
| Custo adicional total R$ 0,00 | testado |
| Testes automáticos e gameplay real, capturas, FPS com o ambiente identificado | em execução |
| Pendências e bloqueios explícitos | em execução |
| Commits, documentação e branch de revisão | em execução |

## Histórico de sessões

- **15/12/2026, v0.43.**
  - Marco A concluído e marco B integrado.
  - As vias ficaram 40% mais curtas nos 12 templos, com as mesmas arenas, encontros e chefes; a meta passou de 540 s para 480 s (provisória).
  - Teste novo; 209/209.
  - Próxima ação: partida manual com seis heróis no T01, passe de fundações das arenas e HUD do PC.
- **15/12/2026, v0.44.**
  - HUD próprio do PC na Ascensão (requisito 14): sem joystick no teclado/mouse, barra com as teclas, clique ataca e botão direito esquiva; o toque volta ao celular.
  - Teste novo; 210/210.
  - Próxima ação: partida manual com seis heróis no T01 e passe de fundações das arenas.
- **15/12/2026, v0.45.**
  - Partida manual no T01: 210 s → 162 s, com vitória e 6/6 heróis vivos.
  - Bases de arenas e escadas viraram taludes de rocha.
  - Atalho WASD escondido em janela estreita.
  - Marco B: testado.
  - Próxima ação: marco C, começando pela matriz de movesets dos mobs (requisito 11).
- **15/12/2026, v0.46.**
  - Lobo com esqueleto próprio (requisito 11). Teste novo; 211/211.
  - Hipérion (requisito 12): o busto foi gerado no Tripo com os créditos grátis e ficou muito bom, mas o plano grátis não deixa exportar o arquivo. Uma forma local feita com o Hunyuan3D a partir da prévia saiu pior que o colosso atual (o sol virou uma bola presa à cabeça) e foi descartada. O colosso procedural continua.
  - Próxima ação: autômato e harpia com esqueleto; Hipérion assim que o modelo do Tripo estiver baixado.
- **15/12/2026, v0.47.**
  - Autômato com esqueleto próprio de 19 ossos e movimento de máquina (requisito 11). Teste novo; 212/212.
  - Próxima ação: harpia com esqueleto (voo, mergulho).
- **15/12/2026, v0.48.**
  - Harpia com esqueleto de 16 ossos; o bater de asas saiu do shader e foi para os ossos (requisito 11). Teste novo; 213/213.
  - O main passou a ser atualizado a cada envio (autorizado pelo proprietário): GitHub Pages mostra a versão nova.
- **15/12/2026, v0.49 (Adendo V3.1, etapas A e B).**
  - Auditoria feita; protagonista entrou no save (v5, migração idempotente), fora do gacha.
  - Criação no 1º acesso e antes da próxima luta da História; obrigatório só na História, com explicação e correção.
  - Marco C da V3 corrigido para "em execução" (3 espécies de mob já feitas).
  - Teste do chão da Escadaria ajustado ao Chrome 159 (deixou de escrever o `repeat` padrão).
  - 6 testes novos; 219/219.
  - Próxima ação: etapa C (editor de aparência com modelo 3D real).
- **15/12/2026, v0.50 (Adendo V3.1, etapa C).**
  - Editor de aparência com corpo 3D real, gerado localmente no Blender a partir dos assets CC0 do MakeHuman (MPFB como ferramenta); ossos com os nomes do Hades.
  - Corpo, altura, porte, 10 rostos, pele, olhos, penteado e cor, barba e marca mística; girar, aproximar, restaurar, confirmar e cancelar; celular em pé e deitado.
  - Botão "Seu protagonista" na Ágora: edição grátis, tudo ou nada.
  - Altura passou a ser escala no jogo (o macro de altura do MPFB torcia os braços).
  - Teste novo; 220/220.
  - Próxima ação: etapa D (maestrias com XP e árvore de habilidades), depois E (armadura e golpes no 3D).
- **15/12/2026, v0.51 (Adendo V3.1, etapa D).**
  - Maestrias ligadas às lutas: XP para a classe e o elemento em uso, níveis até 20, bônus pequeno por nível (provisório).
  - Árvore de habilidades com 14 nós, pré-requisitos, custo em pontos e redistribuição grátis.
  - Aba "Progresso" na tela do protagonista (Ágora), em pé e deitado.
  - 2 testes novos; 222/222.
  - Próxima ação: etapa E (Estágio da Armadura com troca real de modelo, peças, transmog, golpes por classe).
- **15/12/2026, v0.52 (Adendo V3.1, etapa E, partes 1 e 2).**
  - Estágio da Armadura: 6 estágios com forma 3D própria, montada sobre o corpo de cada jogador.
  - Forja na aba "Armadura" (nível, dracmas e materiais; tudo ou nada; bloqueada em luta). Bônus por estágio provisório.
  - Transmog por peça (estágio atual, outro já forjado ou oculto). Arma por classe.
  - Teste novo; 223/223.
  - Próxima ação: P-E3 (protagonista com essa malha e os golpes da classe na Ascensão, ao lado do Hipérion).
- **15/12/2026, v0.53 (Adendo V3.1, etapa E, parte 3 — P-E3).**
  - O protagonista entra no grupo da Ascensão 3D, como líder ou aliado, com o corpo, a armadura e a arma que você montou.
  - Golpes da arma da classe, rastro do corte na lâmina dele, botão do especial com o nome dele.
  - Validado no Templo 12, ao lado do Hipérion, em pé e deitado, com três classes e três estágios. Sem erros na página.
  - Teste novo; 224/224.
  - Próxima ação: etapa F (refinar) e G (validar tudo, capturas do protagonista).
- **15/12/2026, v0.54 (Adendo V3.1, etapa E — estrutura por classe e tratamento por elemento).**
  - A armadura passa a mudar de estrutura conforme a classe (36 combinações de classe × estágio, conferidas por teste).
  - Cada um dos 8 elementos tinge os tecidos e ganha um ornamento próprio a partir do Raro.
  - Túnica do mago e do curandeiro com fenda: cada metade acompanha uma perna.
  - Habilidades do protagonista na Ascensão com nome próprio (provisório), em vez do nome do herói de origem do kit.
  - Teste novo; 225/225.
  - Próxima ação: etapa F (refinar) e G (validar tudo).
- **15/12/2026, v0.55 (Adendo V3.1, etapa F, parte 1).**
  - Movimento por classe do protagonista: postura parada, corrida, esquiva, reação ao golpe e vitória diferentes nas 6 classes. O editor mostra a mesma animação do combate.
  - Forja: custo item a item (tem/precisa), comparação de vida, ataque e defesa antes → depois, e aviso só com o que falta.
  - Gráficos "Baixa": armadura sem os ornamentos do elemento.
  - Teste novo; 226/226.
  - Próxima ação: aprimoramento individual por peça e aparência complementar (sardas, cicatrizes, heterocromia, bigode, costeletas).
- **15/12/2026, v0.56 (Adendo V3.1, etapa F, parte 2).**
  - Aprimoramento individual por peça, separado do estágio e da aparência: cada uma das 8 peças tem nível próprio e dá seu bônus (arma e manoplas: ataque; elmo, ombreiras e botas: defesa; peitoral, cinto e capa: vida). Valores provisórios.
  - Teto por estágio: +2 no Comum, até +12 no Mítico. Custo em dracmas e no material da faixa (Lingote → Brasa → Refino → Pó Estelar → Centelha). Atômico; bloqueado em batalha.
  - Forjar o estágio não zera as peças nem desfaz o transmog escolhido.
  - Correção: o nome `custoPeca` colidia com a função das Atividades; agora é `custoAprimoraPeca`.
  - Teste novo; 227/227.
  - Próxima ação: aparência complementar (sardas, cicatrizes, heterocromia, bigode, costeletas) e capturas de corrida/esquiva por classe; depois a etapa G.
- **15/12/2026, v0.57 (Adendo V3.1, etapa F, parte 3).**
  - Aparência complementar no editor: aba nova "Detalhes" com sardas (leves ou marcadas) e cicatriz (sobrancelha, bochecha, lábio ou nariz); heterocromia na aba "Olhos" (cor própria para o olho esquerdo); barba ganhou "Costeletas" e "Bigode e costeletas". O bigode foi redesenhado (afina nas pontas e desce até os cantos da boca).
  - Tudo desenhado no material da pele e dos olhos (sem malha nova), medido no próprio visor; saves antigos recebem os valores padrão.
  - Teste novo; 228/228.
  - Próxima ação: capturas de corrida/esquiva por classe em jogo e etapa G (validar migração, economia, chefes, modos e regressões no PC e no celular).
- **15/12/2026, v0.58 (Adendo V3.1, etapa F concluída).**
  - Capturas em jogo (Ascensão, Templo 1, 412×915) das 6 classes correndo e esquivando: postura própria em cada uma, esquiva funcionando, nenhum erro na página.
  - Capa do protagonista com dobras verticais que se abrem para baixo e barra arredondada (antes era um retângulo liso), visível de costas na Ascensão.
  - Etapa F marcada como testada. 228/228.
  - Próxima ação: etapa G — validar migração, economia, chefes, modos e regressões no PC e no celular.
- **15/12/2026, v0.59 (Adendo V3.1, etapa G, parte 1).**
  - O protagonista nos modos 2D: as 7 poses da folha (parado, preparo, golpe, habilidade, corrida, vitória, derrota) são renderizadas do próprio modelo 3D (corpo, armadura, arma) em `js/personagens/protagonista2d.js` e registradas como sprite. Ele aparece com o próprio visual nas lutas por turnos e no retrato, e agora pode entrar na Conquista (antes era barrado por não ter arte 2D).
  - Teste da etapa G: luta real com o protagonista na História, Caçada, Torre, Forja, Provação, Defesa e Conquista. 229/229.

## Auditoria da formação de seis (v0.64, requisito 10)

Grupo hades, zeus, poseidon, hercules, panaceia, perseu; AUTO; lógica a 30 quadros/s, amostra a cada 0,5 s (`scratchpad/v64/auditoria-grupo.ps1`).

| Templo | Tempo | Menor distância entre dois heróis | Sobrepostos (< 0,5 m) | Aliado a > 11 m do líder | Aliado parado sem luta | Erros |
|---|---|---|---|---|---|---|
| T01 | 94 s | 0,75 m | 0 | 0 | 3 (todos no mesmo instante: travessia para o templo do chefe) | 0 |
| T06 | 173 s | 0,56 m | 0 | 3 amostras (mago e curandeira atacando de longe, 12–14 m, dentro da arena) | 0 | 0 |
| T12 | 275 s | 0,66 m | 0 | 1 amostra (curandeira, 11,1 m) | 0 | 0 |

## Ficha dos heróis (v0.64, requisito 09)

| id | Nome | Classe | Elemento | Raridade | Arma | Modelo 3D | Poses 2D | Onde aparece |
|---|---|---|---|---|---|---|---|---|
| leandros | Leandros | Tanque | Terra | Épico | escudo | não | 5 (idle, impacto, vitoria, derrota, avanco) | modos 2D |
| kallias | Kallias | Guerreiro | Fogo | Raro | espada | não | 5 (idle, impacto, vitoria, derrota, avanco) | modos 2D |
| ianthe | Ianthe | Curandeiro | Água | Raro | cajado | não | 6 (idle, impacto, vitoria, derrota, avanco, habilidade) | modos 2D |
| myron | Myron | Arqueiro | Natureza | Incomum | arco | não | 5 (idle, impacto, vitoria, derrota, avanco) | modos 2D |
| phaedra | Phaedra | Assassino | Sombra | Lendário | adagas | sim (escala 0.62) | 5 (idle, impacto, vitoria, derrota, avanco) | Ascensão 3D + modos 2D |
| theron | Theron | Mago | Gelo | Épico | cajado | não | 6 (idle, impacto, vitoria, derrota, avanco, habilidade) | modos 2D |
| damon | Damon | Guerreiro | Metal | Comum | espada | não | 5 (idle, impacto, vitoria, derrota, avanco) | modos 2D |
| eudora | Eudora | Mago | Fogo | Incomum | cajado | não | 6 (idle, impacto, vitoria, derrota, avanco, habilidade) | modos 2D |
| nikias | Nikias | Tanque | Metal | Raro | escudo | não | 5 (idle, impacto, vitoria, derrota, avanco) | modos 2D |
| chloris | Chloris | Curandeiro | Natureza | Épico | cajado | não | 6 (idle, impacto, vitoria, derrota, avanco, habilidade) | modos 2D |
| lykos | Lykos | Assassino | Gelo | Raro | adagas | não | 5 (idle, impacto, vitoria, derrota, avanco) | modos 2D |
| thalassa | Thalassa | Arqueiro | Água | Lendário | arco | sim (escala 0.79) | 5 (idle, impacto, vitoria, derrota, avanco) | Ascensão 3D + modos 2D |
| helion | Hélion | Guerreiro | Luz | Lendário | espada | não | 5 (idle, impacto, vitoria, derrota, avanco) | modos 2D |
| erebos | Érebo | Mago | Sombra | Épico | cajado | não | 6 (idle, impacto, vitoria, derrota, avanco, habilidade) | modos 2D |
| aurelios | Aurélios | Guerreiro | Luz | Mítico | lamina | não | 5 (idle, impacto, vitoria, derrota, avanco) | modos 2D |
| nyxara | Nyxara | Mago | Sombra | Mítico | cajado | não | 6 (idle, impacto, vitoria, derrota, avanco, habilidade) | modos 2D |
| hades | Hades | Guerreiro | Sombra | Mítico | espada | sim (escala 0.82) | 7 (idle, preparo, impacto, habilidade, avanco, vitoria, derrota) | Ascensão 3D + modos 2D |
| zeus | Zeus | Mago | Luz | Mítico | cetro | sim (escala 0.84) | 7 (idle, preparo, impacto, habilidade, avanco, vitoria, derrota) | Ascensão 3D + modos 2D |
| poseidon | Poseidon | Tanque | Água | Mítico | tridente | sim (escala 0.85) | 7 (idle, preparo, impacto, habilidade, avanco, vitoria, derrota) | Ascensão 3D + modos 2D |
| perseu | Perseu | Guerreiro | Metal | Lendário | espada | sim (escala 0.8) | 5 (idle, impacto, vitoria, derrota, avanco) | Ascensão 3D + modos 2D |
| hercules | Hércules | Tanque | Fogo | Lendário | clava | sim (escala 0.88) | 5 (idle, impacto, vitoria, derrota, avanco) | Ascensão 3D + modos 2D |
| panaceia | Panaceia | Curandeiro | Luz | Mítico | cajado | sim (escala 0.78) | 6 (idle, impacto, vitoria, derrota, avanco, habilidade) | Ascensão 3D + modos 2D |
| odin | Odin | Mago | Gelo | Mítico | lanca | não | 1 (idle) | modos 2D |
| thor | Thor | Guerreiro | Metal | Lendário | clava | não | 1 (idle) | modos 2D |
| freyja | Freyja | Arqueiro | Natureza | Lendário | arco | não | 1 (idle) | modos 2D |
| ra | Rá | Mago | Fogo | Mítico | cajado | não | 1 (idle) | modos 2D |
| anubis | Anúbis | Assassino | Sombra | Lendário | lamina | não | 1 (idle) | modos 2D |
| isis | Ísis | Curandeiro | Água | Lendário | cajado | não | 1 (idle) | modos 2D |

## Quadro de referências (v0.64, requisito 03)

Cada referência vira uma decisão concreta e verificável. Nenhum personagem, mapa, música, interface ou efeito das referências é copiado.

| Referência | Característica desejada | Implementação no KLEOS | Onde conferir |
|---|---|---|---|
| Solo Leveling: Arise | Silhueta clara na ação, antecipação e impacto | Golpes com preparo, impacto e recuperação; molas de 2ª ordem em cadeia nos ossos (sem cara de boneco); rastro da arma por golpe | `js/personagens/hades-anim.js` (`HA_ELO`, `HA_AMORT`), `js/ascensao/grupo3d.js` (`A3D_KITS`) |
| Solo Leveling: Arise | Habilidades com identidade | Cada classe com habilidade e especial próprios (correntes, raio encadeado, chuva da maré, bênção, tremor) | Teste "Ascensão em grupo v0.21" |
| God of War | Escala mitológica e titãs monstruosos | Hipérion colossal na escala aprovada; pisada de gigante (passada mais lenta pela raiz da altura); tremor de câmera moderado | `js/ascensao/hiperion.js`, `modo3d.js` (pisada de gigante), testes v0.42 |
| God of War | Peso dos ataques e trilha de combate | Recuo por peso (comum, elite, pesado, chefe); tambores de guerra que entram com a arena fechada; faixa própria do chefe | v0.60 (recuo), v0.64 (`camadaPasso`) |
| Saint Seiya: Batalha pelo Santuário | Progressão por caminhos, escadarias e templos | 12 templos com rota curta: entrada, travessias, arenas e templo do chefe; percursos 40% menores | `js/ascensao/jornada.js`, v0.43 e v0.60 |
| Saint Seiya: Batalha pelo Santuário | Armaduras com leitura de peça | Armadura exclusiva por herói (6 peças com nome e descrição); protagonista com 6 estágios de armadura | `js/config/atividades.js`, Adendo V3.1 etapa E |
| Priston Tale | Andar, atacar, apanhar e morrer simples e legíveis | Estados explícitos (livre, golpe, hab, esp, esq, derrota); reação a dano aditiva; queda em três tempos dos monstros | `js/personagens/animacao.js`, `lobo3d.js`, `automato3d.js` |
| Priston Tale | Abertura viva | Abertura com vídeo ambiental e logotipo, sem tela estática | `js/ui/abertura.js` (v0.42) |
| Perfect World | Exploração contemplativa | Trilhas calmas na sala e no Oráculo (harpas, cordas, coro suave); dia e noite nos templos | `js/core/som.js` (`sala`, `oraculo`), v0.42 |
| Dynasty Warriors | Preservar o modo inspirado | Conquista intacta; o especial de cada kit em português reaproveita os mesmos nomes | `js/escadaria/escadaria.js`, teste v0.62 |
| Coerência geral | Elementos e raridades reconhecíveis | Cores de elemento e raridade fixas; símbolos mitológicos por tela; paleta grega no lugar do azul | `css/99q-mitologia.css` |
