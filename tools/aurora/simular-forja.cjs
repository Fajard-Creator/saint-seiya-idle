// node tools/aurora/simular-forja.cjs — p. 57 do documento mestre.
// Os dias são hipóteses de progressão. A produção usa capítulos.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const H=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../../js/core/hefesto.js'),'utf8')+'\nHEFESTO');
const contas=20000;
let seed=15122026;
function sorte(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
function simular(volumes){
 const primeiros=[],somas=[30,60,90].map(dia=>({dia,diretos:0,fundidos:0,custo:0}));
 const faixas=H.pesos.map(t=>t.map((_,i)=>t.slice(0,i+1).reduce((a,b)=>a+b,0)/100));
 for(let n=0;n<contas;n++){
  const inv=new Uint16Array(36);
  let primeiro=91,diretos=0,fundidos=0,custo=0;
  for(let dia=1;dia<=90;dia++){
   const f=Math.min(3,Math.floor((dia-1)/10)),t=faixas[f];
   for(let j=0;j<volumes[f];j++){
    const x=sorte();let r=0;while(r<5&&x>=t[r])r++;
    inv[6*r+Math.floor(sorte()*6)]++;
    if(r===5)diretos++;
   }
   for(let r=0;r<5;r++){
    if(H.niveis[f]<H.capitulos[r])continue;
    for(let k=r*6;k<r*6+6;k++){
     if(inv[k]<=H.quantidades[r])continue;
     custo+=H.custos[r];
     if(sorte()*100>=H.chances[r])continue;
     inv[k]-=H.quantidades[r];inv[k+6]++;
     if(r===4)fundidos++;
    }
   }
   if(diretos+fundidos&&primeiro===91)primeiro=dia;
   if(dia%30===0){
    const m=somas[dia/30-1];m.diretos+=diretos;m.fundidos+=fundidos;m.custo+=custo;
   }
  }
  primeiros.push(primeiro);
 }
 primeiros.sort((a,b)=>a-b);
 const pct=q=>primeiros[Math.ceil(contas*q)-1];
 return {volumes,p10:pct(.1),mediana:pct(.5),p90:pct(.9),ate30:primeiros.filter(x=>x<=30).length/contas,
 medias:somas.map(({dia,diretos,fundidos,custo})=>({dia,diretos:diretos/contas,fundidos:fundidos/contas,custo:custo/contas}))};
}
console.log(JSON.stringify([[13,20,30,43],[25,40,60,85],[38,60,90,128]].map(simular)));
