# AI Marketing Assistant — Quiz V4

Quiz estático e mobile-first, organizado para edição no VS Code e hospedagem como site estático.
A versão antiga autônoma (V3.html) foi preservada. Não precisa editá-la.

## Abrir no VS Code

1. Abra esta pasta, não o HTML antigo sozinho.
2. No terminal integrado, execute:

   npm run dev

3. Abra http://127.0.0.1:8080/. No VS Code também há a opção F5 "Abrir Quiz no Chrome (localhost)", que inicia o servidor automaticamente.
4. Para parar, Ctrl+C no terminal. Não é necessário npm install: o servidor usa somente o Node.js.
5. Se a porta 8080 já estiver ocupada, encerre o servidor anterior ou use outra porta: no PowerShell, por exemplo, $env:PORT=8081; npm run dev.

Também é possível abrir public/index.html diretamente no Chrome para uma prévia estática local.

## Estrutura

- public/index.html: estrutura inicial da página e carregamento dos arquivos.
- public/css/styles.css: estilização mobile-first, por seção.
- public/js/quiz-data.js: perguntas, respostas, texto personalizado, preço e link de checkout editáveis.
- public/js/app.js: lógica, navegação, feedback de seleção, demonstração em etapa própria e resultado personalizado.
- public/assets/: imagens WebP, capas originais, SVG e demonstração MP4.
- scripts/dev-server.cjs: servidor local com suporte a vídeo.
- tests/quiz.test.cjs: testes automatizados (npm test).
- .vscode/: tarefa e configuração de depuração.
- vercel.json: deploy estático da pasta public, sem build ou dependências.

## Vercel

Importe o projeto com a pasta raiz acima. O arquivo vercel.json define a saída public, sem framework e sem build. Confirme o plano adequado ao uso comercial antes de publicar, pois a modalidade Hobby é pessoal/não comercial. Não há banco de dados, chamadas de IA ou backend de produção.

O checkout Cakto permanece em https://pay.cakto.com.br/zhncjga_1527403. UTMs e src são preservados. A página não envia respostas para um banco ou pixel; a mensuração dos eventos deve ser configurada e validada antes de anunciar.
