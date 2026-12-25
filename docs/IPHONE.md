# KLEOS para teste pessoal no iPhone

O pacote iOS usa Capacitor 7 e WebKit, inclui o jogo local de tools/build_web.py e tem armazenamento próprio. O app continua sujeito aos limites de memória do iOS. O progresso do Safari e as atualizações do site não entram automaticamente.

1. No jogo antigo, abra Configurações e use **Salvar cópia**. Guarde o JSON em Arquivos antes de trocar de app ou apagar qualquer dado.
2. Em [Actions](https://github.com/Fajard-Creator/saint-seiya-idle/actions), abra uma execução bem-sucedida de **KLEOS iPhone**. Baixe o artefato KLEOS-iPhone enquanto estiver disponível e extraia KLEOS.ipa do ZIP.
3. O IPA sai sem assinatura. No Windows, siga o [guia do AltStore Classic](https://faq.altstore.io/altstore-classic/how-to-install-altstore-windows) usando seu próprio computador. No iPhone, em My Apps, toque em + para escolher o IPA em Arquivos. Use credenciais apenas nos aplicativos adequados, nunca no repositório. Com conta gratuita, renove a assinatura a cada sete dias via AltServer.
4. Abra o KLEOS, restaure o JSON nas configurações e confirme o progresso. Conserve o backup. Para atualizar, instale o novo pacote com a mesma conta e identificador, sem remover o anterior.

## Compilação

Em macOS com Xcode 16+, Node 22, CocoaPods e Python 3, rode `bash tools/ios.sh` na raiz. O resultado esperado é `.build/KLEOS.ipa`. A compilação verifica o executável, Info.plist, index.html, módulo da Ascensão e integridade do ZIP. Ainda é necessário validar em aparelho o primeiro início, restauração da cópia, áudio, rotação, modo avião e repetição dos templos 72 e 60.

A distribuição pelo TestFlight exige participação no Apple Developer Program. Nenhuma chave de assinatura é usada pelo build.
