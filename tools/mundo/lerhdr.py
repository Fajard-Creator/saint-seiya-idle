import numpy as np,cv2,os
def ler(p):
    im=cv2.imread(p,cv2.IMREAD_UNCHANGED);return im[...,::-1].astype(np.float32)
def aces(x):
    x=np.maximum(x,0);return np.clip((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0,1)
def srgb(x): return np.where(x<=.0031308,x*12.92,1.055*np.power(np.maximum(x,1e-9),1/2.4)-.055)
def lin(x): return np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4)
