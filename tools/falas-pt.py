import sys,os,subprocess,base64,json
# Falas em português dos heróis, deuses e titãs (js/data/vozes/<id>.js).
# Modelo aberto Kokoro v1.0 (Apache 2.0), publicado em github.com/thewh1teagle/kokoro-onnx; roda sem placa de vídeo e sem custo.
# Preparo: pip install kokoro-onnx scipy soundfile ; baixe kokoro-v1.0.fp16.onnx e voices-v1.0.bin para ./modelo ; precisa de ffmpeg.
# Uso: python falas-pt.py [personagem...]  (sem nomes: todos) e depois python falas-pt.py --juntar ../js/data/vozes/<id>.js
V={
 'hades':(dict(pm_alex=.85,am_onyx=.15),-3.8,.88,dict(sub=.3,sala=.4,escuro=1)),
 'zeus':    (dict(pm_santa=.6,am_fenrir=.4),-2.5,.92,dict(sub=.18,sala=.55,brilho=1)),
 'poseidon':(dict(pm_santa=.9,bm_george=.1),-3,.9,dict(sub=.22,sala=.4)),
 'kallias': (dict(pm_alex=1.0),0.5,1.06,dict(sala=.2)),
 'leandros':(dict(pm_alex=.6,am_michael=.4),-2.2,.98,dict(sala=.22)),
 'theron':  (dict(pm_santa=1.0),1.0,.98,dict(sala=.4,brilho=1)),
 'phaedra': (dict(pf_dora=1.0),-.6,1.04,dict(sala=.28)),
 'hiperion':(dict(pm_santa=.75,am_onyx=.25),-5.5,.84,dict(sub=.4,sala=.55,brilho=1,rouco=.2)),
 'cronos':  (dict(pm_alex=.5,am_onyx=.5),-6,.76,dict(sub=.4,sala=.9,eco=.28)),
 'tifao':(dict(pm_santa=.8,am_fenrir=.2),-5.5,.84,dict(sub=.45,sala=.5,rouco=.3,coro=1)),
 'encelado':(dict(pm_alex=.85,am_fenrir=.15),-5.5,.82,dict(sub=.45,sala=.45,rouco=.3)),
 'equidna': (dict(pf_dora=.8,bf_emma=.2),-3.5,.86,dict(sala=.7,coro=1,sopro=.3)),
 'hecatonquiro':(dict(pm_alex=.5,pm_santa=.5),-4,.84,dict(sub=.3,sala=.55,coro=3)),
}
F={
 'hades':{'esp':'Julgamento das almas!','esp2':'Ajoelhem-se. O submundo decidiu!','hab':'Venham, sombras!','entra':'Os mortos já sabem os seus nomes.','vence':'Mais um nome no meu livro.'},
 'zeus':{'esp':'Que o céu desabe!','esp2':'Sintam a ira do trovão!','hab':'Relâmpago!','entra':'O Olimpo abriu os olhos.','vence':'O céu continua sendo meu.'},
 'poseidon':{'esp':'Fúria das marés!','esp2':'O oceano cobra a sua dívida!','hab':'Levantem-se, ondas!','entra':'Eu ouço o mar chamando por guerra.','vence':'Tudo volta para o fundo do mar.'},
 'kallias':{'esp':'Corte do Sol Nascente!','hab':'Abram caminho!','vence':'A escadaria é nossa!'},
 'leandros':{'esp':'Égide de Micenas!','hab':'Fiquem atrás de mim!','vence':'Nenhum passo para trás.'},
 'theron':{'esp':'Nevasca eterna!','hab':'Congelem!','vence':'O inverno sempre vence.'},
 'phaedra':{'esp':'Lâmina do crepúsculo!','hab':'Tarde demais.','vence':'Ninguém me viu chegar.'},
 'hiperion':{'entra':'Eu queimava antes de existir o sol!','fase':'A minha luz vai cegar vocês!'},
 'cronos':{'entra':'O tempo de vocês já acabou.','fase':'Nem os deuses sobrevivem às horas!'},
 'tifao':{'entra':'Zeus já fugiu de mim. Vocês também vão fugir!','fase':'Eu sou o pai de todas as tempestades!'},
 'encelado':{'entra':'Eu quebrei a montanha que me enterrou!','fase':'O vulcão acordou com fome!'},
 'equidna':{'entra':'Venham, pequeninos. Minhas crias estão com fome.','fase':'Vocês mataram meus filhos. Conheçam a mãe!'},
 'hecatonquiro':{'entra':'São cem mãos, e um só castigo!','fase':'O abismo abriu as portas!'},
}

V.update({
 'aurelios':(dict(pm_alex=.7,am_michael=.3),-1.2,.98,dict(sala=.35,brilho=1)),
 'damon':(dict(pm_alex=.8,am_eric=.2),-2.8,1.0,dict(sala=.2)),
 'erebos':(dict(pm_santa=.6,am_onyx=.4),-3.6,.88,dict(sub=.25,sala=.5,escuro=1)),
 'helion':(dict(pm_alex=.8,am_puck=.2),.8,1.0,dict(sala=.35,brilho=1)),
 'hercules':(dict(pm_santa=.8,am_fenrir=.2),-3.6,.94,dict(sub=.2,sala=.3)),
 'lykos':(dict(pm_alex=.8,bm_fable=.2),-.6,1.06,dict(sala=.28)),
 'myron':(dict(pm_santa=.8,am_puck=.2),2.0,1.04,dict(sala=.28)),
 'nikias':(dict(pm_santa=.8,bm_george=.2),-2.6,.94,dict(sala=.25)),
 'perseu':(dict(pm_alex=.9,am_puck=.1),1.4,1.04,dict(sala=.25)),
 'chloris':(dict(pf_dora=.8,af_heart=.2),1.2,.98,dict(sala=.4)),
 'eudora':(dict(pf_dora=.8,af_bella=.2),.2,1.05,dict(sala=.32,brilho=1)),
 'ianthe':(dict(pf_dora=.7,af_nicole=.3),.6,.98,dict(sala=.42)),
 'nyxara':(dict(pf_dora=.8,bf_emma=.2),-2.2,.92,dict(sala=.5)),
 'panaceia':(dict(pf_dora=.8,af_sarah=.2),-.4,.98,dict(sala=.42)),
 'thalassa':(dict(pf_dora=.85,af_sky=.15),1.6,1.06,dict(sala=.28)),
})
N=dict(aurelios=('Julgamento dourado!','Pela luz!'),damon=('Gládio da legião!','Avançar!'),erebos=('Vórtice do abismo!','A noite engole tudo.'),helion=('Golpe do sol dourado!','Brilhem comigo!'),
 hercules=('Mais um trabalho terminado!','Sintam o chão tremer!'),lykos=('Presas da nevasca!','A caça começou.'),myron=('Flechas do bosque sagrado!','Na mira!'),nikias=('Bastião de ferro!','Ninguém passa!'),
 perseu=('Olhem para o escudo!','Pelo alto!'),chloris=('Lótus da renovação!','Floresçam!'),eudora=('Chuva de brasas!','Queimem!'),ianthe=('Bênção das águas vivas!','Respirem fundo.'),
 nyxara=('Eclipse de obsidiana!','Apaguem as luzes.'),panaceia=('Ninguém cai hoje!','Eu cuido de vocês.'),thalassa=('Flecha da maré alta!','Sigam a corrente!'))
for k,(e,h) in N.items(): F[k]={'esp':e,'hab':h}

import json as _j, os as _o
V.update({
 'kraken':(dict(pm_santa=.7,am_onyx=.3),-6,.8,dict(sub=.5,sala=.6,rouco=.35,eco=.18)),
 'quimera':(dict(pm_alex=.7,am_fenrir=.3),-5,.94,dict(sub=.35,sala=.4,rouco=.4,coro=2)),
 'ciclope':(dict(pm_santa=.8,am_fenrir=.2),-5.5,.84,dict(sub=.45,sala=.4,rouco=.3)),
 'gorgona':(dict(pf_dora=.75,bf_emma=.25),-1.8,.88,dict(sala=.5,sopro=.35,coro=1)),
 'automato':(dict(pm_alex=1.0),-3,.88,dict(sub=.2,sala=.35,rouco=.5,brilho=1)),
 'hidra':(dict(pm_alex=.5,pf_dora=.5),-4.5,.88,dict(sub=.35,sala=.5,sopro=.25,coro=3)),
 'minotauro':(dict(pm_alex=.8,am_fenrir=.2),-5,.9,dict(sub=.4,sala=.35,rouco=.35)),
})
for _k,_m in _j.load(open(_o.path.join(_o.path.dirname(__file__),'falas-pt-textos.json'))).items(): F.setdefault(_k,{}).update(_m)
EN='--golpes-en' in sys.argv   # nomes dos golpes em inglês (v1.59): só as falas esp, esp2 e hab de golpes-en.json, com vozes nativas
if EN:
    sys.argv.remove('--golpes-en'); _d=_j.load(open(_o.path.join(_o.path.dirname(__file__),'golpes-en.json')))
    V.update({k:(d['voz'],d['tom'],d['vel'],d['fx']) for k,d in _d.items()}); F.clear(); F.update({k:d['falas'] for k,d in _d.items()})
for _k in F: F[_k].pop('x',None)

if '--juntar' in sys.argv:
    o={};tot=0
    for p in F:
        o[p]={}
        for m in F[p]:
            f=f'saida/{p}-{m}'; subprocess.run(['ffmpeg','-v','error','-y','-i',f+'.wav','-af','loudnorm=I=-15:TP=-1.2:LRA=7','-ar','48000','-ac','1','-c:a','libopus','-b:a','28k','-application','voip',f+'.webm'],check=True)
            b=open(f+'.webm','rb').read(); tot+=len(b); o[p][m]='data:audio/webm;base64,'+base64.b64encode(b).decode()
    import os; dst=sys.argv[-1]; os.makedirs(dst,exist_ok=True)
    for p,d in o.items(): open(f"{dst}/{p}.js","w").write("/* GERADO por tools/falas-pt.py: falas em português (modelo aberto Kokoro, Apache 2.0). Texto original do KLEOS. */\n(window.FALAS_PT=window.FALAS_PT||{}).%s={%s};\n"%(p,",".join(m+":"+json.dumps(u) for m,u in d.items())))
    print(len(o),'personagens',sum(map(len,o.values())),'falas',tot//1024,'KB')
    sys.exit()
import numpy as np, soundfile as sf
from scipy import signal
from kokoro_onnx import Kokoro
SR=24000; quem=sys.argv[1:] or list(F); os.makedirs('saida',exist_ok=True)
import onnxruntime as ort
so=ort.SessionOptions(); so.intra_op_num_threads=2
K=Kokoro.from_session(ort.InferenceSession('modelo/kokoro-v1.0.fp16.onnx',so,providers=['CPUExecutionProvider']),'modelo/voices-v1.0.bin')
rng=np.random.default_rng(7)
def tom(x,st):   # muda tom e corpo juntos (garganta maior), depois recupera a duração por WSOLA do ffmpeg
    r=2**(st/12); sf.write(f't{os.getpid()}.wav',x,SR)
    subprocess.run(['ffmpeg','-v','error','-y','-i',f't{os.getpid()}.wav','-af',f'asetrate={int(SR*r)},aresample={SR},atempo={min(2,max(.5,1/r**.62)):.4f}',f't2{os.getpid()}.wav'],check=True)
    return sf.read(f't2{os.getpid()}.wav')[0]
def sala(x,q,s=1.6):
    n=int(SR*s); ir=rng.normal(size=n)*np.exp(-np.arange(n)/SR*4.2/s*1.6); b,a=signal.butter(2,[180/(SR/2),3800/(SR/2)],'band'); ir=signal.lfilter(b,a,ir); ir/=np.sqrt((ir**2).sum())
    w=signal.fftconvolve(np.r_[x,np.zeros(int(SR*.9))],ir)[:len(x)+int(SR*.9)]; return np.r_[x,np.zeros(int(SR*.9))]+w*q*.55
for p in quem:
    mist,st,vel,fx=V[p]; est=sum(K.get_voice_style(v)*w for v,w in mist.items())
    for m,t in F[p].items():
        if os.environ.get('SO') and m not in os.environ['SO'].split(','): continue
        if m=='entra' and p=='automato' or t.isupper(): t=t.capitalize()
        x,_=K.create(t,voice=est,speed=vel,lang='pt-br' if not EN else 'en-gb' if max(mist,key=mist.get)[0]=='b' else 'en-us'); x=x.astype(float); x=np.trim_zeros(np.where(abs(x)<.004,0,x)); x/=abs(x).max()
        y=tom(x,st)
        if fx.get('coro'):
            z=y.copy()
            for i in range(fx['coro']):
                c=tom(x,st+[3.1,-3.4,5.2,-1.2,1.4][i]); d=int(SR*(.012+.016*i)); c=np.r_[np.zeros(d),c]; L=max(len(z),len(c)); z=np.pad(z,(0,L-len(z)))+np.pad(c,(0,L-len(c)))*(.5 if fx['coro']<3 else .3)
            y=z/abs(z).max()
        if fx.get('sub'):
            s=tom(x,st-12); L=max(len(y),len(s)); b,a=signal.butter(2,500/(SR/2)); y=np.pad(y,(0,L-len(y)))+signal.lfilter(b,a,np.pad(s,(0,L-len(s))))*fx['sub']*1.6
        if fx.get('rouco'):
            q=fx['rouco']; e=np.abs(signal.hilbert(y)); r=np.tanh(y/abs(y).max()*(2+4*q)); y=y*(1-.45*q)+r*.45*q*abs(y).max()*(1+.35*np.sin(2*np.pi*31*np.arange(len(y))/SR))
        if fx.get('sopro'): y=y+rng.normal(size=len(y))*signal.lfilter(*signal.butter(1,12/(SR/2)),abs(y))*fx['sopro']*.35
        if fx.get('escuro'): y=signal.lfilter(*signal.butter(1,5200/(SR/2)),y)
        if fx.get('brilho'): h=signal.lfilter(*signal.butter(2,2600/(SR/2),'high'),y); y=y+h*.5
        if fx.get('eco'): d=int(SR*.24); w=np.zeros(len(y)+3*d); 
        if fx.get('eco'):
            for i,g in enumerate([1,fx['eco'],fx['eco']**2,fx['eco']**3]): w[i*d:i*d+len(y)]+=y*g
            y=w
        y=sala(y,fx.get('sala',.2)); y=np.tanh(y/abs(y).max()*1.7); y/=abs(y).max()/.92
        f=np.nonzero(abs(y)>.012)[0]; y=y[f[0]:f[-1]]; k=int(SR*.12); y[-k:]*=np.linspace(1,0,k)
        sf.write(f'saida/{p}-{m}.wav',y,SR); print(p,m,round(len(y)/SR,2),flush=True)
