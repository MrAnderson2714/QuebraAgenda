## 2.2.22 RC1 - 2026-12-24
- Correção de aplicação dos ajustes de Antiquebra com script específico e cache busting.
- Rótulos ocultos, legenda inferior e tooltip de cinco campos.

## [2.2.21 RC1] - 2026-12-24
- Ajustada a apresentação dos quatro gráficos de Antiquebra: legendas inferiores, sem rótulos de valor e tooltip consolidado com meta e ofensor.

## [2.2.20 RC1] - 2026-12-24
- Corrigida fórmula de conversão líquida no cálculo e no glossário.
- Legendas inferiores e tooltip consolidado nos quatro gráficos de Antiquebra.

# CHANGELOG

## Modularização inicial (2026-12-07)
- Separação da interface em index e quatro páginas iframe.
- Comunicação de filtros e tema entre a página principal e os módulos.
- Preservação das bases e cálculos legados, sem alteração intencional das fórmulas.
- Limitações: os módulos ainda carregam a lógica original completa; exportação PNG/HTML da página principal não foi portada.

## Revisão da infraestrutura modular (2026-12-07)
- Corrigido o limite original do filtro de datas, preservando o período completo ao limpar.
- Adicionado ajuste automático da altura dos iframes.
- Restabelecido encaminhamento dos comandos de exportação aos módulos.
- Mantida a leitura das bases na raiz.
- Testes de integração visual em navegador permanecem pendentes.

## 2.1.0-rc.1 (2026-12-07) - Estrutura profissional (homologação)
- Extração de CSS e JavaScript de index e módulos para arquivos externos.
- Runtime legado compartilhado por todas as guias, sem cópias no HTML.
- Dependências Chart.js e DataLabels locais; CDNs restantes preservadas.
- Worker opcional para JSON.parse com fallback.
- Testes estáticos, testes de Worker e documentação de arquitetura.
- Pendente: regressão funcional em navegador e otimização de carregamento duplicado.

## 2.2.0 (2026-12-07) - Homologação pendente
- Arquivos independentes de agregações, cache único de payloads no index, crossfilter local por tabela.
- CSS corporativo, versão no cabeçalho, remoção da marca textual, busca nos filtros, fechamento do status.
- Testes de cálculos, cache, fórmulas e estrutura.
- Pendências: comparação visual, regressão integral de KPIs e interações em navegador, analítico P&R avançado e tooltip Chart.js por tema.

## 2.2.0-fix1 (2026-12-07)
- Cabeçalho opaco e contrastante, rodapé exclusivo da index.
- Quatro iframes criados na abertura e mantidos na página; sem reload ao navegar.
- Multiseleção cumulativa com checkboxes e pesquisa.
- Crossfilter acumulativo por dimensão, chips na navegação e remoção individual.
- Tema de tooltip Chart.js por plugin; cores condicionais legadas preservadas.
- Recarregamento de bases apenas via F5; cache em memória mantido.
- Testes de navegador ainda necessários.

## 2.2.1-rc.1 (2026-12-07)
- Corrigido carregamento GZIP sem dependência obrigatória de CDN, usando DecompressionStream com fallback Pako.
- Adicionado diagnóstico explícito de falha dos módulos e validação de arquivo vazio.
- Corrigida inicialização dos filtros para aguardar opções reais e reforçada visibilidade do iframe ativo.
- Teste automatizado de contrato de inicialização.
- Homologação E2E no navegador permanece necessária.

## 2.2.2-rc.1 (2026-12-07)
- Cabeçalho opaco #AF272F em modo claro.
- Dropdown de múltipla seleção com pesquisa e opções dependentes das seleções anteriores.
- Barra de progresso de módulos carregados.
- Cores de heatmap originais #CCEBD9, #FFE29A, #EF8B82.
- Rodapé mantido exclusivamente no index; iframe persistente.
- Pendente: teste E2E real e medição de desempenho em navegador.

## 2.2.3-rc.1 (2026-12-07)
- Removido processamento de bases não usadas por módulo e renderização das guias ocultas.
- Prioridade de inicialização de Quebra, com demais iframes carregados em segundo plano uma vez.
- Barra de progresso dentro do status principal.
- Filtros dropdown com rótulo Todos, fechamento ao clicar fora ou abrir outro.
- Removido download HTML da index; rodapé exclusivo da index.
- Mantidas cores condicionais #CCEBD9, #FFE29A, #EF8B82.
- Tempo de 15 segundos ainda requer medição real em GitHub Pages.

### Auditoria de consistência da 2.2.3 RC1
- Corrigido identificador antigo 2.2.0 no cabeçalho de index.html.
- Corrigido package.json para 2.2.3-rc.1.
- Documentação sincronizada, sem alteração funcional.

## [2.2.3 RC1 - ajustes em homologacao] - 2026-12-07
- Rodape movido para dentro da area principal da index, abaixo dos iframes.
- Clique no Analitico passa a atualizar os filtros laterais e a propagacao global.
- Chips exibem as selecoes laterais, com remocao individual.
- Limpar preserva Ano/Mes.
- Paleta de indicadores Analitico: #CCEBD9, #FFE29A e #EF8B82; ajuda Clique para filtrar.
- Pendente: homologacao visual e de filtros com bases reais no navegador.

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
