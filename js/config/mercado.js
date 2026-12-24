/* =========================================================
   MERCADO DA ÁGORA (v0.17 — PDF §17 e §18)
   Cinco seções bem separadas: Grátis · Recursos (dracmas/diamantes ganhos jogando) · Diamantes (moeda
   premium) · Passe (temporada, assinatura e pacotes) · Visual (cosméticos).
   Cada produto mostra arte, conteúdo, quantidade, preço, moeda, disponibilidade e para que serve.
   Sem "de/por" inventado, sem cronômetro de urgência, sem escassez falsa; o que é sorteado mostra as chances.
   Só se vende o que já tem uso no jogo (a Poção de vida ainda não tem, então saiu do Mercado).
   DINHEIRO REAL: só COMPRA SIMULADA, claramente identificada — nada é cobrado e nada é creditado.
   Pagamento real exige backend seguro, validação de recibo, proteção contra compra duplicada, política de
   reembolso, conformidade local e aprovação explícita do dono do jogo. Nenhum segredo fica no front-end.
   TODOS os preços, quantidades, limites e durações são PROVISÓRIOS, para aprovação (docs/MONETIZACAO.md).
   rw: mesma tabela de recompensa da Central (darRecompensas/textoRw).
   lim.por: diario | semanal | mensal | temporada | conta.
   ========================================================= */
const MERCADO = {
  secoes:[
    {id:'gratis', n:'Grátis', ic:'🎁', d:'Presentes sem custo. A oferenda diária renova todo dia e a semanal toda segunda.'},
    {id:'recursos', n:'Recursos', ic:'⚒', d:'Itens de jogo pagos com dracmas ou diamantes que você ganha jogando.'},
    {id:'diamantes', n:'Diamantes', ic:'💎', d:'Moeda premium comprada com dinheiro real. Nesta versão a compra é só uma SIMULAÇÃO.'},
    {id:'passe', n:'Passe', ic:'📜', d:'Passe de temporada, assinatura mensal e pacotes de conveniência com limite. Proposta, em SIMULAÇÃO.'},
    {id:'visual', n:'Visual', ic:'✦', d:'Cosméticos: só mudam a aparência. Nenhum atributo, alcance ou visibilidade em combate muda.'},
  ],
  produtos:[
    /* ---------- grátis ---------- */
    {id:'g-diaria', sec:'gratis', n:'Oferenda diária', arte:'icones/dracma', rw:{gold:3000, mats:{minerio:5}}, preco:{gratis:0}, lim:{n:1, por:'diario'},
      para:'Um reforço de dracmas e minério para quem passa na Ágora todo dia.'},
    {id:'g-semanal', sec:'gratis', n:'Oferenda semanal', arte:'icones/baumat', rw:{bauMat:1, gems:30}, preco:{gratis:0}, lim:{n:1, por:'semanal'},
      para:'Materiais de evolução variados e alguns diamantes, uma vez por semana.'},
    /* ---------- recursos (moedas do jogo) ---------- */
    {id:'r-bau-eq', sec:'recursos', n:'Baú de equipamentos', arte:'icones/bau-eq', rw:{bau_eq:1}, preco:{gold:4000}, lim:{n:5, por:'diario'},
      para:'3 equipamentos convencionais aleatórios para vestir a equipe.', sorte:'bau_eq'},
    {id:'r-minerio', sec:'recursos', n:'Minério de bronze', arte:'icones/minerio', rw:{mats:{minerio:20}}, preco:{gold:2500}, lim:{n:3, por:'diario'}, para:'mat:minerio'},
    {id:'r-afiar', sec:'recursos', n:'Pedras de Afiar', arte:'icones/afiar', rw:{mats:{afiar:3}}, preco:{gold:3000}, lim:{n:3, por:'diario'}, para:'mat:afiar'},
    {id:'r-selo', sec:'recursos', n:'Selos Arcanos', arte:'icones/selo', rw:{mats:{selo:2}}, preco:{gold:3500}, lim:{n:2, por:'diario'}, para:'mat:selo'},
    {id:'r-cristal', sec:'recursos', n:'Cristal de Ascensão', arte:'icones/cristal', rw:{mats:{cristal:1}}, preco:{gold:60000}, lim:{n:3, por:'semanal'}, para:'mat:cristal'},   /* v1.30 PROVISÓRIO */
    {id:'r-essencia', sec:'recursos', n:'Essência elemental', arte:'icones/essencia', rw:{mats:{essencia:5}}, preco:{gems:150}, lim:{n:2, por:'diario'}, para:'mat:essencia'},
    {id:'r-pergaminho', sec:'recursos', n:'Pergaminhos de XP', arte:'icones/pergaminho', rw:{mats:{pergaminho:3}}, preco:{gems:90}, lim:{n:3, por:'diario'}, para:'mat:pergaminho'},
    {id:'r-baumat', sec:'recursos', n:'Baú de Materiais', arte:'icones/baumat', rw:{bauMat:1}, preco:{gems:200}, lim:{n:1, por:'diario'},
      para:'Materiais de evolução sorteados (3 sorteios).', sorte:'bauMat'},
    /* ---------- moeda premium (dinheiro real: SIMULADO) ---------- */
    {id:'d-60', sec:'diamantes', n:'Bolsa de diamantes', arte:'mercado/dia-1', gems:60, preco:{brl:4.90}},
    {id:'d-320', sec:'diamantes', n:'Punhado de diamantes', arte:'mercado/dia-2', gems:320, preco:{brl:24.90}},
    {id:'d-1000', sec:'diamantes', n:'Cofre de diamantes', arte:'mercado/dia-3', gems:1000, preco:{brl:74.90}},
    {id:'d-2100', sec:'diamantes', n:'Ânfora de diamantes', arte:'mercado/dia-4', gems:2100, preco:{brl:149.90}},
    {id:'d-3400', sec:'diamantes', n:'Arca de diamantes', arte:'mercado/dia-5', gems:3400, preco:{brl:229.90}},
    {id:'d-7000', sec:'diamantes', n:'Tesouro do Templo', arte:'mercado/dia-6', gems:7000, preco:{brl:449.90}},
    /* ---------- passe, assinatura e pacotes (dinheiro real: SIMULADO) ---------- */
    {id:'p-passe', sec:'passe', n:'Passe da Glória', arte:'mercado/passe', preco:{brl:34.90}, lim:{n:1, por:'temporada'}, passe:true,
      cont:'Trilha premium da temporada (28 dias, 30 níveis). A trilha grátis é de todos.',
      para:'Mais recompensas por jogar a temporada: recursos e cosméticos exclusivos da temporada. Nenhum herói nem poder exclusivo.'},
    {id:'p-bencao', sec:'passe', n:'Bênção de Héstia', arte:'mercado/assinatura', preco:{brl:19.90}, lim:{n:1, por:'mensal'},
      cont:'300 💎 na hora + 60 💎 por dia ao entrar no jogo, por 30 dias (até 2.100 💎).',
      para:'Assinatura mensal de conveniência. Sem renovação automática nesta proposta; dias perdidos ficam guardados por até 7 dias no Correio.'},
    {id:'p-forja', sec:'passe', n:'Pacote da Forja', arte:'mercado/pacote-forja', rw:{mats:{lingote:10, brasa:20, refino:10}}, preco:{brl:14.90}, lim:{n:1, por:'mensal'},
      para:'Materiais da armadura exclusiva. Os mesmos caem na Central jogando; o pacote só adianta (limite mensal).'},
    {id:'p-iniciante', sec:'passe', n:'Pacote do Iniciante', arte:'mercado/pacote-iniciante', rw:{gold:50000, mats:{pergaminho:10, minerio:40, afiar:5}}, preco:{brl:9.90}, lim:{n:1, por:'conta'},
      para:'Ajuda nos primeiros capítulos. Uma vez por conta.'},
    /* ---------- visual (cosméticos) ---------- */
    {id:'v-obsidiana', sec:'visual', n:'Moldura de Obsidiana', arte:'mercado/moldura-obsidiana', moldura:'obsidiana', preco:{gems:480},
      para:'Moldura do retrato do perfil (topo da tela e perfil). Só aparência.'},
    {id:'v-louro', sec:'visual', n:'Moldura de Louros', arte:'mercado/moldura-louro', moldura:'louro', preco:{gems:480},
      para:'Moldura do retrato do perfil (topo da tela e perfil). Só aparência.'},
    {id:'v-tempestade', sec:'visual', n:'Moldura da Tempestade', arte:'mercado/moldura-tempestade', moldura:'tempestade', preco:{gems:680},
      para:'Moldura do retrato do perfil (topo da tela e perfil). Só aparência.'},
    {id:'v-brasas', sec:'visual', n:'Rastro de Brasas', arte:'mercado/rastro-brasas', previa:true, preco:{gems:680},
      para:'Efeito alternativo do golpe básico. Mesmo alcance e mesmo dano; só muda o brilho.'},
    {id:'v-gelo', sec:'visual', n:'Rastro Celeste', arte:'mercado/rastro-gelo', previa:true, preco:{gems:680},
      para:'Efeito alternativo do golpe básico. Mesmo alcance e mesmo dano; só muda o brilho.'},
    {id:'v-sombra', sec:'visual', n:'Rastro Violeta', arte:'mercado/rastro-sombra', previa:true, preco:{gems:680},
      para:'Efeito alternativo do golpe básico. Mesmo alcance e mesmo dano; só muda o brilho.'},
    {id:'v-salao', sec:'visual', n:'Salão: Noite de Tempestade', arte:'mercado/tema-tempestade', previa:true, preco:{gems:980},
      para:'Decoração alternativa do lobby (céu, luz e braseiros).'},
    {id:'v-coruja', sec:'visual', n:'Emblema da Coruja', arte:'mercado/emblema-coruja', previa:true, preco:{gems:280},
      para:'Emblema exibido no perfil, ao lado do nickname.'},
  ],
  /* trilha do Passe da Glória (PROPOSTA; o progresso ainda não é contado nesta versão).
     Pontos do passe viriam das missões diárias e da Central. Grátis sempre relevante; premium soma recursos e cosméticos. */
  passe:{dias:28, niveis:30,
    gratis:n => n % 10 === 0 ? {bilhetePers:1} : n % 5 === 0 ? {bauMat:1} : n % 2 ? {gold:4000} : {mats:{minerio:10}},
    premium:n => n === 10 ? {cosmetico:'Rastro de Brasas (versão da temporada)'} : n === 20 ? {cosmetico:'Emblema da Coruja'} : n === 30 ? {cosmetico:'Moldura da temporada (animada)'}
      : n % 3 === 0 ? {gems:40} : n % 2 ? {mats:{refino:2}} : {mats:{brasa:3}},
  },
  /* o que o Mercado NUNCA vende (§18) — aparece na nota "Como funciona" */
  nunca:['Heróis ou cartas exclusivos de quem paga', 'Poder que não exista no jogo grátis', 'Tentativas ilimitadas ou atalhos que pulem conteúdo essencial',
    'Vantagem competitiva por cosmético (atributo, alcance, visibilidade)'],
};
/* molduras pintadas vendidas no Visual (entram no sistema de molduras do perfil; ri = raio interno da arte) */
const MOLDURAS_LOJA = {
  obsidiana:{n:'Obsidiana Prateada', img:'mercado/moldura-obsidiana', ri:.65},
  louro:{n:'Louros de Ouro', img:'mercado/moldura-louro', ri:.56},
  tempestade:{n:'Coroa da Tempestade', img:'mercado/moldura-tempestade', ri:.52},
};
