/* =========================================================
   HERÓIS 3D (v0.21) — o grupo da Ascensão: um herói de cada classe além do Hades.
   Forma 3D por IA gratuita no próprio computador (Hunyuan3D-2mv local, a partir das 4 vistas pintadas pelo Astra),
   esqueleto automático (tools/rigar-heroi.py) e a pintura do jogo projetada no modelo (mesmo material do Hades).
   Cada herói fica em js/data/herois3d/<k>.js (~0,6 MB) e só carrega ao abrir a Ascensão.
   Os ossos têm os mesmos nomes do Hades, então respirar, correr, esquivar, apanhar e cair vêm de hades-anim.js;
   o que muda por ARMA são os golpes, a guarda e as habilidades (POSE_ARMA, abaixo).
   Escalas e tempos são de ajuste visual; números de combate ficam em js/ascensao/grupo3d.js (provisórios).
   ========================================================= */
const HEROIS3D = {
  hades:{cls:'guerreiro', arma:'espada', escala:.82},
  poseidon:{cls:'tanque', arma:'tridente', escala:.85, bracos:.25},
  perseu:{cls:'guerreiro', arma:'espada', escala:.8, bracos:.25},
  hercules:{cls:'tanque', arma:'clava', escala:.88, bracos:.25},
  panaceia:{cls:'curandeiro', arma:'cajado', escala:.78, bracos:.25},
  phaedra:{cls:'assassino', arma:'adagas', escala:.62, bracos:.25},   /* v0.62: o modelo é agachado e vem normalizado à mesma altura dos de pé; .62 ≈ .78 × .8 (como o tam .76 do 2D) */
  thalassa:{cls:'arqueiro', arma:'arco', escala:.79, bracos:.25},
  zeus:{cls:'mago', arma:'cetro', escala:.84, bracos:.25},
  aurelios:{cls:'guerreiro', arma:'montante', escala:.8},
  nyxara:{cls:'mago', arma:'espelho', escala:.79, bracos:.1},   /* v0.66: mesmo caminho local do Aurélios */
  helion:{cls:'guerreiro', arma:'glaive', escala:.8},
  erebos:{cls:'mago', arma:'orbe', escala:.8},
  theron:{cls:'mago', arma:'cajado', escala:.8},
  chloris:{cls:'curandeiro', arma:'cajado', escala:.78},
  leandros:{cls:'tanque', arma:'lanca', escala:.84},
  kallias:{cls:'guerreiro', arma:'espada', escala:.8},
  nikias:{cls:'tanque', arma:'maca', escala:.84},   /* v0.65: 1º herói feito só com ferramentas locais (Wan I2V → Hunyuan3D) */
};
/* quem já tem o arquivo 3D pronto (o Hades vem embutido: modelo-hades.js + rig-hades.js) */
const HEROIS3D_PRONTOS = ['hades','zeus','poseidon','perseu','hercules','panaceia','phaedra','thalassa','aurelios','nyxara','helion','erebos','theron','chloris','leandros','kallias','nikias'];   /* perseu: capa com limite de profundidade (v0.21) — as pernas não grudam mais nela */
const heroi3dPronto = k => HEROIS3D_PRONTOS.includes(k) && !!HEROIS3D[k];
/* Adendo V3.1 (P-E3): o protagonista entra no grupo com a classe e a arma de agora (malha e armadura em protagonista3d.js).
   Sem protagonista criado, HEROIS3D.protagonista é undefined e ele não aparece na escolha do grupo. */
Object.defineProperty(HEROIS3D, 'protagonista', {enumerable:false, get(){
  const p = typeof temProtagonista === 'function' && temProtagonista() ? S.protagonista : null;
  return p ? {cls:p.cls, arma:typeof PA_ARMA === 'object' && PA_ARMA[p.cls] || 'espada', escala:.82, bracos:.12} : undefined; }});
HEROIS3D_PRONTOS.unshift('protagonista');

/* carrega o arquivo do herói e as 4 vistas (imagens); devolve true/false (sem lançar erro) */
function carregarHeroi3D(k){   /* v1.50: primeiro o corpo novo (pele3d.js); se ele falhar, o de antes */
  if (k === 'hades' && typeof hadesNovoCarregar === 'function') return hadesNovoCarregar().then(ok => ok || (typeof pele3dCarregar === 'function' ? pele3dCarregar(k) : false)).then(ok => ok || carregarHeroi3DAntigo(k));
  if (k !== 'protagonista' && heroi3dPronto(k) && typeof pele3dCarregar === 'function') return pele3dCarregar(k).then(ok => ok || carregarHeroi3DAntigo(k));
  return carregarHeroi3DAntigo(k);
}
function carregarHeroi3DAntigo(k){
  if (k === 'hades') return Promise.resolve(typeof MODELO_HADES === 'object');
  if (k === 'protagonista') return typeof carregarProt3D === 'function' && heroi3dPronto(k) ? carregarProt3D().then(ok => !!ok) : Promise.resolve(false);   /* P-E3 */
  if (!heroi3dPronto(k)) return Promise.resolve(false);
  const D0 = window.HEROI3D_DADOS && window.HEROI3D_DADOS[k];
  return (D0 ? Promise.resolve() : loadScript('js/data/herois3d/' + k + '.js')).then(() => {
    const D = window.HEROI3D_DADOS && window.HEROI3D_DADOS[k]; if (!D) return false;
    if (D.imgs) return true;
    return Promise.all(Object.entries(D.vistas).map(([v, src]) => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok([v, i]); i.onerror = erro; i.src = src; })))
      .then(l => { D.imgs = Object.fromEntries(l); return true; });
  }).catch(e => { console.warn('herói 3D não carregou:', k, e && e.message); return false; });
}

/* malha animada do herói (SkinnedMesh com a pintura projetada); imgsHades só para o Hades */
function criarHeroi3D(T, k, imgsHades){
  if (k === 'hades' && typeof hadesNovoCriar === 'function'){ const p = hadesNovoCriar(T); if (p) return p; }
  if (k !== 'protagonista' && typeof pele3dCriar === 'function'){ const p = pele3dCriar(T, k); if (p){ p.userData.rig.abaixa = HEROIS3D[k] && HEROIS3D[k].bracos || 0; return p; } }
  if (k === 'hades') return typeof criarHadesIA === 'function' ? criarHadesIA(T, imgsHades) : null;
  if (k === 'protagonista') return typeof criarProtagonista3DLuta === 'function' ? criarProtagonista3DLuta(T) : null;   /* P-E3 */
  const D = window.HEROI3D_DADOS && window.HEROI3D_DADOS[k]; if (!D || !D.imgs) return null;
  const g = decodificarModeloIA(T, D.modelo), tex = {}, cx = {};
  for (const v of ['frente', 'costas', 'esq', 'dir']){
    const t = new T.Texture(D.imgs[v]); t.encoding = T.sRGBEncoding; t.anisotropy = 4; t.needsUpdate = true; tex[v] = t; cx[v] = caixaDaVista(D.imgs[v], D.alfa);
  }
  if(k==='poseidon'){
    // Alinhar os traços da face à testa e ao nariz sem mover a malha animada.
    const p=g.attributes.pos0;
    for(let i=0;i<p.count;i++){
      const w=T.MathUtils.smoothstep(p.getY(i),1.77,1.91)*T.MathUtils.smoothstep(p.getZ(i),.01,.09);
      p.setX(i,p.getX(i)+.027*w);
    }
  }
  const mat = materialProjetado(T, tex, cx, g.boundingBox, D.alfa);
  const rig = typeof montarRig === 'function' ? montarRig(T, g, D.rig) : null;
  let mesh;
  if (rig) rig.abaixa = HEROIS3D[k] && HEROIS3D[k].bracos || 0;
  if (rig){ mat.skinning = true; mesh = new T.SkinnedMesh(g, mat); mesh.add(rig.ossos[0]); mesh.bind(rig.esq); mesh.frustumCulled = false; mesh.userData.rig = rig; }
  else mesh = new T.Mesh(g, mat);
  mesh.castShadow = true; mesh.userData.heroi = k; mesh.userData.arma = D.arma;
  if(rig && (k==='zeus'||k==='poseidon')) fisionomia(T,mesh,k);
  if(rig && ['zeus','poseidon','perseu','panaceia','hercules'].includes(k))a3Armadura(T,mesh,k);
  if(k==='poseidon' && rig) a3OrnamentosMar(T,rig);
  return mesh;
}

/* ---------- poses por arma ----------
   add(osso, x, y, z) soma rotações (rad) à pose. Convenções (hades-anim.js): osso que aponta para BAIXO (braço,
   perna): x < 0 leva a ponta para a FRENTE, z > 0 para o lado ESQUERDO do herói; osso para CIMA (coluna, cabeça):
   x > 0 inclina para a frente, y > 0 gira para a esquerda. s.k = 0→1 ao longo do golpe; s.t = segundos no estado.
   Quem não define um estado usa o da espada (o do Hades). */
const PA_S = (a, b, k) => { const t = Math.max(0, Math.min(1, (k - a) / (b - a))); return t * t * (3 - 2 * t); };
/* braço que ergue a peça (cajado/cetro/arco) mantendo-a quase em pé: o pulso compensa o ângulo do braço */
function paErguer(add, lado, ang, abre, pulso, on){
  add('braco' + lado, ang * on, 0, (lado === 'E' ? 1 : -1) * abre * on); add('antebraco' + lado, -.25 * on); add('mao' + lado, pulso * on);
}
const POSE_ARMA = {
  /* CLAVA (Hércules): golpes largos e pesados, o corpo inteiro entra no golpe */
  clava:{
    golpe(add, s){
      const k = s.k || 0, ida = PA_S(0, .38, k), bate = PA_S(.38, .56, k), on = 1 - PA_S(.72, 1, k), prep = ida * (1 - bate);
      if (s.combo === 1){   /* varrida de lado, da direita para a esquerda */
        add('coluna', .12 * on, (-.7 * prep + .8 * bate) * on); add('raiz', 0, (-.3 * prep + .35 * bate) * on);
        add('bracoD', (-1.1 * prep - 1.4 * bate) * on, 0, (-1.0 * prep + .4 * bate) * on); add('antebracoD', -.4 * on);
        add('bracoE', (-.6 * prep - .9 * bate) * on, 0, .2 * on); add('antebracoE', -.6 * on);
        add('coxaE', -.25 * on); add('canelaE', .3 * on); add('canelaD', .2 * on);
      } else {              /* de cima para baixo, com as duas mãos (no 3º, salta) */
        add('bracoD', (-2.9 * prep - .55 * bate) * on, 0, -.1 * on); add('bracoE', (-2.6 * prep - .45 * bate) * on, 0, -.35 * prep * on);
        add('antebracoD', -.35 * on); add('antebracoE', -.5 * on);
        add('coluna', (-.32 * prep + .6 * bate) * on); add('cabeca', (-.2 * prep + .15 * bate) * on);
        add('coxaE', -.5 * bate * on); add('coxaD', -.25 * bate * on); add('canelaE', .8 * bate * on); add('canelaD', .55 * bate * on);
        add('capaE1', .3 * bate * on); add('capaD1', .3 * bate * on);
      }
    },
    hab(add, s){   /* Tremor: ergue a clava e bate no chão */
      const t = s.t || 0, sobe = PA_S(0, .3, t) * (1 - PA_S(.34, .46, t)), bate = PA_S(.34, .46, t) * (1 - PA_S(.75, .95, t));
      add('bracoD', -2.9 * sobe - .4 * bate); add('bracoE', -2.6 * sobe - .3 * bate); add('antebracoD', -.3 * sobe); add('antebracoE', -.4 * sobe);
      add('coluna', -.35 * sobe + .7 * bate); add('coxaE', -.7 * bate); add('coxaD', -.5 * bate); add('canelaE', 1.1 * bate); add('canelaD', .9 * bate);
    },
    guarda(add, gd){ add('bracoD', -.35 * gd, 0, -.25 * gd); add('antebracoD', -.6 * gd); add('bracoE', -.25 * gd, 0, .35 * gd); add('antebracoE', -.7 * gd);
      add('coxaE', -.2 * gd); add('canelaE', .35 * gd); add('canelaD', .25 * gd); add('raiz', 0, -.15 * gd); add('coluna', .18 * gd); },
  },
  /* CAJADO (Panaceia): aponta o cajado e lança a luz; cura com o cajado ao alto */
  cajado:{
    golpe(add, s){
      const k = s.k || 0, ida = PA_S(0, .35, k), on = 1 - PA_S(.7, 1, k);
      paErguer(add, 'D', -1.1, .15, .9, ida * on); add('bracoE', -.8 * ida * on, 0, .15 * on); add('antebracoE', -.7 * on);
      add('coluna', (.15 * ida) * on, -.2 * on); add('cabeca', -.05 * on);
    },
    hab(add, s){
      const t = s.t || 0, on = PA_S(0, .25, t) * (1 - PA_S(.8, 1.05, t));
      paErguer(add, 'D', -2.5, .2, .55, on); add('bracoE', -.6 * on, 0, .9 * on); add('antebracoE', -.4 * on); add('coluna', -.18 * on); add('cabeca', -.3 * on);
    },
    esp(add, s){
      const t = s.t || 0, on = PA_S(0, .4, t) * (1 - PA_S(1.05, 1.3, t));
      paErguer(add, 'D', -2.7, .25, .45, on); add('bracoE', -2.4 * on, 0, .3 * on); add('antebracoE', -.3 * on); add('coluna', -.25 * on); add('cabeca', -.35 * on);
    },
    guarda(add, gd){ paErguer(add, 'D', -.45, .1, .4, gd); add('bracoE', -.45 * gd, 0, .1 * gd); add('antebracoE', -.8 * gd); add('coluna', .08 * gd); },
    vitoria(add, k){ paErguer(add, 'D', -2.6, .2, .5, k); add('bracoE', -.5 * k, 0, .8 * k); add('cabeca', -.2 * k); },
  },
  /* CETRO (Zeus): aponta o raio; no golpe forte ergue o cetro e o céu responde */
  cetro:{
    golpe(add, s){
      const k = s.k || 0, ida = PA_S(0, .32, k), on = 1 - PA_S(.68, 1, k);
      const f=ida*on, alto=s.combo===2, volta=s.combo===1;
      paErguer(add,'D',alto?-2.55:volta?-.78:-1.5,volta?-.45:.1,alto?.33:.74,f);
      add('bracoE',(volta?-1.66:alto?-1.08:-.7)*f,0,(alto?.73:.29)*f);
      add('antebracoE',-.34*f);add('raiz',0,(volta?.41:-.2)*f);
      add('coluna',(alto?-.22:.15)*f,(volta?.39:-.29)*f);
      add('coxaE',(alto?-.73:-.28)*f);add('canelaE',(alto?.85:.4)*f);
      add('cabeca',alto?-.16*f:0,volta?-.28*f:.2*f);
      add('capaE1',.39*f);add('capaD1',.43*f);
    },
    hab(add, s){
      const t = s.t || 0, on = PA_S(0, .25, t) * (1 - PA_S(.7, .95, t));
      paErguer(add, 'D', -2.9, .15, .4, on); add('bracoE', -1.0 * on, 0, .6 * on); add('coluna', -.2 * on); add('cabeca', -.3 * on);
      add('capaE1', .45 * on); add('capaD1', .45 * on);
    },
    esp(add, s){
      const t = s.t || 0, on = PA_S(0, .45, t) * (1 - PA_S(1.1, 1.3, t));
      paErguer(add, 'D', -2.9, .3, .35, on); add('bracoE', -2.7 * on, 0, .4 * on); add('coluna', -.3 * on); add('cabeca', -.4 * on);
      add('capaE1', .7 * on, 0, .3 * on); add('capaD1', .7 * on, 0, -.3 * on);
    },
    guarda(add, gd){ paErguer(add, 'D', -.5, .15, .45, gd); add('bracoE', -.3 * gd, 0, .3 * gd); add('antebracoE', -.5 * gd); },
    vitoria(add, k){ paErguer(add, 'D', -2.9, .15, .4, k); add('bracoE', .1 * k, 0, .7 * k); add('cabeca', -.25 * k); },
  },
  /* ARCO (Thalassa): braço esquerdo estica o arco em pé, a mão direita puxa a corda até o rosto e solta */
  arco:{
    golpe(add, s){
      const k = s.k || 0, mira = PA_S(0, .3, k), puxa = PA_S(.15, .5, k) * (1 - PA_S(.55, .62, k)), on = 1 - PA_S(.78, 1, k);
      add('coluna', 0, -.45 * mira * on); add('raiz', 0, -.25 * mira * on); add('cabeca', 0, .55 * mira * on);
      add('bracoE', -1.5 * mira * on, 0, .25 * mira * on); add('antebracoE', -.05 * on); add('maoE', 1.45 * mira * on);
      add('bracoD', (-1.35 * mira) * on, 0, (-.35 - .2 * puxa) * mira * on); add('antebracoD', (-.6 - 1.7 * puxa) * on);
    },
    hab(add, s){   /* Chuva da Maré: mira para o alto */
      const t = s.t || 0, on = PA_S(0, .25, t) * (1 - PA_S(.75, 1, t)), puxa = PA_S(.15, .45, t) * (1 - PA_S(.5, .56, t));
      add('coluna', -.25 * on, -.4 * on); add('cabeca', -.4 * on, .45 * on);
      add('bracoE', -2.3 * on, 0, .2 * on); add('maoE', 1.2 * on); add('bracoD', -2.1 * on, 0, -.3 * on); add('antebracoD', (-.7 - 1.5 * puxa) * on);
    },
    esp(add, s){   /* High Tide Arrow: inclina para trás, puxa a corda até o fim, segura e solta (t ≈ .74) */
      const t = s.t || 0, mira = PA_S(0, .3, t), puxa = PA_S(.15, .62, t) * (1 - PA_S(.72, .78, t)), on = 1 - PA_S(1.0, 1.25, t);
      add('coluna', -.12 * mira * on, -.5 * mira * on); add('raiz', 0, -.3 * mira * on); add('cabeca', .05 * on, .6 * mira * on);
      add('bracoE', -1.55 * mira * on, 0, .25 * mira * on); add('maoE', 1.5 * mira * on);
      add('bracoD', -1.4 * mira * on, 0, (-.35 - .3 * puxa) * mira * on); add('antebracoD', (-.6 - 1.9 * puxa) * on);
      add('coxaE', -.3 * mira * on); add('canelaE', .35 * mira * on); add('canelaD', .25 * mira * on);
    },
    guarda(add, gd){ add('bracoE', -.5 * gd, 0, .15 * gd); add('maoE', .45 * gd); add('bracoD', -.25 * gd, 0, -.1 * gd); add('antebracoD', -.5 * gd); add('coluna', .06 * gd, -.15 * gd); },
    vitoria(add, k){ add('bracoE', -2.6 * k, 0, .2 * k); add('maoE', .9 * k); add('bracoD', .1 * k, 0, -.2 * k); add('antebracoD', -.3 * k); add('cabeca', -.2 * k); },
  },
  /* MONTANTE (Aurélios, v0.65): o espadão descansa no ombro esquerdo; o golpe recolhe, torce e desce em diagonal
     de cima do ombro até a frente; o 3º golpe é um corte horizontal largo com o corpo inteiro */
  montante:{
    golpe(add, s){
      const k = s.k || 0, ida = PA_S(0, .32, k), corte = PA_S(.32, .55, k), on = 1 - PA_S(.7, 1, k), prep = ida * (1 - corte);
      if (s.combo === 2){
        add('coluna', .1 * on, (.6 * prep - .9 * corte) * on); add('raiz', 0, (.2 * prep - .35 * corte) * on);
        add('bracoE', (-.5 * prep - 1.0 * corte) * on, 0, (.3 * prep - .2 * corte) * on); add('antebracoE', (-.3 * prep - .9 * corte) * on);
      } else {
        add('coluna', (-.15 * prep + .38 * corte) * on, (.35 * prep - .3 * corte) * on);
        add('bracoE', (.3 * prep - 1.45 * corte) * on, 0, .25 * prep * on); add('antebracoE', (.25 * prep - 1.1 * corte) * on);
      }
      add('bracoD', -.4 * on, 0, -.2 * on); add('antebracoD', -.5 * on);
      add('coxaE', -.45 * corte * on); add('canelaE', .5 * corte * on); add('canelaD', .3 * corte * on);
    },
    guarda(add, gd){ add('bracoE', -.2 * gd, 0, .1 * gd); add('antebracoE', -.3 * gd); add('bracoD', -.3 * gd, 0, -.15 * gd); add('antebracoD', -.5 * gd); add('coluna', .08 * gd); },
    vitoria(add, k){ add('bracoE', -.7 * k, 0, .4 * k); add('antebracoE', .3 * k); add('cabeca', -.15 * k); add('coluna', -.05 * k); },
  },
  /* ESPELHO (Nyxara, v0.66): a mão direita lança a magia para a frente enquanto a esquerda ergue o espelho de
     obsidiana; o 3º golpe abre os dois braços acima da cabeça */
  espelho:{
    golpe(add, s){
      const k = s.k || 0, ida = PA_S(0, .3, k), solta = PA_S(.3, .5, k), on = 1 - PA_S(.68, 1, k), prep = ida * (1 - solta);
      if (s.combo === 2){
        add('bracoD', (-2.0 * ida - .4 * solta) * on, 0, -.35 * on); add('antebracoD', -.3 * on);
        add('bracoE', (-1.0 * ida - .3 * solta) * on, 0, .25 * on); add('maoE', .4 * on); add('coluna', (-.15 * prep + .12 * solta) * on); add('cabeca', -.25 * on);
      } else {
        add('bracoD', (-.5 * prep - 1.35 * solta) * on, 0, (.35 * prep - .1 * solta) * on); add('antebracoD', (-1.1 * prep + .9 * solta) * on);
        add('bracoE', -.35 * on, 0, .1 * on); add('maoE', .3 * on); add('coluna', (-.08 * prep + .15 * solta) * on, (.2 * prep - .2 * solta) * on);
      }
    },
    guarda(add, gd){ add('bracoD', -.5 * gd, 0, -.1 * gd); add('antebracoD', -.45 * gd); add('bracoE', -.2 * gd); add('maoE', .2 * gd); add('coluna', .05 * gd); },
    vitoria(add, k){ add('bracoE', -1.1 * k, 0, .2 * k); add('maoE', .5 * k); add('bracoD', -.3 * k, 0, -.4 * k); add('cabeca', -.2 * k); },
  },
  /* GLAIVE (Hélion, v0.66): arma de duas mãos colada ao corpo — o golpe vem do tronco e das pernas (estocada com o
     passo à frente; o 3º é uma varrida com a cintura), os braços só empurram; assim a capa sobre o braço não estica */
  glaive:{
    golpe(add, s){
      const k = s.k || 0, ida = PA_S(0, .3, k), vai = PA_S(.3, .52, k), on = 1 - PA_S(.68, 1, k), prep = ida * (1 - vai);
      if (s.combo === 2){
        add('raiz', 0, (.45 * prep - .7 * vai) * on); add('coluna', .1 * on, (.3 * prep - .45 * vai) * on);
        add('bracoD', -.3 * vai * on); add('bracoE', -.25 * vai * on); add('coxaD', -.3 * vai * on); add('canelaD', .4 * vai * on);
      } else {
        add('coluna', (-.12 * prep + .3 * vai) * on, (.25 * prep - .15 * vai) * on); add('raiz', 0, (.15 * prep - .1 * vai) * on);
        add('bracoD', (.15 * prep - .45 * vai) * on); add('antebracoD', -.15 * vai * on); add('bracoE', (.1 * prep - .4 * vai) * on);
        add('coxaE', -.55 * vai * on); add('canelaE', .45 * vai * on); add('canelaD', .35 * vai * on);
      }
    },
    guarda(add, gd){ add('coxaE', -.25 * gd); add('canelaE', .35 * gd); add('canelaD', .25 * gd); add('coluna', .1 * gd, .1 * gd); add('bracoD', -.1 * gd); add('bracoE', -.1 * gd); },
    vitoria(add, k){ add('coluna', -.08 * k); add('cabeca', -.2 * k); add('bracoE', -.2 * k); },
  },
  /* LANÇA (Leandros, v0.68): parede de escudo — o braço do escudo fica firme diante do corpo (o escudo de couro é
     enorme e mexê-lo rasga a malha), a estocada sai do braço direito, do ombro e do passo; o 3º é um empurrão de escudo */
  lanca:{
    golpe(add, s){
      const k = s.k || 0, ida = PA_S(0, .3, k), vai = PA_S(.3, .5, k), on = 1 - PA_S(.66, 1, k), prep = ida * (1 - vai);
      if (s.combo === 2){
        add('coluna', (-.1 * prep + .25 * vai) * on, (-.2 * prep + .15 * vai) * on); add('raiz', 0, -.1 * vai * on);
        add('coxaE', -.6 * vai * on); add('canelaE', .5 * vai * on); add('canelaD', .4 * vai * on);
      } else {
        add('bracoD', (.35 * prep - .7 * vai) * on, 0, .1 * vai * on); add('antebracoD', (-.5 * prep + .35 * vai) * on);
        add('coluna', (-.05 * prep + .15 * vai) * on, (.18 * prep - .2 * vai) * on);
        add('coxaE', -.4 * vai * on); add('canelaE', .35 * vai * on); add('canelaD', .25 * vai * on);
      }
    },
    guarda(add, gd){ add('coxaE', -.3 * gd); add('canelaE', .4 * gd); add('canelaD', .3 * gd); add('coluna', .12 * gd); add('bracoD', .1 * gd); },
    vitoria(add, k){ add('bracoD', -1.6 * k, 0, -.2 * k); add('antebracoD', -.4 * k); add('cabeca', -.2 * k); },
  },
  /* MAÇA COM ESCUDO-TORRE (Nikias, v0.69): o escudo fica firme como na lança; a maça sobe por cima do ombro e desce
     num golpe curto e pesado; o 3º é o mesmo empurrão de escudo da lança */
  maca:{
    golpe(add, s){
      if (s.combo === 2) return POSE_ARMA.lanca.golpe(add, s);
      const k = s.k || 0, ida = PA_S(0, .32, k), cai = PA_S(.32, .5, k), on = 1 - PA_S(.66, 1, k), prep = ida * (1 - cai);
      add('bracoD', (-1.5 * prep - .35 * cai) * on, 0, -.2 * prep * on); add('antebracoD', (-.7 * prep + .2 * cai) * on);
      add('coluna', (-.1 * prep + .3 * cai) * on, (.2 * prep - .15 * cai) * on);
      add('coxaE', -.35 * cai * on); add('canelaE', .35 * cai * on); add('canelaD', .3 * cai * on);
    },
    guarda(add, gd){ POSE_ARMA.lanca.guarda(add, gd); },
    vitoria(add, k){ POSE_ARMA.lanca.vitoria(add, k); },
  },
  /* ADAGAS (Phaedra): cortes rápidos alternando as mãos; o 3º cruza as duas lâminas */
  adagas:{
    golpe(add, s){
      const k = s.k || 0, ida = PA_S(0, .28, k), corte = PA_S(.28, .5, k), on = 1 - PA_S(.66, 1, k), prep = ida * (1 - corte);
      if (s.combo === 2){
        add('bracoD', (-2.2 * prep - .8 * corte) * on, 0, (-.5 * prep + .45 * corte) * on); add('bracoE', (-2.2 * prep - .8 * corte) * on, 0, (.5 * prep - .45 * corte) * on);
        add('antebracoD', -.5 * on); add('antebracoE', -.5 * on); add('coluna', (-.2 * prep + .5 * corte) * on);
        add('coxaE', -.5 * corte * on); add('canelaE', .7 * corte * on); add('canelaD', .5 * corte * on);
      } else {
        const L = s.combo === 1 ? 'E' : 'D', o = s.combo === 1 ? 'D' : 'E', sg = s.combo === 1 ? 1 : -1;
        add('coluna', .15 * on, (sg * .55 * prep - sg * .6 * corte) * on); add('raiz', 0, (sg * .2 * prep - sg * .25 * corte) * on);
        add('braco' + L, (-1.0 * prep - 1.3 * corte) * on, 0, (sg * .9 * prep - sg * .3 * corte) * on); add('antebraco' + L, (-.7 * prep - .1 * corte) * on);
        add('braco' + o, -.5 * on, 0, -sg * .3 * on); add('antebraco' + o, -.9 * on);
        add('coxa' + L, -.35 * on); add('canela' + L, .45 * on); add('canela' + o, .25 * on);
      }
    },
    guarda(add, gd){ add('bracoD', -.6 * gd, 0, -.2 * gd); add('antebracoD', -.9 * gd); add('bracoE', -.6 * gd, 0, .2 * gd); add('antebracoE', -.9 * gd);
      add('coxaE', -.35 * gd); add('coxaD', -.2 * gd); add('canelaE', .6 * gd); add('canelaD', .45 * gd); add('raiz', 0, -.25 * gd); add('coluna', .3 * gd); },
    vitoria(add, k){   /* lâminas cruzadas diante do rosto, base baixa, olhar por cima delas */
      add('bracoD', -1.25 * k, 0, .5 * k); add('bracoE', -1.25 * k, 0, -.5 * k); add('antebracoD', -1.1 * k); add('antebracoE', -1.1 * k);
      add('coxaE', -.3 * k); add('canelaE', .45 * k); add('canelaD', .3 * k); add('raiz', 0, -.2 * k); add('coluna', .12 * k, .1 * k); add('cabeca', -.05 * k); },
  },
};
/* ORBE (Érebo, v0.67): a conjuração do espelho com o braço direito mais contido (manga larga: não esticar) e o
   tronco entrando mais — a mão direita lança, a esquerda ergue o orbe de sombra */
POSE_ARMA.orbe = (() => { const E = POSE_ARMA.espelho, f = (add, m) => (o, x = 0, y = 0, z = 0) => {
  const q = o === 'bracoD' || o === 'antebracoD' ? .55 : o === 'coluna' ? 1.4 : 1; add(o, x * q * m, y * q * m, z * q * m); };
  return {golpe:(add, s) => E.golpe(f(add, 1), s), guarda:(add, gd) => E.guarda(f(add, 1), gd), vitoria:(add, k) => E.vitoria(f(add, 1), k)}; })();
