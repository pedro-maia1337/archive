# Acervo literário

Acervo online de poemas, trechos e citações de autores brasileiros e internacionais. Cada texto é lido em uma página própria, com arte inspirada no que ele diz.

**Fase atual: estrutura inicial do site.** A direção visual foi aprovada e está em [`DESIGN.md`](DESIGN.md); os protótipos ficam em `prototipos/`.

---

## ⭐ Pasta de referências: `references/`

> **Abra esta pasta antes de desenhar qualquer tela.** Ela define a estética do projeto. Em caso de dúvida visual, as imagens valem mais do que a descrição escrita aqui.

| Arquivo | O que é | O que aproveitar | O que não trazer |
|---|---|---|---|
| `download_1.jfif` | Site MEK.txt, em pixel art | Arte em 1 bit com dithering; colunas divididas por fios finos; abas pequenas no topo; ilustração alta ocupando a coluna central; moldura escura sobre verde-oliva | Fonte pixelada em textos longos |
| `3d01e928eec614d24760e3a5b842ea8b.jpg` | Página antiga "Flowers in their Season" | Título pesado e centralizado; duas colunas; capitular ilustrada; texto que contorna o desenho a nanquim; legenda em versalete | Texto justificado em colunas estreitas, que abre buracos na tela |
| `87c1ca1d763be2d01e6809f187fefbcf.jpg` | Site snails.town, gótico e artesanal | Renda e molduras duplas; letra gótica; capitulares; papel manchado; objetos que escapam da moldura; seções com nome de cômodo | Excesso de objetos na área de leitura; a personagem e os gráficos do site |
| `945e75344d4ffd36ef94cb1c5053716d.jpg` | Catálogo de sementes de 1898 | Gravura botânica que invade a página; lista com linha pontilhada; texto em degraus acompanhando o desenho; densidade de catálogo | Corpo de texto minúsculo |

**Uso das imagens:** são referências de estilo, não material do site. Arte, fontes e gráficos de terceiros não devem ser copiados. As gravuras publicadas precisam vir de acervos em domínio público ou ser originais.

### Síntese

**Um impresso do século XIX que foi parar em um computador antigo.** As quatro referências têm em comum papel creme, tinta quase preta, ornamento, ilustração em preto e branco e páginas densas, mas organizadas.

---

## Linguagem visual

### Cores

Medidas nas referências, exceto o vinho, escolhido a olho a partir da renda do snails.town.

| Nome | Hex | Uso |
|---|---|---|
| Papel | `#EDE5D9` | Fundo principal |
| Creme | `#FBEBCB` | Fundo alternativo, mais quente |
| Papel velho | `#CDC5A4` | Faixas, abas e blocos de destaque |
| Tinta | `#23241D` | Texto e ilustrações |
| Oliva | `#3A422A` | Fundo externo, atrás da moldura |
| Vinho | `#4A1C2A` | Links, renda e detalhes |
| Noite | `#100D0C` | Modo noturno |
| Cinza quente | `#8D877E` | Só fios e ornamentos; contraste baixo para texto |

### Tipografia

Candidatas a testar nos protótipos. Conferir acentos do português (ã, õ, ç, é, ê) e a licença de cada uma.

| Função | Candidatas |
|---|---|
| Leitura | IM Fell English, Old Standard TT |
| Títulos | Serifa pesada de impresso antigo, a definir |
| Capitulares e logotipo | UnifrakturCook, Jacquard 24 |
| Abas, rótulos e dados | Pixelify Sans |

O texto literário **nunca** usa fonte pixelada ou gótica.

### Elementos recorrentes

- Fios finos dividindo colunas e seções
- Molduras duplas e bordas de renda
- Capitular ilustrada no início do texto
- Gravuras convertidas em 1 bit com dithering
- Índices com linha pontilhada, como no catálogo de sementes
- Legendas em versalete

---

## O leitor personalizado

É a peça central do projeto. **A tela de leitura muda conforme o texto:** a arte, a capitular, a moldura e o tom vêm de imagens presentes na obra. A estrutura e a técnica permanecem, para que tudo pareça parte do mesmo acervo.

| Fixo em todos os textos | Muda a cada texto |
|---|---|
| Grade, navegação e fios | Ilustração principal |
| Fonte e tamanho de leitura | Capitular |
| Técnica: gravura, nanquim e 1 bit | Ornamentos e borda |
| Posição da fonte e dos créditos | Cor de destaque e tom do papel |
| Controles do leitor | Composição: lateral, central ou invasiva |

### Exemplos

| Texto | Imagens da obra | Tratamento |
|---|---|---|
| *Le Bateau ivre*, Rimbaud | Barco à deriva, mar, tempestade | Ondas em dithering que se adensam conforme a rolagem |
| *Dom Casmurro*, Machado de Assis | Olhos de ressaca, mar, casa | Faixa horizontal com olhos que se desfazem em água |
| *Du côté de chez Swann*, Proust | Chá, madeleine, espinheiros em flor | Gravura botânica invadindo a margem, com texto em degraus |
| *Versos íntimos*, Augusto dos Anjos | Enterro, fera, lama | Papel manchado, moldura gótica, quase sem ornamento |
| *Tabacaria*, Álvaro de Campos (Pessoa) | Janela, rua, tabacaria em frente | Janela em 1 bit na coluna central |

### Regras

1. O texto vem primeiro: nenhuma arte passa por trás das letras.
2. A arte parte de uma imagem concreta da obra, não de um clima genérico.
3. Versos mantêm as quebras e os recuos originais, também no celular.
4. Há sempre um modo **só texto**, sem arte.
5. Animações são lentas, discretas e respeitam `prefers-reduced-motion`.
6. No celular, a arte vira abertura e respiro entre partes, sem espremer o texto.

### Ficha de arte

Cada texto do acervo tem uma ficha como esta:

```yaml
texto: le-bateau-ivre
motivos: [barco, mar, tempestade]
composicao: invasiva        # lateral | central | invasiva
papel: "#EDE5D9"
destaque: "#3A422A"
capitular: capitular-onda.svg
ilustracao: mar-1bit.png
origem_da_arte: ""          # acervo, autor, ano e licença
texto_alternativo: "Barco pequeno entre ondas altas"
```

---

## Etapa 1: protótipos de design

### Telas

1. **Leitor**, a mais importante e a primeira a ser feita
2. **Home**, com o texto do dia e as entradas do acervo
3. **Autor**, com biografia curta e índice pontilhado de textos

### Ordem de trabalho

1. Estudar `references/`.
2. Criar três direções para o leitor, todas com o mesmo texto:
   - **A. Pixel:** mais próxima do MEK.txt
   - **B. Impresso:** mais próxima da página de flores e do catálogo
   - **C. Gótico:** mais próxima do snails.town
3. Escolher uma direção ou combinar partes delas.
4. Aplicar a escolhida a **três textos bem diferentes**, para provar que o leitor muda sem perder a identidade.
5. Desenhar home e autor.
6. Adaptar as três telas para celular.

### Critérios de aprovação

- [ ] As telas parecem da mesma família que as imagens de `references/`
- [ ] É confortável ler um texto longo
- [ ] Os três leitores são distintos, mas claramente do mesmo site
- [ ] Os acentos funcionam em todas as fontes
- [ ] O contraste do texto é de pelo menos 4,5:1
- [ ] O modo só texto e a versão para celular funcionam

Os protótipos usam apenas textos em domínio público. Obras estrangeiras aparecem no original ou em tradução livre de direitos.

---

## Conteúdo e direitos autorais

| Nível | O que entra | Exemplos |
|---|---|---|
| Texto integral | Domínio público | Machado de Assis, Augusto dos Anjos, Pessoa, Rimbaud, Goethe |
| Trecho curto | Autores protegidos, com fonte e comentário | Clarice Lispector, Vinicius de Moraes, Drummond |
| Licenciado | Acordo com herdeiros ou editoras | A definir |

- Traduções têm direitos próprios, mesmo quando o original é livre.
- Todo texto precisa de **fonte verificada** e **status de direitos**.
- O uso de trechos de autores protegidos deve passar por um advogado antes da publicação.

---

## Técnica (depois do design)

| Camada | Escolha |
|---|---|
| Site | Astro + TypeScript |
| Conteúdo | Markdown/YAML em Git, validado com Zod |
| Estilo | Tailwind + variáveis CSS, trocadas pela ficha de arte |
| Interatividade | Ilhas em Preact |
| Busca | Pagefind |
| Hospedagem | Cloudflare |
| Contas e favoritos | Supabase, em fase posterior |

**Produção da arte:** gravura em domínio público → recorte → conversão para 1 bit → PNG → ficha com origem e licença.

### Estrutura de pastas

```
/
├── PROJETO.md
├── DESIGN.md           guia de design, seguir em todas as telas
├── BUSCAR.md           como coletar os textos
├── references/         ⭐ imagens de referência, só no computador local
├── prototipos/         telas aprovadas
│   ├── leitor/         leitor e modo livro
│   └── telas/          início, autores, autor, temas e índice
├── conteudo/           autores, textos e fichas de arte
├── arte/               gravuras originais e versões em 1 bit
└── site/               código (Astro)
```

---

## Roteiro

1. Protótipos de design ✓
2. **Sistema visual e estrutura do site** ← estamos aqui
3. MVP: 20 autores, cerca de 200 textos e busca; arte completa em uma seleção, conjuntos por tema nos demais
4. Descoberta: linha do tempo, movimentos e leitura bilíngue
5. Comunidade: contas, favoritos e coleções

## Decisões em aberto

- [x] Nome do projeto: Acervo literário
- [x] Direção visual: combinação do impresso (B) com a arte em pontos (A)
- [x] Temas com imagem: mar, noite, janela, flor, olhos, horas e barco
- [ ] Quem produz as artes e quantos textos terão arte exclusiva
- [x] Seções com nomes diretos: Leitura, Autores, Temas e Índice
