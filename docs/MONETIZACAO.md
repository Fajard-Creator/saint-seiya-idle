# KLEOS — Proposta de monetização sem pay-to-win (PDF §17 e §18)

Versão do jogo: v0.17. **Tudo aqui é proposta.** Preços, quantidades, limites e durações aguardam a sua aprovação.

## Situação nesta versão

- O **Mercado da Ágora** tem 5 seções separadas: Grátis, Recursos, Diamantes, Passe e Visual.
- **Grátis** e **Recursos** funcionam de verdade. Recursos se compram com dracmas ou diamantes ganhos jogando, com limite por dia ou por semana.
- **Diamantes** e **Passe** custam dinheiro real e estão **só em simulação**:
  - o fluxo é revisar, depois "Simular pagamento", depois o recibo `SIM-AAAAMMDD-NNNN`;
  - nada é cobrado e nada é creditado;
  - nenhum dado de pagamento é pedido;
  - não há integração de pagamento no código. Um teste automático garante isso.
- **Visual**:
  - as 3 molduras pintadas do perfil já se compram com diamantes do jogo e aparecem no avatar e no perfil;
  - os rastros de golpe, o tema do salão e o emblema aparecem como **prévia**, ainda sem venda.
- Itens sorteados mostram as chances na ficha do produto. O Baú de equipamentos e o Baú de Materiais leem as mesmas tabelas usadas na abertura.
- A Poção de vida ainda não tem uso no jogo, então **saiu do Mercado**. Só se vende o que tem uso.

## Princípios

1. Pagar nunca é necessário para competir nem para concluir conteúdo.
2. O que se compra com dinheiro também se consegue jogando, só que mais devagar. As exceções são os cosméticos e a moeda premium.
3. Nunca se vende:
   - herói ou carta exclusivos de quem paga;
   - poder que não exista no jogo grátis;
   - tentativas ilimitadas;
   - atalho que pule conteúdo essencial;
   - cosmético que mude atributo, alcance ou visibilidade.
4. Transparência:
   - preço real e moeda sempre visíveis;
   - conteúdo e quantidade sempre visíveis;
   - chances visíveis quando há sorteio;
   - limite e condições sempre visíveis.
5. Sem pressão:
   - nenhum preço "de/por" inventado;
   - nenhum cronômetro de urgência;
   - nenhuma escassez falsa;
   - nenhum obstáculo criado para forçar gasto.

## Catálogo proposto (valores provisórios)

### Moeda premium (dinheiro real)

| Pacote | Diamantes | Preço | 💎 por R$ 1 |
|---|---|---|---|
| Bolsa de diamantes | 60 | R$ 4,90 | 12,2 |
| Punhado de diamantes | 320 | R$ 24,90 | 12,9 |
| Cofre de diamantes | 1.000 | R$ 74,90 | 13,4 |
| Ânfora de diamantes | 2.100 | R$ 149,90 | 14,0 |
| Arca de diamantes | 3.400 | R$ 229,90 | 14,8 |
| Tesouro do Templo | 7.000 | R$ 449,90 | 15,6 |

- Os pacotes maiores rendem um pouco mais, e o valor aparece em "💎 por R$ 1", sem selo de "bônus".
- Referência: 1 bilhete de personagem custa 300 💎.
- O Punhado (R$ 24,90) dá cerca de 1 invocação.

### Passe da Glória (temporada)

- Preço: R$ 34,90 por temporada.
- Duração: 28 dias, alinhada à rotação de 28 dias do pool permanente.
- 30 níveis.
- A **trilha grátis** vale para todos e continua relevante:
  - dracmas e minério;
  - Baús de Materiais;
  - 3 bilhetes de personagem.
- A **trilha premium** acrescenta:
  - 360 💎;
  - materiais da armadura (Pedras de Refino e Brasas);
  - 3 cosméticos da temporada: rastro de golpe, emblema e moldura animada.
- Nenhum herói nem poder exclusivo.
- Os pontos do passe viriam das missões diárias e da Central. **O progresso ainda não é contado.** Isso fica para depois da aprovação.

### Bênção de Héstia (assinatura mensal)

- Preço: R$ 19,90 por 30 dias.
- Rende 300 💎 na hora mais 60 💎 por dia ao entrar no jogo, até 2.100 💎. Isso equivale a cerca de 7 bilhetes de personagem por mês.
- Sem renovação automática nesta proposta.
- Os dias perdidos ficam guardados por até 7 dias no Correio, para não punir quem não entra todo dia.

### Pacotes de conveniência (com limite)

| Pacote | Conteúdo | Preço | Limite |
|---|---|---|---|
| Pacote da Forja | 10 Lingotes Divinos, 20 Brasas Eternas, 10 Pedras de Refino | R$ 14,90 | 1 por mês |
| Pacote do Iniciante | 50.000 dracmas, 10 Pergaminhos de XP, 40 Minérios de bronze, 5 Pedras de Afiar | R$ 9,90 | 1 por conta |

### Cosméticos (diamantes do jogo)

| Item | Preço | Situação |
|---|---|---|
| Moldura de Obsidiana / de Louros | 480 💎 cada | à venda (funciona) |
| Moldura da Tempestade | 680 💎 | à venda (funciona) |
| Rastro de Brasas / Celeste / Violeta (efeito do golpe básico) | 680 💎 cada | prévia |
| Salão: Noite de Tempestade (decoração do lobby) | 980 💎 | prévia |
| Emblema da Coruja (perfil) | 280 💎 | prévia |

## Impacto acumulado da aceleração paga (estimativa inicial)

- **Pacote da Forja:** cerca de 0,7 dia de Conquista do Vale. Com 3 vitórias de 3★ por dia, a Conquista rende cerca de 15 Lingotes e 12 Pedras de Refino. O pacote só adianta um pouco e tem limite mensal.
- **Bênção de Héstia mais o Passe premium:** cerca de 2.460 💎 por mês, ou cerca de 8 bilhetes. A pity de 10/40/120 vale para todos, e o pool permanente recebe os heróis sazonais a cada 28 dias. Isso mantém a rota grátis viável.
- **Antes de aprovar:** medir o ganho mensal de diamantes de quem joga sem pagar e de quem compra tudo, usando o simulador econômico (`js/core/simulacao.js`). Um alvo sugerido é que gastar o máximo não passe de 2× a velocidade do jogador grátis dedicado.

## O que falta para pagamento real

Pagamento real **não** está implementado e exige:

1. um backend seguro;
2. a validação do recibo na loja (Google Play, App Store ou gateway web);
3. proteção contra compra duplicada (ID de transação único, já usado nas compras de bilhete);
4. uma política de reembolso;
5. conformidade com a lei local (impostos e proteção ao consumidor);
6. a sua **aprovação explícita**.

Nenhum segredo ou chave pode ficar no front-end.

## Para aprovação

1. Preços em R$ e quantidades de cada pacote de diamantes.
2. O preço do Passe, os 30 níveis das duas trilhas e a fonte dos pontos do passe.
3. O valor e as regras da Bênção de Héstia: diamantes por dia e guarda de 7 dias no Correio.
4. O conteúdo e o limite dos pacotes da Forja e do Iniciante.
5. Os preços dos cosméticos e quais prévias viram produto.
6. Os limites diários do Mercado de Recursos e o conteúdo das oferendas grátis.
