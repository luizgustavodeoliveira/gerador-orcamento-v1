(function () {
  "use strict";

  const PREFIXO = "gerador-orcamento:";
  const NUMERO_EXEMPLO = "EXEMPLO-001";
  const CAMPOS_PRESTADOR = ["prestadorNome", "prestadorDocumento", "prestadorTelefone", "prestadorEmail", "prestadorEndereco", "logoModo"];
  const CAMPOS = [
    ...CAMPOS_PRESTADOR,
    "clienteNome", "clienteDocumento", "clienteTelefone", "clienteEmail", "clienteEndereco",
    "numero", "data", "validade", "prazo", "pagamento", "observacoes",
  ];
  const CAMPOS_ITEM = ["descricao", "quantidade", "valor", "desconto", "tipoDesconto"];

  const $ = (id) => document.getElementById(id);

  // ---------- Armazenamento (pode falhar em aba anônima ou sem espaço) ----------
  const guardar = {
    ler(chave) { try { return localStorage.getItem(PREFIXO + chave); } catch { return null; } },
    gravar(chave, valor) { try { localStorage.setItem(PREFIXO + chave, valor); return true; } catch { return false; } },
    apagar(chave) { try { localStorage.removeItem(PREFIXO + chave); } catch { /* nada a apagar */ } },
  };

  // ---------- Estado ----------
  function hoje() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  const novoItem = () => ({ descricao: "", quantidade: "1", valor: "", desconto: "", tipoDesconto: "R$" });

  function novoEstado() {
    const estado = Object.fromEntries(CAMPOS.map((c) => [c, ""]));
    return {
      ...estado,
      logoModo: "sem",
      numero: Calc.proximoNumero(guardar.ler("ultimo-numero"), new Date().getFullYear()),
      data: hoje(),
      validade: "15",
      itens: [novoItem()],
    };
  }

  function estadoExemplo() {
    return {
      ...novoEstado(),
      prestadorNome: "Luz Certa Instalações Elétricas",
      prestadorDocumento: "00.000.000/0001-00",
      prestadorTelefone: "(00) 90000-0000",
      prestadorEmail: "contato@luzcerta.example",
      prestadorEndereco: "Rua das Lâmpadas, 100, Centro, Cidade Exemplo",
      logoModo: "padrao",
      clienteNome: "Marina Exemplo",
      clienteDocumento: "000.000.000-00",
      clienteTelefone: "(00) 91111-1111",
      clienteEmail: "marina@cliente.example",
      clienteEndereco: "Av. dos Testes, 250, ap. 32, Cidade Exemplo",
      numero: NUMERO_EXEMPLO,
      validade: "15",
      prazo: "3 dias úteis após a aprovação",
      pagamento: "50% na aprovação e 50% na conclusão do serviço.\nPix, dinheiro ou cartão de débito.",
      observacoes: "Materiais inclusos nos itens indicados. Garantia de 90 dias sobre a mão de obra.",
      itens: [
        { descricao: "Troca do quadro de distribuição com 12 disjuntores (material incluso)", quantidade: "1", valor: "980,00", desconto: "5", tipoDesconto: "%" },
        { descricao: "Instalação de tomadas 20 A (material incluso)", quantidade: "6", valor: "65,00", desconto: "", tipoDesconto: "R$" },
        { descricao: "Passagem de fiação nova, por metro", quantidade: "42,5", valor: "14,90", desconto: "", tipoDesconto: "R$" },
        { descricao: "Instalação de luminárias de LED", quantidade: "4", valor: "55,00", desconto: "20,00", tipoDesconto: "R$" },
      ],
    };
  }

  /** Lê o rascunho aceitando só o que tem o formato esperado. */
  function lerRascunho() {
    let salvo;
    try { salvo = JSON.parse(guardar.ler("rascunho")); } catch { return null; }
    if (!salvo || typeof salvo !== "object" || !Array.isArray(salvo.itens)) return null;
    const novo = novoEstado();
    for (const c of CAMPOS) if (typeof salvo[c] === "string") novo[c] = salvo[c];
    if (!["sem", "padrao", "propria"].includes(novo.logoModo)) novo.logoModo = "sem";
    const itens = salvo.itens.filter((i) => i && typeof i === "object").map((i) => {
      const item = novoItem();
      for (const c of CAMPOS_ITEM) if (typeof i[c] === "string") item[c] = i[c];
      if (item.tipoDesconto !== "%") item.tipoDesconto = "R$";
      return item;
    });
    if (itens.length) novo.itens = itens;
    return novo;
  }

  function lerLogo() {
    const logo = guardar.ler("logo");
    return logo && /^data:image\/png;base64,/.test(logo) ? logo : "";
  }

  let estado = lerRascunho() || novoEstado();
  let logo = lerLogo();
  let cobrarObrigatorios = false;

  /** Há algo digitado que o usuário lamentaria perder? */
  function temConteudo() {
    if (estado.numero === NUMERO_EXEMPLO && JSON.stringify({ ...estado, data: "" }) === JSON.stringify({ ...estadoExemplo(), data: "" })) return false;
    const ignorar = ["logoModo", "numero", "data", "validade"];
    return CAMPOS.some((c) => !ignorar.includes(c) && estado[c].trim()) || estado.itens.some((i) => !Calc.calcularItem(i).vazio);
  }

  // ---------- Salvamento ----------
  let espera = 0;
  function avisar(texto, erro) {
    $("status").textContent = texto;
    $("status").classList.toggle("com-erro", Boolean(erro));
  }
  function salvarAgora() {
    clearTimeout(espera);
    espera = 0;
    const ok = guardar.gravar("rascunho", JSON.stringify(estado));
    avisar(ok ? "Rascunho salvo neste aparelho." : "Não foi possível salvar o rascunho neste navegador.", !ok);
  }
  function agendarSalvamento() {
    clearTimeout(espera);
    espera = setTimeout(salvarAgora, 400);
  }
  addEventListener("pagehide", () => { if (espera) salvarAgora(); });

  // ---------- Formulário ----------
  function montarItens() {
    const caixa = $("itens");
    caixa.replaceChildren(...estado.itens.map((item, indice) => {
      const no = $("modelo-item").content.firstElementChild.cloneNode(true);
      no.setAttribute("aria-label", `Item ${indice + 1}`);
      no.querySelectorAll("[data-campo]").forEach((entrada) => {
        const campo = entrada.dataset.campo;
        entrada.id = `item-${indice}-${campo}`;
        entrada.value = item[campo];
        const rotulo = entrada.closest(".campo").querySelector("label");
        if (campo !== "tipoDesconto") rotulo.htmlFor = entrada.id;
        entrada.addEventListener("input", () => { item[campo] = entrada.value; mudou(); });
      });
      const remover = no.querySelector(".remover");
      remover.setAttribute("aria-label", `Remover item ${indice + 1}`);
      remover.addEventListener("click", () => {
        estado.itens.splice(indice, 1);
        if (!estado.itens.length) estado.itens.push(novoItem());
        montarItens();
        mudou();
        $(`item-${Math.min(indice, estado.itens.length - 1)}-descricao`).focus();
      });
      return no;
    }));
  }

  function preencherFormulario() {
    for (const c of CAMPOS) $(c).value = estado[c];
    montarItens();
    atualizar();
    mostrarErros();
  }

  function definirErro(entrada, mensagem) {
    const campo = entrada.closest(".campo");
    let aviso = campo.querySelector(".erro");
    if (!mensagem) {
      if (aviso) aviso.remove();
      entrada.removeAttribute("aria-invalid");
      entrada.removeAttribute("aria-describedby");
      return;
    }
    if (!aviso) {
      aviso = document.createElement("p");
      aviso.className = "erro";
      aviso.id = `${entrada.id}-erro`;
      campo.append(aviso);
    }
    aviso.textContent = mensagem;
    entrada.setAttribute("aria-invalid", "true");
    entrada.setAttribute("aria-describedby", aviso.id);
  }

  /** Mostra os erros e devolve o primeiro campo com problema, se houver. */
  function mostrarErros() {
    const exigir = (mensagem) => (cobrarObrigatorios ? mensagem : "");
    const { linhas } = Calc.calcularOrcamento(estado.itens);
    const semItens = linhas.every((l) => l.vazio);

    definirErro($("prestadorNome"), estado.prestadorNome.trim() ? "" : exigir("Informe o nome do prestador."));
    definirErro($("logoModo"), estado.logoModo === "propria" && !logo ? exigir("Escolha uma imagem ou outra opção de logo.") : "");
    definirErro($("clienteNome"), estado.clienteNome.trim() ? "" : exigir("Informe o nome do cliente."));
    definirErro($("validade"), estado.validade.trim() && Calc.lerDias(estado.validade) === null ? "Use de 1 a 365 dias." : "");
    linhas.forEach((linha, i) => {
      for (const campo of ["descricao", "quantidade", "valor", "desconto"]) {
        let mensagem = linha.erros[campo] || exigir(linha.faltando[campo]);
        if (semItens && i === 0 && campo === "descricao") mensagem = exigir("Inclua pelo menos um item.");
        definirErro($(`item-${i}-${campo}`), mensagem);
      }
    });
    return $("formulario").querySelector("[aria-invalid]");
  }

  function mudou() {
    atualizar();
    if (cobrarObrigatorios) mostrarErros();
    agendarSalvamento();
  }

  function atualizar() {
    const conta = Calc.calcularOrcamento(estado.itens);
    document.querySelectorAll("#itens [data-total]").forEach((no, i) => { no.textContent = Calc.formatarMoeda(conta.linhas[i].total); });
    $("total-form").textContent = Calc.formatarMoeda(conta.total);
    $("btn-logo").hidden = estado.logoModo !== "propria";
    $("btn-logo").textContent = logo ? "Trocar imagem" : "Escolher imagem";
    desenharDocumento(conta);
  }

  // ---------- Documento (sempre via textContent, nunca HTML do usuário) ----------
  function el(tag, classe, ...filhos) {
    const no = document.createElement(tag);
    if (classe) no.className = classe;
    no.append(...filhos.filter((f) => f !== null && f !== undefined && f !== ""));
    return no;
  }

  function iniciais(nome) {
    const palavras = nome.trim().split(/\s+/).filter((p) => /^[\p{L}\p{N}]/u.test(p) && !/^(d[aeo]s?|e)$/i.test(p));
    const letras = palavras.slice(0, 2).map((p) => [...p][0]).join("");
    return letras.toLocaleUpperCase("pt-BR") || "?";
  }

  function desenharLogo() {
    if (estado.logoModo === "padrao") {
      const no = el("div", "doc-iniciais", iniciais(estado.prestadorNome));
      no.setAttribute("aria-hidden", "true");
      return no;
    }
    if (estado.logoModo === "propria" && logo) {
      const img = el("img", "doc-logo");
      img.src = logo;
      img.alt = `Logo de ${estado.prestadorNome.trim() || "prestador"}`;
      return img;
    }
    return null;
  }

  const linhaTexto = (texto) => (texto.trim() ? el("p", "", texto.trim()) : null);

  function nomeOuAviso(nome, aviso) {
    return nome.trim() ? el("p", "doc-nome", nome.trim()) : el("p", "doc-nome pendente", aviso);
  }

  function desenharTabela(conta) {
    const linhas = conta.linhas.map((l, i) => ({ ...l, descricao: estado.itens[i].descricao.trim() })).filter((l) => !l.vazio);
    if (!linhas.length) return el("p", "doc-vazio pendente", "Os itens do orçamento aparecerão aqui.");
    const comDesconto = conta.desconto > 0;
    const colunas = ["Descrição", "Qtd.", "Valor unit.", ...(comDesconto ? ["Desconto"] : []), "Total"];
    const cabecalho = el("tr", "", ...colunas.map((c) => { const th = el("th", "", c); th.scope = "col"; return th; }));
    const corpo = linhas.map((l) => {
      const celulas = [
        l.descricao || "Item sem descrição",
        Calc.formatarQuantidade(l.quantidade),
        Calc.formatarMoeda(l.valor),
        ...(comDesconto ? [l.desconto ? `- ${Calc.formatarMoeda(l.desconto)}` : "–"] : []),
        Calc.formatarMoeda(l.total),
      ];
      return el("tr", "", ...celulas.map((texto, i) => { const td = el("td", "", texto); td.dataset.rotulo = colunas[i]; return td; }));
    });
    return el("table", "doc-tabela", el("thead", "", cabecalho), el("tbody", "", ...corpo));
  }

  function desenharDocumento(conta) {
    const dias = Calc.lerDias(estado.validade);
    const vence = dias ? Calc.somarDias(estado.data, dias) : null;
    const emissao = Calc.formatarData(estado.data);
    const e = estado;

    const cabecalho = el("header", "doc-cabecalho",
      desenharLogo(),
      el("div", "doc-prestador",
        nomeOuAviso(e.prestadorNome, "Nome do prestador"),
        linhaTexto(e.prestadorDocumento),
        linhaTexto([e.prestadorTelefone, e.prestadorEmail].map((t) => t.trim()).filter(Boolean).join(" · ")),
        linhaTexto(e.prestadorEndereco)),
      el("div", "doc-dados",
        el("h2", "", "Orçamento"),
        e.numero.trim() ? el("p", "doc-numero", `Nº ${e.numero.trim()}`) : null,
        emissao ? el("p", "", `Emissão: ${emissao}`) : null,
        vence ? el("p", "", `Válido até: ${Calc.formatarData(vence)}`) : null));

    const cliente = el("section", "doc-cliente",
      el("h3", "", "Cliente"),
      nomeOuAviso(e.clienteNome, "Nome do cliente"),
      linhaTexto(e.clienteDocumento),
      linhaTexto([e.clienteTelefone, e.clienteEmail].map((t) => t.trim()).filter(Boolean).join(" · ")),
      linhaTexto(e.clienteEndereco));

    const linhaTotal = (rotulo, valor, classe) => el("p", classe || "", el("span", "", rotulo), el("span", "", valor));
    const totais = el("section", "doc-totais",
      conta.desconto ? linhaTotal("Subtotal", Calc.formatarMoeda(conta.subtotal)) : null,
      conta.desconto ? linhaTotal("Descontos", `- ${Calc.formatarMoeda(conta.desconto)}`) : null,
      linhaTotal("Total", Calc.formatarMoeda(conta.total), "doc-total"));

    const condicoes = [
      ["Prazo de execução", e.prazo],
      ["Condições de pagamento", e.pagamento],
      ["Observações", e.observacoes],
    ].filter(([, texto]) => texto.trim()).map(([titulo, texto]) =>
      el("section", "doc-condicao", el("h3", "", titulo), el("p", "", texto.trim())));

    $("documento").replaceChildren(cabecalho, cliente, desenharTabela(conta), totais, ...condicoes);
  }

  // ---------- Logo ----------
  /** Reduz a imagem e converte para PNG, para caber no armazenamento do navegador. */
  async function prepararLogo(arquivo) {
    const url = URL.createObjectURL(arquivo);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const escala = Math.min(1, 480 / Math.max(img.naturalWidth, img.naturalHeight));
      const tela = document.createElement("canvas");
      tela.width = Math.max(1, Math.round(img.naturalWidth * escala));
      tela.height = Math.max(1, Math.round(img.naturalHeight * escala));
      tela.getContext("2d").drawImage(img, 0, 0, tela.width, tela.height);
      return tela.toDataURL("image/png");
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  $("btn-logo").addEventListener("click", () => $("logoArquivo").click());
  $("logoArquivo").addEventListener("change", async (evento) => {
    const arquivo = evento.target.files[0];
    evento.target.value = "";
    if (!arquivo) return;
    try {
      logo = await prepararLogo(arquivo);
    } catch {
      definirErro($("logoModo"), "Não foi possível abrir essa imagem. Use PNG, JPG ou WebP.");
      return;
    }
    definirErro($("logoModo"), guardar.gravar("logo", logo) ? "" : "A logo será usada agora, mas não coube no armazenamento do navegador.");
    mudou();
  });

  // ---------- Diálogo de confirmação ----------
  function confirmar({ titulo, texto, botao, manter }) {
    const dialogo = $("dialogo");
    $("dialogo-titulo").textContent = titulo;
    $("dialogo-texto").textContent = texto;
    $("dialogo-sim").textContent = botao;
    $("dialogo-manter-linha").hidden = manter === undefined;
    $("dialogo-manter").checked = Boolean(manter);
    dialogo.returnValue = "nao";
    dialogo.showModal();
    return new Promise((resolver) => {
      dialogo.addEventListener("close", () => resolver(dialogo.returnValue === "sim"), { once: true });
    });
  }

  // ---------- Ações ----------
  function mostrarAba(aba) {
    document.body.dataset.aba = aba;
    document.querySelectorAll("[data-ir]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.ir === aba)));
  }
  document.querySelectorAll("[data-ir]").forEach((b) => b.addEventListener("click", () => { mostrarAba(b.dataset.ir); scrollTo(0, 0); }));

  function trocarEstado(novo) {
    estado = novo;
    cobrarObrigatorios = false;
    preencherFormulario();
    salvarAgora();
  }

  $("btn-exemplo").addEventListener("click", async () => {
    if (temConteudo() && !(await confirmar({
      titulo: "Carregar o exemplo?",
      texto: "O rascunho atual será substituído por dados fictícios.",
      botao: "Carregar exemplo",
    }))) return;
    trocarEstado(estadoExemplo());
  });

  $("btn-limpar").addEventListener("click", async () => {
    const eExemplo = estado.numero === NUMERO_EXEMPLO;
    if (!(await confirmar({
      titulo: "Limpar o orçamento?",
      texto: "O rascunho atual será apagado deste aparelho.",
      botao: "Limpar",
      manter: !eExemplo && Boolean(estado.prestadorNome.trim()),
    }))) return;
    const novo = novoEstado();
    if ($("dialogo-manter").checked) {
      for (const c of CAMPOS_PRESTADOR) novo[c] = estado[c];
    } else {
      logo = "";
      guardar.apagar("logo");
    }
    trocarEstado(novo);
    mostrarAba("editar");
  });

  $("btn-adicionar").addEventListener("click", () => {
    estado.itens.push(novoItem());
    montarItens();
    mudou();
    $(`item-${estado.itens.length - 1}-descricao`).focus();
  });

  function atualizarBotaoTema() {
    $("btn-tema").textContent = document.documentElement.dataset.theme === "dark" ? "Tema claro" : "Tema escuro";
  }
  $("btn-tema").addEventListener("click", () => {
    const tema = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = tema;
    guardar.gravar("tema", tema);
    atualizarBotaoTema();
  });

  $("btn-pdf").addEventListener("click", () => {
    cobrarObrigatorios = true;
    const problema = mostrarErros();
    if (problema) {
      mostrarAba("editar");
      avisar("Corrija os campos destacados para salvar em PDF.", true);
      problema.focus();
      return;
    }
    salvarAgora();
    const numero = estado.numero.trim();
    if (numero && numero !== NUMERO_EXEMPLO) guardar.gravar("ultimo-numero", numero);
    print();
  });

  // O título da página vira o nome sugerido para o arquivo PDF.
  const tituloOriginal = document.title;
  addEventListener("beforeprint", () => {
    document.title = ["Orçamento", estado.numero.trim(), estado.clienteNome.trim()].filter(Boolean).join(" - ").replace(/[\\/:*?"<>|]/g, "-");
  });
  addEventListener("afterprint", () => { document.title = tituloOriginal; });

  // ---------- Início ----------
  for (const c of CAMPOS) {
    $(c).addEventListener("input", () => {
      estado[c] = $(c).value;
      if (c === "logoModo") definirErro($(c), "");
      mudou();
    });
  }
  $("formulario").addEventListener("change", mostrarErros);
  $("formulario").addEventListener("submit", (e) => e.preventDefault());
  atualizarBotaoTema();
  preencherFormulario();
})();
