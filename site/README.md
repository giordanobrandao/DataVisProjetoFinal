# Observatório do Saneamento — Ceará (2001–2022)

Site estático de visualização de dados baseado na Série Histórica do SNIS (CAGECE), Ceará.

## Como executar

É necessário executar por um servidor HTTP local (não abrir o `index.html` diretamente):

```bash
python -m http.server 8000
```

Depois, acesse http://localhost:8000 no navegador.

## Arquivos

- `index.html`: estrutura e conteúdo da página.
- `style.css`: identidade visual e estilos responsivos.
- `script.js`: painel interativo reaproveitado do protótipo Observable e heatmap complementar.
- `dados/painel_saneamento.json`: base utilizada pelas visualizações.

## Tecnologias

- HTML5, CSS3 e JavaScript.
- D3.js v7 para visualizações.
- JSON para os dados.

## Escopo e cuidados

A base contém 164 municípios e 3.320 registros município-ano, no período 2001–2022. A fonte indicada no arquivo é SNIS — Série Histórica (CAGECE), Ceará; IPCA/IBGE para deflacionamento. O recorte não deve ser apresentado como cobertura de todos os municípios do Ceará. Valores ausentes permanecem ausentes; no heatmap, células vazias não significam cobertura zero.

O painel principal foi extraído do protótipo de página web desenvolvido no Observable. A versão estática preserva os gráficos e interações do painel. O heatmap usa cobertura calculada como população atendida dividida pela população total, multiplicada por 100, quando ambos os valores estão disponíveis.
