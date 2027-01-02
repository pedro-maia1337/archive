# Arte

As gravuras em pontos de cada texto nascem aqui. As regras estão em `DESIGN.md`, na seção "Gravuras em pontos".

| Arquivo | O que é |
| --- | --- |
| `receitas.json` | Para cada texto: gravura de origem, recorte, legenda, texto alternativo e ajustes. Em `obras`, a fonte de cada livro |
| `gerar.mjs` | Baixa os originais e escreve as peças em `site/public/arte/textos/` e as medidas e origens em `site/src/lib/artes.json` |
| `originais/` | Cópias baixadas. Fora do Git: o endereço de cada uma está na receita |

## Peças

- **topo**: a cena da placa. Repete em espelho até preencher a largura, e se desfaz para cima.
- **apaga** (em qualquer peça): tira rótulos impressos dentro do desenho. Lista de traços `[grossura, [x, y], …]`, em frações da imagem inteira.
- **lateral**: a gravura da abertura, encostada na margem esquerda. O texto corre à direita dela, em uma coluna só.
- **segunda** até **setima**: acompanham a continuação do original e a tradução. Opcionais, mas todo texto com mais de 34 versos pede ao menos uma, e os longos, cerca de uma a cada 35 a 50 versos. O leitor reparte as peças pelo texto, na ordem da receita.
- Uma peça pode vir de outro texto: `"segunda": "autor/texto#lateral"`. Prefira as que têm movimento.
- **ornamento**: a figura pequena dos dois lados do título. Opcional.

## Movimento

`movimento` na receita, em qualquer peça, menos o ornamento. Vale o que se move na obra: a neve de Joyce, o vendaval de Dante, as pombas de Raimundo Correia.

| Nome | O que faz |
| --- | --- |
| `agua` | A parte de baixo ondula. No topo, também se escreve `"agua": true` |
| `estrelas` | Os pontos claros do céu piscam |
| `nevoa` | Faixas claras passam devagar |
| `balanco` | As hastes balançam, presas pelo pé. Para plantas isoladas |
| `luz` | A claridade treme. Pede `"brilho": [x, y, raio]`, em frações da peça |
| `chuva`, `neve`, `folhas`, `petalas` | Caem sobre a cena |
| `brasas` | Sobem e se apagam |
| `areia`, `vento` | Riscos que correm: perto do chão ou na cena toda |
| `aves`, `morcegos` | Cruzam o céu |
| `cadentes` | Estrelas cadentes, uma ou outra |

Dá para juntar dois: `["agua", "estrelas"]`. O desenho de cada um está em `site/src/lib/movimento.ts`. Todos param com `prefers-reduced-motion`.

## Gerar

Na raiz do projeto, depois de `npm install` em `site/`:

```sh
node arte/gerar.mjs            # todos os textos
node arte/gerar.mjs albatros   # só os que têm "albatros" no id
```

Para dar arte a um texto novo, acrescente a receita dele e gere. Sem receita, a página usa a gravura do tema.

Só entram gravuras antigas ou originais, e a cena parte de uma imagem concreta da obra. A origem aparece no fim de cada leitura.

Le Bateau ivre tem arte exclusiva, feita à mão, em `site/public/arte/bateau-ivre/`. As artes dos protótipos continuam em `prototipos/*/comum/arte/`.

As janelas da tela Temas ficam em `temas`, no mesmo arquivo, e se geram com `node arte/gerar.mjs temas`. Um tema novo nos textos precisa de uma receita ali: sem ela, o build para e diz qual falta. Mar, noite, janela, flor, olhos, horas e barco já têm gravura própria.
