import sys,json,urllib.request,concurrent.futures as cf,os
UA={'User-Agent':'asset-fetch/1.0'}
def get(u,p):
    if os.path.exists(p) and os.path.getsize(p)>0: return 'ok'
    for k in range(3):
        try:
            d=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=120).read();os.makedirs(os.path.dirname(p),exist_ok=True);open(p,'wb').write(d);return len(d)
        except Exception as e: err=str(e)
    return 'ERRO '+err
def hdr(n,res='1k'): return get(f'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/{res}/{n}_{res}.hdr',f'hdr{res[:-1]}/{n}.hdr')
def files(n):
    p=f'ph/f_{n}.json'
    get(f'https://api.polyhaven.com/files/{n}',p);return json.load(open(p))
def tex(n,maps=('Diffuse',),res='1k'):
    f=files(n);r=[]
    for m in maps:
        if m in f:
            u=f[m][res]['jpg']['url'];r.append(get(u,f'tex{res[:-1]}/{n}__{m}.jpg'))
        else: r.append('sem '+m+' '+','.join(f)[:120])
    return r
def model(n,res='1k'):
    f=files(n)['gltf'][res]['gltf'];r=[get(f['url'],f'mod/{n}/{n}.gltf')]
    for k,v in f['include'].items(): r.append(get(v['url'],f'mod/{n}/{k}'))
    return r
if __name__=='__main__':
    op=sys.argv[1];L=sys.argv[2:];kw={}
    if ':' in op: op,res=op.split(':');kw={'res':res}
    fn={'hdr':hdr,'tex':tex,'texn':lambda n,**k:tex(n,('Diffuse','nor_gl','Rough','AO','Displacement'),**k),'model':model}[op]
    with cf.ThreadPoolExecutor(8) as ex:
        for n,r in zip(L,ex.map(lambda n:fn(n,**kw),L)):
            if 'ERRO' in str(r) or 'sem ' in str(r): print(n,str(r)[:200])
