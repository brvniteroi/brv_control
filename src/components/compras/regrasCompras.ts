// Regras puras do front-end para os módulos Compras (notas de compra), Estoque e Contas a pagar.
// Datas sempre em dia local (`AAAA-MM-DD`, nunca `toISOString().slice(0, 10)`) e dinheiro em centavos inteiros.

import type { Payable, PurchaseInvoiceItem, StockLevelStatus } from '../../types/compras';

export const ITENS_COMPRAS_POR_PAGINA = 50;

/** Situação exibida na tela de Contas a pagar (combina o status gravado com a data de vencimento). */
export type SituacaoContaPagarExibicao = 'a_vencer' | 'vence_hoje' | 'vencida' | 'paga' | 'cancelada';

/** Remove acentos e normaliza para minúsculas, usado na busca local. */
export function semAcentoCompras(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Data local no formato `AAAA-MM-DD` (fuso do aparelho).
 * Evita `toISOString().slice(0, 10)`, que após 21h em Brasília vira o dia seguinte.
 */
export function diaLocalCompras(d: Date = new Date()): string {
  const ano = d.getFullYear();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

/** Extrai o dia local `AAAA-MM-DD` de uma data `AAAA-MM-DD` ou timestamp ISO. */
export function extrairDiaLocalCompras(dataOuIso: string): string {
  const limpo = dataOuIso.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(limpo)) return limpo;
  const d = new Date(limpo);
  if (Number.isNaN(d.getTime())) return limpo.slice(0, 10);
  return diaLocalCompras(d);
}

/** Desloca uma data local `AAAA-MM-DD` em `deltaDias` dias corridos. */
export function deslocarDiaLocalCompras(dataAAAAMMDD: string, deltaDias: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(extrairDiaLocalCompras(dataAAAAMMDD));
  const base = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0) : new Date();
  const alvo = new Date(base.getFullYear(), base.getMonth(), base.getDate() + deltaDias, 12, 0, 0);
  return diaLocalCompras(alvo);
}

/** Diferença em dias inteiros (`dataFim - dataInicio`) usando datas locais `AAAA-MM-DD`. */
export function diferencaDiasLocais(dataInicio: string, dataFim: string): number {
  const mi = /^(\d{4})-(\d{2})-(\d{2})$/.exec(extrairDiaLocalCompras(dataInicio));
  const mf = /^(\d{4})-(\d{2})-(\d{2})$/.exec(extrairDiaLocalCompras(dataFim));
  if (!mi || !mf) return 0;
  const ti = Date.UTC(Number(mi[1]), Number(mi[2]) - 1, Number(mi[3]));
  const tf = Date.UTC(Number(mf[1]), Number(mf[2]) - 1, Number(mf[3]));
  return Math.round((tf - ti) / 86_400_000);
}

/**
 * Calcula a situação exibida de uma conta a pagar a partir do status gravado e da data local `hoje` (`AAAA-MM-DD`).
 * - `paga` e `cancelada` permanecem como estão;
 * - `aberta` vira `vencida` (< hoje), `vence_hoje` (=== hoje) ou `a_vencer` (> hoje).
 */
export function situacaoContaPagar(
  conta: Pick<Payable, 'status' | 'due_date'>,
  hoje: string = diaLocalCompras(),
): SituacaoContaPagarExibicao {
  if (conta.status === 'paga') return 'paga';
  if (conta.status === 'cancelada') return 'cancelada';
  const venc = extrairDiaLocalCompras(conta.due_date);
  const ref = extrairDiaLocalCompras(hoje);
  if (venc < ref) return 'vencida';
  if (venc === ref) return 'vence_hoje';
  return 'a_vencer';
}

/**
 * Divide um total inteiro em centavos em `n` parcelas iguais, colocando os centavos que sobram na **primeira** parcela.
 * A soma das parcelas devolvidas é sempre exatamente igual a `totalCentavos`.
 */
export function dividirEmParcelas(totalCentavos: number, n: number): number[] {
  const qtd = Math.max(1, Math.floor(n || 1));
  const total = Math.max(0, Math.round(totalCentavos || 0));
  const base = Math.floor(total / qtd);
  const resto = total - base * qtd;
  const parcelas: number[] = [];
  for (let i = 0; i < qtd; i++) {
    parcelas.push(i === 0 ? base + resto : base);
  }
  return parcelas;
}

/**
 * Soma `n` meses a uma data local `AAAA-MM-DD`.
 * Se o dia original não existe no mês de destino, ajusta para o último dia daquele mês (ex.: 31/01 + 1 = 28/02 ou 29/02).
 */
export function somarMeses(dataAAAAMMDD: string, n: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(extrairDiaLocalCompras(dataAAAAMMDD));
  if (!m) return dataAAAAMMDD;
  const anoOrig = Number(m[1]);
  const mesOrig = Number(m[2]) - 1;
  const diaOrig = Number(m[3]);
  const totalMeses = anoOrig * 12 + mesOrig + Math.trunc(n);
  const anoDestino = Math.floor(totalMeses / 12);
  const mesDestino = ((totalMeses % 12) + 12) % 12;
  const ultimoDiaMes = new Date(anoDestino, mesDestino + 1, 0).getDate();
  const diaFinal = Math.min(diaOrig, ultimoDiaMes);
  return `${anoDestino}-${String(mesDestino + 1).padStart(2, '0')}-${String(diaFinal).padStart(2, '0')}`;
}

/**
 * Custo por unidade do catálogo em centavos: `Math.round(total_cost_cents / (quantity * fator))`.
 * Devolve `0` se a quantidade ou o fator não forem maiores que zero.
 */
export function custoPorUnidade(
  item: Pick<PurchaseInvoiceItem, 'total_cost_cents' | 'quantity'>,
  fator: number,
): number {
  const denominador = item.quantity * fator;
  if (!Number.isFinite(denominador) || denominador <= 0) return 0;
  return Math.round(item.total_cost_cents / denominador);
}

/**
 * Margem bruta percentual sobre o preço de venda: `(preço − custo) / preço` (em %, ex.: 42.5).
 * Devolve `null` quando o preço de venda é menor ou igual a zero.
 */
export function margemPercentual(precoVendaCentavos: number, custoCentavos: number): number | null {
  if (!Number.isFinite(precoVendaCentavos) || precoVendaCentavos <= 0) return null;
  if (!Number.isFinite(custoCentavos)) return null;
  return Math.round(((precoVendaCentavos - custoCentavos) / precoVendaCentavos) * 1000) / 10;
}

/**
 * Situação do estoque (mesma regra do contrato `StockLevelStatus`):
 * `negativo` < 0, `zerado` = 0, `baixo` <= mínimo (com mínimo > 0), senão `ok`.
 */
export function situacaoEstoque(saldo: number, minimo: number): StockLevelStatus {
  if (saldo < 0) return 'negativo';
  if (saldo === 0) return 'zerado';
  if (minimo > 0 && saldo <= minimo) return 'baixo';
  return 'ok';
}

/** Agrupa os 44 dígitos da chave de acesso de 4 em 4 para facilitar leitura e conferência. */
export function formatarChaveAcesso(chave: string | null | undefined): string {
  const digitos = (chave ?? '').replace(/\D/g, '');
  if (!digitos) return '—';
  return digitos.replace(/(.{4})/g, '$1 ').trim();
}

/** Formata quantidades de estoque/nota sem zeros desnecessários ("15", "2,5", "0,75"). */
export function formatarQuantidade(valor: number | null | undefined): string {
  if (valor == null || !Number.isFinite(valor)) return '0';
  return valor.toLocaleString('pt-BR', { maximumFractionDigits: 4 });
}

/** Converte texto de quantidade/fator ("1,5" ou "10") para número, devolvendo `null` se vazio ou inválido. */
export function parseNumeroPtBr(texto: string): number | null {
  const limpo = texto.trim().replace(/\s/g, '');
  if (!limpo) return null;
  const normalizado = limpo.includes(',') ? limpo.replace(/\./g, '').replace(',', '.') : limpo;
  const n = Number(normalizado);
  return Number.isFinite(n) ? n : null;
}

/** Formata data e hora curta "DD/MM HH:MM" para o indicador de última busca na Focus. */
export function formatarDiaHoraCurta(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm} ${hh}:${min}`;
}

