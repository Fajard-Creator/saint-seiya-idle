# Mundo da Ascensão (v1.50): origem e licença

Tudo aqui é próprio ou CC0 (domínio público). Nada precisa de crédito; a lista fica para rastreio.

## Poly Haven (CC0) — https://polyhaven.com/license
- Texturas: `marble_cliff_05` (mármore das lajes), `marble_cliff_01` (rocha), `large_sandstone_blocks_01` (cantaria), `coast_sand_rocks_02` (solo).
- Céus (HDRI, recoloridos por domínio): `citrus_orchard_road_puresky` (Hipérion), `belfast_sunset_puresky` (Cronos), `overcast_soil_puresky` (Tifão, Hecatonquiro), `kloppenheim_07_puresky` (Kraken), `mud_road_puresky` (Encélado), `citrus_orchard_puresky` (Équidna).
- Modelos escaneados, reduzidos: `island_tree_01`, `island_tree_02` (troncos e copa das oliveiras), `rock_moss_set_01`, `boulder_01`, `namaqualand_boulder_02`, `namaqualand_cliff_02`, `mountainside`, `rock_face_02`, `lion_head`, `horse_statue_01`, `gothic_statue`, `marble_bust_01`, `flower_gazania`, `fern_02`; folhas, flores e casca de `island_tree_01`, `periwinkle_plant` e `searsia_lucida`.

## Feito para o jogo
- Desenho das lajes, estrela das arenas, grega das bordas, faixas do horizonte (montanhas, aquedutos, templos e colossos renderizados no Blender), folhagem em cartões, ciprestes, pinheiros, hoplita, corpo do leão, mão colossal, corais, cogumelos, ninho, basalto, cristais, relógio partido, ampulheta, corrente, navio, estandarte, ânfora, pira, colunas, templo e aqueduto.

## Como refazer
Em `tools/mundo/` (Python com numpy, scipy, OpenCV, Pillow, scikit-image e OpenEXR; Blender como módulo `bpy` nos três roteiros marcados):
`baixa.py` baixa as fontes → `tex.py` (pisos, muro, rocha, solo, emblema, friso, ruído) → `ceu.py` → `faixa.py` (bpy) + `faixa_junta.py` → `folhas.py` (bpy) + `atlas.py` → `esc.py` + `pecas.py` (bpy), que grava `mundo.bin`.

`mundo.bin`: `[u32 tamanho][json][dados]`; por peça, posição u16×4, normal i8×4, cor e oclusão u8×4, matéria u8×4 (pedra, metal, brilho, tinta do domínio) ou uv u16×2, e índice u16. Quem lê é `a3mAbrir` em `js/ascensao/mundo3d.js`.
