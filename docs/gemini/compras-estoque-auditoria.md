# Auditoria do Claude: telas de Notas de compra, Estoque e Contas a pagar (2026-12-20)

Entrega do Gemini: `docs/gemini/compras-estoque.md` (briefing `docs/gemini/compras-estoque-briefing.md`). ~10,8 mil linhas em `src/components/compras/`,
4 páginas novas (`EstoqueNotas`, `EstoqueMovimentacoes`, `EstoqueContagem`, `FinanceiroContasPagar`), `Estoque.tsx` refeito, Sidebar, App e o cartão "A pagar"
da Visão geral.

## Conferido e aprovado
- **Contrato intocado:** `src/types/compras.ts` e `src/utils/xmlNfe.ts` sem alteração; todas as funções da seção 8 existem com as assinaturas do contrato.
- **Verificações:** `typecheck`, `lint` e `build` sem erro nem aviso (rodados de novo pelo Claude depois dos ajustes).
- **Padrão visual (GEMINI.md):** cabeçalho, barra de filtros única com controle segmentado, tabelas no molde de Clientes, painéis `fixed inset-0 z-50`,
  sem gradiente, `backdrop-blur`, `shadow-lg/xl`, animação (só o `Loader2`) nem emoji. Período com `FiltroPeriodo`; setas do teclado (`useNavegacaoLista`) nas
  buscas de fornecedor e produto. Total no rodapé, sem fileira de cartões.
- **Regras (`regrasCompras.ts`) testadas pelo Claude:** parcelas 3x R$ 1.000,00 = 333,34/333,33/333,33; 31/01 + 1 mês = 28/02 (29/02 em 2028); vencida /
  vence hoje / a vencer; custo por unidade (2 RL x 15 m, R$ 934,30 = R$ 31,14/m); margem; situação do estoque.
- **Datas:** nenhum `toISOString().slice(0, 10)`; `toISOString()` só em data e hora completas.
- **Importar XML:** usa `lerXmlNfe`/`avisosXmlNfe` com o CNPJ de `EMPRESA`; o XML de exemplo (`docs/gemini/nota-compra-exemplo.xml`, NF 51999, R$ 1.179,25)
  foi lido pelo leitor do Claude: itens, frete, IPI e duplicatas conferem.
- **Acesso:** Notas de compra, Contagem e Contas a pagar só com nível `completo` (menu e "Acesso restrito" pela URL); Saldo e Movimentações para o
  escritório, com as colunas de custo só no `completo`.

## Corrigido pelo Claude
1. **Nome de pessoa real no código:** os "autores" padrão eram "Adriana Lobo" e "Braulio" (`NotaCompraDetalhes`, `NovaContaPagarModal`,
   `AjustarEstoqueModal`, `EstoqueContagem` e `fonteDeDados`). Trocados por "Usuário" (no banco o autor vem da sessão).
2. **Preço de venda inventado:** o "+ Cadastrar este produto" sugeria custo x 1,8 (margem de 80% que ninguém decidiu). Agora vem em branco.
3. **Dados de demonstração à vista da equipe:** com o deploy, o grupo "Estoque" e "Contas a pagar" apareceriam no menu com notas, estoque e contas
   fictícios, e o cartão "A pagar" da Visão geral (que já usa o banco) mostraria contas fictícias. Agora `MOSTRAR_MENU_ESTOQUE = false` no `Sidebar.tsx`
   (as rotas abrem por URL para conferir) e o cartão só carrega com `FONTE_DADOS_COMPRAS_DEMO = false`; a grade da Visão geral se ajusta com ou sem o cartão.

## Para a ligação ao banco (Claude)
- Funções extras criadas pelo Gemini e que o banco também precisa ter: `verificarChavesExistentes(chaves)`, `listarCategoriasEstoque()`,
  `listarFornecedoresParaCompras()` (sem a mistura com os fornecedores fictícios) e `sincronizarNivelComprasDemo` (só demonstração: some).
- `NotaCompraDetalhes.inicializarEdicao` chama `buscarProdutosParaVinculo('')` para achar custo e preço dos produtos já vinculados: no banco isso traria o
  catálogo inteiro. Trocar por uma busca pelos ids vinculados.
- O parâmetro extra `atorNome` das funções de gravação é ignorado no banco (autor = sessão).
- Avisos do XML (nota para outro CNPJ, sem protocolo) não ficam salvos na nota: decidir se vale guardar (`warnings`) na importação.
- Ligar: `FONTE_DADOS_COMPRAS_DEMO = false`, `MOSTRAR_MENU_ESTOQUE = true`, ajuda F1 das 5 rotas (nomes exatos na seção 10 do resumo do Gemini).
