/*
 * Cálculos do orçamento, sem acesso à página.
 * Tudo é feito com números inteiros (centavos, milésimos) para evitar
 * erros de ponto flutuante, como 0.1 + 0.2 = 0.30000000000000004.
 */
(function (raiz) {
  "use strict";

  const MAX_DIGITOS_INTEIROS = 7;

  /**
   * Converte um texto no formato brasileiro em inteiro escalado.
   * lerNumero("1.234,56", 2) => 123456
   * Devolve null se o texto não for um número válido (ou for negativo).
   * Sem vírgula, "1.500" é lido como mil e quinhentos e "1.5" como um e meio.
   */
  function lerNumero(texto, casas) {
    let t = String(texto ?? "").replace(/^\s*R\$/i, "").replace(/\s/g, "");
    const milhar = /^\d{1,3}(\.\d{3})+(,\d*)?$/;
    if (milhar.test(t)) t = t.replace(/\./g, "");
    t = t.replace(",", ".");

    const partes = /^(\d*)(?:\.(\d*))?$/.exec(t);
    if (!partes || !/\d/.test(t)) return null;
    const inteiro = partes[1].replace(/^0+/, "");
    const fracao = (partes[2] || "").replace(/0+$/, "");
    if (inteiro.length > MAX_DIGITOS_INTEIROS || fracao.length > casas) return null;
    return Number(inteiro + fracao.padEnd(casas, "0"));
  }

  /** a * b / divisor, arredondando meio para cima, sem perder precisão. */
  function multiplicar(a, b, divisor) {
    const d = BigInt(divisor);
    return Number((BigInt(a) * BigInt(b) * 2n + d) / (d * 2n));
  }

  /** Analisa um item: valores em centavos e erros por campo. */
  function calcularItem(item) {
    const preenchido = (v) => String(v ?? "").trim() !== "";
    const r = { vazio: false, quantidade: 0, valor: 0, bruto: 0, desconto: 0, total: 0, erros: {}, faltando: {} };

    r.vazio = !preenchido(item.descricao) && !preenchido(item.valor) && !preenchido(item.desconto);
    if (r.vazio) return r;

    if (!preenchido(item.descricao)) r.faltando.descricao = "Descreva o item.";

    if (!preenchido(item.quantidade)) r.faltando.quantidade = "Informe a quantidade.";
    else {
      const q = lerNumero(item.quantidade, 3);
      if (q === null) r.erros.quantidade = "Use um número, como 2 ou 1,5.";
      else if (q === 0) r.erros.quantidade = "Deve ser maior que zero.";
      else r.quantidade = q;
    }

    if (!preenchido(item.valor)) r.faltando.valor = "Informe o valor.";
    else {
      const v = lerNumero(item.valor, 2);
      if (v === null) r.erros.valor = "Use um valor, como 150,00.";
      else r.valor = v;
    }

    r.bruto = multiplicar(r.quantidade, r.valor, 1000);

    if (preenchido(item.desconto)) {
      const d = lerNumero(item.desconto, 2);
      if (d === null) r.erros.desconto = "Use um número, como 10 ou 7,5.";
      else if (item.tipoDesconto === "%") {
        if (d > 10000) r.erros.desconto = "O máximo é 100%.";
        r.desconto = multiplicar(r.bruto, Math.min(d, 10000), 10000);
      } else {
        if (d > r.bruto && r.bruto > 0) r.erros.desconto = "Maior que o valor do item.";
        r.desconto = Math.min(d, r.bruto);
      }
    }

    r.total = r.bruto - r.desconto;
    return r;
  }

  function calcularOrcamento(itens) {
    const linhas = itens.map(calcularItem);
    const somar = (campo) => linhas.reduce((s, l) => s + l[campo], 0);
    return { linhas, subtotal: somar("bruto"), desconto: somar("desconto"), total: somar("total") };
  }

  const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  const decimal = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 });
  const formatarMoeda = (centavos) => moeda.format(centavos / 100);
  const formatarQuantidade = (milesimos) => decimal.format(milesimos / 1000);

  /** Converte "2026-12-23" em Date UTC; null se a data não existir. */
  function lerData(iso) {
    const p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    if (!p) return null;
    const d = new Date(Date.UTC(+p[1], +p[2] - 1, +p[3]));
    return d.toISOString().slice(0, 10) === iso ? d : null;
  }

  function formatarData(iso) {
    const d = lerData(iso);
    return d ? d.toLocaleDateString("pt-BR", { timeZone: "UTC" }) : "";
  }

  /** Dias de validade: inteiro de 1 a 365, ou null. */
  function lerDias(texto) {
    const t = String(texto ?? "").trim();
    if (!/^\d{1,3}$/.test(t)) return null;
    const n = Number(t);
    return n >= 1 && n <= 365 ? n : null;
  }

  function somarDias(iso, dias) {
    const d = lerData(iso);
    if (!d) return null;
    d.setUTCDate(d.getUTCDate() + dias);
    return d.toISOString().slice(0, 10);
  }

  /** "2026-009" => "2026-010"; recomeça em 001 quando muda o ano. */
  function proximoNumero(ultimo, ano) {
    const p = /^(.*?)(\d{1,9})$/.exec(String(ultimo || "").trim());
    if (!p) return `${ano}-001`;
    const anoAnterior = /^(\d{4})-$/.exec(p[1]);
    if (anoAnterior && Number(anoAnterior[1]) !== ano) return `${ano}-001`;
    return p[1] + String(Number(p[2]) + 1).padStart(p[2].length, "0");
  }

  const Calc = {
    lerNumero, calcularItem, calcularOrcamento, formatarMoeda, formatarQuantidade,
    formatarData, lerDias, somarDias, proximoNumero,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = Calc;
  else raiz.Calc = Calc;
})(globalThis);
