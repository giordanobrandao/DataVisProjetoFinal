
const dadosUrl = "./dados/painel_saneamento.json";
let dadosBase;
async function iniciar() {
  const resposta = await fetch(dadosUrl);
  if (!resposta.ok) throw new Error("Não foi possível carregar dados/painel_saneamento.json");
  dadosBase = await resposta.json();
  const painel = criarPainel(dadosBase, d3);
  document.querySelector("#painel").appendChild(painel);
  desenharHeatmap("agua");
  document.querySelector("#heat-indicator").addEventListener("change", e => desenharHeatmap(e.target.value));
}
function criarPainel(DADOS, d3) {
  const ANO_MIN = 2001, ANO_MAX = 2022;
  const CENSOS = [2010, 2022], QUEBRAS = [2006, 2011];
  const FAIXAS = { todas: [0, Infinity], p1: [0, 20000], p2: [20000, 50000], p3: [50000, 100000], p4: [100000, Infinity] };
  const NOME_IND = { agua: "água", esgoto: "esgoto" };

  // ---------- formatação pt-BR ----------
  const loc = d3.formatLocale({ decimal: ",", thousands: ".", grouping: [3], currency: ["R$", ""] });
  const f0 = loc.format(",.0f"), f1 = loc.format(",.1f");
  const pct = v => f1(v) + "%";
  const sgn = v => (v > 0 ? "+" : v < 0 ? "−" : "");
  const pp = v => sgn(v) + f1(Math.abs(v)) + " p.p.";
  const varpct = v => sgn(v) + f1(Math.abs(v)) + "%";
  const pessoas = v => Math.abs(v) >= 1e6 ? f1(v / 1e6) + " mi" : Math.abs(v) >= 1e3 ? f0(v / 1e3) + " mil" : f0(v);

  // ---------- dados ----------
  const M = DADOS.municipios.map(m => {
    const por = new Map();
    m.linhas.forEach(l => por.set(l[0], { svc: l[1], pop: l[2], agua: l[3], esgoto: l[4] }));
    return { id: m.id, nome: m.nome, por };
  });
  const byId = new Map(M.map(m => [m.id, m]));

  // ---------- estado ----------
  const st = { ind: "agua", bal: true, t0: 2006, t1: 2022, svc: "todos", faixa: "todas", sel: new Set(), hover: null, ordem: "queda" };

  // ---------- raiz + estilo ----------
  const root = document.createElement("div");
  root.className = "sv";
  root.innerHTML = `
<style>
.sv{--ink:#1d2733;--muted:#5d6b7a;--line:#d9e0e7;--bg:#f6f8fa;--card:#fff;--agua:#1f6fb2;--esgoto:#9c5a2b;--exp:#1b7f79;--popef:#e07b1a;--sel:#111;
 font:14px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--ink);background:var(--bg);padding:18px;max-width:1240px;margin:0 auto;position:relative}
@media (prefers-color-scheme:dark){.sv{--ink:#e6edf3;--muted:#9aa8b6;--line:#2c3744;--bg:#10161c;--card:#171f27;--agua:#58a6e8;--esgoto:#d49660;--exp:#3dbdb5;--popef:#f0993d;--sel:#fff}}
.sv *{box-sizing:border-box}
.sv h1{font-size:22px;margin:0 0 2px}.sv .sub{color:var(--muted);margin:0 0 12px}
.sv .pergunta{background:var(--card);border:1px solid var(--line);border-left:4px solid var(--popef);border-radius:8px;padding:10px 14px;margin-bottom:12px}
.sv .ctrl{display:flex;flex-wrap:wrap;gap:12px 18px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:8px;padding:10px 14px;margin-bottom:12px}
.sv .ctrl label{display:flex;gap:6px;align-items:center;color:var(--muted);font-size:13px}
.sv select,.sv button{font:inherit;color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:6px;padding:4px 8px;cursor:pointer}
.sv .seg{display:inline-flex}.sv .seg button{border-radius:0;margin-left:-1px}.sv .seg button:first-child{border-radius:6px 0 0 6px;margin:0}.sv .seg button:last-child{border-radius:0 6px 6px 0}
.sv .seg button.on{background:var(--ink);color:var(--card);border-color:var(--ink)}
.sv .chips{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:13px;color:var(--muted);min-height:26px;margin-bottom:10px}
.sv .chip{background:var(--card);border:1px solid var(--sel);border-radius:999px;padding:1px 4px 1px 10px;color:var(--ink)}
.sv .chip b{cursor:pointer;padding:0 6px}
.sv .resumo{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:12px 14px;margin-bottom:12px}
.sv .resumo p{margin:0 0 10px;font-size:15px}
.sv .kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
.sv .kpi{border:1px solid var(--line);border-radius:6px;padding:6px 10px}.sv .kpi small{display:block;color:var(--muted);font-size:12px}.sv .kpi span{font-size:18px;font-weight:600}
.sv .avisos{margin-top:8px;font-size:12.5px;color:var(--muted)}.sv .avisos div{margin-top:2px}
.sv .grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
@media (max-width:900px){.sv .grid{grid-template-columns:1fr}}
.sv .card{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:10px 12px;min-width:0}
.sv .card h2{font-size:15px;margin:0}.sv .card .q{margin:0 0 6px;color:var(--muted);font-size:12.5px}
.sv .leg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12px;color:var(--muted);margin-bottom:4px;align-items:center}
.sv .leg i{display:inline-block;width:18px;height:0;border-top:3px solid;vertical-align:middle;margin-right:5px}
.sv .leg i.dash{border-top-style:dashed}.sv .leg i.box{height:10px;border:0;opacity:.8}
.sv svg{width:100%;height:auto;display:block;overflow:visible}
.sv svg text{fill:var(--muted);font-size:11px}.sv svg .ax path,.sv svg .ax line{stroke:var(--line)}
.sv svg .grd line{stroke:var(--line);stroke-opacity:.7}.sv svg .t-in{fill:var(--ink)}
.sv .brush .selection{pointer-events:none;fill:var(--muted);fill-opacity:.12;stroke:var(--muted);stroke-opacity:.6;stroke-width:1}
.sv .bar{cursor:pointer}.sv .bar.hov .r-exp,.sv .bar.hov .r-pop,.sv .pt.hov{stroke:var(--ink);stroke-width:2}
.sv .bar.sel .r-exp,.sv .bar.sel .r-pop,.sv .pt.sel{stroke:var(--sel);stroke-width:2.5}.sv .bar.sel text{fill:var(--ink);font-weight:700}
.sv .pt{cursor:pointer;fill-opacity:.62;stroke:var(--card);stroke-width:.8}
.sv .sem{position:absolute;pointer-events:none;color:var(--muted);font-size:13px}
.sv .tip{position:absolute;pointer-events:none;background:var(--ink);color:var(--card);padding:6px 9px;border-radius:6px;font-size:12px;line-height:1.35;max-width:260px;z-index:9;opacity:0;transition:opacity .08s}
.sv .nota{margin-top:12px;font-size:12.5px;color:var(--muted);background:var(--card);border:1px solid var(--line);border-radius:8px;padding:10px 14px}
.sv .nota b{color:var(--ink)}
</style>
<h1>Água e esgoto no Ceará: municípios atendidos pela CAGECE</h1>
<p class="sub">Protótipo (passo 3) · SNIS, série 2001–2022 · Visualização de Dados 2026.2</p>
<div class="pergunta"><b>A cobertura caiu porque a infraestrutura piorou ou porque a população cresceu?</b>
 A cobertura é população atendida ÷ população total. Se a rede não acompanha o crescimento da cidade, o percentual cai mesmo sem perda de infraestrutura. Aqui separamos os dois efeitos.</div>
<div class="ctrl">
 <div class="seg" role="group" aria-label="Indicador"><button data-ind="agua">Água</button><button data-ind="esgoto">Esgoto</button></div>
 <label><input type="checkbox" class="bal"> só municípios com dado em todos os anos do período</label>
 <label>Serviço no ano final <select class="svc"><option value="todos">todos</option><option value="ae">água e esgoto</option><option value="a">só água</option></select></label>
 <label>Porte (pop. no ano-base) <select class="faixa"><option value="todas">todos</option><option value="p1">até 20 mil</option><option value="p2">20 a 50 mil</option><option value="p3">50 a 100 mil</option><option value="p4">mais de 100 mil</option></select></label>
 <button class="resetp">período completo</button>
</div>
<div class="chips"></div>
<div class="resumo"><p class="frase"></p><div class="kpis"></div><div class="avisos"></div></div>
<div class="grid">
 <div class="card"><h2>1 · Cobertura ao longo do tempo</h2><p class="q">Arraste no gráfico para escolher o período. O que a cobertura teria sido se a população tivesse ficado parada?</p>
  <div class="leg lleg"></div><div class="wrap"><svg class="s-line" viewBox="0 0 600 330"></svg></div></div>
 <div class="card"><h2>2 · Quem ganhou, quem perdeu cobertura</h2><p class="q">Variação da cobertura no período, decomposta em expansão do atendimento e efeito do crescimento da população. Clique para selecionar.</p>
  <div class="leg"><span><i class="box" style="background:var(--exp)"></i>expansão do atendimento</span><span><i class="box" style="background:var(--popef)"></i>efeito da população</span><span>◆ variação líquida</span>
   <label style="margin-left:auto">ordenar <select class="ordem"><option value="queda">maiores quedas</option><option value="alta">maiores altas</option><option value="pop">maior efeito da população</option></select></label></div>
  <div class="wrap"><svg class="s-bars" viewBox="0 0 600 330"></svg></div></div>
 <div class="card"><h2>3 · Pessoas, não percentuais</h2><p class="q">A população atendida pode ficar parada enquanto a população total cresce: a diferença são pessoas sem atendimento.</p>
  <div class="leg pleg"></div><div class="wrap"><svg class="s-pop" viewBox="0 0 600 330"></svg></div></div>
 <div class="card"><h2>4 · Cresceu a população ou cresceu o atendimento?</h2><p class="q">Cada bolha é um município. Abaixo da diagonal, o atendimento cresceu menos que a população e a cobertura caiu. Arraste para selecionar vários.</p>
  <div class="leg"><span><i class="box" style="background:var(--exp)"></i>cobertura subiu</span><span><i class="box" style="background:var(--popef)"></i>cobertura caiu</span><span>tamanho = população no ano-base</span></div>
  <div class="wrap"><svg class="s-sc" viewBox="0 0 600 330"></svg></div></div>
</div>
<div class="nota"><b>Como ler com honestidade.</b> Escopo: só municípios com a CAGECE como prestador (não é o estado inteiro). “Esgoto” considera apenas municípios e anos em que a CAGECE presta esgotamento; “só água” não é tratado como 0%.
 Os anos de <b>Censo (2010 e 2022)</b> trocam a base populacional e movem a cobertura sem mudar a infraestrutura; <b>2006–07 e 2011</b> têm saltos que afetam a maioria dos municípios e podem ser artefatos de coleta.
 Entre 2001 e 2005 muitos municípios não têm dado de água, por isso o painel padrão começa em 2006. Ligue ou desligue a opção de painel completo para ver o efeito da composição (barras cinza no gráfico 1).</div>
<div class="tip"></div>`;

  const $ = s => root.querySelector(s);
  const tip = d3.select($(".tip"));
  function showTip(ev, html) {
    const r = root.getBoundingClientRect();
    tip.html(html).style("opacity", 1)
      .style("left", Math.min(ev.clientX - r.left + 12, r.width - 270) + "px").style("top", ev.clientY - r.top + 14 + "px");
  }
  const hideTip = () => tip.style("opacity", 0);

  // ---------- regras de validade ----------
  const Sde = r => st.ind === "agua" ? r.agua : (r.svc === 1 ? r.esgoto : null);
  function reg(m, t) {
    const r = m.por.get(t); if (!r || !r.pop) return null;
    const S = Sde(r); return S == null ? null : { P: r.pop, S };
  }
  function pop0(m) {
    for (let t = st.t0; t <= ANO_MAX; t++) { const r = m.por.get(t); if (r && r.pop) return r.pop; }
    return null;
  }
  function passaFiltros(m, p0) {
    if (p0 == null) return false;
    const [a, b] = FAIXAS[st.faixa]; if (p0 < a || p0 >= b) return false;
    if (st.svc !== "todos" && st.ind === "agua") {
      let r = null; for (let t = st.t1; t >= st.t0 && !r; t--) r = m.por.get(t);
      if (!r || (r.svc === 1 ? "ae" : "a") !== st.svc) return false;
    }
    return true;
  }
  const completo = m => { for (let t = st.t0; t <= st.t1; t++) if (!reg(m, t)) return false; return true; };
  const doisPontos = m => reg(m, st.t0) && reg(m, st.t1);

  function calcular() {
    const p0map = new Map(M.map(m => [m.id, pop0(m)]));
    const base = M.filter(m => passaFiltros(m, p0map.get(m.id)));
    const painel = base.filter(st.bal ? completo : doisPontos);
    const serieSet = st.bal ? painel : base;
    const escolhidos = st.sel.size ? serieSet.filter(m => st.sel.has(m.id)) : serieSet;
    const escolhidosP = st.sel.size ? painel.filter(m => st.sel.has(m.id)) : painel;
    return { p0map, base, painel, escolhidos, escolhidosP };
  }

  function serie(set, p0map) {
    const out = [];
    for (let t = ANO_MIN; t <= ANO_MAX; t++) {
      let P = 0, S = 0, P0 = 0, n = 0;
      for (const m of set) { const r = reg(m, t); if (!r) continue; P += r.P; S += r.S; P0 += p0map.get(m.id); n++; }
      out.push({ t, n, P, S, P0, cob: n ? S / P * 100 : null, cf: n ? S / P0 * 100 : null });
    }
    return out;
  }

  function resumo(set) {
    let P0 = 0, P1 = 0, S0 = 0, S1 = 0, n = 0;
    for (const m of set) { const a = reg(m, st.t0), b = reg(m, st.t1); if (!a || !b) continue; P0 += a.P; S0 += a.S; P1 += b.P; S1 += b.S; n++; }
    if (!n) return { n: 0 };
    const c0 = S0 / P0 * 100, c1 = S1 / P1 * 100, cf = S1 / P0 * 100;
    return { n, P0, P1, S0, S1, c0, c1, cf, delta: c1 - c0, exp: cf - c0, efp: c1 - cf, gP: (P1 / P0 - 1) * 100, gS: S0 ? (S1 / S0 - 1) * 100 : null, sem0: P0 - S0, sem1: P1 - S1 };
  }

  function linhas(painel) {
    const rows = [];
    for (const m of painel) {
      const a = reg(m, st.t0), b = reg(m, st.t1); if (!a || !b) continue;
      const c0 = a.S / a.P * 100, c1 = b.S / b.P * 100, cf = b.S / a.P * 100;
      rows.push({ id: m.id, nome: m.nome, P0: a.P, P1: b.P, S0: a.S, S1: b.S, c0, c1, delta: c1 - c0, exp: cf - c0, efp: c1 - cf, rp: b.P / a.P, rs: a.S > 0 ? b.S / a.S : null });
    }
    return rows;
  }

  const corInd = () => st.ind === "agua" ? "var(--agua)" : "var(--esgoto)";
  const msgVazio = (svg, on) => {
    let el = svg.parentNode.querySelector(".sem");
    if (!el) { el = document.createElement("div"); el.className = "sem"; el.style.cssText = "left:50%;top:40%;transform:translateX(-50%)"; svg.parentNode.style.position = "relative"; svg.parentNode.appendChild(el); }
    el.textContent = on ? "Sem municípios com dados completos neste recorte. Tente desligar o painel completo ou mudar o período." : "";
  };

  // =====================================================================
  // 1. LINHA: cobertura real x cobertura com população do ano-base
  // =====================================================================
  const LW = 600, LH = 330, LT = 22, LB = 226;
  const lx = d3.scaleLinear([ANO_MIN, ANO_MAX], [48, LW - 14]);
  const ly = d3.scaleLinear([0, 100], [LB, LT]);
  const sL = d3.select($(".s-line"));
  sL.html(`<g class="grd"></g><g class="marcas"></g><path class="area" fill="var(--popef)" fill-opacity=".30"></path><path class="cf" fill="none" stroke-width="2" stroke-dasharray="5 4"></path>
   <path class="real-out" fill="none" stroke-width="2" stroke-opacity=".35"></path><path class="real" fill="none" stroke-width="2.6"></path><g class="dots"></g>
   <g class="ax ax-x" transform="translate(0,${LB})"></g><g class="ax ax-y" transform="translate(48,0)"></g>
   <text x="12" y="${LT - 8}" class="ytit">% da população total</text>
   <text class="nlab" x="48" y="270">municípios com dado em cada ano (máx. <tspan class="nmax"></tspan>)</text><g class="strip"></g>
   <g class="brush"></g><line class="hl" y1="${LT}" y2="${LB}" stroke="var(--ink)" stroke-opacity=".4" style="display:none;pointer-events:none"></line>`);
  sL.select(".ax-x").call(d3.axisBottom(lx).tickValues(d3.range(2001, 2023, 3)).tickFormat(d3.format("d")));
  // marcas de Censo e quebras
  const gm = sL.select(".marcas");
  CENSOS.forEach(a => {
    gm.append("line").attr("x1", lx(a)).attr("x2", lx(a)).attr("y1", LT).attr("y2", LB).attr("stroke", "var(--muted)").attr("stroke-dasharray", "1 3");
    gm.append("text").attr("x", lx(a)).attr("y", LT - 8).attr("text-anchor", a === 2022 ? "end" : "middle").text("Censo");
  });
  QUEBRAS.forEach(a => {
    gm.append("line").attr("x1", lx(a)).attr("x2", lx(a)).attr("y1", LT).attr("y2", LB).attr("stroke", "var(--popef)").attr("stroke-opacity", .55).attr("stroke-dasharray", "2 3");
    gm.append("text").attr("x", lx(a) + (a === 2011 ? 3 : -3)).attr("y", LT + 11).attr("text-anchor", a === 2011 ? "start" : "end").attr("fill", "var(--popef)").text("quebra");
  });
  const lbrush = d3.brushX().extent([[lx(ANO_MIN), LT], [lx(ANO_MAX), LB]]).on("end", ev => {
    if (!ev.sourceEvent) return;
    if (!ev.selection) { moveBrush(); return; }
    let a = Math.round(lx.invert(ev.selection[0])), b = Math.round(lx.invert(ev.selection[1]));
    if (a === b) { if (b < ANO_MAX) b++; else a--; }
    st.t0 = Math.max(ANO_MIN, a); st.t1 = Math.min(ANO_MAX, b); update();
  });
  const gBrush = sL.select(".brush").call(lbrush);
  const moveBrush = () => gBrush.call(lbrush.move, [lx(st.t0), lx(st.t1)]);
  sL.on("pointermove", ev => {
    const [px] = d3.pointer(ev, sL.node()); const t = Math.round(lx.invert(px));
    if (t < ANO_MIN || t > ANO_MAX || !cache) return;
    const d = cache.serie[t - ANO_MIN];
    sL.select(".hl").style("display", null).attr("x1", lx(t)).attr("x2", lx(t));
    if (!d.n) { hideTip(); return; }
    const cfTxt = t >= st.t0 && t <= st.t1 ? `<br>com a população de ${st.t0}: <b>${pct(d.cf)}</b>` : "";
    showTip(ev, `<b>${t}</b> · ${d.n} municípios<br>cobertura observada: <b>${pct(d.cob)}</b>${cfTxt}`);
  }).on("pointerleave", () => { sL.select(".hl").style("display", "none"); hideTip(); });

  function updateLine(c) {
    const s = c.serie, ok = s.filter(d => d.n);
    msgVazio($(".s-line"), !ok.length);
    const top = Math.max(100, d3.max(s, d => Math.max(d.cob || 0, d.t >= st.t0 && d.t <= st.t1 ? d.cf || 0 : 0)) || 100);
    ly.domain([0, Math.ceil(top / 20) * 20]);
    sL.select(".ax-y").call(d3.axisLeft(ly).ticks(5).tickFormat(d => d + "%"));
    sL.select(".grd").selectAll("line").data(ly.ticks(5)).join("line").attr("x1", 48).attr("x2", LW - 14).attr("y1", d => ly(d)).attr("y2", d => ly(d));
        const cor = corInd();
    const lineR = d3.line().defined(d => d.n > 0).x(d => lx(d.t)).y(d => ly(d.cob));
    sL.select(".real-out").attr("stroke", cor).datum(s).attr("d", lineR);
    sL.select(".real").attr("stroke", cor).datum(s.filter(d => d.t >= st.t0 && d.t <= st.t1)).attr("d", lineR);
    const per = s.filter(d => d.t >= st.t0 && d.t <= st.t1);
    sL.select(".cf").attr("stroke", cor).attr("stroke-opacity", .75).datum(per).attr("d", d3.line().defined(d => d.n > 0).x(d => lx(d.t)).y(d => ly(d.cf)));
    sL.select(".area").datum(per).attr("d", d3.area().defined(d => d.n > 0).x(d => lx(d.t)).y0(d => ly(d.cob)).y1(d => ly(d.cf)));
    sL.select(".dots").selectAll("circle").data(ok).join("circle").attr("cx", d => lx(d.t)).attr("cy", d => ly(d.cob)).attr("r", 2.6).attr("fill", cor).attr("fill-opacity", d => d.t >= st.t0 && d.t <= st.t1 ? 1 : .4);
    const nmax = d3.max(s, d => d.n) || 1; const sn = d3.scaleLinear([0, nmax], [0, 30]);
    sL.select(".nmax").text(nmax);
    sL.select(".strip").selectAll("rect").data(s).join("rect").attr("x", d => lx(d.t) - 6).attr("width", 12).attr("y", d => 310 - sn(d.n)).attr("height", d => sn(d.n))
      .attr("fill", "var(--muted)").attr("fill-opacity", d => d.t >= st.t0 && d.t <= st.t1 ? .55 : .25);
    moveBrush();
    $(".lleg").innerHTML = `<span><i style="border-color:${cor}"></i>cobertura observada</span><span><i class="dash" style="border-color:${cor}"></i>com a população de ${st.t0} (sem efeito do crescimento)</span><span><i class="box" style="background:var(--popef)"></i>efeito do crescimento populacional</span>`;
  }

  // =====================================================================
  // 3. PESSOAS (absoluto)
  // =====================================================================
  const PT = 22, PB = 290;
  const px = lx, py = d3.scaleLinear([0, 1], [PB, PT]);
  const sP = d3.select($(".s-pop"));
  sP.html(`<g class="grd"></g><rect class="faixa-per" y="${PT}" height="${PB - PT}" fill="currentColor" opacity=".05"></rect>
   <path class="gap" fill="var(--popef)" fill-opacity=".30"></path><path class="pt-pop" fill="none" stroke="var(--muted)" stroke-width="2.4"></path><path class="pt-at" fill="none" stroke-width="2.6"></path>
   <g class="ax ax-x" transform="translate(0,${PB})"></g><g class="ax ax-y" transform="translate(48,0)"></g><text x="12" y="${PT - 8}">pessoas</text>
   <text class="lbl-pop" fill="var(--muted)"></text><text class="lbl-at"></text><text class="lbl-gap" fill="var(--popef)"></text>`);
  sP.select(".ax-x").call(d3.axisBottom(px).tickValues(d3.range(2001, 2023, 3)).tickFormat(d3.format("d")));
  function updatePop(c) {
    const s = c.serie.filter(d => d.n); msgVazio($(".s-pop"), !s.length);
    py.domain([0, (d3.max(s, d => d.P) || 1) * 1.08]).nice();
    sP.select(".ax-y").call(d3.axisLeft(py).ticks(5).tickFormat(pessoas));
    sP.select(".grd").selectAll("line").data(py.ticks(5)).join("line").attr("x1", 48).attr("x2", LW - 14).attr("y1", d => py(d)).attr("y2", d => py(d));
    sP.select(".faixa-per").attr("x", px(st.t0)).attr("width", px(st.t1) - px(st.t0));
    const cor = corInd(), all = c.serie;
    const mk = (f) => d3.line().defined(d => d.n > 0).x(d => px(d.t)).y(d => py(f(d)));
    sP.select(".pt-pop").datum(all).attr("d", mk(d => d.P));
    sP.select(".pt-at").attr("stroke", cor).datum(all).attr("d", mk(d => d.S));
    sP.select(".gap").datum(all).attr("d", d3.area().defined(d => d.n > 0).x(d => px(d.t)).y0(d => py(d.S)).y1(d => py(d.P)));
    const last = s[s.length - 1];
    if (last) {
      sP.select(".lbl-pop").attr("x", px(last.t) - 4).attr("y", py(last.P) - 6).attr("text-anchor", "end").text("população total");
      sP.select(".lbl-at").attr("x", px(last.t) - 4).attr("y", py(last.S) + 14).attr("text-anchor", "end").attr("fill", cor).text("população atendida");
      sP.select(".lbl-gap").attr("x", px(last.t) - 4).attr("y", py((last.P + last.S) / 2) + 4).attr("text-anchor", "end").text(last.P > last.S ? "sem atendimento" : "");
    }
    $(".pleg").innerHTML = `<span>Eixo em pessoas; faixa cinza = período escolhido.</span>`;
  }

  // =====================================================================
  // 2. BARRAS divergentes: expansão x efeito da população
  // =====================================================================
  const BT = 28, BH = 330 - 28 - 38, NB = 15, BL = 118, BR = 590;
  const bx = d3.scaleLinear([-1, 1], [BL, BR]);
  const sB = d3.select($(".s-bars"));
  sB.html(`<g class="grd"></g><g class="ax ax-x" transform="translate(0,${BT + BH})"></g><g class="rows"></g><line class="zero" y1="${BT - 4}" y2="${BT + BH}" stroke="var(--ink)" stroke-opacity=".6"></line>
   <text x="${(BL + BR) / 2}" y="322" text-anchor="middle">variação da cobertura no período (pontos percentuais)</text><text class="cont" x="${BR}" y="14" text-anchor="end"></text>`);
  function ordenar(rows) {
    const f = { queda: (a, b) => a.delta - b.delta, alta: (a, b) => b.delta - a.delta, pop: (a, b) => a.efp - b.efp }[st.ordem];
    return rows.slice().sort(f);
  }
  function updateBars(c) {
    const all = linhas(c.painel), rows = ordenar(all).slice(0, NB);
    msgVazio($(".s-bars"), !all.length);
    sB.select(".cont").text(all.length ? `${rows.length} de ${all.length} municípios` : "");
    const ext = d3.max(rows, r => Math.max(Math.abs(r.delta), Math.abs(r.exp), Math.abs(r.efp), Math.abs(r.exp) + 0, Math.abs(r.exp + 0))) || 10;
    const lim = Math.max(5, Math.ceil(ext / 5) * 5);
    bx.domain([-lim, lim]);
    sB.select(".zero").attr("x1", bx(0)).attr("x2", bx(0));
    sB.select(".ax-x").call(d3.axisBottom(bx).ticks(6).tickFormat(d => (d > 0 ? "+" : d < 0 ? "−" : "") + Math.abs(d)));
    sB.select(".grd").selectAll("line").data(bx.ticks(6)).join("line").attr("x1", d => bx(d)).attr("x2", d => bx(d)).attr("y1", BT - 4).attr("y2", BT + BH);
    const rh = BH / NB;
    const g = sB.select(".rows").selectAll("g.bar").data(rows, d => d.id).join(enter => {
      const e = enter.append("g").attr("class", "bar");
      e.append("rect").attr("class", "r-exp"); e.append("rect").attr("class", "r-pop");
      e.append("path").attr("class", "r-net").attr("d", "M0,-4.5L4.5,0L0,4.5L-4.5,0Z").attr("fill", "var(--ink)");
      e.append("text").attr("class", "r-nome").attr("x", BL - 6).attr("text-anchor", "end").attr("dy", "0.34em");
      e.append("rect").attr("class", "hit").attr("x", 0).attr("width", 600).attr("fill", "transparent");
      return e;
    }).attr("data-id", d => d.id).classed("sel", d => st.sel.has(d.id))
      .attr("transform", (d, i) => `translate(0,${BT + i * rh + rh / 2})`);
    g.select(".hit").attr("y", -rh / 2).attr("height", rh);
    g.select(".r-nome").text(d => d.nome.length > 17 ? d.nome.slice(0, 16) + "…" : d.nome);
    // empilha positivos para a direita e negativos para a esquerda
    g.each(function (d) {
      let pos = 0, neg = 0; const place = (sel, v) => {
        const a = v >= 0 ? pos : neg, b = a + v; if (v >= 0) pos = b; else neg = b;
        sel.attr("x", bx(Math.min(a, b))).attr("width", Math.abs(bx(b) - bx(a))).attr("y", -rh * 0.32).attr("height", rh * 0.64);
      };
      place(d3.select(this).select(".r-exp").attr("fill", "var(--exp)"), d.exp);
      place(d3.select(this).select(".r-pop").attr("fill", "var(--popef)"), d.efp);
      d3.select(this).select(".r-net").attr("transform", `translate(${bx(d.delta)},0)`);
    });
    g.on("click", (ev, d) => toggle(d.id)).on("pointerenter", (ev, d) => { st.hover = d.id; paintHover(); }).on("pointermove", (ev, d) => showTip(ev, tipMun(d)))
      .on("pointerleave", () => { st.hover = null; paintHover(); hideTip(); });
  }
  const tipMun = d => `<b>${d.nome}</b><br>cobertura ${pct(d.c0)} → <b>${pct(d.c1)}</b> (${pp(d.delta)})<br>expansão do atendimento: ${pp(d.exp)}<br>efeito da população: ${pp(d.efp)}<br>população ${varpct((d.rp - 1) * 100)} · atendida ${d.rs == null ? "n/d" : varpct((d.rs - 1) * 100)}`;

  // =====================================================================
  // 4. DISPERSÃO: crescimento da população x crescimento do atendimento
  // =====================================================================
  const SL = 58, SR = 586, ST_ = 14, SB = 288, DOM = [0.4, 6];
  const sx = d3.scaleLog(DOM, [SL, SR]).clamp(true), sy = d3.scaleLog(DOM, [SB, ST_]).clamp(true);
  const sSC = d3.select($(".s-sc"));
  const TICKS = [0.5, 0.75, 1, 1.5, 2, 3, 4, 6];
  const tf = r => { const v = Math.round((r - 1) * 100); return (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v) + "%"; };
  sSC.html(`<g class="grd"></g><g class="ax ax-x" transform="translate(0,${SB})"></g><g class="ax ax-y" transform="translate(${SL},0)"></g>
   <line class="diag" stroke="var(--ink)" stroke-opacity=".55" stroke-dasharray="4 3"></line>
   <text class="t-a" fill="var(--exp)" x="${SL + 8}" y="${ST_ + 12}">acima: cobertura subiu</text><text class="t-b" fill="var(--popef)" x="${SR - 6}" y="${SB - 8}" text-anchor="end">abaixo: cobertura caiu</text>
   <text x="${(SL + SR) / 2}" y="322" text-anchor="middle">crescimento da população total no período</text>
   <text transform="translate(12,${(ST_ + SB) / 2}) rotate(-90)" text-anchor="middle">crescimento da população atendida</text>
   <g class="brush"></g><g class="pts"></g><text class="ncorte" x="${SR}" y="${SB - 22}" text-anchor="end"></text>`);
  sSC.select(".ax-x").call(d3.axisBottom(sx).tickValues(TICKS).tickFormat(tf));
  sSC.select(".ax-y").call(d3.axisLeft(sy).tickValues(TICKS).tickFormat(tf));
  sSC.select(".grd").selectAll("line").data(TICKS).join("line").attr("x1", SL).attr("x2", SR).attr("y1", d => sy(d)).attr("y2", d => sy(d)).clone()
    .attr("x1", d => sx(d)).attr("x2", d => sx(d)).attr("y1", ST_).attr("y2", SB);
  sSC.select(".diag").attr("x1", sx(DOM[0])).attr("y1", sy(DOM[0])).attr("x2", sx(DOM[1])).attr("y2", sy(DOM[1]));
  let ptsData = [];
  const sbrush = d3.brush().extent([[SL, ST_], [SR, SB]]).on("end", ev => {
    if (!ev.sourceEvent || !ev.selection) return;
    const [[x0, y0], [x1, y1]] = ev.selection;
    const ids = ptsData.filter(p => p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1).map(p => p.id);
    if (ids.length) { st.sel = new Set(ids); update(); } else sSC.select(".brush").call(sbrush.move, null);
  });
  sSC.select(".brush").call(sbrush);
  function updateScatter(c) {
    const all = linhas(c.painel); msgVazio($(".s-sc"), !all.length);
    const pts = all.filter(d => d.rs != null && d.rs > 0);
    const clampN = pts.filter(d => d.rs > DOM[1] || d.rs < DOM[0] || d.rp > DOM[1] || d.rp < DOM[0]).length;
    sSC.select(".ncorte").text(clampN ? `${clampN} fora da escala (colados à borda)` : "");
    const rr = d3.scaleSqrt([0, d3.max(pts, d => d.P0) || 1], [3, 17]);
    ptsData = pts.map(d => ({ id: d.id, x: sx(d.rp), y: sy(d.rs) }));
    const xy = new Map(ptsData.map(p => [p.id, p]));
    sSC.select(".pts").selectAll("circle").data(pts.sort((a, b) => b.P0 - a.P0), d => d.id).join("circle")
      .attr("class", d => "pt" + (st.sel.has(d.id) ? " sel" : "")).attr("data-id", d => d.id)
      .attr("cx", d => xy.get(d.id).x).attr("cy", d => xy.get(d.id).y).attr("r", d => rr(d.P0))
      .attr("fill", d => d.delta >= 0 ? "var(--exp)" : "var(--popef)")
      .on("click", (ev, d) => { ev.stopPropagation(); toggle(d.id); })
      .on("pointerenter", (ev, d) => { st.hover = d.id; paintHover(); }).on("pointermove", (ev, d) => showTip(ev, tipMun(d)))
      .on("pointerleave", () => { st.hover = null; paintHover(); hideTip(); });
    sSC.select(".brush").call(sbrush.move, null);
  }

  // ---------- interação ----------
  function toggle(id) { st.sel.has(id) ? st.sel.delete(id) : st.sel.add(id); update(); }
  function paintHover() {
    d3.select(root).selectAll("[data-id]").classed("hov", function () { return st.hover != null && +this.dataset.id === st.hover; });
  }

  // =====================================================================
  // RESUMO (frase + KPIs + avisos) e controles
  // =====================================================================
  function updateResumo(c) {
    const r = resumo(c.escolhidosP), ind = NOME_IND[st.ind];
    const escopo = st.sel.size === 1 ? `em ${byId.get([...st.sel][0]).nome}` : st.sel.size > 1 ? `nos ${st.sel.size} municípios selecionados` : `no conjunto de ${c.painel.length} municípios`;
    const chips = $(".chips");
    chips.innerHTML = st.sel.size ? `<span>Seleção:</span>` : `<span>Clique em barras ou bolhas para focar em municípios; sem seleção, os gráficos 1 e 3 somam todo o conjunto filtrado.</span>`;
    [...st.sel].forEach(id => { const m = byId.get(id); const s = document.createElement("span"); s.className = "chip"; s.innerHTML = `${m.nome}<b data-x="${id}" title="remover">×</b>`; chips.appendChild(s); });
    if (st.sel.size) { const b = document.createElement("button"); b.textContent = "limpar seleção"; b.onclick = () => { st.sel.clear(); update(); }; chips.appendChild(b); }
    chips.querySelectorAll("[data-x]").forEach(x => x.onclick = () => toggle(+x.dataset.x));

    const k = $(".kpis"), fr = $(".frase");
    if (!r.n) { fr.textContent = `Nenhum município com dados de ${ind} em ${st.t0} e ${st.t1} neste recorte.`; k.innerHTML = ""; }
    else {
      const gS = r.gS == null ? "n/d" : varpct(r.gS);
      fr.innerHTML = `Entre <b>${st.t0}</b> e <b>${st.t1}</b>, ${escopo}, a população total variou <b>${varpct(r.gP)}</b> e a população atendida com ${ind} <b>${gS}</b>. A cobertura foi de <b>${pct(r.c0)}</b> para <b>${pct(r.c1)}</b> (${pp(r.delta)}). Com a população de ${st.t0}, ela teria sido <b>${pct(r.cf)}</b>: o crescimento populacional responde por <b>${pp(r.efp)}</b> e a expansão do atendimento por <b>${pp(r.exp)}</b>`;
      const t = (a, b) => `<div class="kpi"><small>${a}</small><span>${b}</span></div>`;
      k.innerHTML = t("Cobertura", `${pct(r.c0)} → ${pct(r.c1)}`) + t("Variação líquida", pp(r.delta)) + t("Expansão do atendimento", pp(r.exp)) + t("Efeito da população", pp(r.efp))
        + t("Sem atendimento", `${pessoas(r.sem0)} → ${pessoas(r.sem1)}`) + t("Municípios no cálculo", r.n + (st.sel.size ? " (seleção)" : ""));
    }
    const av = [];
    const nSelFora = st.sel.size ? [...st.sel].filter(id => !c.painel.some(m => m.id === id)).length : 0;
    if (nSelFora) av.push(`${nSelFora} município(s) selecionado(s) sem dado completo neste recorte ficam de fora.`);
    if (st.t1 === 2022) {
      const q = d3.median(M.map(m => { const a = m.por.get(2021), b = m.por.get(2022); return a && b && a.pop && b.pop ? (b.pop / a.pop - 1) * 100 : null; }).filter(v => v != null));
      av.push(`O período termina em 2022: a população passa a ser a do Censo 2022 (mediana ${varpct(q)} frente a 2021), o que sobe a cobertura de 2022 sem mudança na rede. Termine em 2021 para ver o efeito com as estimativas anteriores.`);
    }
    if (st.t0 <= 2007 && st.t1 >= 2006) av.push("O período inclui a queda de 2006–07, que atinge a maioria dos municípios: provável quebra de coleta.");
    if (st.t0 <= 2011 && st.t1 >= 2011) av.push("O período inclui o salto de 2011 (a maioria dos municípios sobe mais de 20% em um único ano): provável quebra de coleta.");
    if (st.t0 < 2006 && st.ind === "agua") av.push("Antes de 2006, muitos municípios só de água não têm dado de população atendida; com o painel completo ligado, sobram poucos municípios.");
    $(".avisos").innerHTML = av.map(a => `<div>⚠ ${a}</div>`).join("");
  }

  let cache = null;
  function update() {
    const c = calcular(); c.serie = serie(c.escolhidos, c.p0map); cache = c;
    root.querySelectorAll("[data-ind]").forEach(b => b.classList.toggle("on", b.dataset.ind === st.ind));
    $(".bal").checked = st.bal; $(".svc").value = st.svc; $(".faixa").value = st.faixa; $(".ordem").value = st.ordem;
    $(".svc").disabled = st.ind === "esgoto"; $(".svc").title = st.ind === "esgoto" ? "No esgoto só entram anos com serviço de água e esgoto" : "";
    updateResumo(c); updateLine(c); updatePop(c); updateBars(c); updateScatter(c); paintHover();
  }
  root.querySelectorAll("[data-ind]").forEach(b => b.onclick = () => { st.ind = b.dataset.ind; update(); });
  $(".bal").onchange = e => { st.bal = e.target.checked; update(); };
  $(".svc").onchange = e => { st.svc = e.target.value; update(); };
  $(".faixa").onchange = e => { st.faixa = e.target.value; update(); };
  $(".ordem").onchange = e => { st.ordem = e.target.value; update(); };
  $(".resetp").onclick = () => { st.t0 = ANO_MIN; st.t1 = ANO_MAX; update(); };
  root.__estado = st; root.__atualizar = update;   // ajuda a depurar
  queueMicrotask(update);
  return root;
}
function desenharHeatmap(indicador) {
  const anos = d3.range(2006, 2023);
  const dados = [];
  for (const m of dadosBase.municipios) {
    const porAno = new Map(m.linhas.map(l => [l[0], l]));
    const vals = anos.map(ano => {
      const l = porAno.get(ano);
      if (!l) return {ano, valor:null};
      const pop = l[2], atend = indicador === "agua" ? l[3] : l[4];
      if (indicador === "esgoto" && l[1] !== 1) return {ano, valor:null};
      if (pop == null || !pop || atend == null) return {ano, valor:null};
      return {ano, valor: Math.max(0, Math.min(100, atend/pop*100))};
    });
    const ultimo = vals.filter(v => v.valor != null).slice(-1)[0];
    dados.push({nome:m.nome, valores:vals, ordem:ultimo ? ultimo.valor : -1});
  }
  dados.sort((a,b) => b.ordem-a.ordem || a.nome.localeCompare(b.nome, "pt-BR"));
  const host = document.querySelector("#heatmap");
  host.innerHTML = "";
  const margem = {top:34,right:12,bottom:12,left:150}, cellW=39, cellH=17;
  const width=margem.left+margem.right+anos.length*cellW;
  const height=margem.top+margem.bottom+dados.length*cellH;
  const svg=d3.select(host).append("svg").attr("viewBox",`0 0 ${width} ${height}`).attr("width",width).attr("height",height);
  const x=d3.scaleBand().domain(anos).range([margem.left,width-margem.right]).paddingInner(.08);
  const y=d3.scaleBand().domain(dados.map(d=>d.nome)).range([margem.top,height-margem.bottom]).paddingInner(.12);
  const cor=d3.scaleSequential([0,100],d3.interpolateRgbBasis(["#f1f4f0","#b8d8ca","#4b9d88","#145c57"]));
  svg.append("g").selectAll("text").data(anos).join("text").attr("class","heat-year-label").attr("x",d=>x(d)+x.bandwidth()/2).attr("y",22).attr("text-anchor","middle").text(d=>d);
  svg.append("g").selectAll("text").data(dados).join("text").attr("class","heat-row-label").attr("x",margem.left-9).attr("y",d=>y(d.nome)+y.bandwidth()/2+3).attr("text-anchor","end").text(d=>d.nome);
  const cells=svg.append("g").selectAll("rect").data(dados.flatMap(m=>m.valores.map(v=>({municipio:m.nome,...v})))).join("rect")
    .attr("class","heat-cell").attr("x",d=>x(d.ano)).attr("y",d=>y(d.municipio)).attr("width",x.bandwidth()).attr("height",y.bandwidth())
    .attr("rx",2).attr("fill",d=>d.valor==null?"#e8ece9":cor(d.valor));
  cells.append("title").text(d=>`${d.municipio} • ${d.ano} • ${d.valor==null?"Sem dado":d.valor.toLocaleString("pt-BR",{maximumFractionDigits:1})+"%"}`);
}
iniciar().catch(err => {
  document.querySelector("#painel").innerHTML = `<p style="color:#a33;padding:18px">Erro ao carregar o painel: ${err.message}. Confira se o site está sendo executado por um servidor local.</p>`;
  console.error(err);
});
