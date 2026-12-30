# Hades: origem de cada parte
| Parte | Origem | Licença |
|---|---|---|
| Armadura, asas, coroa, espada, mãos, cabelo, manto, saia | Feitos por conta neste projeto (`malha.py`, `corpo.py`, `cabelo.py`, `js/personagens/hades-vida.js`), a partir das pinturas próprias em `assets/gerados/hades3d` e `hades2d` | própria |
| Pintura (cor, relevo, material) | Feita por conta (`tinta.py`), sem imagem de fora | própria |
| Rosto (`rosto.npz`) | Esculpido sobre a malha-base e os alvos de forma do MakeHuman (`base.obj` e `targets/`, github.com/makehumancommunity/makehuman), com deformações próprias, redução e normais refeitas | CC0 1.0 (LICENSE.ASSETS.md do MakeHuman) |

O rosto se refaz com `rosto-fonte/rosto.py 2350` (precisa dos arquivos CC0 do MakeHuman em `MH_BASE`).
Para refazer o pacote: `python tools/hades/forjar.py` (numpy, scipy, Pillow e bpy). Saída: `js/data/herois3d/hades-novo.js`.
