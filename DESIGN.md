# Design do Acervo literário

Guia das telas do site. Foi tirado dos protótipos aprovados em `prototipos/`: quando este texto e um protótipo divergirem, vale o protótipo.

**Ideia:** um impresso do século XIX que foi parar em um computador antigo. Papel creme, tinta quase preta, gravuras em pontos, letra gótica nos títulos e páginas densas, mas organizadas.

| Tela | Protótipo |
|---|---|
| Início | `prototipos/telas/inicio.html` |
| Leitor | `prototipos/leitor/leitor.html` |
| Modo livro | `prototipos/leitor/livro.html` |
| Autores | `prototipos/telas/autores.html` |
| Autor | `prototipos/telas/autor.html` |
| Temas | `prototipos/telas/temas.html` |
| Índice | `prototipos/telas/indice.html` |

Os protótipos abrem direto no navegador, sem instalar nada.

## Regras que não mudam

1. O texto vem primeiro. Nenhuma arte passa por trás das letras.
2. O texto literário usa sempre Old Standard TT. Nunca fonte gótica ou pixelada.
3. Os versos mantêm quebras, recuos e grafia da fonte. Verso que não cabe na linha continua recuado em 1,6em.
4. A arte parte de uma imagem concreta da obra, não de um clima genérico.
5. Só entra gravura antiga ou arte original, com a origem registrada em uma ficha.
6. O contraste do texto é de pelo menos 4,5:1.
7. Todo leitor tem modo **Só texto** e modo **Noite**.
8. As animações são lentas e param com `prefers-reduced-motion`.

## Cores

| Nome | Dia | Noite | Uso |
|---|---|---|---|
| Fundo | `#FBEBCB` | `#100D0C` | Página |
| Texto | `#23241D` | `#E2D9CA` | Texto e pontos das gravuras |
| Faixa | `#CDC5A4` | `#332C25` | Blocos de destaque, verso marcado |
| Link | `#4A1C2A` | `#DDA0AC` | Links, renda, palavra encontrada |
| Fio | `#8D877E` | `#6B645B` | Só linhas; contraste baixo demais para texto |

**Placa escura** (aberturas do início, do leitor e de Temas), igual de dia e de noite: fundo `#14110F`, letra `#EDE5D9`, filete `#CDC5A4`, pontos da gravura `#C9BEAC`.

**Modo livro:** ambiente `#0B0B0A`, letra da barra `#EAD9B8`, fio da barra `#8A7F68`; no papel, texto `#17110D`, títulos e cabeços `#2F1F14`, filetes `#3A281A`. Chamas `#FFF0C8`, `#FFBA54` e `#E28A30`; cera `#F0E5BE`.

Contrastes medidos: texto no fundo, 13,3 de dia e 13,8 de noite; link, 12,0 e 8,9; texto na faixa, 9,0 e 9,8.

## Tipografia

| Fonte | Função |
|---|---|
| Old Standard TT 400, 400 itálico, 700 | Leitura, navegação, listas, legendas |
| Jacquard 24 | Títulos de tela, capitulares, letras, temas e anos do índice |
| Inknut Antiqua 800 | Só o nome do site na barra |
| Pixelify Sans | Rótulos do painel lateral e dados do leitor |
| Source Serif 4 600 | Nomes de autor no índice, na lista e nos grupos |

Todas têm licença SIL OFL. Os arquivos atuais cobrem o alfabeto latino; em russo, o navegador usa outra fonte. **Falta escolher uma fonte com cirílico.**

| Elemento | Medida |
|---|---|
| Corpo da interface | 18px / 1,45 |
| Poema no leitor | 21px / 1,55; 19px abaixo de 1400px; 18,5px no celular |
| Título do leitor | `clamp(84px, 12vw, 168px)` |
| Título das demais telas | entre 84px e 172px, conforme a tela |
| Capitular | 150px, três ou quatro linhas de altura |
| Versal (subtítulos) | 700, maiúsculas, espaço entre letras de 0,07em |
| Escala do leitor (A−, A+) | 0,85 a 1,5, em passos de 0,1 |

Nos títulos góticos, cada letra fica um pouco fora da linha e flutua devagar (5,2s, em 9 passos). É a única animação permitida em letras.

## Estrutura das páginas

- **Barra:** 48px, fixa no topo, fundo da página e fio de 1px embaixo. Navegação à esquerda (Autores, Temas, Índice), "Acervo literário." no centro e controles à direita. Só texto, sem ícones nem caixas. A tela atual é sublinhada; ao passar o mouse, a opção ganha um fundo leve de canto arredondado; a opção ligada inverte as cores.
- **Margem lateral:** `clamp(20px, 4vw, 60px)`.
- **Largura máxima:** 1240px para a folha do leitor, 1440px a 1700px nas outras telas.
- **Painel lateral do leitor:** 260px, com sobre o poema, progresso, ver também e palavras.
- **Rodapé:** fio duplo de 3px, com a fonte do texto e a origem da arte. Só nas páginas de leitura e de entrevista; nenhuma outra tela tem rodapé.
- **Cantos retos** em placas, filetes e pranchas. O que se clica em caixa (controles, botões, janelas dos temas) tem canto arredondado (`--canto`) e o mesmo fundo ao passar o mouse (`--realce`). Sem sombras, degradês ou cartões, fora o papel e a luz do modo livro.

## Peças recorrentes

- **Fios** de 1px dividem colunas e seções.
- **Filete duplo:** duas linhas finas paralelas, em placas, janelas e pranchas.
- **Renda em pixel**, 45px de altura, encerra as aberturas escuras. Uma por tela.
- **Linha pontilhada** liga o nome ao dado, como em catálogo antigo.
- **Listas em degraus** acompanham o contorno da gravura (Autores).
- **Capitular** gótica abre o texto. A letra continua no texto para cópia e leitores de tela.

## Gravuras em pontos

1. Escolher uma gravura antiga com a imagem da obra.
2. Recortar e gravar em tons de cinza: canal vermelho para o tom, verde para o recorte.
3. Desenhar no navegador com trama Bayer 8×8; **cada ponto mede 2px**. Não ampliar a imagem pronta, para os pontos ficarem nítidos.
4. De dia, desenhar só a tinta, e o papel aparece. De noite e nas placas, desenhar só a luz.
5. Movimento opcional e discreto, tirado do que acontece na obra: água, estrelas, chuva, neve, folhas, vento, aves, luz que treme, ou uma gravura que se dissolve na seguinte conforme a rolagem.
6. Registrar obra, autor, ano, página e link na ficha de arte, e escrever o texto alternativo.

O código de referência está em `prototipos/telas/comum/pontos.js` e `prototipos/leitor/comum/mar.js`. Os movimentos do leitor estão em `site/src/lib/movimento.ts` e a lista deles, em `arte/README.md`.

## Telas

- **Início:** um texto por dia abre a página, com título, uma estrofe e a cena animada dele. A fila está em `site/src/lib/dia.ts`; vale a data de quem visita. Depois vem o sumário com busca.
- **Leitor:** placa com título e cena animada, painel lateral e poema. Em texto longo, uma gravura animada acompanha cada trecho, do começo ao fim; no celular, ela entra entre estrofes. As gravuras ficam à esquerda e o texto corre à direita em uma coluna só, sempre na mesma margem e com o mesmo espaço entre estrofes, do original à tradução. A arte muda com a obra; grade, fontes, controles e créditos ficam iguais.
- **Autores:** lista pontilhada que desce pelo contorno de uma planta. Só entram autores com texto publicado. O protótipo mostra a versão anterior, com a lista "em preparo".
- **Autor:** retrato em alto contraste, biografia curta, régua da vida e índice dos textos.
- **Temas:** quatro categorias (**poemas, fragmentos, prosa, entrevistas**). As três primeiras têm as janelas dos seus temas, dos que têm mais textos aos que têm menos. Cada janela abre a página do tema: gravura, título e lista de textos, sem citações. Janela, flor, olhos, horas e barco são palavras, não etiquetas: reúnem os textos em que a palavra aparece no original. As entrevistas não têm temas: são uma lista só, em ordem alfabética, com a ficha de cada uma. Cada entrevista abre em página própria, com o texto na íntegra, sem sair do site; só aparecem as que têm texto. O protótipo mostra a versão anterior, de sete janelas.
- **Retratos:** cada autor com imagem disponível tem o rosto em pontos, 300×344, feito por `node arte/gerar.mjs retratos [autor]` com a receita em `arte/receitas.json` (`rosto` = centro, alto da cabeça e altura até o queixo). Rimbaud usa a gravura de Vallotton. Retrato imaginado ou de identificação incerta é declarado na legenda, em `site/src/lib/retratos.json`. Sem retrato: os heterônimos, Martim Codax e Maria Firmina dos Reis.
- **Índice:** textos e entrevistas (estas com o tema "entrevista"); busca sem exigir acentos, filtros por autor e tema, e ordem por título, autor, tema ou ano.

## Modo livro

- Livro antigo aberto sobre fundo quase preto, sem capa visível. O papel vem de folhas digitalizadas de um volume de 1871.
- Nas laterais, folhas soltas, irregulares e de tons diferentes. A pilha da esquerda cresce conforme a leitura avança.
- Bordas gastas, pequenos rasgos e lombada escura com marcas de costura.
- Três velas em pontos, com raios em meio-tom. Cada uma apaga e acende com um clique, e a luz do papel acompanha.
- Barra igual à do leitor, em negativo: "Fechar livro", título e "Apagar velas".
- "Anterior" e "Próxima" são impressos no pé da página, em maiúsculas espaçadas, com seta em pixel. Somem durante a virada.
- A folha se curva a partir da lombada. Aceita clique, arraste, toque e teclado; cliques rápidos entram em fila.
- Abaixo de 820px, mostra uma página por vez.
- Do texto ao livro, e de volta, uma tela se dissolve na outra em 0,55s.
- Com movimento reduzido, a página troca sem animação e as velas ficam paradas.

## Celular

- A navegação vira uma linha própria, com os quatro links.
- A arte abre a página ou separa partes do texto; nunca aperta o verso.
- Alvos de toque com pelo menos 44px, também em tablet e com o celular deitado (`pointer: coarse`).
- Fundo ao passar o mouse só com `hover: hover`: no toque ela ficaria presa.
- As gravuras são baixadas pouco antes de aparecer na tela.
- Sem rolagem horizontal a partir de 340px de largura.

## Evitar

- Ornamento desenhado por código que pareça cartum: papel, pergaminho, fitas, bússolas, arabescos. Para material antigo, usar digitalização real.
- Velas, livros e cenários genéricos de banco de imagem.
- Cinza `#8D877E` em texto.
- Texto justificado em coluna estreita.
- Copiar arte das imagens de referência. Elas servem só de estilo.

## Antes de aprovar uma tela

- [ ] Parece da mesma família dos protótipos
- [ ] Nenhuma arte encosta no texto
- [ ] Versos conferidos com o arquivo em `conteudo/`
- [ ] Contraste de 4,5:1 de dia e de noite
- [ ] Modo só texto, A−/A+, teclado e foco visível
- [ ] Movimento reduzido respeitado
- [ ] Conferida em 360, 390, 1024, 1280, 1440 e 1920px
- [ ] Fonte do texto e origem da arte no rodapé
