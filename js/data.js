/* Comanda Fácil | dados e regras (salvos no navegador). */
var Cmd = (function () {
  var K = "comanda-facil-v1", D;
  var CATS = ["Bebidas", "Porções", "Pratos", "Sobremesas", "Outros"];
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function novo() { return { cfg: { nome: "", tel: "", taxa: 10 }, itens: [], cmds: [] }; }
  function carregar() { try { var x = JSON.parse(localStorage.getItem(K)); if (x && x.cfg && Array.isArray(x.itens) && Array.isArray(x.cmds)) { if (x.cfg.taxa == null) x.cfg.taxa = 10; return x; } } catch (e) {} return novo(); }
  function salvar() { try { localStorage.setItem(K, JSON.stringify(D)); return true; } catch (e) { return false; } }
  D = carregar();
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function pad(n) { return String(n).padStart(2, "0"); }
  function iso(ts) { var d = new Date(ts); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function hoje() { return iso(Date.now()); }
  function hora(ts) { var d = new Date(ts); return pad(d.getHours()) + ":" + pad(d.getMinutes()); }
  function dig(t) { return String(t || "").replace(/\D/g, ""); }
  function maskFone(v) { var d = dig(v).slice(0, 11), o = ""; if (d.length > 0) o = "(" + d.slice(0, 2); if (d.length >= 3) o += ") " + d.slice(2, d.length > 10 ? 7 : 6); var c = d.length > 10 ? 7 : 6; if (d.length > c) o += "-" + d.slice(c); return o; }
  function num(v) { var t = String(v == null ? "" : v).trim(); if (t.indexOf(",") >= 0) t = t.replace(/\./g, "").replace(",", "."); var n = parseFloat(t); return isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : 0; }
  function rs(v) { return "R$ " + (Math.round(v * 100) / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function r2(v) { return Math.round(v * 100) / 100; }
  function it(id) { return D.itens.find(function (i) { return i.id === id; }); }
  function cm(id) { return D.cmds.find(function (c) { return c.id === id; }); }

  function itAdd(d) {
    var n = String(d.nome || "").trim(), p = num(d.preco); if (n.length < 2 || !(p > 0)) return null;
    var i = { id: uid(), nome: n, preco: p, cat: CATS.indexOf(d.cat) >= 0 ? d.cat : "Outros" }; D.itens.push(i); salvar(); return i;
  }
  function itUpd(id, d) {
    var i = it(id), n = String(d.nome || "").trim(), p = num(d.preco); if (!i || n.length < 2 || !(p > 0)) return false;
    i.nome = n; i.preco = p; i.cat = CATS.indexOf(d.cat) >= 0 ? d.cat : "Outros"; salvar(); return true;
  }
  /* excluir do cardápio não mexe em comandas: elas guardam nome e preço da hora */
  function itDel(id) { D.itens = D.itens.filter(function (i) { return i.id !== id; }); salvar(); }

  function abrir(nome) {
    var n = String(nome || "").trim(); if (!n) return { erro: "Digite a mesa ou o nome." };
    if (D.cmds.some(function (c) { return !c.fechada && c.nome.toLowerCase() === n.toLowerCase(); })) return { erro: "Já existe uma comanda aberta com esse nome." };
    var c = { id: uid(), nome: n.slice(0, 30), aberta: Date.now(), fechada: 0, itens: [], pessoas: 1, taxa: D.cfg.taxa > 0, desc: 0, forma: "" }; D.cmds.push(c); salvar(); return { cmd: c };
  }
  function lanca(cid, iid, qtd) {
    var c = cm(cid), i = it(iid), q = parseInt(qtd, 10) || 1; if (!c || c.fechada || !i) return false;
    var l = c.itens.find(function (x) { return x.item === i.id; });
    if (l) l.qtd += q; else c.itens.push({ item: i.id, nome: i.nome, preco: i.preco, qtd: q });
    c.itens = c.itens.filter(function (x) { return x.qtd > 0; }); salvar(); return true;
  }
  function muda(cid, iid, delta) {
    var c = cm(cid); if (!c || c.fechada) return false; var l = c.itens.find(function (x) { return x.item === iid; }); if (!l) return false;
    l.qtd += delta; c.itens = c.itens.filter(function (x) { return x.qtd > 0; }); salvar(); return true;
  }
  function subtotal(c) { var s = 0; c.itens.forEach(function (l) { s += l.preco * l.qtd; }); return r2(s); }
  function taxaVal(c) { return c.taxa && D.cfg.taxa > 0 ? r2(subtotal(c) * D.cfg.taxa / 100) : 0; }
  function total(c) { return Math.max(0, r2(subtotal(c) + taxaVal(c) - (c.desc || 0))); }
  function porPessoa(c) { return c.pessoas > 1 ? r2(total(c) / c.pessoas) : total(c); }
  function config(cid, d) {
    var c = cm(cid); if (!c || c.fechada) return false;
    if (d.pessoas != null) c.pessoas = Math.min(50, Math.max(1, parseInt(d.pessoas, 10) || 1));
    if (d.taxa != null) c.taxa = !!d.taxa;
    if (d.desc != null) { var v = num(d.desc); c.desc = Math.min(v, r2(subtotal(c) + taxaVal(c))); }
    salvar(); return true;
  }
  function fecha(cid, forma) {
    var c = cm(cid); if (!c) return { erro: "Comanda não encontrada." }; if (c.fechada) return { erro: "Essa comanda já está fechada." };
    if (!c.itens.length) return { erro: "A comanda está vazia. Lance um item ou exclua a comanda." };
    if (["pix", "dinheiro", "cartao"].indexOf(forma) < 0) return { erro: "Escolha a forma de pagamento." };
    c.forma = forma; c.fechada = Date.now(); c.totalFinal = total(c); salvar(); return { cmd: c };
  }
  function reabre(cid) { var c = cm(cid); if (!c || !c.fechada) return false; c.fechada = 0; c.forma = ""; delete c.totalFinal; salvar(); return true; }
  function exclui(cid) { D.cmds = D.cmds.filter(function (c) { return c.id !== cid; }); salvar(); }
  function abertas() { return D.cmds.filter(function (c) { return !c.fechada; }).sort(function (a, b) { return a.aberta - b.aberta; }); }
  function fechadasHoje() { var h = hoje(); return D.cmds.filter(function (c) { return c.fechada && iso(c.fechada) === h; }).sort(function (a, b) { return b.fechada - a.fechada; }); }
  function caixa() {
    var l = fechadasHoje(), t = 0, f = { pix: 0, dinheiro: 0, cartao: 0 }, vend = {};
    l.forEach(function (c) { t += c.totalFinal; f[c.forma] += c.totalFinal; c.itens.forEach(function (x) { vend[x.nome] = (vend[x.nome] || 0) + x.qtd; }); });
    var top = Object.keys(vend).map(function (n) { return { nome: n, qtd: vend[n] }; }).sort(function (a, b) { return b.qtd - a.qtd; }).slice(0, 5);
    var ab = 0; abertas().forEach(function (c) { ab += total(c); });
    return { total: r2(t), n: l.length, pix: r2(f.pix), dinheiro: r2(f.dinheiro), cartao: r2(f.cartao), ticket: l.length ? r2(t / l.length) : 0, top: top, aberto: r2(ab), nAbertas: abertas().length };
  }
  function linkConta(c) {
    var l = c.itens.map(function (x) { return x.qtd + "x " + x.nome + " " + rs(x.preco * x.qtd); });
    var t = (D.cfg.nome ? D.cfg.nome + "\n" : "") + "Conta: " + c.nome + "\n\n" + l.join("\n") + "\n\nSubtotal: " + rs(subtotal(c)) + (taxaVal(c) ? "\nServiço (" + D.cfg.taxa + "%): " + rs(taxaVal(c)) : "") + (c.desc ? "\nDesconto: -" + rs(c.desc) : "") + "\n*Total: " + rs(total(c)) + "*" + (c.pessoas > 1 ? "\nPor pessoa (" + c.pessoas + "): " + rs(porPessoa(c)) : "");
    return "https://wa.me/?text=" + encodeURIComponent(t);
  }
  function demo() {
    D.cfg.nome = D.cfg.nome || "Bar do Beto"; D.cfg.tel = D.cfg.tel || "12992498702";
    var I = {};
    [["Cerveja long neck", 9, "Bebidas"], ["Refrigerante lata", 6, "Bebidas"], ["Suco natural", 9.5, "Bebidas"], ["Caipirinha", 18, "Bebidas"], ["Porção de fritas", 28, "Porções"], ["Isca de frango", 34, "Porções"], ["Pastel (unidade)", 8, "Porções"], ["Prato feito", 26, "Pratos"], ["Executivo de frango", 29, "Pratos"], ["Pudim", 12, "Sobremesas"], ["Água", 4, "Outros"]].forEach(function (a) { I[a[0]] = itAdd({ nome: a[0], preco: a[1], cat: a[2] }); });
    function C(nome, minAtras, linhas, pessoas, forma) {
      var c = { id: uid(), nome: nome, aberta: Date.now() - minAtras * 60000, fechada: 0, itens: [], pessoas: pessoas || 1, taxa: true, desc: 0, forma: "" };
      linhas.forEach(function (l) { var i = I[l[0]]; c.itens.push({ item: i.id, nome: i.nome, preco: i.preco, qtd: l[1] }); });
      if (forma) { c.fechada = Date.now() - (minAtras - 40) * 60000; c.forma = forma; c.totalFinal = total(c); }
      D.cmds.push(c); return c;
    }
    C("Mesa 3", 55, [["Cerveja long neck", 6], ["Porção de fritas", 1], ["Isca de frango", 1]], 4);
    C("Mesa 7", 25, [["Caipirinha", 2], ["Pastel (unidade)", 4]], 2);
    C("Balcão", 12, [["Refrigerante lata", 1], ["Pastel (unidade)", 2]], 1);
    C("Mesa 1", 240, [["Prato feito", 2], ["Suco natural", 2], ["Pudim", 1]], 2, "pix");
    C("Mesa 5", 200, [["Executivo de frango", 3], ["Refrigerante lata", 3]], 3, "cartao");
    C("Mesa 2", 150, [["Cerveja long neck", 4], ["Porção de fritas", 1]], 3, "dinheiro");
    C("Mesa 4", 120, [["Caipirinha", 3], ["Isca de frango", 1], ["Água", 2]], 3, "pix");
    salvar();
  }
  return { D: function () { return D; }, CATS: CATS, salvar: salvar, esc: esc, hoje: hoje, hora: hora, dig: dig, maskFone: maskFone, num: num, rs: rs, it: it, cm: cm, itAdd: itAdd, itUpd: itUpd, itDel: itDel, abrir: abrir, lanca: lanca, muda: muda, subtotal: subtotal, taxaVal: taxaVal, total: total, porPessoa: porPessoa, config: config, fecha: fecha, reabre: reabre, exclui: exclui, abertas: abertas, fechadasHoje: fechadasHoje, caixa: caixa, linkConta: linkConta, demo: demo,
    exportar: function () { return JSON.stringify(D); },
    importar: function (t) { var x = JSON.parse(t); if (!x || !x.cfg || !Array.isArray(x.itens) || !Array.isArray(x.cmds)) throw new Error("arquivo inválido"); if (x.cfg.taxa == null) x.cfg.taxa = 10; D = x; salvar(); } };
})();
