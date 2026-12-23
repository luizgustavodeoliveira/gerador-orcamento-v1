# Gerador de Orçamento

Gerador de orçamentos para prestadores de serviço, como eletricistas, pintores e técnicos de ar-condicionado. Projeto de demonstração da **Tec Solutions**.

## O que faz

- Dados do prestador e do cliente, com logo própria, logo padrão (iniciais) ou sem logo
- Itens com quantidade, valor unitário e desconto em R$ ou %, com total automático
- Validade, prazo de execução, condições de pagamento e observações
- Visualização do documento enquanto ele é preenchido
- PDF pela impressão do navegador
- Rascunho salvo no próprio aparelho: nenhum dado é enviado a um servidor
- Botão "Ver exemplo", com dados fictícios
- Temas claro e escuro, e uso no celular

## Como usar

Abra o `index.html` no navegador. Não há instalação nem etapa de build.

## Tecnologia

HTML, CSS e JavaScript puros, sem dependências.

| Arquivo | Conteúdo |
|---|---|
| `js/calc.js` | Cálculos, números e datas, sem acesso à página |
| `js/app.js` | Formulário, visualização, rascunho e logo |
| `css/style.css` | Temas, layout e estilo de impressão |
| `tests/calc.test.js` | Testes dos cálculos |

Os valores são calculados em centavos inteiros, para evitar erros de arredondamento de ponto flutuante.

## Testes

Com o Node.js 22 ou mais recente:

```
npm test
```

## Fora do escopo

Login, histórico na nuvem, assinatura digital, pagamento e nota fiscal.

## Licença da fonte

A fonte Inter é distribuída sob a SIL Open Font License ([fonts/OFL.txt](fonts/OFL.txt)).
