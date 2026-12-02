/* =========================================================
   MODELOS 3D — registro orientado a dados
   Cada personagem com modelo avançado tem uma entrada aqui. Hoje só o Hades
   (personagem-piloto). Para expandir: adicionar a entrada, o construtor
   procedural (opcional) e o arquivo .glb; o resto do sistema é reutilizado.
   ========================================================= */
const GLTF_LOADER_URL = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js';
const GLTF_EXPORTER_URL = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/exporters/GLTFExporter.js';

/* estados da máquina de animação (iguais para modelo procedural e .glb) */
const ANIM_ESTADOS = ['idle', 'walk', 'run', 'attack', 'skill', 'dodge', 'hit', 'death', 'revive', 'victory'];
const ANIM_NOMES = {idle:'Parado', walk:'Caminhar', run:'Correr', attack:'Ataque', skill:'Habilidade', dodge:'Esquiva', hit:'Dano', death:'Morte', revive:'Ressurreição', victory:'Vitória'};

/* peças separadas do modelo (nomes iguais aos nós esperados no .glb) */
const PECAS_3D = {
  corpo:'Corpo', rosto:'Rosto', cabelo:'Cabelo', regalia:'Regalia (cabeça)', peitoral:'Peitoral', ombreiras:'Ombreiras',
  bracadeiras:'Braçadeiras', manoplas:'Manoplas', cintura:'Cintura', grevas:'Grevas', botas:'Botas',
  asas:'Asas', capa:'Capa', espada:'Espada', aura:'Aura',
};

const MODELOS_3D = {
  hades:{
    /* caminho do modelo profissional quando existir (ex.: 'assets/hades/hades.glb'); null = usa o procedural */
    glb:null,
    procedural:'hades',
    status:'provisorio', /* o procedural NÃO é o resultado gráfico definitivo (ver docs/ASSETS-HADES.md) */
    nomes:{armadura:'Regalia do Eclipse Eterno', espada:'Lâmina do Último Eclipse'}, /* nomes provisórios */
    alturaM:2.25,
    paleta:{ /* paleta inicial aprovada no prompt v0.8 */
      obsidiana:'#101218', negroAzul:'#171C28', grafite:'#252D38', aco:'#48545F', prata:'#A9B7C2', prataLum:'#DCE5EA',
      verde:'#66D6C2', vinho:'#6A1020', carmesim:'#C51F36', rubro:'#FF3D39', pele:'#E9E5EC', cabelo:'#0A0B10',
    },
    pecas:Object.keys(PECAS_3D),
    /* peça de cabeça: existe no sistema de armadura, mas a exibição é opcional */
    pecasOcultasPadrao:[],
    /* clipes esperados no .glb para cada estado */
    clipes:{idle:'Idle', walk:'Walk', run:'Run', attack:'Attack', skill:'Skill', dodge:'Dodge', hit:'Hit', death:'Death', revive:'Revive', victory:'Victory'},
    /* ossos esperados no rig do .glb (nome interno → nome no arquivo) */
    ossos:{quadril:'Hips', coluna:'Spine', peito:'Chest', pescoco:'Neck', cabeca:'Head',
      bracoD:'UpperArm.R', antebracoD:'LowerArm.R', maoD:'Hand.R', bracoE:'UpperArm.L', antebracoE:'LowerArm.L', maoE:'Hand.L',
      coxaD:'UpperLeg.R', canelaD:'LowerLeg.R', peD:'Foot.R', coxaE:'UpperLeg.L', canelaE:'LowerLeg.L', peE:'Foot.L',
      asaD:'Wing.R', asaE:'Wing.L', capa:'Cape.Root', espada:'Sword'},
    /* escala das asas por contexto (evita obstruir aliados no lobby/batalha) */
    escalaAsas:{visualizador:1, percurso:.82, lobby:.6},
  },
};
const temModelo3D = cid => !!MODELOS_3D[cid];

/* iluminação por contexto (o visualizador usa; o Percurso usa 'combate' como referência) */
const ILUMINACAO_3D = {
  tela:     {n:'Tela individual', fundo:['#0b0d14', '#1b2130'], chave:['#fff4e8', 1.6], preench:['#9fb4d8', .5], recorte:['#9cc8ff', 2.6], amb:.22, exp:1.0, bloom:.4, env:1.0},
  lobby:    {n:'Lobby',           fundo:['#14110d', '#2c241a'], chave:['#ffd9a8', 1.5], preench:['#8a9cc0', .45], recorte:['#b8d4ff', 2.0], amb:.28, exp:1.05, bloom:.35, env:.9},
  combate:  {n:'Combate',         fundo:['#0d0a0c', '#2a1216'], chave:['#ffe2c8', 1.4], preench:['#7c8fb0', .4],  recorte:['#ff6a5a', 2.4], amb:.2, exp:.95, bloom:.55, env:.85},
  invocacao:{n:'Invocação',       fundo:['#05060a', '#10261f'], chave:['#e6fff8', 1.3], preench:['#66d6c2', .6],  recorte:['#66d6c2', 3.0], amb:.16, exp:1.0, bloom:.75, env:.8},
  pecas:    {n:'Visualização de peças', fundo:['#101318', '#262d38'], chave:['#ffffff', 1.9], preench:['#c8d4e4', .7], recorte:['#dce5ea', 1.8], amb:.35, exp:1.05, bloom:.2, env:1.2},
};

/* carregamento opcional dos utilitários glTF (mesma versão do motor) */
async function loadGLTFTools(exporter){
  await loadThree();
  if (!THREE.GLTFLoader) await loadScript(GLTF_LOADER_URL);
  if (exporter && !THREE.GLTFExporter) await loadScript(GLTF_EXPORTER_URL);
}
/* Cria o modelo do personagem: tenta o .glb configurado e cai para o procedural.
   Retorna sempre a mesma interface: {root, fxRoot, pecas, ossos, anim, update(dt, ctx), mostrarPeca(id, on), dispose(), origem} */
async function criarModelo3D(cid, opt = {}){
  const d = MODELOS_3D[cid]; if (!d) throw new Error('personagem sem modelo 3D: ' + cid);
  const url = opt.glb !== undefined ? opt.glb : d.glb;
  if (url){
    try { await loadGLTFTools(); const gltf = await carregarGLTF(url); return embrulharGLTF(THREE, gltf, cid, opt); }
    catch (e){ console.warn(`modelo .glb de ${cid} indisponível, usando o procedural:`, e.message); }
  }
  return criarModeloProcedural(cid, opt);
}
function criarModeloProcedural(cid, opt = {}){
  const d = MODELOS_3D[cid];
  if (d.procedural === 'hades') return criarHades3D(THREE, opt);
  throw new Error('sem construtor procedural para ' + cid);
}
function carregarGLTF(fonte){
  return new Promise((res, rej) => {
    const ld = new THREE.GLTFLoader();
    if (typeof fonte === 'string') ld.load(fonte, res, undefined, e => rej(new Error('falha ao carregar ' + fonte)));
    else ld.parse(fonte, '', res, e => rej(e instanceof Error ? e : new Error('glb inválido')));
  });
}
/* Adapta um glTF (rig + clipes) à interface usada pelo jogo */
function embrulharGLTF(T, gltf, cid, opt = {}){
  const d = MODELOS_3D[cid], root = new T.Group(), fxRoot = new T.Group();
  root.add(gltf.scene);
  const pecas = {}, ossos = {};
  gltf.scene.traverse(o => {
    if (o.isMesh){ o.castShadow = o.receiveShadow = true; }
    for (const p of d.pecas) if (o.name && o.name.toLowerCase().startsWith(p)) (pecas[p] = pecas[p] || []).push(o);
    for (const k in d.ossos) if (o.name === d.ossos[k] || o.name === k) ossos[k] = o;
  });
  const mixer = new T.AnimationMixer(gltf.scene), acoes = {};
  for (const e of ANIM_ESTADOS){ const clip = T.AnimationClip.findByName(gltf.animations, d.clipes[e]); if (clip) acoes[e] = mixer.clipAction(clip); }
  const UMA_VEZ = ['attack', 'skill', 'dodge', 'hit', 'death', 'revive', 'victory'];
  let atual = null, estado = null;
  const anim = {
    estado:() => estado,
    definir(e, o = {}){
      if (e === estado && !o.reiniciar) return; estado = e;
      const a = acoes[e] || acoes.idle; if (!a) return;
      a.reset(); a.setLoop(UMA_VEZ.includes(e) ? T.LoopOnce : T.LoopRepeat); a.clampWhenFinished = true;
      if (atual && atual !== a) a.crossFadeFrom(atual, o.fade != null ? o.fade : .2, false); a.play(); atual = a;
    },
    atualizar(dt, o = {}){ if (o.k != null && atual && UMA_VEZ.includes(estado)){ atual.time = o.k * atual.getClip().duration; mixer.update(0); } else mixer.update(dt); },
    clipes:Object.keys(acoes),
  };
  anim.definir('idle');
  const mostrarPeca = (id, on) => (pecas[id] || []).forEach(o => o.visible = on);
  (d.pecasOcultasPadrao || []).forEach(p => mostrarPeca(p, false));
  return {root, fxRoot, pecas, ossos, anim, origem:'glb', mats:[], update(dt, ctx){ anim.atualizar(dt, ctx || {}); }, mostrarPeca,
    marcadores:{}, dispose(){ root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => m.dispose()); }); }};
}
