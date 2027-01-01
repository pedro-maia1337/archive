# Acervo literário

Acervo online de poemas, trechos e citações. Cada texto é lido em uma página própria, com arte inspirada no que ele diz.

**Fase atual:** design aprovado e estrutura inicial do site. As telas ainda não foram desenvolvidas.

| Caminho | Conteúdo |
|---|---|
| `PROJETO.md` | Visão, regras de conteúdo e roteiro |
| `DESIGN.md` | Guia de design a seguir nas telas |
| `BUSCAR.md` | Instruções para coletar os textos |
| `conteudo/` | Textos, autores e pendências |
| `prototipos/` | Protótipos aprovados; abrem direto no navegador |
| `arte/` | Gravuras originais e fichas de origem |
| `site/` | Código do site, em Astro |

## Ver os protótipos

Abra `prototipos/telas/inicio.html`. Depois de mudar algo em `conteudo/`, atualize as listas:

```
node prototipos/telas/gerar-dados.mjs
```

## Rodar o site

Requer Node 22.23.4 ou mais novo.

```
cd site
npm install
npm run dev
```

`npm run check` valida os tipos e `npm run build` valida todo o conteúdo, gera o site em `dist/` e monta a busca.

## Fora do repositório

- `references/`: imagens de terceiros, usadas só como referência de estilo.
- Trechos de autores protegidos, até haver autorização. Aparecem em `conteudo/indice.json`, mas o texto não está aqui.

## Licenças

A licença MIT vale para o código. As fontes têm licença SIL OFL (`site/public/fontes/licencas/`). A origem dos textos está em cada arquivo de `conteudo/`, e a das gravuras, nas fichas `ficha-de-arte.yaml`.
