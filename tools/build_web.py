"""Build a standalone web directory. Serve via HTTP for canvas texture access."""
import argparse
import base64
import hashlib
import re
import shutil
from pathlib import Path
from tempfile import TemporaryDirectory

parser = argparse.ArgumentParser()
parser.add_argument('--sync',action='store_true',help='Atualiza catálogo e imagens do GitHub Pages')
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
target = root / '.build' / 'web'
target.parent.mkdir(exist_ok=True)
with TemporaryDirectory(dir=target.parent) as stage:
    out = Path(stage) / 'web'
    for path in ['js','css','assets/abertura','assets/ascensao','assets/audio',
                 'assets/arte150','assets/elementais','assets/oraculo','assets/titas','assets/vivos','assets/icones']:
        shutil.copytree(root/path,out/path)
    shutil.copyfile(root/'index.html',out/'index.html')
    for extra in ['manifest.webmanifest','sw.js']:   # v1.21: versão instalável
        shutil.copyfile(root/extra,out/extra)
    for src in re.findall(r'(?:href|src)="((?:css|js)/[^"]+)"',(out/'index.html').read_text()):
        if not (out/src.partition('?')[0]).is_file():
            raise FileNotFoundError(src)
    images = out/'assets'/'img'
    images.mkdir()
    def extract(match):
        data = base64.b64decode(match[2],validate=True)
        filename = hashlib.sha256(data).hexdigest()[:32]+'.'+match[1]
        (images/filename).write_bytes(data)
        return 'assets/img/'+filename
    assets = out/'js/data/assets-embutidos.js'
    original = assets.read_text(encoding='utf8')
    manifest,n = re.subn(r'data:image/(webp|jpeg|png);base64,([a-zA-Z0-9+/=]+)',extract,original)
    if not n or 'data:image/' in manifest:
        raise ValueError('Formato inesperado de imagem no catálogo')
    # O site Pages e o pacote HTTP devem usar o mesmo catálogo.
    catalog = out/'js/data/catalogo-web.js'
    if args.sync:
        shutil.copytree(images, root/'assets/img', dirs_exist_ok=True)
        catalog.write_text(manifest,encoding='utf8',newline='\n')
        shutil.copyfile(catalog,root/'js/data/catalogo-web.js')
    if (root/'assets/img').is_dir():
        for image in images.iterdir():
            if (root/'assets/img'/image.name).read_bytes() != image.read_bytes():
                raise ValueError('Imagem publicada divergente: '+image.name)
    if catalog.read_text(encoding='utf8') != manifest:
        raise ValueError('Catálogo web desatualizado. Execute python tools/build_web.py --sync.')
    assets.unlink()
    print(n,'imagens. Catálogo JS em bytes:',len(original.encode()),'→',catalog.stat().st_size)
    if target.exists():
        shutil.rmtree(target)
    out.rename(target)
