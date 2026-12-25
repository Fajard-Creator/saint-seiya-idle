# KLEOS · retomada do PR 1

Base d1e39cf (v1.07). Trabalhar na branch kleos/qa-inicio-v108. O checkpoint 0e657dd passou no GitHub Actions, execução 50682954036. Para obter a revisão exata incluindo este arquivo, consultar o HEAD remoto. Não substituir main nem publicar automaticamente.

## Reproduzir

Usar checkout com js, css, tests, tools e assets de runtime. O fluxo .github/workflows/kleos.yml lista as pastas necessárias. A suíte usa perfil temporário do Chromium. Com Python 3.12 em ambiente virtual, executar na raiz

```sh
git fetch origin
git log -1 origin/kleos/qa-inicio-v108
python -m pip install playwright==1.51.0
python -m playwright install --with-deps chromium
python tests/checkpoint.py
python tools/build_web.py
python -m http.server 8214 --bind 127.0.0.1 --directory .build/web
```

Num segundo terminal com o mesmo ambiente

```sh
export KLEOS_ENTRY=http://127.0.0.1:8214/
python tests/checkpoint.py
mkdir -p .build/capturas
CAPTURAS=.build/capturas python tests/ascensao_web.py
ESCALAS=1,3,.025 python tests/combate_p0.py
```

A variável CHROMIUM aceita o executável local. Ensaios locais com Chromium 131 e SwiftShader. Sem medição física. A CI usa a versão do navegador empacotada pelo Playwright. Nenhuma despesa adicional autorizada. Não há medidor de créditos semanais na sessão.

## Entregas e decisões

- Save de produção mantém a chave original. Acesso com ?qa=1 usa kleos-qa-v1. Contas antigas não têm seus itens ou heróis removidos. A escolha provisória de seis heróis de nível 1 garante malhas 3D disponíveis. Uma arma comum, moedas zeradas e a oferta de boas-vindas no correio. Preservados bilhetes de ECO.inicial e prévias sem XP da Ascensão.
- Catálogo web de 25.377.282 para 42.470 bytes de JS e 336 imagens servidas separadamente. Publicar a pasta .build/web inteira apenas após aprovação. index.html na origem e dist legado permanecem com imagens embutidas. A redução do JS não mede rede total. A malha de monstros de 1.967.567 bytes agora carrega na entrada do modo.
- Recuperação de WebGL volta ao menu, sem retomar a luta perdida. Testados indisponibilidade e evento sintético de perda. A fundação acompanha o raio dos templos. Torso sólido, material de lava no gigante da Caçada. Permanecem a escala de Hipérion e as diferenças de tema da v1.07.
- 36 casos selecionados passaram antes e depois da separação de contas e no pacote HTTP. Testes adicionais de perfil e de entrada 3D nos templos 1, 12 e 60. Os chefes foram acessados diretamente na arena. O ensaio de combate percorre o Templo 1 inteiro em AUTO, sem renderizar cada quadro. Multiplicadores de HP e ataque são experimentais. Passo de CPU exclui renderização, logo não mede FPS.

## Teste com flanqueamento e mira móvel

| HP e ataque | Golpes iniciados / concluídos | Dano recebido | Abates | Resultado | CPU p50 / p95 em ms |
|---|---|---|---|---|---|
| 1× | 53 / 15 | 4647 | 64 | Vitória em 156,43 s | 0,3 / 0,9 |
| 3× | 33 / 10 | 2921 | 64 | Vitória em 101,54 s | 0,2 / 0,7 |
| 0,025× | 8 / 6 | 348 | 0 | Derrota em 9,07 s | 0,3 / 1,5 |

## Próximas ações para Claude

1. Conferir CI do último commit. Comparar com a sessão anterior ao flanqueamento (56/21 golpes no time normal). Classificar preparações canceladas por morte, quebra de postura e interrupção. Repetir com várias sementes e comando manual antes de alterar dificuldade. Tentativas menos conclusões não equivalem a interrupções. A amostra anterior em 0,12× esgotou 7200 passos sem resultado. Investigar cura e reviver da curandeira. Testar suporte e invocador com limites de população.
2. Medir tempos de quadro, memória, aquecimento e controles físicos no iPhone 15 e no Galaxy Book3. Emular 844×390 não comprova 60 FPS. Revisar granulação dos heróis e o contato do punho de Hipérion. Verificar vitória, recompensas e retorno no 12.
3. Validar transições dos sete arcos, save antigo com heróis de teste, economia 30/60/90 dias e Phaedra. Ainda faltam a suíte completa, leitura detalhada dos anexos históricos do mestre e aceite visual.
4. Rollback antes da integração por fechamento do PR. Após integração reverter os commits do lote em ordem inversa, sem excluir localStorage. Não copiar a chave de QA para a normal.

## Continuação de 21/12 · sacerdote

Depois de disparar um orbe, o sacerdote pode curar um aliado comum abaixo de 68% de vida a até 7 m. A cura de 16% tem preparação de 1,18 s e falha se o alvo morrer ou sair de 8 m. A elite a partir do Templo 3 prioriza uma única invocação de esqueleto com aviso de 1,55 s. A invocação só ocorre abaixo de dez vivos e duas criaturas invocadas, com nova verificação no contato. Valores experimentais.

O ensaio web passou nos templos 1, 12 e 60 com testes controlados de cancelamento, cura, invocação e teto de criaturas. No Templo 1, ESCALAS=1,.025 registrou vitória em 160,08 s com 64 abates e derrota em 9,07 s sem desbloqueio. O contador de ações agora inclui rituais. Separar dano, cura, invocações e cancelamentos na próxima medição. Comparar com a base eb39625 em várias sementes e verificar o encontro natural com elite no arco de Cronos antes de ajustar números.

## AUTO e investidas · 21/12

PR 2 integrado em adf4155. Agora o AUTO considera o poder dos heróis de pé e sorteia cada esquiva uma vez por herói e ameaça. Com seis heróis no Chromium em simulação de passos fixos, T12 nível 10 semente 178 venceu em 446 s (acima dos 420 s da estrela). T13 nível 12 venceu em 359 e 376 s nas sementes 178 e 179 e perdeu em 215 s na 180. Amostra pequena, sem medição de FPS.

Neste lote uma investida só conta como acerto se algum alvo perdeu vida. Testar a tontura no controle manual e repetir as três sementes após a correção. Executar na raiz, com Playwright e Chromium instalados, variando SEMENTE de 178 a 180.

    TEMPLO=13 NIVEL=12 ESCALAS=1 SEMENTE=178 PASSOS=21000 python tests/combate_p0.py

Comparar o número de ataques concluídos e a sobrevivência antes de ajustar o equilíbrio. Ainda faltam medições físicas e revisão visual.

## 1.09 · carregamento e troca de aplicativo

Base 3f8b890. A publicação usa o catálogo externo com as mesmas 336 imagens do catálogo embutido. Para atualizar as imagens, execute `python tools/build_web.py --sync` e versione assets/img e js/data/catalogo-web.js. O build normal confere os bytes. Preserve o arquivo embutido usado pelo PowerShell. Corrigida a resolução dos caminhos com ?v no PowerShell, ainda sem execução no Windows.

Teste local de abertura em Chromium com cache frio, 844×390, servidor Python sem compressão, fontes externas bloqueadas. Na amostra de 1,5 s após load, Resource Timing registrou 31.445.685 → 7.636.385 bytes de recursos, 170 → 190 requisições e 30.145.129 → 4.810.317 bytes de scripts. Não equivale a tráfego medido no Pages ou desempenho no iPhone. Todas as imagens decodificadas. 36/36 verificações antes e depois, WebGL nos templos 1/12/60. Entradas descartadas ao ocultar a aba e contagem do próximo templo suspensa enquanto oculta.

Na raiz, servir com python -m http.server 8215 --bind 127.0.0.1 e definir KLEOS_ENTRY=http://127.0.0.1:8215/ e CHROMIUM com o caminho do navegador. Executar python tests/carga_web.py, python tests/toque_web.py, python tests/checkpoint.py e python tests/ascensao_web.py. O teste de toque simula a visibilidade e força o resultado para verificar pagamento único e recarga. Não representa vitória manual.

Pendências em ordem

1. Validar combate manual completo e retomada no aparelho. Verificar troca de aba durante vitória e o tempo da estrela no Templo 12.
2. Medir a silhueta da Phaedra no mesmo plano e revisar os sete arcos.
3. Repetir economia com progressão de 30/60/90 dias e validar refino e reforja.
4. Para desfazer a entrega, reverter o merge da 1.09 sem alterar localStorage.

### Phaedra na 1.09

Comparação com a função de retratos do jogo no Chromium, mantendo 120 × 170 por figura e a mesma linha de chão.

![Antes](phaedra-antes.png)
![Depois](phaedra-depois.png)

Amostra na entrada do Templo 1 após dez passos de 1/30 s, usando boneTransform nos vértices e descontando a posição vertical do grupo. São unidades da cena incluindo acessórios, sem conversão antropométrica. A escala 3D já representa a postura. Corrigido o enquadramento da arte de corpo inteiro, mantendo a âncora dos pés em y=169 e a altura da pose em 76% da referência. Os retratos de rosto e a malha permanecem intactos.

| Herói | Base | Topo |
|---|---:|---:|
| Phaedra | 0,002 | 1,392 |
| Kallias | −0,004 | 1,818 |
| Leandros | −0,018 | 1,964 |
| Hélion | −0,051 | 1,818 |
| Theron | −0,020 | 1,758 |
| Hades | −0,045 | 1,827 |

Ainda verificar os apoios em corrida e a diferença de perspectiva na formação.

## 22/12 · PR 7 e economia

O teste do protagonista falhou por ausência de assets/img no checkout parcial. Corrigido em 23edbf9. O lote inclui o carregamento 1.09 e a altura de Phaedra.

Execute na raiz com Playwright e Chromium instalados, usando CHROMIUM para selecionar o executável. Para reproduzir, rode python tests/economia_90d.py. Foram 100 perfis por cenário, sementes 1000 a 1099, seis heróis e duas coletas AFK de 12 h por dia sujeitas ao limite do jogo. As vitórias de História são presumidas e avançam o capítulo a cada 30 fases. O cenário não verifica se o poder basta para vencer. Usa recompensas reais de História e AFK, equipa por itemPower, tenta uma fusão por tipo e raridade com sobras, um refino e uma reforja por dia quando possíveis. Não inclui compras, eventos coletados, outras atividades ou gastos opcionais com nível. Poder é a soma de charPower. Percentis indicados em ordem P10 / P50 / P90.

| Vitórias/dia | Primeira Primeva, dia | Poder D30 | Poder D60 | Poder D90 |
|---|---|---|---|---|
| 3 | 50 / >90 / >90 | 13959 / 14197 / 14444 | 15666 / 16179 / 16781 | 17319 / 18033 / 18697 |
| 8 | 22 / 43 / >90 | 15839 / 16258 / 16728 | 17961 / 18657 / 19216 | 19377 / 20172 / 20848 |

A saída 91 significa ausência até o fim da observação. A mediana de 30 dias não foi atingida. Próximo passo econômico é contabilizar atividades e baús gratuitos e validar ritmo de capítulos com equipes reais antes de alterar os pesos. O teste não altera a economia publicada.

## 1.10 · esquiva e contra-ataque

Base ffe6316. O botão de esquiva consulta o mesmo cálculo de proximidade e tempo da esquiva perfeita. O botão de ataque mostra o tempo restante do contra-ataque pelo relógio da partida. Não foram alteradas as janelas de dano ou os atributos. A checagem impede consumir duas vezes a mesma ameaça.

Em Chromium com toque emulado (844 × 390), tests/toque_web.py posiciona uma área de teste junto ao líder no Templo 1 e aciona o controle do jogo. Verifica recarga, aviso, contra-ataque, limpeza do contador e duas ameaças simultâneas. O cenário é controlado. Repetir em iPhone 15 contra a varredura do Templo 12 e conferir a legibilidade com a barra do chefe. Próximo lote deve rever o tempo da estrela em combate manual. Reverter o merge da 1.10 para desfazer este lote.

![Janela de esquiva](esquiva110.jpg)
![Contra-ataque disponível](contra110.jpg)

## 1.11 · apresentação em combate

Base 432532f. Encostas agora compartilham vértices e interpolam iluminação e cores. Os pórticos receberam golas e ornamentos em relevo no lote original. A pintura dos heróis usa normais filtradas e luz de recorte. Seis sombras de contato usam uma malha instanciada, independente do mapa de sombras.

![Entrada anterior](ascensao111-antes0.jpg)
![Entrada atual](ascensao111-final0.jpg)
![Combate](ascensao111-final1.jpg)
![Passagem](ascensao111-final3.jpg)

Captura no Chromium com SwiftShader em 844 × 390, seis heróis, AUTO, Templo 1. Execute python tests/captura_grafica.py com CHROMIUM configurado e OUT como prefixo de arquivo. Após 20 passos, a entrada passou de 85 chamadas e 279226 triângulos para 86 e 280678. Compare a entrada, pois a sequência aleatória dos combates pode divergir ao gerar objetos 3D. Estes valores não medem FPS.

Passaram 36 verificações e tests/ascensao_web.py nos templos 1, 12 e 60. Revisar granulação residual nos aliados em movimento e medir tempo de quadro no aparelho. Não há malhas novas de heróis neste lote. Para reverter, desfazer o merge da 1.11 sem alterar o save.

## Ascensão 1.12 · leitura da luta no Templo 37

Base ca0db15. A câmera sobe ao entrar na arena ou ao encontrar inimigos a menos de oito metros. Em campo aberto, volta ao percurso depois que o último alvo se afasta onze metros. A câmera solar e as introduções mantêm a direção própria. O zoom e a vibração diminuem durante a luta. Ajustamos luz de recorte à distância, rastros dos aliados, selo, barreira e faixa de habilidades. Pedras e ruínas laterais usam a altura interpolada dos triângulos da encosta. Sem alterações no save, nos tempos de dano ou na formação.

Antes, versão 1.11

![Antes](ascensao112-antes.jpg)

Depois, versão 1.12

![Depois](ascensao112-depois.jpg)

Para reproduzir no Chromium com SwiftShader, defina CHROMIUM e execute `TEMPLO=37 OUT=/tmp/templo python tests/captura_grafica.py`. Quadro 1 após 85 passos, 844 × 390, AUTO com seis heróis e Kallias na liderança. As capturas vêm do jogo local com perfil descartável. A partida real pode variar. Neste quadro a versão 1.12 renderizou 89 chamadas e 295835 triângulos. O teste de navegador agora verifica a direção da câmera e a projeção dos seis personagens no Templo 37.

Pendências para o próximo lote

- Medir FPS e temperatura em aparelho físico, em AUTO ×2 com Hades. A simulação em passos fixos não mede FPS.
- Rever granulação residual das malhas, legibilidade das fileiras traseiras junto à barra inferior, passagem dos pórticos e junção da estrada com a escada. Conferir também os avisos durante a Quimera.
- Manter as referências anteriores do projeto e reverter apenas o merge da 1.12 em caso de regressão.

Validação local concluída com 36/36 verificações, WebGL nos templos 1, 37, 12 e 60, build HTTP e controles de toque, teclado, pausa e suspensão.

## Ascensão 1.13 · clava, Hidra e movimentos das criaturas

Base c59b11c. Referência de ritmo pedida pelo jogador, Priston Tale. As animações são próprias do KLEOS. O Ciclope das Ruínas e a criatura comum usam a mesma malha original articulada pelo peito, ombro e punho. A marca de dano fica à frente da criatura, presa ao chão ao começar o golpe. Saia para o lado enquanto ela ergue a arma. Removidos arremesso de pedra e salto do chefe. O contrapeso é o alcance menor. Reavaliar o equilíbrio da luta em contas mais avançadas.

A máscara da mão e da arma depende da ordem dos vértices de ciclope em modelos-monstros.js. Ela foi calculada por corte mínimo nas arestas da malha abaixo de 1,45, separando o cabo da coxa. Ao trocar a malha, recalcular a máscara e conferir a costura e a ponta da arma no contato.

![Ciclope em preparação](ascensao113-q2-1.jpg)
![Ciclope no contato](ascensao113-q2-2.jpg)

A Hidra de Lerna ganhou outra distribuição dos sete pescoços, chifres centrais, membranas laterais, olhos iluminados e uma cauda contínua. A malha isolada passou de 31370 para 29356 triângulos, ainda em um desenho por passe. Cada cabeça mantém a mandíbula e a cadeia de ossos independentes.

![Entrada da Hidra](ascensao113-q4-0.jpg)

Lobo, autômato e harpia agora reagem nos ossos conforme o lado do golpe. A preparação antecipa o contato da mordida, do machado e das garras. As passadas terrestres de criaturas com pernas acompanham a distância percorrida. O teste de marcha compara o mesmo deslocamento a velocidades e frequências diferentes.

### Reprodução

Em Chromium com SwiftShader e perfil descartável, defina CHROMIUM como o caminho do navegador. Execute na raiz

- `python tests/checkpoint.py` para os 36 testes gerais.
- `python tests/ascensao_web.py` para os templos 1, 37, 12 e 60. Inclui direção do impacto, contato da clava de ambas as variantes, contagem de cabeças, enquadramento e controles de regressão de Hipérion e Encélado.
- `python tests/captura_guardioes.py` para os templos 2 e 4. O teste salta à última arena com seis heróis em AUTO, sem alterar o save do usuário.
- `QUADROS=/tmp/guardioes python tests/captura_guardioes.py` para a sequência de vídeo. Grave a 15 quadros por segundo a partir de %03d.jpg. São dois passos de simulação de 1/30 por quadro exportado. A sequência captura o canvas WebGL sem HUD HTML nem áudio. A cadência do arquivo não mede o desempenho do aparelho.

Pendências. Medir tempo por quadro e aquecimento em iPhone físico. Conferir em retrato a clava do Ciclope colossal e oclusão por efeitos dos aliados. Rever a junção das pernas com a cauda da Hidra e transições de derrota. O lote não consumiu créditos de geração. Para reverter, desfazer o merge da 1.13.

[Captura WebGL de 6,4 segundos](ascensao113.mp4) · 844 × 390. Passaram 36 verificações gerais, quatro testes específicos de movimentos, WebGL nos templos 1, 37, 12 e 60 e controle por toque no build HTTP.

## Ascensão 1.14 · Hidra e Ciclope

Partida da main 1096c2f. Para retomar, confira primeiro o último merge e PRs abertos. As instruções históricas da 1.07 no topo já foram superadas.

- A Hidra alterna bote central, três mandíbulas em um flanco, cinco a sete disparos de veneno e golpe circular com a cauda. A direção do atacante seleciona a reação de uma cabeça. Ainda é uma aproximação angular, sem colisores individuais. O mesmo evento de área mantém a esquiva e o dano na chegada. Interromper o preparo com quebra de postura impede o disparo.
- O Ciclope comum e o guardião alternam dois golpes verticais e uma varredura por ciclo de três. A varredura usa cone frontal. O cálculo de dano ainda usa a área sinalizada.
- LOD dos heróis móveis considera profundidade na câmera, altura do buffer e zoom. Margem de 9 px para alternar. Reduzidos cortes pintados e impactos secundários de aliados.
- Chromium com SwiftShader, tela virtual de 844 × 390. Testes com python tests/checkpoint.py, python tests/ascensao_web.py e python tests/toque_web.py no servidor HTTP do build. O teste do Templo 37 inclui os dois portes de Ciclope, os quatro ataques da Hidra, trajetória após disparo e histerese do LOD.
- [Antes](ascensao113-q4-0.jpg) · [Depois](hidra114.jpg) · [Clava](clava114.jpg) · [Veneno](veneno114.jpg). Capturas WebGL em passos fixos. Para reproduzir a varredura em tests/captura_guardioes.py, iniciar cicloClava em 1. Para isolar o veneno, usar um herói em manual no Templo 4, chefe com sequencia em 2 e avançar 13 passos após entrar em atq. A imagem isolada permite ver os disparos sem interrupção pela equipe. Não mede FPS.

Próximo lote. Conferir no iPhone 15 a estabilidade com a equipe de seis e o custo do LOD em tela de alta densidade. Revisar transparência dos aliados sobrepostos, oclusão do aviso sobre as cabeças e alcance visual da cauda em relação ao círculo. Expandir animações de arma para a investida e o machado do Minotauro. Conferir o lobo e os apoios de voo da Harpia. Manter o Gigante original na fase 60. Reversão por revert do merge da 1.14.

## Ascensão 1.15 · Minotauro da escadaria

Base 7055bd3, merge do PR 12. A seleção de investida e a possibilidade de segunda carga após a mudança de fase continuam. Os golpes curtos alternam machado vertical, corte horizontal em cone e pisão em círculo. O esqueleto acompanha o relógio da marca. Na carga, o movimento de 0,4 s percorre a faixa descontando a projeção dos chifres. A colisão considera o avanço efetivo de cada intervalo e registra cada herói uma só vez. A parede da arena pode limitar o deslocamento.

[Seis poses no Templo 37](minotauro115.jpg). Inspeção WebGL com câmera lateral de teste, sem HUD, com preparo a 74% e 40 ms após o início do ataque. A sequência isola o rig e não representa uma partida nem uma medição de FPS.

A regressão do Templo 37 em tests/ascensao_web.py verifica tronco, braço, perna e contato único na investida. Repita também os casos v0.41 e v0.14 de tests/testes.js no perfil de QA para checar altura da arma e encadeamento. No Chromium local passaram seis casos de movimento incluindo esses dois, os 36 gerais e o teste HTTP de toque, pausa e recompensa.

Ainda falta validar em hardware móvel e em arenas estreitas, revisar a ponta da lâmina em alvos baixos, aplicar o mesmo controle de contato aos outros inimigos e estudar a oclusão dos efeitos e a transparência dos heróis no Templo 37. A lâmina usa a área marcada, sem colisão por triângulo. Para reverter, desfazer apenas o merge da 1.15.

## Ascensão 1.16 · Formação e leitura no Templo 37

Base 3f0f97d, após PR 13. Verificar a main e os PRs em andamento antes de continuar. As entregas 1.14 e 1.15 passaram no CI, foram integradas e tiveram HTML e scripts conferidos no Pages.

- Afastamento determinístico quando os heróis ocupam a mesma coordenada, com até três passagens sobre os pares. A posição do líder fica preservada em relação aos aliados. Corrigir altura, corpo e aura no mesmo passo após colisões mantém a elevação de saltos.
- Ajuste da mistura entre vistas da pintura e da luz em figuras distantes. A amostra no Templo 37 mostrou os seis materiais opacos com escrita de profundidade. Forçar malha completa ainda deixava ruído visível. A causa em aparelho físico continua em investigação.
- Menos brilho e menor área de impactos aditivos em grupo. Comparação WebGL com semente 106, 100 passos de 1/30 em AUTO, seis heróis e tela de 844 × 390. [Antes](templo37-115.jpg) · [Depois](templo37-116.jpg). A contagem de pixels acima de 96% em escala de cinza nos PNG originais caiu de 2849 para 1540. A repetição local da 1.16 produziu PNG idêntico. Reproduzir com python tests/captura_templo37.py e ImageMagick com -colorspace Gray -threshold 96%. O teste mede clarões nesse quadro, sem extrapolação para FPS.
- Passaram 36 verificações gerais, seis testes específicos de movimento, os quatro templos WebGL e toque via HTTP. Uma amostra independente do Templo 37 registrou 98 chamadas e 305846 triângulos. O custo varia com a câmera, o LOD e os personagens ativos.

Pendências para a próxima sessão. Testar iPhone 15 por sessão prolongada, alternar presets e observar resolução real, temperatura e tempo de quadro. Rever silhuetas e textura das seis armaduras, assentamento das pedras nas bordas do Templo 37 e avisos de habilidades sobre chefes. Priorizar a sincronização de salto e contato do lobo e o mergulho da harpia. Reverter apenas o merge da 1.16 se necessário.

## v1.17 · Identificação da versão

Base b085790, após o PR 14. O README e o histórico de desenvolvimento ainda começavam na v1.07. Ambos agora apontam para a versão pública e resumem os últimos lotes. Configurações → Geral usa a mesma versão da abertura. tests/checkpoint.py confere as duas telas. Nas próximas publicações, atualizar os parâmetros de versão em index.html e as notas nos dois documentos.

Esta publicação não altera as lutas. A próxima prioridade artística são os chefes da Ascensão, em particular a anatomia do tronco da Hidra, o encaixe dos sete pescoços, os membros de apoio e a transição para a cauda. Conferir o resultado de frente e de perfil na câmera de combate.

## v1.18 · Identidade dos sete colossos

Base e24aaf8. Decisão confirmada pelo Alessandro em 22/12/2026. Preservar a ordem da Ascensão, com Encélado no 60. São 12 templos por capítulo, incluindo o chefe no último. A Caçada guia a aparência. O tamanho de Hipérion é a referência visual e a janela do núcleo é compartilhada.

- A seleção mostra a pintura correta, o elemento e o nome do domínio. O caminho usa o tom do chefe final em vez da cor do guardião intermediário.
- formas-titas.js usa as pinturas locais da Caçada em malhas de seção variável. Tifão ganhou chifres e serpentes. Équidna ganhou coroa, cabelos e garras. O Kraken usa tentáculos que acompanham o ataque e o selo. Hecatonquiro tem cinco cabeças e seis braços, com os dois dianteiros ativos na colisão. Cronos voltou a mostrar a armadura sob o manto. Hipérion e o Gigante do Etna mantêm seus modelos.
- Os padrões marcados de Tifão, Kraken, Encélado, Équidna e Hecatonquiro variam com o elemento. Mantidas a foice, a quebra de postura, as vulnerabilidades e a progressão do save.
- Comparativos WebGL da 1.17 à esquerda e da 1.18 à direita. [Cronos, Tifão e Kraken](titas118-a.jpg) e [Encélado, Équidna e Hecatonquiro](titas118-b.jpg). Encélado é controle de preservação. Captura com python tests/captura_titas.py em perfil descartável, saltando direto para a arena e avançando 100 passos a 1/30. Não é medida de FPS.
- Testes locais em Chromium 133 com SwiftShader. Passaram 36 verificações gerais, nove casos de domínio, quatro templos WebGL, toque no build HTTP e abertura dos sete encontros com verificação do núcleo. As amostras dos sete chefes variaram entre 58 e 87 chamadas de desenho. Não houve medição em iPhone.
- Próxima revisão. Conferir a escala e o alcance na tela física, observar colisão e oclusão em retrato. Refinar o encontro dos ombros com o tronco, as transições das serpentes e a articulação das faces. Os humanoides ainda compartilham parte do rig dos braços. Os apêndices de fundo são visuais. Reverter apenas o merge da 1.18 em caso de regressão.

## v1.19 — Seleção livre de templos

Configurações → Ascensão → Desbloquear tudo → Escolher templo. A preferência local `S.settings.a3Livre` começa desligada. Mapa, paginação, entrada e próximo templo usam `a3LimiteTemplos`. A fase acima de `max + 1` marca `J.treino` na entrada. Não gravar recompensas, estrelas, tempos ou telemetria de campanha nessas partidas. O AUTO luta no treino sem avançar sozinho. Mantida a ordem de chefes com Encélado na 60.

Validação local com Chromium e SwiftShader em checkpoint.py, ascensao_web.py e toque_web.py. O teste de toque agora verifica persistência, seleção de 84 e 85, entrada no 60, vitória forçada sem prêmio e retorno ao bloqueio. Falta validar no iPhone físico. Para revisar os colossos, selecionar o domínio pelo nome e entrar no último templo do capítulo.

## v1.20 — Treino direto na arena

Base 446d804, branch kleos/arena120. Em Configurações → Ascensão → Desbloquear tudo, selecione um templo e use **Treinar só o chefe**. A partida marca J.soChefe e J.treino mesmo no templo atual. A travessia posiciona o grupo na arena final sem abates. O treino conserva as dicas de campanha, não grava recordes, estrelas, prêmios ou telemetria e não segue para outro templo. Repetir mantém o encontro. A entrada habitual continua disponível.

- Chromium 133 com SwiftShader em 844 × 390. Rodar python tests/checkpoint.py, python tests/ascensao_web.py e OUT=/tmp/arena python tests/captura_titas.py. Foram 36 verificações gerais, quatro templos no percurso e abertura dos sete colossos pelo atalho com seis heróis, verificação de identidade, núcleo e golpes. [Encélado no 60](treino120.jpg) após 100 passos de simulação. A captura não mede FPS.
- Gerar com python tools/build_web.py, servir .build/web em 127.0.0.1:8215 e rodar python tests/toque_web.py. O teste força vitória no templo atual, repete e verifica a proteção da campanha e a desativação do atalho.
- Pendente testar no iPhone físico e em retrato, medir duração e aquecimento em sessões longas, conferir alcance manual por colosso e diferenciar melhor os braços de Hipérion e Encélado. O atalho ainda monta o cenário completo. Medir o custo antes de separar a sala do restante do templo. Para reverter, desfazer o merge da 1.20.

## v1.31 — Antecipação dos socos dos colossos

Base 7b9287f (1.30), branch kleos/punhos131. A mão do golpe recebe a luz e orienta a rotação do tronco durante o soco. Hipérion abre a guarda e projeta o braço. Encélado abaixa a mão de apoio e os elos reagem ao impulso com atraso progressivo. Os ajustes usam o relógio da luta e o mesmo sprite. Sem alterações em dano, alcance, economia ou progressão.

| Templo | Antes | Depois |
|---|---|---|
| 12 | [Hipérion](hiperion130.jpg) | [Hipérion](hiperion131.jpg) |
| 60 | [Encélado](encelado130.jpg) | [Encélado](encelado131.jpg) |

Capturas do jogo em Chromium 133 com SwiftShader, 844 × 390. Após 100 passos de 1/30, o teste posiciona o chefe em 57% da preparação de um soco para comparar a pose. Não mede FPS. Reproduzir com `POSE=1 OUT=/tmp/pose TEMPLOS="12 60" python tests/captura_titas.py`. Para reproduzir a base, usar o mesmo script na árvore da 1.30.

Repetir `python tests/checkpoint.py`, `python tests/ascensao_web.py` e `python tools/build_web.py`. Servir .build/web em 127.0.0.1:8215 para `python tests/toque_web.py`. Os testes de contato conferem os dois lados, o pulso sobre a marca e o núcleo após o impacto.

Pendências para a próxima sessão. Conferir a leitura em retrato e em iPhone físico, testar sessões longas e medir o custo do cenário no treino. Revisar os demais colossos individualmente, começando por Cronos no 24. A corrente usa uma onda amortecida, sem colisão física por elo. Reverter o merge da 1.31 se necessário.

Resultado local em 24/12/2026. Passaram 40 verificações gerais, os percursos e arenas dos templos 1, 37, 12 e 60, o teste de toque no pacote HTTP, a repetição e o isolamento do treino. A posição final do punho de Hipérion foi revista na captura para evitar a barra de vida.

## v1.46 — Ceifa e foice cravada no templo 24

Base 1088d0c, branch kleos/foice146. Preservados o corpo, a entrada e a arma única da 1.45. A nova lâmina curva usa a ponta como referência para deslocar mão, pulso e cotovelo antes da montagem do antebraço. A Ceifa usa a mesma curva horizontal do dano. Ao cravar, o núcleo fica sobre a marca durante a abertura. O outro punho mantém o comportamento anterior. Os arcos de cenário agora encostam nos cabos. Sem mudança nos tempos, alcance ou dano.

| Pose de teste | Base 1.45 | 1.46 |
|---|---|---|
| Ceifa | [Antes](cronos145-ceifa.jpg) | [Depois](cronos146-ceifa.jpg) |
| Cravar | [Antes](cronos145-crava.jpg) | [Depois](cronos146-crava.jpg) |

Capturas do jogo com poses controladas. O script avança 100 passos e fixa o instante do golpe, sem atualizar os avisos do HUD. Usar `TEMPLOS=24 FOICE=1 OUT=/tmp/cronos python tests/captura_titas.py` em ambas as árvores com o script novo. A estimativa da extremidade do fio antigo usou (-6.47,15.07,0) em coordenadas locais. Na cravada ela passava 8,51 unidades além da marca em profundidade. A nova ponta ficou no alvo em X e Z e a 0,06 acima do chão. Ambas as capturas de cravada registraram 73 chamadas de desenho em Chromium 133, SwiftShader, 844 × 390. Esses passos não medem FPS.

Reproduzir com `python tests/checkpoint.py`, `python tests/ascensao_web.py`, `python tools/build_web.py` e, servindo .build/web em 127.0.0.1:8215, `python tests/toque_web.py`. O teste distingue o material solar dos corpos esculpidos. Em Cronos verifica as duas direções da Ceifa, a posição da ponta e a permanência do núcleo após a animação de ataque.

Validação local em 25/12/2026. Passaram 42 verificações gerais, toque no build HTTP e as verificações dos templos 1, 37 e 12. Depois de atualizar a matriz mundial antes de medir sem renderizar, os testes de 24 e 60 passaram em uma segunda execução. O CI repete os cinco em sequência.

Pendências. Revisar Tifão no 36, validar as animações em retrato e no iPhone físico, verificar oclusão da lâmina em guarda sob os retratos e avaliar estabilidade de quadros em sessão longa. Não houve medição de FPS físico. Para reverter, desfazer o merge da 1.46.

## v1.47 — Pedra sobre as escadas da Ascensão

Correção solicitada para as capturas do celular. Base 52a6c0b, branch kleos/escadas147. A rotação do bloco de 34 m em torno do centro deslocava o topo cerca de 7 m para a via anterior. Agora o plinto da escada se inclina pela altura dos vértices, sem expansão longitudinal. O topo acompanha a altura de a3dChao com 4 cm de folga. Patamares, movimento e lógica de combate permanecem iguais.

| Templo 72 | Antes | Depois |
|---|---|---|
| Paisagem | [1.46](escada146-0.jpg) | [1.47](escada147-0.jpg) |
| Retrato | [1.46](escada146-1.jpg) | [1.47](escada147-1.jpg) |

Capturas do próprio jogo em Chromium 133 com SwiftShader em 844 × 390 e 390 × 844. Teste com seis heróis posicionados perto do segundo e quarto lances e câmera estabilizada. Para repetir, usar `OUT=/tmp/escada python tests/escadas_web.py` e, na árvore antiga com o mesmo script, adicionar BASELINE=1. Sondagem vertical a cada 10 cm no centro do trajeto. A maior diferença entre a base e a altura dos heróis passou de +1,107 m para −0,040 m. O teste de regressão em tests/ascensao_web.py verifica todos os vértices das bases nos templos 1, 37, 12, 24 e 60, incluindo limites e apoio nas duas pontas.

Validação local em 25/12/2026. Passaram os cinco percursos de tests/ascensao_web.py, a reprodução do templo 72 no pacote HTTP e tests/toque_web.py. Falta conferir no Safari do iPhone físico. Para reverter, desfazer o merge da 1.47.

## v1.48 — Recarregamento do Safari

No Chromium 133 com SwiftShader e tela móvel 844 × 390, o snapshot após sair do Templo 72 e coletar lixo mostrou a geometria compartilhada de Sprite retendo o contexto WebGL pelo listener dispose, o canvas e a partida. Após a correção, zero objetos com grupoIds no snapshot de saída. A primeira entrada regular no 72 passou de 144 a 122 texturas. A soma estimada dos uploads RGBA de nível zero passou de 130,7 a 111,8 MiB, sem contar mipmaps. Não é uma medida da RAM do iPhone.

Regressões em tests/ascensao_web.py e tests/toque_web.py cobrem a liberação em perda de contexto e cancelamento. Repetir no iPhone 15 em AUTO 2× no 72, alternar com treino 60 e observar recargas. Ainda falta confirmar a causa de cada encerramento no aparelho.
