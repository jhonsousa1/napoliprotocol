# NapoliProtocol

Protocolos de pizza em português e inglês, com passo a passo visual — https://napoliprotocol.com

- Napolitana (receita principal): `/<idioma>/`
- New York (v0.1, em teste): `/<idioma>/new-york/`

Por [Jhonathan Sousa](https://www.instagram.com/jhonsousa1/). © 2026, todos os direitos reservados.

## Como editar

- Textos comuns do site: `src/i18n/<idioma>.json`
- Cada receita: `src/recipes/<id>/recipe.json` (padrões, cronograma, timer, avisos) e `src/recipes/<id>/<idioma>.json` (textos)
- Layout e lógica: `src/template.html`, `src/style.css`, `src/app.js` (estado, cálculo, ferramentas), `src/journey.js` (câmera, navegação)
- Desenhos dos gestos: `src/diagrams/<id>.svg`, quadros `<svg viewBox="0 0 160 120">` separados por `<!--frame-->`, sem texto nem `id=`
- Estratégia, linguagem visual e contrato de dados e marcação: `design/06-diretrizes.md`
- Gerar o site: `python3 build.py` (use `--images` para regenerar as imagens). Requer Google Chrome.
- O GitHub Pages publica a pasta `docs/`.

## Fluxo

Abertura (quantas pizzas, quando vai comer) → plano (3 dias, calendário `.ics`) → compras (o que uso e recomendo, o resto, utensílios) → 12 etapas, com pausas de geladeira → resultado (diagnóstico e diário) → regras, glossário e sobre. "Começar" e "Continuar" entram no modo imersivo; "Ler tudo em uma página" rola. Progresso, lista de compras e parâmetros ficam no navegador.

## Schema da receita

Em `<idioma>.json` (mesmas chaves e listas do mesmo tamanho em pt e en):

- `plan`: `[{day, ev, do, work}]`, um item por dia de trabalho (`ev` é o índice do cronograma).
- `kit`: `picks` `[{name, kind, qty, why}]`, `buy` `[[nome, quantidade, nota]]`, `tools` `[[nome, por quê]]`.
- `glossary`: `[[slug, termo, definição]]`. Nos campos `goal`, `li`, `ok` e `warn`, `[[texto|slug]]` abre a definição.
- `js.steps[].items[]`: `id`, `t`, `work`, `wait` (`""` se não há), `goal`, `li`, `ok`, `warn` (`""` se não há), `fix` `[[problema, o que fazer]]`, `dia` `{id, caps}` ou `null`.
- Textos aceitam `{chave}` de `CALC_KEYS` (`build.py`); o valor não traz unidade.

Em `recipe.json`, `bakeAt` é a hora padrão da refeição (19.5 = 19:30), `def.mode` é `"pizza"` e `journey` tem `open`, `plan`, `mise`, `steps`, `cold` e `end`.

## Nova receita

1. Copie `src/recipes/new-york/` para `src/recipes/<id>/` e ajuste `id`, `slug`, `order`, `version` e `ls`.
2. Escreva os textos em pt e en (mesmas chaves).
3. Monte `journey` em `recipe.json` com uma chave `photo` para cada cena e textos próprios em `cold.<id>.h/.p` e `tag.*`.
4. Rode `python3 build.py --images` para gerar as imagens de compartilhamento (usam a foto de `journey.open`).

O build falha se faltar alguma chave, desenho ou slug, se sobrar chave sem uso ou se termos exclusivos da napolitana aparecerem em outra receita.

## Jornada em imagens

A abertura e as etapas usam imagens geradas em estilo fotográfico, com capas próprias para a Napolitana e a New York. O texto e o timer ficam junto à cena no desktop e abaixo dela em telas estreitas.

- **Modo imersivo** abre uma etapa por vez, com a cena em destaque, navegação pelo índice e pelas setas do teclado e saída com Escape.
- `src/journey-photos/` contém as versões WebP e o catálogo `photos.json`, com dimensões e descrições alternativas em português e inglês. A chave `photo` de cada etapa em `recipe.json` aponta para o catálogo.
- O build copia as imagens para `docs/img/journey/`, gera `srcset` para telas de diferentes larguras e carrega as cenas abaixo da capa sob demanda. Use `python3 build.py --sizes` para conferir o peso dos arquivos.
- Os valores sobre as imagens vêm do cálculo da receita. A opção **Movimento da câmera** e a preferência de movimento reduzido do sistema controlam o deslocamento sutil das imagens durante a rolagem.
- Para abrir a prévia local, rode `python3 -m http.server 8768 --bind 127.0.0.1 --directory docs` e abra `http://127.0.0.1:8768/pt/`.
- As primeiras composições vetoriais ficam em `src/scenes/` e o histórico do projeto visual em `design/jornada/`. As fotos documentais e seus créditos continuam em `src/photos/`.

## Pendências

- Regenerar as imagens de compartilhamento e de dados estruturados (`python3 build.py --images`).
- Wake Lock durante a sessão inteira (hoje só no timer).
- Índice em folha com busca no mobile (hoje uma lista simples num `<dialog>`).
