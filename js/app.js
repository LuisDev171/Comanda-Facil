(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = Cmd.esc, rs = Cmd.rs, app = $("#app");
  var S = { tab: "mesas", cid: null, form: null, forma: "", toastT: null };
  var FORMAS = { pix: "Pix", dinheiro: "Dinheiro", cartao: "Cartão" };

  function k(v) { return "R$ " + v.toLocaleString("pt-BR", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
  function toast(m) { var t = $("#toast"); t.textContent = m; t.hidden = false; clearTimeout(S.toastT); S.toastT = setTimeout(function () { t.hidden = true; }, 3500); }
  function marca(tab) { $$("#abas button").forEach(function (b) { if (b.dataset.tab === tab) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); }); }
  function ir(tab) { S.tab = tab; S.cid = null; S.form = null; S.forma = ""; marca(tab); pinta(); window.scrollTo(0, 0); }
  function topo() { window.scrollTo(0, 0); }
  function tempo(c) { var m = Math.max(0, Math.round((Date.now() - c.aberta) / 60000)); return m < 60 ? m + " min" : Math.floor(m / 60) + "h" + String(m % 60).padStart(2, "0"); }
  function pinta() {
    $("#negocio").textContent = Cmd.D().cfg.nome || "";
    if (S.form) return telaFormItem(S.form.id);
    if (S.cid) return telaComanda(Cmd.cm(S.cid));
    ({ mesas: telaMesas, cardapio: telaCardapio, caixa: telaCaixa, ajustes: telaAjustes })[S.tab]();
  }

  /* ---------- Mesas ---------- */
  function telaMesas() {
    var ab = Cmd.abertas(), cx = Cmd.caixa(), vazio = !Cmd.D().itens.length && !Cmd.D().cmds.length;
    app.innerHTML = '<section class="cards"><div class="num"><b>' + cx.nAbertas + '</b><span>comandas abertas</span></div><div class="num"><b>' + k(cx.aberto) + '</b><span>em aberto</span></div><div class="num ok"><b>' + k(cx.total) + '</b><span>faturado hoje</span></div></section>' +
      '<form id="fAbrir" class="abrir" autocomplete="off"><input id="a-n" maxlength="30" placeholder="Mesa ou nome (ex.: Mesa 4)" aria-label="Mesa ou nome"><button class="btn primary" type="submit">Abrir</button></form><p class="erro" id="erro" role="alert"></p>' +
      (ab.length ? '<div class="mesas">' + ab.map(function (c) { var q = c.itens.reduce(function (s, l) { return s + l.qtd; }, 0); return '<button type="button" class="mesa" data-cmd="' + c.id + '"><b>' + esc(c.nome) + '</b><small>aberta há ' + tempo(c) + ' · ' + q + (q === 1 ? " item" : " itens") + '</small><span class="v">' + k(Cmd.total(c)) + '</span></button>'; }).join("") + '</div>' :
        (vazio ? '<div class="vazio"><b>Comece pelo cardápio</b><p>Cadastre seus itens e depois abra uma comanda, ou veja o app com exemplos.</p><div class="bt" style="justify-content:center"><button type="button" class="btn primary" data-novoitem>Cadastrar item</button><button type="button" class="btn" data-demo>Ver com exemplos</button></div></div>' : '<div class="vazio"><p>Nenhuma comanda aberta. Digite a mesa acima e toque em Abrir.</p></div>'));
  }

  /* ---------- Comanda ---------- */
  function telaComanda(c) {
    if (!c) { S.cid = null; return pinta(); }
    var aberta = !c.fechada, itens = c.itens.map(function (l) {
      return '<li><span class="tx"><b>' + esc(l.nome) + '</b><small>' + rs(l.preco) + ' cada · ' + rs(l.preco * l.qtd) + '</small></span>' + (aberta ? '<span class="qtd"><button type="button" data-menos="' + l.item + '" aria-label="Tirar um ' + esc(l.nome) + '">−</button><b>' + l.qtd + '</b><button type="button" data-mais="' + l.item + '" aria-label="Mais um ' + esc(l.nome) + '">+</button></span>' : '<b>' + l.qtd + 'x</b>') + '</li>';
    }).join("");
    var menu = "";
    if (aberta) {
      var it = Cmd.D().itens;
      menu = '<section class="bloco cats"><h2>Lançar item</h2>' + (it.length ? Cmd.CATS.map(function (cat) {
        var l = it.filter(function (i) { return i.cat === cat; }); if (!l.length) return "";
        return '<h2 class="sec">' + cat + '</h2><div class="menu">' + l.map(function (i) { return '<button type="button" data-lanca="' + i.id + '"><b>' + esc(i.nome) + '</b><span>' + rs(i.preco) + '</span></button>'; }).join("") + '</div>';
      }).join("") : '<p class="dica">Seu cardápio está vazio.</p><button type="button" class="btn block" data-tab="cardapio">Cadastrar itens</button>') + '</section>';
    }
    var sub = Cmd.subtotal(c), tx = Cmd.taxaVal(c), cfgTaxa = Cmd.D().cfg.taxa;
    var resumo = '<section class="bloco"><h2>Conta</h2>' + (c.itens.length ? '<ul class="its">' + itens + '</ul>' : '<p class="dica">Nenhum item lançado ainda.</p>') +
      '<div style="margin-top:12px"><div class="linha"><span>Subtotal</span><span>' + rs(sub) + '</span></div>' +
      (cfgTaxa > 0 ? (aberta ? '<label class="chk"><input type="checkbox" id="k-taxa"' + (c.taxa ? " checked" : "") + '> Serviço de ' + cfgTaxa + '% (' + rs(tx) + ')</label>' : (tx ? '<div class="linha"><span>Serviço ' + cfgTaxa + '%</span><span>' + rs(tx) + '</span></div>' : "")) : "") +
      (aberta ? '<div class="dupla"><label>Desconto (R$)<input id="k-desc" inputmode="decimal" value="' + (c.desc ? String(c.desc).replace(".", ",") : "") + '" placeholder="0"></label><label>Pessoas<input id="k-pes" inputmode="numeric" value="' + c.pessoas + '"></label></div>' : (c.desc ? '<div class="linha"><span>Desconto</span><span>-' + rs(c.desc) + '</span></div>' : "")) +
      '<div class="linha t"><span>Total</span><span>' + rs(Cmd.total(c)) + '</span></div>' + (c.pessoas > 1 ? '<div class="linha"><span>Por pessoa (' + c.pessoas + ')</span><b>' + rs(Cmd.porPessoa(c)) + '</b></div>' : '') + '</div></section>';
    var rodape = aberta ?
      '<section class="bloco"><h2>Fechar conta</h2><div class="forma" role="group" aria-label="Forma de pagamento">' + Object.keys(FORMAS).map(function (f) { return '<button type="button" data-forma="' + f + '" aria-pressed="' + (S.forma === f) + '">' + FORMAS[f] + '</button>'; }).join("") + '</div><p class="erro" id="erro" role="alert"></p><button type="button" class="btn primary block" data-fechar>Fechar conta</button></section>' +
      '<div class="acoes">' + (c.itens.length ? '<a class="btn" target="_blank" rel="noopener" href="' + esc(Cmd.linkConta(c)) + '">Enviar conta no WhatsApp</a>' : '') + '<button type="button" class="btn leve perigo" data-delcmd>Excluir comanda</button></div>' :
      '<section class="bloco"><p><b>Paga em ' + FORMAS[c.forma] + '</b> às ' + Cmd.hora(c.fechada) + '</p></section><div class="acoes"><a class="btn" target="_blank" rel="noopener" href="' + esc(Cmd.linkConta(c)) + '">Enviar conta no WhatsApp</a><button type="button" class="btn leve" data-reabre>Reabrir comanda</button></div>';
    app.innerHTML = '<div class="bar"><button type="button" class="btn" data-voltar>← Voltar</button></div><section class="bloco cab"><div class="topo2"><h1>' + esc(c.nome) + '</h1><span class="tag ' + (aberta ? "amb" : "ok") + '">' + (aberta ? "Aberta há " + tempo(c) : "Fechada") + '</span></div></section>' + resumo + menu + rodape;
  }

  /* ---------- Cardápio ---------- */
  function telaCardapio() {
    var it = Cmd.D().itens;
    app.innerHTML = '<div class="topo2"><h1>Cardápio</h1><button type="button" class="btn primary" data-novoitem>Novo item</button></div>' +
      (it.length ? Cmd.CATS.map(function (cat) {
        var l = it.filter(function (i) { return i.cat === cat; }); if (!l.length) return "";
        return '<h2 class="sec">' + cat + '</h2>' + l.map(function (i) { return '<button type="button" class="item" data-edit="' + i.id + '"><span class="tx"><b>' + esc(i.nome) + '</b></span><b>' + rs(i.preco) + '</b></button>'; }).join("");
      }).join("") : '<div class="vazio"><b>Cardápio vazio</b><p>Cadastre os itens que você vende para lançar nas comandas.</p><button type="button" class="btn primary" data-novoitem>Novo item</button></div>');
  }
  function telaFormItem(id) {
    var i = id ? Cmd.it(id) : { nome: "", preco: "", cat: "Bebidas" };
    app.innerHTML = '<form id="fItem" novalidate autocomplete="off"><div class="bar"><button type="button" class="btn" data-cancel>← Cancelar</button></div><section class="bloco"><h2>' + (id ? "Editar item" : "Novo item") + '</h2>' +
      '<label>Nome<input id="i-n" maxlength="60" value="' + esc(i.nome) + '"></label><div class="dupla"><label>Preço (R$)<input id="i-p" inputmode="decimal" value="' + (i.preco ? String(i.preco).replace(".", ",") : "") + '"></label><label>Categoria<select id="i-c">' + Cmd.CATS.map(function (c) { return '<option' + (i.cat === c ? " selected" : "") + '>' + c + '</option>'; }).join("") + '</select></label></div>' +
      '<p class="erro" id="erro" role="alert"></p><button class="btn primary block" type="submit">Salvar item</button>' + (id ? '<button type="button" class="btn leve perigo block" data-delitem>Excluir item</button><p class="dica">Comandas já lançadas não mudam.</p>' : '') + '</section></form>';
  }

  /* ---------- Caixa ---------- */
  function telaCaixa() {
    var x = Cmd.caixa(), l = Cmd.fechadasHoje();
    app.innerHTML = '<section class="cards"><div class="num ok"><b>' + k(x.total) + '</b><span>faturado hoje</span></div><div class="num"><b>' + x.n + '</b><span>comandas fechadas</span></div><div class="num"><b>' + k(x.ticket) + '</b><span>média por comanda</span></div></section>' +
      '<section class="bloco"><h2>Por forma de pagamento</h2><div class="linha"><span>Pix</span><b>' + rs(x.pix) + '</b></div><div class="linha"><span>Dinheiro</span><b>' + rs(x.dinheiro) + '</b></div><div class="linha"><span>Cartão</span><b>' + rs(x.cartao) + '</b></div></section>' +
      (x.top.length ? '<section class="bloco"><h2>Mais vendidos hoje</h2><ul class="its">' + x.top.map(function (t) { return '<li><span>' + esc(t.nome) + '</span><b>' + t.qtd + '</b></li>'; }).join("") + '</ul></section>' : '') +
      '<h2 class="sec">Comandas fechadas hoje</h2>' + (l.length ? l.map(function (c) { return '<button type="button" class="item" data-cmd="' + c.id + '"><span class="tx"><b>' + esc(c.nome) + '</b><small>' + Cmd.hora(c.fechada) + ' · ' + FORMAS[c.forma] + '</small></span><b>' + rs(c.totalFinal) + '</b></button>'; }).join("") : '<div class="vazio"><p>Nenhuma comanda fechada hoje.</p></div>');
  }

  /* ---------- Ajustes ---------- */
  function telaAjustes() {
    var c = Cmd.D().cfg;
    app.innerHTML = '<section class="bloco"><h2>Seu estabelecimento</h2><form id="fCfg" autocomplete="off"><label>Nome (aparece na conta)<input id="c-n" value="' + esc(c.nome) + '" placeholder="Ex.: Bar do Beto"></label><label>WhatsApp<input id="c-t" inputmode="tel" value="' + esc(Cmd.maskFone(c.tel)) + '" placeholder="(12) 99999-9999"></label><label>Serviço (%), deixe 0 se não cobra<input id="c-x" inputmode="decimal" value="' + c.taxa + '"></label><button class="btn primary block" type="submit">Salvar</button></form></section>' +
      '<section class="bloco"><h2>Dados</h2><div class="grupo"><button type="button" class="btn" data-demo>Carregar exemplos</button><button type="button" class="btn" data-exp>Baixar cópia</button><label class="btn" tabindex="0">Restaurar cópia<input type="file" id="imp" accept="application/json" hidden></label></div><p class="dica">Os dados ficam só neste aparelho. Baixe uma cópia de vez em quando. O app registra o que você lança: ele não cobra, não emite nota fiscal e não confirma Pix.</p></section>';
  }

  /* ---------- Eventos ---------- */
  document.addEventListener("click", function (e) {
    var b = e.target.closest("button, a"); if (!b || b.disabled) return; var d = b.dataset;
    if (d.tab) return ir(d.tab);
    if (d.cmd) { S.cid = d.cmd; S.forma = ""; pinta(); return topo(); }
    if (d.voltar !== undefined) { S.cid = null; S.forma = ""; return pinta(); }
    if (d.lanca) { Cmd.lanca(S.cid, d.lanca, 1); var y = window.scrollY; pinta(); window.scrollTo(0, y); return toast(Cmd.it(d.lanca).nome + " lançado."); }
    if (d.mais) { Cmd.muda(S.cid, d.mais, 1); var y1 = window.scrollY; pinta(); return window.scrollTo(0, y1); }
    if (d.menos) { Cmd.muda(S.cid, d.menos, -1); var y2 = window.scrollY; pinta(); return window.scrollTo(0, y2); }
    if (d.forma) { S.forma = d.forma; $$("[data-forma]").forEach(function (x) { x.setAttribute("aria-pressed", String(x.dataset.forma === S.forma)); }); var er = $("#erro"); if (er) er.textContent = ""; return; }
    if (d.fechar !== undefined) { var r = Cmd.fecha(S.cid, S.forma); if (r.erro) { $("#erro").textContent = r.erro; return; } toast("Conta fechada: " + rs(r.cmd.totalFinal) + " no " + FORMAS[r.cmd.forma] + "."); S.forma = ""; return pinta(); }
    if (d.reabre !== undefined) { Cmd.reabre(S.cid); pinta(); return toast("Comanda reaberta."); }
    if (d.delcmd !== undefined) { if (confirm("Excluir esta comanda? Não dá para desfazer.")) { Cmd.exclui(S.cid); S.cid = null; pinta(); toast("Comanda excluída."); } return; }
    if (d.novoitem !== undefined) { S.form = {}; pinta(); return topo(); }
    if (d.edit) { S.form = { id: d.edit }; pinta(); return topo(); }
    if (d.cancel !== undefined) { S.form = null; return pinta(); }
    if (d.delitem !== undefined) { var i = Cmd.it(S.form.id); if (confirm("Excluir " + i.nome + " do cardápio?")) { Cmd.itDel(i.id); S.form = null; pinta(); toast("Item excluído."); } return; }
    if (d.demo !== undefined) { Cmd.demo(); toast("Exemplos carregados."); S.tab = "mesas"; marca("mesas"); S.cid = S.form = null; return pinta(); }
    if (d.exp !== undefined) { var x = document.createElement("a"); x.href = URL.createObjectURL(new Blob([Cmd.exportar()], { type: "application/json" })); x.download = "comanda-facil-copia.json"; document.body.appendChild(x); x.click(); setTimeout(function () { URL.revokeObjectURL(x.href); x.remove(); }, 500); }
  });
  document.addEventListener("submit", function (e) {
    e.preventDefault(); var id = e.target.id;
    if (id === "fAbrir") { var r = Cmd.abrir($("#a-n").value); if (r.erro) { $("#erro").textContent = r.erro; return; } S.cid = r.cmd.id; pinta(); topo(); }
    else if (id === "fItem") {
      var dd = { nome: $("#i-n").value, preco: $("#i-p").value, cat: $("#i-c").value }, fid = S.form.id;
      if (String(dd.nome).trim().length < 2) { $("#erro").textContent = "Digite o nome do item."; return; }
      if (!(Cmd.num(dd.preco) > 0)) { $("#erro").textContent = "Digite o preço."; return; }
      if (fid) Cmd.itUpd(fid, dd); else Cmd.itAdd(dd); S.form = null; pinta(); toast("Item salvo.");
    }
    else if (id === "fCfg") { var c = Cmd.D().cfg, t = Cmd.num($("#c-x").value); c.nome = $("#c-n").value.trim(); c.tel = Cmd.dig($("#c-t").value); c.taxa = t > 30 ? 30 : t; Cmd.salvar(); pinta(); toast("Salvo."); }
  });
  document.addEventListener("input", function (e) { var t = e.target; if (t.id === "c-t") t.value = Cmd.maskFone(t.value); });
  document.addEventListener("change", function (e) {
    var t = e.target;
    if (t.id === "k-taxa") { Cmd.config(S.cid, { taxa: t.checked }); pinta(); }
    if (t.id === "k-desc") { Cmd.config(S.cid, { desc: t.value }); pinta(); }
    if (t.id === "k-pes") { Cmd.config(S.cid, { pessoas: t.value }); pinta(); }
    if (t.id === "imp" && t.files[0]) { var r = new FileReader(); r.onload = function () { try { Cmd.importar(r.result); toast("Cópia restaurada."); pinta(); } catch (err) { toast("Arquivo inválido."); } }; r.readAsText(t.files[0]); }
  });
  ir("mesas");
})();
