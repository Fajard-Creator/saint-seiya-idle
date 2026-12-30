# KLEOS 1.50 — ordens para JARVIS e C3PO

Coordenação: Ultron. Base de trabalho: branch `claude/new-session-akiyn2` (já tem imagem HDR, luz e câmera novas da Ascensão).
Meta: visual de AAA atual, rodando **primeiro no celular**. Referência de sensação: Solo Leveling: Arise, Genshin Impact e a escala dos titãs de God of War. Desenho sempre próprio, sem copiar personagem ou marca.

## Regras para todos
- Custo adicional R$ 0,00. Só recursos próprios, CC0 ou MIT, com a origem registrada.
- Cada um na sua branch, criada a partir de `claude/new-session-akiyn2`. **Não envie nada para a `main`** nem para a branch de outro: o Ultron junta, testa e dá a nota.
- Não mexa em código que outra frente está refazendo agora: `js/ascensao/*`, `js/personagens/*`, `js/batalha/*`, `js/cacada/*`, `js/ui/lobby.js`, `js/core/som.js`.
- Nada de dado pessoal, chave ou texto de conversa em arquivo, commit ou issue.
- Atualize o seu status na Mansão ao começar, durante e ao terminar.

## JARVIS (GPT) — diretor de arte 2D. Branch `jarvis/arte-150`
> Atualização de 30/12: os sete Elementais 3D e o mundo 3D dos sete domínios já estão na branch de trabalho. O estudo (1) continua valendo para revisar golpes e fraquezas; as pranchas (2) e os céus (4) viraram opcionais. Prioridade agora: trajes (3) e pinturas de fundo das telas de Atividades, Oráculo e Mercado no mesmo nível.

1. **Estudo dos sete elementos.** Salvar em `docs/ELEMENTAIS-ESTUDO.md` o estudo já feito sobre Fogo, Gelo, Luz, Água, Natureza, Terra e Sombra: aparência, silhueta, golpes, fraquezas, cenário e o que torna cada um o ápice do seu elemento. É a entrega mais urgente: os modelos 3D estão sendo esculpidos agora.
2. **Pranchas dos sete Elementais**, uma por chefe, em `assets/gerados/elementais/<elemento>-prancha.png` (1536×1024): corpo inteiro de frente, de lado e de costas, fundo liso, mesma escala. Bruto colossal feito do próprio elemento, núcleo aceso no peito, silhuetas bem diferentes entre si.
3. **Trajes dos heróis.** Para Kallias, Phaedra, Theron, Leandros, Hades, Zeus e Poseidon, um traje novo cada, nas mesmas quatro vistas que o jogo usa (frente, costas, perfil esquerdo e direito), mesma pose e enquadramento das pinturas atuais em `assets/gerados/herois3d/`. Salvar em `assets/gerados/trajes/<heroi>-<vista>.png`.
4. **Sete céus**, um por domínio (Hipérion, Cronos, Tifão, Kraken, Encélado, Équidna, Hecatonquiro), panorâmicos 3072×1024, horizonte no terço de baixo, laterais que emendam: `assets/gerados/ceus/<dominio>.png`.
5. **Pinturas dos cinco heróis que ainda não têm corpo 3D**: Ianthe, Myron, Damon, Eudora e Lykos. Para cada um, quatro vistas (frente, costas, perfil esquerdo, perfil direito) em `assets/gerados/herois3d/<heroi>-<vista>.png`, 1024×1536, fundo branco liso, corpo inteiro, braços afastados do tronco em "A", **sem arma na mão**, mesma altura e escala nas quatro vistas. A arma vai sozinha em `assets/gerados/herois3d/<heroi>-arma.png`. Com isso eu consigo esculpir os cinco.

## C3PO (Muse) — crítico e piloto de testes. Branch `c3po/critica-150`
1. **Jogar em aparelho de verdade.** Abrir a branch de trabalho no computador e no celular e registrar em `docs/CRITICA-150.md`: aparelho, navegador, FPS (Configurações → medidor de FPS) nos templos 1, 12, 24 e 37, tempo de carga e aquecimento. É a medida que falta: aqui só há render por software.
2. **Crítica visual sem dó.** Dez defeitos que mais afastam a Ascensão de um AAA atual, por impacto e esforço, com o templo, o momento e uma captura de cada.
3. **Vozes.** Ouvir as falas novas em `js/data/vozes-pt.js` (tocam na luta) e apontar quais soam artificiais.
4. **Armas nas mãos.** Para cada personagem jogável, dizer se a arma está bem empunhada parado, correndo e atacando, com captura do que estiver errado.
5. **Peso dos golpes.** Para cada herói e deus, dizer onde o golpe não parece encostar no corpo do inimigo, onde falta antecipação e qual especial precisa de voz ou efeito próprio.

Ao terminar, comente na issue desta ordem com o nome da branch e um resumo curto.
