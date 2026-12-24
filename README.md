## 2.2.22 RC1
- Corrigido o caminho efetivo de renderização dos quatro gráficos Antiquebra com configuração isolada e versão de cache renovada.
- Legendas abaixo do eixo X, sem rótulos; tooltip único com Dia, Indicador, Meta, Volume total e Ofensor.

## Versão 2.2.21 RC1
- Antiquebra: legendas abaixo do eixo X, rótulos de pontos removidos e tooltip com Dia, Indicador, Meta, Volume total e Ofensor.

## Versão 2.2.20 RC1
- Conversão líquida: SUM(INS) / (SUM(VB) - SUM(DES)).
- Antiquebra: legendas abaixo dos gráficos e tooltips sem duplicação, com volumes e ofensores.

# Dashboard Novos Domicílios Claro

Dashboard executivo e operacional para acompanhamento de **Quebra**, **Antiquebra** e **Conversão**, desenvolvido em HTML responsivo e interativo para publicação no GitHub Pages.

## Acesso

O painel é publicado pelo arquivo `index.html` do repositório. Após habilitar o GitHub Pages, utilize a URL gerada para o projeto.

## Bases de dados

O dashboard lê os arquivos abaixo na mesma pasta do HTML:

```text
index.html
quebra.json ou quebra.json.gz
nd.json ou nd.json.gz
ibge.json ou ibge.json.gz
metas.json
README.md
```

- `quebra.json`: dados de Quebra e Antiquebra;
- `nd.json`: dados de Conversão e Linha de Negócio;
- `ibge.json`: enriquecimento geográfico;
- `metas.json`: metas dos indicadores.

O carregamento utiliza primeiro a versão `.json.gz` e, caso não esteja disponível, tenta o arquivo `.json`.

## Abas do dashboard

### Quebra

Apresenta rotas, quebras, percentual de quebra, ADE Checklist, recuperação necessária, evolução temporal, Pareto de motivos, análise por hierarquia e heatmap por código de reagendamento.

Principais fórmulas:

```text
% Quebra = SUM(QB) / SUM(RT)
ADE Checklist = SUM(D1) / SUM(RT)
Recuperação = MAX(0, CEILING(SUM(QB) - Meta × SUM(RT)))
```

### Antiquebra

Acompanha registros, itens tratados, revertidos, aderência elegível e volume não tratado.

```text
% Tratadas = SUM(AT_TRAT) / SUM(AQ_REG)
% Revertidas = SUM(AQ_REV) / SUM(AQ_REG)
Aderência = SUM(AQ_REG elegível) / SUM(AQ_ADE)
```

### Conversão

Apresenta os indicadores e volumes de Venda Bruta, Venda Líquida, Desistência, Instalações e Instalações em até três dias.

```text
Conversão Bruta = SUM(INS) / SUM(VB)
Conversão Líquida = (SUM(INS) - SUM(DES)) / SUM(VB)
Desistência = SUM(DES) / SUM(VB)
Instalação 3D = SUM(INS_3D) / SUM(INS)
```

## Filtros

Os filtros geográficos e comerciais afetam todas as abas compatíveis. O painel inclui filtros de competência, intervalo de datas, regional, UF, cluster, subcluster, município, canal, grupo, subgrupo, equipe e vendedor.

O filtro **Linha Negócio** utiliza o campo `NM_LINHA_NEGOCIO` do `nd.json` e atua somente na aba Conversão. A configuração inicial é:

- BSOD: desmarcado;
- CLARO EMPRESAS: marcado;
- HOTEL E HOSPITAL: marcado;
- RESIDENCIAL: marcado.

## Recursos

- agrupamento por dia, semana ou mês;
- KPIs com metas e comparativos;
- tooltips detalhados;
- rótulos de percentuais e volumes nos gráficos;
- Pareto de códigos de reagendamento;
- heatmap por hierarquia e motivo;
- busca e ordenação nas tabelas;
- exportação CSV, PNG e HTML;
- modo claro e escuro;
- detalhamento por clique nas linhas das tabelas;
- indicadores e metas carregados pelo `metas.json`.

## Publicação no GitHub Pages

1. Mantenha todos os arquivos na mesma pasta do repositório.
2. Use `index.html` como página principal.
3. Ative o GitHub Pages nas configurações do repositório.
4. Após atualizar os arquivos, aguarde a publicação e recarregue a página com `Ctrl + F5`.

Arquivos maiores que 100 MB podem exigir compactação `.gz` ou Git LFS. A opção recomendada para as bases maiores é manter `quebra.json.gz` e `nd.json.gz` no repositório.

## Execução local

Execute um servidor HTTP na pasta do projeto:

```bash
python -m http.server 8000
```

Acesse:

```text
http://localhost:8000
```

A abertura direta pelo protocolo `file://` pode bloquear a leitura dos arquivos JSON.

## Tecnologias

- HTML5 e CSS responsivo;
- JavaScript;
- Chart.js e chartjs-plugin-datalabels;
- Pako para arquivos GZIP;
- html2canvas;
- SheetJS.

## Segurança

As bases podem conter informações operacionais e identificadores internos. Utilize repositório privado ou GitHub Enterprise, controle as permissões e revise os dados antes de qualquer publicação externa.


## Arquitetura modular (migração)
- `index.html`: cabeçalho, navegação, filtros globais e rodapé.
- `pages/quebra.html`, `pages/antiquebra.html`, `pages/conversao.html`, `pages/glossario.html`: telas carregadas por iframe.
- `ibge.json.gz`, `quebra.json.gz`, `nd.json.gz`, `metas.json`: arquivos de dados preservados na raiz.
- A comunicação entre index e iframes usa `postMessage`, validando origem e janela remetente.
- Para compatibilidade com o código legado, cada iframe mantém a lógica original e elementos não visíveis das demais guias. Isso implica carregamento repetido dos JSON ao alternar as guias; otimização futura poderá separar o runtime em arquivos JS compartilhados.
- Publicar todos os arquivos juntos no GitHub Pages; não abrir via `file://`.

### Revisão de infraestrutura
A altura do iframe acompanha o conteúdo. Os botões de exportação delegam à página ativa; a exportação HTML gerada por módulo é legada e não substitui o ZIP modular. O filtro de datas mantém os limites originais ao limpar.


## Estrutura profissional de arquivos
- `css/`: estilos globais, index e overrides dos módulos.
- `js/app.js`: estado e interface da index.
- `js/dashboard-runtime.js`: lógica de indicadores legada compartilhada.
- `js/iframe-bridge.js`: protocolo de comunicação com iframes.
- `js/workers/json-parser.worker.js`: parser JSON fora da thread principal com fallback.
- `js/vendor/`: Chart.js e plugin DataLabels locais.
- `pages/css/`: CSS de cada guia.
- `tests/`: validações automatizadas.
- `docs/architecture.md`: responsabilidades e dívida técnica.

Executar testes com `python tests/validate_structure.py` e `node tests/worker.test.js`. Para visualizar, usar um servidor HTTP ou GitHub Pages, não `file://`.

## Versão 2.2.0
Arquivos de cálculo: `shared/calculations/*.js`; cache por abertura em `js/data-manager.js`; crossfilter em `js/crossfilter.js`; tema em `css/enterprise.css`. Testar via `npm test`. Esta versão é candidata a homologação: não publicar em produção sem testes E2E e comparação de KPIs.

### Correções 2.2.0-fix1
Todos os iframes são montados na abertura e alternados por CSS. O cache permanece na memória até F5. Os filtros cruzados por clique nas tabelas acumulam dimensões por módulo e aparecem como chips na navegação. Checkboxes cumulativos substituem a interação Ctrl+clique.

## Correção 2.2.1-rc.1
A descompactação GZIP usa API nativa do navegador quando disponível, com fallback Pako. A index mostra falhas de carregamento; os quatro iframes permanecem montados e alternam sem modificar `src`. Publicar o pacote inteiro no GitHub Pages e atualizar com F5.

## 2.2.2-rc.1
Filtros globais em dropdown com pesquisa e checkboxes cumulativos. As opções são recalculadas com os dados reais do iframe ativo. Barra de carregamento representa os módulos prontos (0/25/50/75/100%), não bytes baixados. Cabeçalho Claro #AF272F e cores condicionais restauradas.

## Desempenho 2.2.3-rc.1
A guia Quebra recebe prioridade; Antiquebra, Conversão e Glossário iniciam em segundo plano, permanecendo montadas após carregar. Cada módulo processa apenas a base operacional necessária e renderiza somente sua guia. A barra de progresso foi colocada dentro de `#loadStatus`. Os dados continuam compartilhados via DataManager.

### Identificação de versão (auditoria 2.2.3 RC1)
- Versão exibida no cabeçalho: **2.2.3 RC1**.
- Versão do pacote npm: **2.2.3-rc.1**.
- README e CHANGELOG sincronizados com a entrega.
- O identificador anterior 2.2.0 no cabeçalho e package.json foi corrigido, sem mudanças nas fórmulas.

## Ajustes em homologacao (2.2.3 RC1)
Rodape centralizado na index; selecao de linhas do Analitico sincronizada com os filtros globais e modulos; Limpar preserva Ano/Mes; paleta operacional do Analitico restaurada.

## Versão 2.2.4 RC1 (07/12/2026)

- Rodapé único na área principal da `index.html`, após os iframes.
- Filtros laterais e clique nas linhas do Analítico compartilham o estado da index; seleções aparecem em chips removíveis no cabeçalho e são propagadas aos módulos.
- Facetas dependentes permanecem implementadas no protocolo `FACET_REQUEST`/`FACET_RESPONSE`.
- Botão Limpar preserva Ano/Mês; cores do Analítico: `#CCEBD9`, `#FFE29A`, `#EF8B82`.
- Dica `Clique para filtrar` no cabeçalho das três tabelas.
- Identificação da versão sincronizada entre cabeçalho, `package.json`, README e CHANGELOG.

**Validação:** testes automatizados e inspeção estrutural aprovados. **Homologação visual real não realizada**: navegador indisponível no ambiente e download do Chromium bloqueado. Aferição de desempenho e testes end-to-end permanecem pendentes. Não publicar como versão homologada sem essas verificações.

## Versão 2.2.5 RC1 (07/12/2026)
- Ano/Mês: opções históricas não são desabilitadas pelas facetas dependentes.
- Filtros: tipografia uniforme, opções e caixas alinhadas à esquerda, botão Limpar preservando Ano/Mês.
- Chips de filtros alinhados à direita do cabeçalho; rodapé compacto e único na index.
- Zoom dos cartões de gráficos limitado à janela visível.
- Analítico: seleção enviada à index sem acionar a janela de detalhamento anterior.
- Quebra: oito perguntas e respostas analíticas adicionais para orientar investigações.
- Fórmulas, limites e dados operacionais preservados.
- Testes de sintaxe e regressão automatizados; homologação visual em navegador pendente.

## Versão 2.2.6 RC1 (07/12/2026)
- Corrigido o componente visual Ano/Mês: meses anteriores permanecem habilitados inclusive quando a lista de facetas é atualizada.
- Corrigido o alinhamento do checkbox à esquerda do texto por meio de `span.multi-option-text`, tipografia simples e estilos finais carregados após `fixes-220.css`.
- Rodapé único da index fixado discretamente na parte inferior da área principal, respeitando a lateral de 270px. Texto: Dashboard gerencial • Novos Domicílios Claro • Dados processados localmente no navegador.
- Sem alterações nas fórmulas e nos indicadores. Testes automatizados executados; validação visual no navegador ainda pendente.

## Versão 2.2.7 RC1 (07/12/2026)
- Zoom dos gráficos e tabelas de Quebra, Antiquebra e Conversão limitado à área visível do iframe, sem extravasamento vertical/horizontal.
- A index suspende o redimensionamento automático do iframe durante zoom e restaura a altura original ao fechar.
- Redimensionamento Chart.js após mudança de estado; tabelas ampliadas usam rolagem interna.
- Estilos de zoom isolados em `css/zoom-227.css`; nenhuma fórmula ou regra de indicador alterada.
- Homologação visual no navegador publicado pendente.

## Versão 2.2.8 RC1 (07/12/2026)
- Zoom mais baixo: altura calculada a partir da posição real do iframe, preservando cabeçalho, abas e rodapé.
- Removida a rolagem automática que ocultava os títulos ao ampliar.
- Gráficos agrupados do Antiquebra: layout compacto 2x2, incluindo os quatro gráficos; responsivo em telas estreitas.
- Mesmo dimensionamento aplicado aos módulos Quebra e Conversão, com tabelas de rolagem interna.
- Fórmulas e indicadores não modificados. Testes automatizados aprovados; validação visual no navegador publicado pendente.

## Versão 2.2.9 RC1 (07/12/2026)
- Altura do iframe em zoom reduzida a 80% do cálculo da versão 2.2.8 RC1, aplicada igualmente a Quebra, Antiquebra e Conversão.
- Antiquebra: grade real 2x2 de `Visão Gerencial` ajustada para acomodar os quatro gráficos (`a1`, `a2`, `a3`, `a4`), inclusive elementos `.chart.sm` com altura antes fixa.
- Preservados cabeçalhos, rodapé, indicadores e regras de negócio.
- Testes automatizados executados; homologação visual no navegador ainda necessária.

## Versão 2.2.10 RC1 (07/12/2026)
- Antiquebra: rótulo Aderência alterado para % Cadastro; Não Tratada para Não Cadastrada nas saídas do módulo.
- KPIs Antiquebra: removido S-1; M-1 calculado como diferença em pontos percentuais entre o mês corrente do recorte e o mês calendário anterior, utilizando dados de origem para o mês anterior. Sem dados comparáveis, exibe traço.
- Analítico: coluna % Aderente recebe cores condicionais conforme meta de aderência já existente, sem mudar a fórmula.
- Escopo restrito a Antiquebra; demais módulos e fórmulas preservados. Testes automatizados executados, homologação visual pendente.

## 2.2.12 RC1 (08/12/2026) - recuperação de inicialização e Antiquebra
- Base recuperada do pacote 2.2.10 RC1 anexado, sem reaproveitar o script quebrado da 2.2.11.
- Removida a execução duplicada de formatação de KPI no renderizador legado.
- Antiquebra: `% Cadastro` e `Não Cadastrada` em KPI, gráfico, analítico e detalhamento.
- KPI Antiquebra: removido S-1; M-1 calculado em pontos percentuais contra o mês calendário anterior a partir da base original. Sem mês anterior, mostra indisponível.
- Coluna `% Cadastro` mantém pill verde/vermelho conforme meta de 95% já implementada.
- Nenhuma fórmula dos demais módulos modificada. Testes automatizados e sintaxe executados; validação visual no navegador pendente.

## 2.2.13 RC1 (08/12/2026) - P&R dinâmico de Quebra
- As oito perguntas de `pages/quebra.html` agora apresentam respostas objetivas calculadas sobre os registros filtrados, com cidades, causas, evolução mensal, equipes, rotas e conferência de indicadores.
- As respostas são atualizadas após a renderização da guia Quebra; sem dados, exibem aviso explícito.
- Não há números simulados nem mudanças em fórmulas, filtros, gráficos ou demais módulos.
- Novo arquivo `js/qa-quebra.js`; versão sincronizada no cabeçalho e package.json.
- Testes automatizados executados; conferência visual no navegador pendente.

## 2.2.14 RC1 (08/12/2026) - P&R operacional dinâmico
- Removidas as oito perguntas estáticas de Quebra.
- Adicionado painel de indicadores com resumo, maiores/menores taxas por cidade e canal, motivos e evolução mensal.
- Os valores usam state.fq e aggQ existentes e acompanham os filtros; grupos com baixa exposição são excluídos das comparações de taxa.
- Sem classificação individual de profissionais e sem alteração de fórmulas operacionais.
- Script anterior qa-quebra.js substituído por qa-operacional.js.
- Testes automatizados executados; validação visual no navegador pendente.

## 2.2.15 RC1 (08/12/2026) - Comparativo mensal de Quebra
- Evolução mensal do P&R e M-1 dos KPIs % Quebra e ADE Checklist utilizam sempre o maior Ano/Mês selecionado contra seu mês calendário imediatamente anterior, mesmo se esse mês anterior não estiver selecionado.
- A comparação consulta a base histórica original, preservando filtros dimensionais e ignorando o filtro temporal para ambos os meses; resultados expressos em p.p.
- Se faltar um dos meses no recorte, exibe indisponível. Nenhuma fórmula original foi modificada.
- Testes automatizados executados; homologação visual pendente.

## 2.2.16 RC1 (09/12/2026) - Isolamento do filtro Ano/Mês
- Ano/Mês não participa de Limpar filtros globais nem aparece como chip no cabeçalho dos iframes.
- Ao alterar Ano/Mês, a index sincroniza imediatamente as datas inicial/final com o intervalo dos meses escolhidos, antes de transmitir filtros aos módulos.
- Os demais filtros não redefinem o intervalo temporal.
- Removida a segunda sincronização de datas no iframe durante apply, evitando divergência de estado entre index e módulos.
- Cálculos, indicadores, M-1, gráficos e demais filtros preservados. Testes automatizados executados; homologação visual pendente.

## 2.2.17 RC1 (09/12/2026) - Menu de filtros recolhível
- Adicionado botão central de alternância [<]/[>] entre menu de filtros expandido (270px) e recolhido (0px).
- Iframes e conteúdo principal ocupam automaticamente toda a largura liberada, sem recarregar os módulos ou alterar seleções.
- Disparado resize nos iframes após a transição para permitir ajuste de gráficos.
- Rodapé acompanha a nova largura. Sem alterações nas fórmulas e nas regras dos filtros.
- Testes automatizados executados; verificação visual no navegador ainda pendente.

## 2.2.18 RC1 (09/12/2026) - Correção de layout do menu lateral
- Corrigida a posição do botão recolher/expandir: fixado próximo ao topo da página, na divisória lateral, sempre visível sem rolagem.
- Corrigida a sobreposição do cabeçalho das guias sobre os KPIs: navegação deixa de ser sticky na index e mantém espaçamento próprio.
- Iframes preservam largura disponível, sem transbordar o conteúdo principal.
- Preservados estado dos filtros, dados, fórmulas e comunicação entre módulos.
- Testes automatizados executados; verificação visual real em navegador pendente.

## 2.2.19 RC1 (09/12/2026) - Navegação fixa e controle lateral centralizado
- Navegação dos quatro iframes volta a ser sticky abaixo do cabeçalho principal (76px), mantendo seu espaço no fluxo da página.
- Barra de status permanece acima da navegação; ao fechar, a navegação sobe naturalmente, sem área vazia.
- Botão de recolher/expandir fixado em 50vh, junto à borda da lateral, independente da rolagem.
- Preservados pré-carregamento, filtros, indicadores, fórmulas e comunicação com os módulos.
- Testes automatizados executados; homologação visual em navegador real pendente.
