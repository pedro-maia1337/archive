# Tarefa: coletar os textos do acervo literário

Não crie design nem código do site.

## Regra principal
Nunca escreva um texto literário de memória. Abra a página da fonte e
copie dela. Se não conseguir abrir ou confirmar a autoria, não inclua o
texto: registre em `conteudo/pendencias.md`.

## Autores

**Texto integral**
- Brasil: Machado de Assis, Augusto dos Anjos, Cruz e Sousa, Castro Alves,
  Álvares de Azevedo, Gonçalves Dias, Olavo Bilac, Francisca Júlia,
  Alphonsus de Guimaraens, Lima Barreto, Mário de Andrade
- Portugal: Camões, Cesário Verde, Mário de Sá-Carneiro, Florbela Espanca,
  Fernando Pessoa e heterônimos
- Outros: Dostoiévski, Goethe, Proust, Rimbaud, Baudelaire, Verlaine,
  Rilke, Kafka, Dante, Shakespeare, Blake, Keats, Poe, Whitman,
  Púchkin, Tolstói, Tchekhov

**Trecho curto + link** (até 4 versos ou 300 caracteres, um por obra)
- Clarice Lispector, Vinicius de Moraes, Carlos Drummond de Andrade,
  Cecília Meireles, Manuel Bandeira, João Cabral de Melo Neto,
  Hilda Hilst, Manoel de Barros, Pablo Neruda, Jorge Luis Borges

## Onde buscar
1. Wikisource, no idioma original
2. Domínio Público (MEC) e Brasiliana (USP)
3. Arquivo Pessoa, Project Gutenberg e Gallica
4. Para os trechos: sites oficiais dos autores e das editoras

Não use Pensador, Pinterest, redes sociais ou sites de frases como fonte.
Citações falsas de Clarice, Drummond, Pessoa e Goethe são muito comuns:
só aceite as que tenham obra identificada.

## O que escolher
- Poemas completos e, na prosa, passagens de 80 a 400 palavras que
  funcionem sozinhas
- Misture textos famosos e menos conhecidos
- Prefira textos com imagens concretas (mar, janela, flor, olhos, noite),
  porque elas inspiram a arte do leitor
- Varie os temas: amor, morte, tempo, saudade, natureza, cidade, solidão

## Idiomas
- Obra estrangeira: salve o original
- Acrescente uma tradução sua para o português, feita direto do original,
  com `tradutor: "tradução do projeto"`
- Não copie traduções publicadas em livros

## Formato
Um arquivo por texto: `conteudo/textos/[autor]/[titulo].md`

```yaml
---
titulo: ""
autor: ""
obra: ""
ano: null
idioma: ""
tipo: poema            # poema | trecho | citacao
extensao: integral     # integral | trecho
temas: []
motivos: []            # 3 a 5 imagens concretas presentes no texto
tom: ""                # ex.: febril, sereno, irônico
fonte: ""              # edição ou site
link: ""
tradutor: ""
direitos: protegido    # só em obra protegida; apague a linha nas demais
conferido: false
---

## Original

## Tradução
```

- Preserve quebras de verso, estrofes, recuos, acentos e pontuação
- Mantenha a ortografia da fonte
- Campo desconhecido fica vazio; não invente

Um arquivo por autor: `conteudo/autores/[autor].md`, com nome, datas,
país, movimento, biografia de até 80 palavras escrita por você e link.

## Ordem de trabalho
1. **Teste:** colete só estes cinco e pare para eu aprovar:
   - *Le Bateau ivre*, Rimbaud
   - *Dom Casmurro*, Machado de Assis (passagem dos olhos de ressaca)
   - *Du côté de chez Swann*, Proust (passagem da madeleine)
   - *Versos íntimos*, Augusto dos Anjos
   - *Tabacaria*, Álvaro de Campos
2. **Lote 1:** 50 textos, no máximo 4 por autor
3. **Lote 2:** completar 200, equilibrando países, épocas e temas

## Conferência
Ao fim de cada lote, reabra cada link e compare com o arquivo: título,
autoria, primeiro e último verso e número de estrofes. Só então marque
`conferido: true`.