# KLEOS — Glória dos Heróis

Protótipo jogável no navegador de um RPG Gacha + AFK de mitologia grega, baseado nos documentos de conceito (`docs/`).

*Kléos* (κλέος) é a palavra grega para a glória imortal que um herói conquista com seus feitos. A Ágora é a cidade-base do jogo.
Acompanhamento do desenvolvimento: [`docs/DESENVOLVIMENTO.md`](docs/DESENVOLVIMENTO.md).

## Como abrir
Abra `index.html` no Chrome ou Edge. O modo 3D (Percurso) carrega o Three.js pela internet.

## Como testar
```
powershell -ExecutionPolicy Bypass -File tools\testar.ps1            # bateria de testes
powershell -ExecutionPolicy Bypass -File tools\testar.ps1 -Capturas  # + capturas em tests\capturas
```

## Como gerar o arquivo único (página publicada)
```
powershell -ExecutionPolicy Bypass -File tools\build.ps1             # gera dist\kleos.html
```

## Estrutura
| Pasta / arquivo | Responsabilidade |
|---|---|
| `css/00-tokens-base.css` | Tokens do sistema visual e base |
| `css/10..90-*.css` | Estilos por área: lobby, HUD, telas, batalha, equipe, Percurso, sistema visual, Hades, responsivo |
| `js/config/config.js` | **Configuração central** de balanceamento ([v0.7] = aprovado; o resto é provisório) e categorias |
| `js/data/catalogo.js` | Raridades, elementos, classes, personagens, equipamentos, formações, inimigos |
| `js/core/estado.js` | Estado do jogo, save versionado, migrações, validação de dados |
| `js/core/util.js` | Utilidades e regras de progressão (limite de nível, desbloqueio do Percurso, conclusão de fase) |
| `js/arte/*.js` | Arte procedural (SVG) de heróis, Hades, inimigos e itens |
| `js/batalha/logica.js` · `apresentacao.js` | Combate por turnos: regras e animação |
| `js/ui/*.js` | Telas: lobby, AFK, missões, navegação, personagens, equipamentos, equipe, História, inventário, Oráculo, mercado/correio/config |
| `js/percurso/menu.js` · `motor.js` | Percurso: seleção/recompensas e motor 3D (Three.js) |
| `js/personagens/modelos.js` | Registro de modelos 3D (peças, ossos, clipes, paleta, iluminação) e importação .glb/glTF |
| `js/personagens/animacao.js` | Máquina de estados de animação (idle…victory) com blending |
| `js/personagens/hades-3d.js` | Hades procedural (personagem-piloto, provisório) — requisitos do modelo final em `docs/ASSETS-HADES.md` |
| `js/personagens/visualizador.js` | Tela individual 3D: iluminações, câmeras, peças e animações |
| `js/ui/perfil.js` | Perfil do jogador: avatar, moldura, título, conquistas, estatísticas |
| `js/main.js` | Inicialização (carregado por último) |
| `tests/testes.js` | Testes automatizados |
| `tools/` | Executor de testes (Chrome sem janela), build, cliente CDP e `astra.ps1` (ponte com o GPT-6.2-Astra) |
| `assets/gerados/` | Imagens geradas pelo Astra (provisórias), com a origem de cada uma em `ORIGEM.md` |

## Assistência do GPT-6.2-Astra
`tools\astra.ps1` chama o Codex da extensão do ChatGPT (conta do usuário, já logada) em modo **somente leitura**: o Astra gera imagens ou responde consultas, mas não altera arquivos. O Claude revisa cada resultado antes de integrar. Consome a cota do plano ChatGPT; nenhum token fica no projeto.
```
powershell -ExecutionPolicy Bypass -File tools\astra.ps1 -Imagem -Nome fx\fogo.png -Pedido "..."   # imagem
powershell -ExecutionPolicy Bypass -File tools\astra.ps1 -Pedido "..."                              # consulta
```

Os scripts são clássicos (sem build obrigatório) e compartilham o escopo global na ordem do `index.html`.
