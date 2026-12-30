# De Ônibus pro Bloco | GitHub Pages

O nome de destino é de-onibus-pro-bloco-2027. A base incluída é de **14 a 18 de fevereiro de 2026**. Substitua os dados e revise as datas antes de divulgar outra edição. Planejamento local por GTFS, distância a pé em linha reta, BHMap e painéis Bus2. Casa e favoritos ficam no navegador.

## Atualizar o repositório existente

1. Clone o repositório e crie uma branch de revisão. Copie o conteúdo da pasta extraída, incluindo .github e .gitignore, para a raiz do clone. Preserve a pasta .git. Não use publicar.ps1 nesse caso.
2. Se public/alertas.json estiver versionado, execute `git rm --ignore-unmatch public/alertas.json`. O arquivo será recriado durante a publicação. Revise as diferenças antes de integrar na main.
3. Mantenha Settings → Pages → GitHub Actions. Em Settings → Secrets and variables → Actions, mantenha o segredo de repositório ALERTS_URL com a URL completa do feed. Caso esteja no ambiente github-pages, mova-o para o repositório para que o job preparar o leia.
4. Em Actions → Publicar aplicativo, confira preparar → Atualizar alertas e publicar. Teste o endereço do Pages seguido de /alertas.json. Uma lista vazia com stamp recente é uma consulta válida.

## Alertas

O GitHub Actions solicita coleta nos minutos 02, 07, 12 e assim por diante. Pode haver atrasos. O navegador consulta o JSON publicado ao abrir e a cada dois minutos em primeiro plano. O limite de validade é de dez minutos desde a geração do feed. Cada atualização bem-sucedida publica o site completo, sem gravar commits. Em falhas agendadas, a publicação anterior é preservada. Em push ou execução manual com falha de coleta, o site é publicado com estado de indisponibilidade.

O coletor aceita HTTP apenas para realtime4.mobilibus.com/web/4ch6j/alerts com o parâmetro accesskey, sem redirecionamentos. O trecho HTTP permite leitura ou alteração dos dados em trânsito. Prefira uma URL HTTPS quando disponível. Não grave a chave no código. O navegador acessa somente o JSON por HTTPS.

## Primeira publicação no Windows

1. Instale Git, GitHub CLI e configure seu nome e e-mail no Git. Entre na conta com `gh auth login` usando HTTPS e habilite o acesso do Git. Para contas com token clássico, confira as permissões repo e workflow.
2. Extraia o ZIP. Abra o PowerShell na pasta que contém este README. Execute `gh auth setup-git`, depois `.\publicar.ps1`. O script cria um repositório **público** na conta autenticada. Para outro nome, use `.\publicar.ps1 -Nome meu-projeto`.
3. Acompanhe Actions → Publicar aplicativo. O primeiro push pode iniciar uma execução antes de Pages estar ativo. O script solicita outra execução após configurar Pages. O endereço final aparece no log e em Settings → Pages.
4. Se a criação já ocorreu, não repita o script. Confira se os arquivos estão na main, selecione Settings → Pages → Source → GitHub Actions e execute Actions → Publicar aplicativo → Run workflow.

## Alternativa manual

Crie um repositório público vazio pelo GitHub. Na pasta extraída, com Git autenticado, substitua USUARIO pelo login e execute

```sh
git init -b main
git add .github public scripts README.md .gitignore publicar.ps1
git commit -m "Publicar aplicativo"
git remote add origin https://github.com/USUARIO/de-onibus-pro-bloco.git
git push -u origin main
```

Selecione GitHub Actions em Settings → Pages e execute o fluxo manualmente. Preserve a pasta oculta .github. A URL esperada é https://USUARIO.github.io/de-onibus-pro-bloco/. Novos pushes na main publicam as alterações.

## Testes e manutenção

- Node 22 ou posterior. Rode `node scripts/test.mjs && node scripts/test-feed.mjs` para verificar sintaxe, JSON e decodificação com dados simulados.
- Para testar a coleta real, execute `node scripts/alerts.mjs` em uma cópia local. Configure ALERTS_URL no ambiente local. O arquivo gerado é ignorado pelo Git.
- Use `python -m http.server 8000 --directory public` e abra http://localhost:8000/. Verifique busca, GPS, inversão, caminhada, BHMap, painel Bus2 e alertas. Os serviços externos dependem da disponibilidade e das permissões dos provedores.
- Para reprocessar a mesma edição, use Python 3.11+, `python -m pip install openpyxl "shapely>=2" pyproj` e `python scripts/atualizar.py entrada`. Em entrada coloque apenas um ZIP GTFS BH compatível e uma planilha XLSX com cabeçalho e nove colunas na aba ativa, nesta ordem. Nome, data Excel, latitude e longitude da concentração, latitude e longitude da dispersão, hora da concentração, hora do desfile e observação. Use coordenadas decimais. Os originais não acompanham o pacote. Confira os arquivos gerados antes do commit. Outra edição exige revisar datas no código e nos scripts, estrutura do GTFS, tarifas e serviços.
- Preserve os créditos das fontes e as licenças incluídas em public. O site usa dados de transporte de BH, base BHMap e painéis Bus2. O serviço de hospedagem anterior não é necessário.
