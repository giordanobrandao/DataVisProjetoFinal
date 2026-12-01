# Evolução do Saneamento Básico no Ceará (2001–2022)

Projeto final da disciplina de Visualização de Dados, dedicado à análise da evolução dos serviços de abastecimento de água e esgotamento sanitário nos municípios cearenses, no período de 2001 a 2022, com base em dados do Sistema Nacional de Informações sobre Saneamento (SNIS) disponibilizados pela Companhia de Água e Esgoto do Ceará (CAGECE).

## Objetivo

Investigar como os serviços de saneamento evoluíram ao longo do período analisado, considerando as diferenças entre municípios, a expansão da população atendida e a relação entre o crescimento populacional e a cobertura dos serviços.

O projeto busca responder à seguinte questão de pesquisa:

**A evolução da cobertura dos serviços de saneamento acompanhou o crescimento populacional dos municípios cearenses entre 2001 e 2022?**

A análise considera indicadores de abastecimento de água, esgotamento sanitário, população atendida, investimentos, perdas na distribuição e tarifas, permitindo explorar tendências temporais e diferenças entre os municípios presentes na base de dados.

## Estrutura do repositório

O repositório está organizado da seguinte forma:

- `dados-limpos/`: conjunto de dados após o processo de limpeza e preparação.
  - `dicionario_variaveis.csv`: descrição das variáveis utilizadas na análise.
  - `snis_ce_limpo.csv`: base de dados tratada.
- `proposta/`: documentos relacionados à proposta inicial do projeto.
  - `Proposta_Projeto_Final_Saneamento_CE.pdf`: documento da proposta.
  - `Slide_Apresentacao_Proposta.pdf`: apresentação da proposta.
- `site/`: aplicação web interativa de visualização dos dados.
  - `index.html`: estrutura principal da página.
  - `style.css`: estilos e apresentação visual.
  - `script.js`: implementação das visualizações e interações.
  - `dados/painel_saneamento.json`: conjunto de dados utilizado pela aplicação.
- `data-cleaning.ipynb`: notebook utilizado no processo de limpeza e preparação dos dados.
- `painel_saneamento.json`: conjunto de dados estruturado utilizado no painel interativo.
- `snis-raw-data.csv`: conjunto de dados original.

## Tecnologias utilizadas

- **Python:** utilizado no processo de limpeza e preparação dos dados.
- **Jupyter Notebook:** ambiente utilizado para desenvolvimento e documentação do processamento dos dados.
- **D3.js:** biblioteca JavaScript utilizada na construção das visualizações interativas.
- **HTML5:** estruturação da aplicação web.
- **CSS3:** estilização e organização visual da página.
- **JavaScript:** implementação das interações, filtros e manipulação dos dados.

## Aplicação web

O projeto disponibiliza uma aplicação web interativa que permite explorar a evolução dos indicadores de abastecimento de água e esgotamento sanitário nos municípios presentes na base de dados.

A aplicação apresenta diferentes visualizações coordenadas, permitindo analisar os dados sob perspectivas complementares:

- **Gráfico de linhas:** apresenta a evolução temporal dos indicadores de cobertura dos serviços.
- **Gráfico de barras:** permite comparar a variação da cobertura entre municípios e analisar os componentes associados a essa variação.
- **Gráficos de população:** permitem observar a evolução da população total, atendida e não atendida.
- **Gráfico de dispersão com bolhas:** explora a relação entre o crescimento populacional e o crescimento da população atendida.
- **Mapa de calor (heatmap):** permite comparar a cobertura dos serviços entre municípios e anos.

As visualizações possuem mecanismos de interação, como filtros por indicador, seleção de municípios e seleção de períodos. As interações são coordenadas, de modo que alterações em uma visualização podem refletir nas demais.

## Fonte dos dados

Os dados utilizados foram obtidos a partir da Série Histórica do Sistema Nacional de Informações sobre Saneamento (SNIS), considerando os registros referentes aos municípios do Ceará presentes na base disponibilizada pela CAGECE.

Também foram utilizados dados do Índice Nacional de Preços ao Consumidor Amplo (IPCA), disponibilizados pelo Instituto Brasileiro de Geografia e Estatística (IBGE), para a atualização monetária dos valores de investimento.

O conjunto analisado contempla registros municipais no período de 2001 a 2022. A disponibilidade de informações varia entre municípios, anos e indicadores. Portanto, a ausência de valores não deve ser interpretada como inexistência do serviço.

## Repositório de prototipação

Os primeiros protótipos das visualizações foram desenvolvidos no Observable, utilizando D3.js.

[Visualizações prototipadas no Observable](https://observablehq.com/d/ce81b8a8924327ff)

## Como executar a aplicação web localmente

A aplicação web utiliza HTML, CSS e JavaScript, com a biblioteca D3.js para construção das visualizações. Para executá-la, é necessário iniciar um servidor HTTP local, pois o navegador pode restringir o carregamento dos arquivos JSON quando a página é aberta diretamente pelo sistema de arquivos.

### Pré-requisitos

- Computador com Windows, Linux ou macOS.
- Python 3 instalado.
- Navegador web atualizado, como Google Chrome, Mozilla Firefox ou Microsoft Edge.
- Conexão com a internet para carregar a biblioteca D3.js e as fontes externas utilizadas pela página.

### Passo a passo

**1. Obter o repositório**

Clone o repositório utilizando o Git:

```bash
git clone https://github.com/giordanobrandao/DataVisProjetoFinal.git
```

Também é possível baixar o repositório diretamente pelo GitHub, utilizando a opção **Code → Download ZIP**. Nesse caso, extraia o conteúdo do arquivo ZIP em uma pasta do computador.

**2. Acessar a pasta do projeto**

Abra a pasta `DataVisProjetoFinal` no computador.

**3. Abrir um terminal na pasta do projeto**

No Windows, abra a pasta no Explorador de Arquivos, clique na barra de endereço, digite `powershell` e pressione Enter.

No Linux ou macOS, abra um terminal e navegue até a pasta do repositório utilizando o comando `cd`.

**4. Iniciar o servidor HTTP local**

Com o terminal aberto na raiz do repositório, execute:

```bash
python -m http.server 8000
```

Caso o comando `python` não seja reconhecido no Windows, tente:

```bash
py -m http.server 8000
```

O servidor será iniciado na porta 8000. Mantenha o terminal aberto enquanto estiver utilizando a aplicação.

**5. Acessar a aplicação**

Abra um navegador web e digite o seguinte endereço:

```text
http://localhost:8000/site/
```

A página inicial da aplicação será carregada e as visualizações estarão disponíveis para interação.

**6. Encerrar o servidor**

Quando terminar de utilizar a aplicação, retorne ao terminal onde o servidor está em execução e pressione `Ctrl + C` para encerrá-lo.

### Observações

- Não é necessário instalar dependências JavaScript ou configurar um ambiente Node.js.
- A aplicação utiliza arquivos JSON armazenados no próprio repositório.
- A biblioteca D3.js e as fontes externas são carregadas pela internet. Portanto, é necessária uma conexão ativa para que todos os elementos da página sejam exibidos corretamente.
- O servidor deve ser iniciado na raiz do repositório, pois o endereço de acesso utiliza o caminho `site/`.

## Publicação

A aplicação poderá ser acessada diretamente pelo navegador após sua publicação no GitHub Pages. O endereço público será disponibilizado nesta seção após a configuração da hospedagem.

---
