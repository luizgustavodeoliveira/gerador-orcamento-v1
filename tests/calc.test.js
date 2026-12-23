"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("../js/calc.js");

const item = (extra) => ({ descricao: "Serviço", quantidade: "1", valor: "100", desconto: "", tipoDesconto: "R$", ...extra });

test("lê números no formato brasileiro", () => {
  const casos = { "1.234,56": 123456, "1234,5": 123450, "1234.56": 123456, "1.500": 150000, "1.5": 150, "R$ 80": 8000, "0,05": 5, ",5": 50, "10,": 1000, "1.234.567,89": 123456789 };
  for (const [texto, esperado] of Object.entries(casos)) assert.equal(C.lerNumero(texto, 2), esperado, texto);
});

test("recusa números inválidos", () => {
  for (const t of ["", "abc", "-5", "1,2,3", "1,234", "12.34.56", ",", "99999999", "1e3"]) assert.equal(C.lerNumero(t, 2), null, t);
});

test("calcula sem erro de ponto flutuante", () => {
  assert.equal(C.calcularItem(item({ quantidade: "3", valor: "0,10" })).total, 30);
  assert.equal(C.calcularItem(item({ quantidade: "1,5", valor: "0,33" })).total, 50); // 0,495 => 0,50
  assert.equal(C.calcularItem(item({ quantidade: "1", valor: "1,15", desconto: "10", tipoDesconto: "%" })).total, 103);
});

test("aplica desconto em reais e em porcentagem", () => {
  assert.equal(C.calcularItem(item({ desconto: "15,50" })).total, 8450);
  assert.equal(C.calcularItem(item({ desconto: "7,5", tipoDesconto: "%" })).total, 9250);
});

test("nunca deixa o total negativo e aponta o erro", () => {
  const reais = C.calcularItem(item({ desconto: "150" }));
  assert.equal(reais.total, 0);
  assert.ok(reais.erros.desconto);
  const porcento = C.calcularItem(item({ desconto: "120", tipoDesconto: "%" }));
  assert.equal(porcento.total, 0);
  assert.ok(porcento.erros.desconto);
});

test("ignora linhas vazias e soma o restante", () => {
  const r = C.calcularOrcamento([
    item({ quantidade: "2", valor: "50", desconto: "10" }),
    item({ descricao: "", valor: "" }),
    item({ valor: "1.000,00", desconto: "10", tipoDesconto: "%" }),
  ]);
  assert.ok(r.linhas[1].vazio);
  assert.deepEqual([r.subtotal, r.desconto, r.total], [110000, 11000, 99000]);
});

test("aponta campos que faltam em um item incompleto", () => {
  assert.ok(C.calcularItem(item({ valor: "" })).faltando.valor);
  assert.ok(C.calcularItem(item({ descricao: "" })).faltando.descricao);
  assert.ok(C.calcularItem(item({ quantidade: "0" })).erros.quantidade);
});

test("calcula a data de validade", () => {
  assert.equal(C.somarDias("2026-12-23", 15), "2027-01-07");
  assert.equal(C.somarDias("2028-02-28", 1), "2028-02-29");
  assert.equal(C.somarDias("2026-02-30", 1), null);
  assert.equal(C.formatarData("2027-01-07"), "07/01/2027");
  for (const t of ["0", "366", "1,5", ""]) assert.equal(C.lerDias(t), null);
});

test("sugere o próximo número", () => {
  assert.equal(C.proximoNumero("", 2026), "2026-001");
  assert.equal(C.proximoNumero("2026-009", 2026), "2026-010");
  assert.equal(C.proximoNumero("2026-040", 2027), "2027-001");
  assert.equal(C.proximoNumero("ORC99", 2026), "ORC100");
});
