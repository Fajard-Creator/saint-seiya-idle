# Hades — requisitos do modelo profissional (.glb)

Status atual: o jogo usa um **modelo procedural provisório** (`js/personagens/hades-3d.js`). Ele define proporções, peças, ossos e animações de referência, mas **não é o resultado gráfico definitivo**. Este documento descreve o que um modelo feito no Blender (ou gerado como base em Tripo/Meshy e finalizado no Blender) precisa ter para entrar no jogo sem mudar código.

Design: interpretação **original** de Hades (mitologia grega). Não usar personagens, símbolos, logotipos ou assets de outros jogos/obras como entrada direta de ferramentas de IA nem como base de modelagem; use este documento, a paleta e o modelo procedural como referência.

## 1. Formato e escala
- glTF 2.0 binário (`.glb`), eixo **Y para cima**, unidades em **metros**.
- Altura do personagem: **~2,25 m** (cerca de 8 cabeças). Origem no chão, entre os pés. Frente voltada para **+Z**.
- Transformações aplicadas (escala 1, rotação 0) antes de exportar.

## 2. Orçamento de polígonos (LOD)
| LOD | Uso | Triângulos |
|---|---|---|
| LOD0 | Tela individual / visualizador | 60–90 mil |
| LOD1 | Percurso e batalha | 25–35 mil |
| LOD2 | Lobby (6 personagens na tela) | 8–12 mil |

## 3. Peças separadas (nome do nó começa com o id da peça)
`corpo`, `rosto`, `cabelo`, `regalia`, `peitoral`, `ombreiras`, `bracadeiras`, `manoplas`, `cintura`, `grevas`, `botas`, `asas`, `capa`, `espada`, `aura` (opcional).
Sufixos são livres (ex.: `ombreiras.L`, `asas_superior.R`). O jogo encontra as peças pelo prefixo e permite mostrar/ocultar cada uma (a `regalia` é opcional na exibição).

## 4. Esqueleto (nomes esperados)
`Hips, Spine, Chest, Neck, Head, UpperArm.R/L, LowerArm.R/L, Hand.R/L, UpperLeg.R/L, LowerLeg.R/L, Foot.R/L` + ossos auxiliares:
- `Wing.L/R` com sub-ossos por grupo (superior, intermediário, inferior) e um osso por lâmina; **limites de rotação** para não atravessar a cabeça nem a capa.
- `Cape.Root` + cadeias da capa (3 colunas × 5 segmentos), cadeias de cabelo (costas e mechas frontais), dedos (3 falanges) e polegar.
- `Sword` como soquete preso a `Hand.R`.
Skinning com no máximo 4 influências por vértice, pesos normalizados.
(Os nomes estão em `MODELOS_3D.hades.ossos`; o jogo também aceita os nomes internos `quadril`, `coluna`, `peito`…)

## 5. Materiais e texturas (PBR metálico-rugoso)
| Conjunto | Mapas | Resolução sugerida |
|---|---|---|
| Armadura (peitoral, ombreiras, braçadeiras, manoplas, cintura, grevas, botas) | BaseColor, ORM (AO/rugosidade/metal), Normal | 2048 |
| Corpo e rosto | BaseColor, ORM, Normal | 2048 |
| Cabelo | cartões com alfa (cutout) ou malha, BaseColor, Normal | 1024 |
| Capa (dupla face: exterior negro, interior vinho/carmesim) | BaseColor, ORM, Normal | 2048 |
| Asas | BaseColor, ORM, Normal | 2048 |
| Espada | BaseColor, ORM, Normal, **Emissive** (runas) | 1024 |
Materiais emissivos separados: `olhos_brilho` (máscara dos olhos), runas da espada, núcleo verde espectral (regalia, emblema, gemas).
Paleta de referência: obsidiana `#101218`, negro azulado `#171C28`, grafite `#252D38`, aço `#48545F`, prata fria `#A9B7C2`, prata luminosa `#DCE5EA`, verde espectral `#66D6C2`, vinho `#6A1020`, carmesim `#C51F36`, vermelho emissivo `#FF3D39`.

## 6. Animações (um clipe por estado, 30 fps, no lugar — sem deslocamento da raiz)
`Idle`, `Walk`, `Run` (em loop) · `Attack`, `Skill`, `Dodge`, `Hit`, `Death`, `Revive`, `Victory` (uma vez).
- Ataque: antecipação → execução → **impacto em ~42% do clipe** (o jogo aplica o dano nesse instante) → recuperação. Variações sugeridas: `Attack_1..3`, `Skill_Cast`, `Skill_Ultimate`.
- Movimento secundário de cabelo, capa e asas: assado nos clipes ou deixado para física/ossos auxiliares.

## 7. Como integrar
1. Salvar como `assets/hades/hades.glb` (no projeto).
2. Em `js/personagens/modelos.js`, definir `MODELOS_3D.hades.glb = 'assets/hades/hades.glb'`.
3. Abrir Personagens → Hades → **Modelo 3D**: o visualizador informa "Modelo importado (.glb)". Se o arquivo falhar, o jogo volta ao procedural e registra o motivo no console.
4. Rodar `tools\testar.ps1`: o teste "Importação glTF" valida o caminho de importação.
Observação: a página publicada é um arquivo único; para ela usar o .glb, o arquivo precisa ser enviado como recurso da página (asset) — fazer só com autorização.

## 8. Ferramentas
- **Blender**: modelagem, retopologia, UV, rig, pesos, animação e exportação glTF (incluir animações, aplicar modificadores, +Y up).
- **Tripo / Meshy**: úteis para gerar uma base de volume a partir de descrição textual; costumam entregar malha única com textura assada, sem peças separadas nem rig utilizável — exigem retopologia e separação no Blender. Verificar os termos de uso comercial de cada serviço antes de usar o resultado.

## 9. Assets pendentes
Modelo esculpido + retopologia (3 LODs), UV e texturas, rig com ossos auxiliares, 10 clipes (+ variações), ilustração 2D desbloqueável, retrato/carta 2D atualizados para o novo design, texturas de efeitos (rastro, névoa, faíscas).
