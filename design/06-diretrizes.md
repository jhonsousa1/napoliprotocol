# NapoliProtocol · estratégia e diretrizes ("A primeira pizza")

Dez/2026. Substitui, onde divergir, os documentos 01–05 e `jornada/`.

## 1. Para quem e para quê

Quem nunca fez uma pizza napolitana. O site tem um trabalho: levar essa pessoa da pergunta "quando eu começo?" até a primeira pizza assada, sem precisar de outro site.

**O que atrapalhava**
- A abertura pedia gramas de farinha; iniciante pensa em número de pizzas e em quando vai comer.
- O plano de 3 dias, a informação mais importante, ficava numa gaveta de ajustes.
- Não havia lista de compras nem de utensílios.
- "Começar" pulava a preparação; o modo imersivo, a melhor experiência do site, era um botão secundário.
- Etapas sem propósito nem sinal claro de "está pronto"; jargão sem explicação; etiquetas internas ("Lição 1ª fornada").
- Página inteira com o mesmo cartão repetido; cor e tipos genéricos.

**Princípios**
1. **Duas perguntas, um plano.** Quantas pizzas? Quando vai comer? O site responde quando começar.
2. **Uma tela, uma decisão.** O caminho principal é o modo imersivo, uma etapa por vez. A página rolável é a mesma receita, para ler inteira.
3. **Toda etapa tem a mesma anatomia:** para quê → faça → *ponto certo* → se algo der errado.
4. **Mostre o gesto.** Onde a mão importa há um desenho de 2 a 4 quadros. A foto dá clima; o desenho ensina.
5. **Palavra comum primeiro.** Termo italiano só com explicação a um toque.
6. **Só número testado.** Nada de valor novo como se fosse do protocolo. Conhecimento geral aparece identificado como fora do que foi calibrado.

## 2. Fluxo

`abertura` (2 perguntas) → `plano` (3 dias com datas) → `mise` (compras, "uso e recomendo", utensílios) → etapas, com pausas de geladeira → `resultado` (diagnóstico + diário) → `epilogo` (regras, glossário, sobre; só na página rolável).

"Começar" e "Continuar" entram no modo imersivo. "Ler tudo em uma página" rola.

## 3. Linguagem visual

Referência: a **pizzaria de Nápoles**: mármore frio da bancada, letra condensada e pesada de saco de farinha, o azul do saco, o vermelho do tomate, o preto da boca do forno. O frio do mármore faz as fotos quentes saltarem. Nada de creme com serifa.

**Tipos** (Google Fonts, só dois)
- Títulos e números grandes: `Sofia Sans Extra Condensed`, 800–900. h1 em caixa-alta; h2/h3 em caixa normal.
- Texto: `Atkinson Hyperlegible Next` 400/700 (legível de longe, com a mão na massa). Números com `tabular-nums`. Sem fonte mono.

**Cor** (tokens; um só bloco escuro para tudo que é escuro)

| token | claro (mármore) | escuro (forno) | uso |
|---|---|---|---|
| `--paper` | `#EEF1F2` | `#121416` | fundo |
| `--paper-2` | `#FFFFFF` | `#1E2225` | superfície |
| `--ink` | `#14181B` | `#F3F5F5` | texto |
| `--ink-2` | `#47525A` | `#B9C3C8` | texto secundário |
| `--line` | `#C6CFD3` | `#3A4247` | fios |
| `--tomato` / `--on-tomato` | `#C2210F` / `#FFFFFF` | `#FF6A4D` / `#1C0803` | **ação** (botão, link) |
| `--basil` | `#1C6838` | `#7FCB93` | **ponto certo**, feito |
| `--blu` | `#17479E` | `#93B7FF` | **frio**, geladeira, espera, foco |
| `--ember` | `#A84300` | `#FFA24D` | **quente**, forno, atenção |

A cor sempre significa a mesma coisa. O bloco escuro vale para `html[data-theme=dark]`, `.bar`, `.open`, `.cold` e `html[data-view=immersive]`.

**Forma.** Cantos de 4 px em controles; nada de cartão dentro de cartão. Separar por espaço e fio. Alvo de toque ≥ 44 px. Texto do passo ≥ 18 px.

**Imagem.** Na página rolável, desktop: a foto sangra até a borda direita e ocupa a altura toda (sticky). Interlúdio de geladeira: foto em tela cheia. Celular: foto no topo, largura total.

**Movimento.** Um gesto de entrada por tela, 200–650 ms, só `transform`/`opacity`; nada em loop. Tudo desligado sem `html.mo` ou com movimento reduzido.

**Voz.** Imperativo, frases curtas, uma ação por item. Sem exclamação, sem travessão. Botão diz o que faz.

## 4. Ingredientes que uso e recomendo

- **Farinha Caputo 00 Pizzeria** (italiana)
- **Tomate Pelati Mutti 400 g** (italiano)

Bloco `picks` em `kit`, no topo da tela de compras, em pt e en. Na New York só o Mutti: a massa dela pede farinha forte. Sem embalagem falsa: tipografia. Manter "projeto independente, sem patrocínio".

## 5. Contrato de dados (`src/recipes/<id>/<lang>.json`)

pt e en: mesmas chaves, mesmos tamanhos de lista.

```jsonc
"plan": [ // um item por dia de trabalho
  {"day":"Dia 1","ev":0,"do":"Misture o pré-fermento e deixe na geladeira.","work":"15 min"} ],
"kit": {
  "picks": [{"name":"Farinha Caputo 00 Pizzeria","kind":"Farinha italiana","qty":"{flour} g","why":"…"}],
  "buy":   [["Mozzarella fresca","{cheeseTotal} g","bem escorrida"]],   // [nome, quantidade ("" se livre), nota ("" se não há)]
  "tools": [["Balança de 0,1 g","o fermento pesa só {yeast} g"]]        // [nome, por quê / alternativa]
},
"glossary": [["panetto","Panetto","definição"]],   // [slug a-z, termo, definição]
"js": {"steps":[{"day":"Dia 1","when":"noite","items":[{
  "id":"s1",                // NÃO mudar ids
  "t":"Montar o pré-fermento",
  "work":"10 min",          // mão na massa
  "wait":"1 h",             // espera; "" se não há
  "goal":"Uma frase: para que serve esta etapa.",
  "li":["uma ação por item, 2 a 6 itens"],
  "ok":"Ponto certo: o que ver, sentir ou medir (sem escrever 'ponto certo').",
  "warn":"",                // o erro que estraga tudo; "" se não há
  "fix":[["Problema","O que fazer"]],   // 0 a 3
  "dia":{"id":"jar","caps":["Cedo: …","No ponto: …","Passou: …"]}   // ou null
}]}]}
```
Somem: `time`, `src`, `tip` das etapas e `js.src`. Textos aceitam `{chave}` de `CALC_KEYS` (o valor não traz unidade) e `[[texto|slug]]` para abrir o glossário (só em `goal`, `li`, `ok`, `warn`).

`recipe.json`: `def.mode` = `"pizza"`; `journey.plan` e `journey.end` = `{"photo":"…"}`; fotos sem repetir entre etapas vizinhas.

**Desenhos** `src/diagrams/<id>.svg`: quadros `<svg viewBox="0 0 160 120">` separados por `<!--frame-->`, tantos quanto `caps`:
`jar`3 `fold`4 `lam`3 `ball`3 `proof`3 `open`3 `turn`3 `knead`3 `window`2 `knuckles`2.
Sem texto, sem `id=`, sem cor fixa: classes `dg-line` `dg-dough` `dg-shade` `dg-glass` `dg-stone` `dg-tomato` `dg-char` `dg-move` (seta) `dg-ghost` (posição anterior, tracejada).

## 6. Contrato de marcação

```html
<section class="tile open" id="abertura">{figure.scene}
 <div class="hero-inner"><h1 id="h1" tabindex="-1">…</h1><p class="lead">…</p>
  <form class="ask" id="ask" novalidate>
   <nav class="recs" aria-label>{a.rec > b + span}</nav>
   <div class="q"><label for="qty">Quantas pizzas?</label><div class="stepper"><button id="less">−</button><input id="qty"><button id="more">+</button></div></div>
   <div class="q"><label for="p-bake">Quando vai comer?</label><input id="p-bake" type="datetime-local"></div>
   <div class="answer" aria-live="polite"><a class="next-ev" id="nextEv" href="#plano" hidden></a><p class="sum" id="sum"></p></div>
   <div class="alert" id="schedWarn" hidden></div>
   <div class="acts"><a class="btn primary" id="resume" hidden></a><button class="btn primary" type="submit" id="go">Começar</button><a class="btn ghost" href="#plano">Ler tudo em uma página</a></div>
  </form></div></section>

<section class="tile plan" id="plano">{figure.scene}<div class="card"><p class="eyebrow">…</p><h2 id="h-plano" tabindex="-1">…</h2><p class="goal">…</p>
 <ol class="days"><li><b>Dia 1</b><span class="when" data-when="0"></span><p>…</p><span class="work">15 min</span></li></ol>
 <details class="more"><summary>Ver todos os horários</summary><ol class="tl" id="timeline"></ol></details>
 <button type="button" class="btn ghost" id="icsBtn">Salvar no calendário</button>
 <div class="foot"><a class="btn primary next" href="#mise">…</a></div></div></section>

<section class="tile mise" id="mise">{figure.scene}<div class="card">… <h2 id="h-mise" tabindex="-1">
 <section class="picks" aria-labelledby="h-picks"><h3 id="h-picks">Uso e recomendo</h3><ul><li class="pick"><span class="kind">Farinha italiana</span><b class="name">Caputo…</b><span class="qty">800 g</span><p>…</p></li></ul></section>
 <h3 class="sub">…</h3><ul class="checks" ><li><label><input type="checkbox" data-shop="buy-0"><span class="what"><b>Mozzarella fresca</b><small>bem escorrida</small></span><span class="qty">350 g</span></label></li></ul>
 <h3 class="sub">…</h3><ul class="checks">… data-shop="tool-0" …</ul>
 <details class="more"><summary>Tabela do padeiro</summary> .tbl-wrap > table (como hoje) + .split </details><div class="alert" id="warnBox" hidden></div>
 <div class="foot"><a class="btn primary next">…</a></div></div></section>

<ol class="journey"><li><h2 class="day-h"><b>Dia 1</b><span>noite</span><span class="when" data-when="0"></span></h2>
 <article class="tile step" id="s1" data-heat="work|hot" …>{figure.scene}
  <div class="card"><p class="eyebrow">Dia 1 · Etapa 01 <span class="when" data-when="0"></span><span class="now" hidden>agora</span></p>
   <h3 id="h-s1" tabindex="-1">…</h3><p class="goal">…</p>
   <p class="times"><span class="t-work"><b>10 min</b> de trabalho</span><span class="t-wait"><b>1 h</b> de espera</span></p>
   {.timer só na etapa de assar}
   <ol class="ins"><li>…</li></ol>
   <figure class="dia" data-n="3"><ol><li><svg/><span>legenda</span></li></ol></figure>
   <p class="ok"><b>Ponto certo</b> …</p><p class="warn"><b>Atenção</b> …</p>
   <div class="fix"><details><summary>Problema</summary><p>…</p></details></div>
   <div class="foot"><label class="done"><input type="checkbox" data-step="s1"><span>Feito</span></label><a class="btn primary next" data-done="s1" href="#frio1">Feito, próxima</a></div></div></article>
 <aside class="tile cold" id="frio1" data-heat="cold">{figure.scene}<div class="card">.eyebrow, h3, p.big, p, p.left[data-left], .foot > a.btn.primary.next</div></aside></li></ol>

<section class="tile end" id="resultado">{figure.scene}<div class="card"><h2 id="h-resultado" tabindex="-1">… #chips #diagOut <details class="more" id="diario"> form + #logList </details></div></section>
<section class="epi" id="epilogo">…</section>

<button type="button" class="term" popovertarget="g-panetto">panetti</button>
<div class="gloss" id="g-panetto" popover><b>Panetto</b><p>…</p></div>
```

## 7. Invariantes

- Ids de etapas e chaves de `localStorage` (`LS:p`, `:done`, `:log`, `np-*`) não mudam: guardam o progresso das pessoas.
- `buildLD` lê `#mise tbody` (células 0 e 2), `.journey article.step`, `h3` e os itens de `.ins`. Nada além do nome na célula do ingrediente.
- `prerender()` casa trechos exatos de `timeline`, `nextEv`, `schedWarn`, `when`, `left`, `mini`: mudar marcação = mudar regex.
- Todo `.tile` está em `seq` de `build_journey`.
- São 12 etapas nas duas receitas.
- Funciona sem JS: tudo legível, sem botão morto. Contraste AA nos dois temas. Sem rolagem horizontal a partir de 320 px.
