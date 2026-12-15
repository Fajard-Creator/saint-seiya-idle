"""Alvorada e Marcha dos Seis. Síntese aditiva, sem amostras externas.
Execute a partir da raiz com Python, numpy, scipy e ffmpeg."""
from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import fftconvolve
rate=32000
tau=2*np.pi
rng=np.random.default_rng(138)
ciclo=[(38,45,53,60),(34,41,50,57),(41,48,57,64),(36,43,52,62),
       (38,45,53,60),(31,38,46,57),(34,41,50,60),(33,40,49,55)]
canto=[[74,77,76,72],[69,70,74,72],[69,72,77,81],[79,76,74,72],
       [74,81,79,77],[74,70,69,67],[65,70,72,74],[76,73,69,76]]
def compor(epico):
 beat=.51 if epico else .69
 fim=int(beat*4*32*rate)
 mix=np.zeros((2,fim+rate*10))
 def voz(inicio,dur,nota,vol,cor,pan=0):
  a=int(inicio*beat*rate)
  s=dur*beat
  t=np.arange(int(rate*s))/rate
  f=440*2**((nota-69)/12)
  ph=tau*t*f
  env=np.clip((s-t)/min(s*.44,.32),0,1)
  if cor=='lira':
   y=(np.sin(ph)+.34*np.sin(2.003*ph)+.18*np.sin(3.012*ph)*np.exp(-9*t))*np.exp(-3.55*t)*np.minimum(1,t*350)
  elif cor=='pele':
   y=(np.sin(ph+12*(1-np.exp(-27*t)))+.4*np.sin(1.593*ph)*np.exp(-9*t)+.22*rng.normal(size=len(t))*np.exp(-47*t))*np.exp(-5*t)*np.minimum(1,t*310)
  elif cor=='sopro':
   ph+=.25*np.sin(32*t)*np.minimum(1,t*1.8)
   y=(np.sin(ph)+.21*np.sin(2*ph)+.08*np.sin(3*ph)+.015*rng.normal(size=len(t)))*np.minimum(1,t*7)
  else:
   y=0
   for offset in [-.003,0,.002]:
    arg=ph*(1+offset)+.23*np.sin(31*t+offset*290)+rng.random()*tau
    for h in range(1,10):
     amp=(.34+1.6*np.exp(-((h*f-560)/145)**2)+.89*np.exp(-((h*f-930)/112)**2)) if cor=='coro' else 1
     y+=np.sin(arg*h)*amp/(3*h**1.4)
   y*=np.minimum(1,t/(.42 if cor=='coro' else min(.23,s*.25)))*(.84+.16*np.sin(4*t))
  mix[:,a:a+len(t)]+=np.array([[1-pan],[1+pan]])*y*env*vol
 for b in range(32):
  i=b%8;m=b//8;start=b*4
  acorde=ciclo[i];base=acorde[0]
  for j,p in enumerate(acorde):
   voz(start,4.64,p,.21 if j==0 else .125,'arco',-.38+j*.22)
   if j and (m!=0 or i>3):voz(start+.1,4.62,p+12,.078,'coro',.4-j*.24)
  if epico:
   for j in range(8):
    voz(start+.5*j,.49,base+[12,12,19,12,24,19,12,19][j],.235 if j in (0,3,6) else .142,'arco',-.28)
   for j in [0,1.5,2] + ([2.75,3.5] if b%2 else []):
    voz(start+j,1.65,31 if not j else 39,.64 if not j else .37,'pele',.16*np.sin(j*3))
  for j,k in enumerate([1,2,3,2,1,3,2,3]):
   if epico and j%2:continue
   voz(start+j*.5,2.3,acorde[k]+12+(12 if j==5 else 0),.095 if epico else .165,'lira',.34*(-1)**k)
  if i!=7 or m!=3:
   for j,(pos,dur) in enumerate([(0,1.52),(1.5,.6),(2,1.16),(3,1.12)]):
    if (m==0 and j==1) or (i%2 and j==3):continue
    voz(start+pos,dur,canto[i][j]-(12 if epico else 0),.165,'arco' if epico else 'sopro',.12)
 for c in mix:
  imp=rng.normal(size=rate*3)*np.exp(-np.arange(rate*3)/rate*2.24)
  imp[:int(.023*rate)]=0
  c+=.43*fftconvolve(c,imp/np.linalg.norm(imp))[:len(c)]
 mix[:,:len(mix[0])-fim]+=mix[:,fim:]
 mix=mix[:,:fim];mix=np.tanh(mix/np.std(mix)*.23)*.88
 destino=Path('assets/audio/trilhas')/('marcha.mp3' if epico else 'alvorada.mp3')
 subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(rate),'-ac','2','-i','-','-b:a','96k',str(destino)],input=mix.T.astype('<f4').tobytes(),check=True)
for epico in [False,True]:compor(epico)
