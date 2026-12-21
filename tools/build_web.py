"""Build a standalone web directory. Serve via HTTP for canvas texture access."""
import base64
import hashlib
import re
import shutil
from pathlib import Path
from tempfile import TemporaryDirectory

root = Path(__file__).resolve().parents[1]
target = root / '.build' / 'web'
target.parent.mkdir(exist_ok=True)
with TemporaryDirectory(dir=target.parent) as stage:
    out = Path(stage) / 'web'
    for path in ['js','css','assets/abertura','assets/ascensao','assets/audio',
                 'assets/oraculo','assets/titas','assets/vivos']:
        shutil.copytree(root/path,out/path)
    shutil.copyfile(root/'index.html',out/'index.html')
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
    assets.write_text(manifest,encoding='utf8',newline='\n')
    print(n,'imagens. Catálogo JS em bytes:',len(original.encode()),'→',assets.stat().st_size)
    if target.exists():
        shutil.rmtree(target)
    out.rename(target)
