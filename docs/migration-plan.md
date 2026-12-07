# Pendências 2.2.0
- Comparar KPIs reais com a base 2.1.0-rc.1 e executar navegador E2E.
- Reorganizar cálculos derivados ainda presentes em dashboard-runtime.js por módulo, após inventário completo.
- Implementar analítico P&R ofensores e ganhadores e tooltips Chart.js com temas em todas as guias.
- Substituir a seleção nativa por componente multiselect com checkboxes reais e seleção cumulativa.
- Confirmar a persistência de crossfilter durante alterações de filtros globais.

### Diagnóstico 2.2.1-rc.1
O print anterior mostrou iframes sem conteúdo e filtros sem opções. Possíveis causas incluem dependência CDN de Pako, falha silenciosa no carregamento e inicialização prematura. Corrigidos caminhos e fallback, mas o motivo exato depende de console/network do navegador publicado.
