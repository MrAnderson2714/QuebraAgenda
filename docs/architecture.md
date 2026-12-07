# Arquitetura atual

`index.html` hospeda os filtros e o iframe. `js/app.js` coordena navegação, filtro, tema e mensagens.
`pages/*.html` contém os elementos de interface de cada módulo. `js/dashboard-runtime.js` conserva os cálculos legados, `js/iframe-bridge.js` faz a comunicação com o index.
`css/dashboard.css` conserva o CSS original; `css/index.css` e `pages/css/*.css` isolam layout de host e de módulos.
`js/vendor/` contém Chart.js e DataLabels locais; Pako, html2canvas e SheetJS continuam via CDN como na versão de origem.
`js/workers/json-parser.worker.js` realiza apenas JSON.parse de bases; o processamento legado e os cálculos não foram alterados. Há fallback na thread principal.

## Dívida técnica conhecida
O runtime ainda referencia IDs de todas as guias; para preservar equivalência, o HTML de cada iframe ainda contém seções ocultas das outras guias. A separação lógica total dos módulos requer testes de regressão de cálculos e interações antes de remover essas dependências. Cada iframe recarrega dados ao navegar.
