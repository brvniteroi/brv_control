// Selos e rótulos dos módulos Compras, Estoque e Contas a pagar, no formato de STATUS_OS (src/utils/ordens.ts).

import type {
  PurchaseInvoiceSource,
  PurchaseInvoiceStatus,
  PurchaseItemAction,
  RecipientManifestation,
  StockLevelStatus,
  StockMovementKind,
} from '../../types/compras';
import type { SituacaoContaPagarExibicao } from './regrasCompras';

export interface EstiloSeloCompras {
  rotulo: string;
  classe: string;
}

export const CORES_SITUACAO_NOTA: Record<PurchaseInvoiceStatus, EstiloSeloCompras> = {
  pendente: {
    rotulo: 'Pendente',
    classe: 'border-amber-100 bg-amber-50 text-amber-700',
  },
  lancada: {
    rotulo: 'Lançada',
    classe: 'border-emerald-100 bg-emerald-50 text-emerald-700',
  },
  ignorada: {
    rotulo: 'Ignorada',
    classe: 'border-slate-200 bg-slate-100 text-slate-600',
  },
  cancelada_emissor: {
    rotulo: 'Cancelada pelo fornecedor',
    classe: 'border-red-100 bg-red-50 text-red-700',
  },
};

export const ROTULO_ORIGEM_NOTA: Record<PurchaseInvoiceSource, string> = {
  focus: 'Focus NFe',
  xml: 'XML',
  manual: 'Digitada',
};

export const ROTULO_MANIFESTACAO: Record<RecipientManifestation, string> = {
  nenhuma: 'Não manifestada',
  ciencia: 'Ciência da operação',
  confirmacao: 'Operação confirmada',
  desconhecimento: 'Desconhecimento da operação',
  nao_realizada: 'Operação não realizada',
};

export const ROTULO_ACAO_ITEM_NOTA: Record<PurchaseItemAction, string> = {
  estoque: 'Estoque',
  sem_estoque: 'Sem estoque',
  ignorar: 'Ignorar',
};

export const CORES_SITUACAO_ESTOQUE: Record<StockLevelStatus, EstiloSeloCompras> = {
  ok: {
    rotulo: 'OK',
    classe: 'text-emerald-700',
  },
  baixo: {
    rotulo: 'Baixo',
    classe: 'border-amber-100 bg-amber-50 text-amber-700',
  },
  zerado: {
    rotulo: 'Zerado',
    classe: 'border-slate-200 bg-slate-100 text-slate-600',
  },
  negativo: {
    rotulo: 'Negativo',
    classe: 'border-red-100 bg-red-50 text-red-700',
  },
};

export const CORES_TIPO_MOVIMENTACAO: Record<StockMovementKind, EstiloSeloCompras> = {
  entrada_nota: {
    rotulo: 'Entrada de nota',
    classe: 'border-emerald-100 bg-emerald-50 text-emerald-700',
  },
  estorno_nota: {
    rotulo: 'Estorno de nota',
    classe: 'border-amber-100 bg-amber-50 text-amber-700',
  },
  saida_venda: {
    rotulo: 'Saída por venda',
    classe: 'border-blue-100 bg-blue-50 text-blue-700',
  },
  estorno_venda: {
    rotulo: 'Estorno de venda',
    classe: 'border-sky-100 bg-sky-50 text-sky-700',
  },
  ajuste: {
    rotulo: 'Ajuste',
    classe: 'border-slate-200 bg-slate-100 text-slate-700',
  },
  contagem: {
    rotulo: 'Contagem',
    classe: 'border-indigo-100 bg-indigo-50 text-indigo-700',
  },
};

export const CORES_SITUACAO_CONTA_PAGAR: Record<SituacaoContaPagarExibicao, EstiloSeloCompras> = {
  a_vencer: {
    rotulo: 'A vencer',
    classe: 'border-sky-100 bg-sky-50 text-sky-700',
  },
  vence_hoje: {
    rotulo: 'Vence hoje',
    classe: 'border-amber-100 bg-amber-50 text-amber-700',
  },
  vencida: {
    rotulo: 'Vencida',
    classe: 'border-red-100 bg-red-50 text-red-700',
  },
  paga: {
    rotulo: 'Paga',
    classe: 'border-emerald-100 bg-emerald-50 text-emerald-700',
  },
  cancelada: {
    rotulo: 'Cancelada',
    classe: 'border-slate-200 bg-slate-100 text-slate-600',
  },
};

export const MOTIVOS_AJUSTE_ESTOQUE: readonly string[] = [
  'Perda',
  'Quebra',
  'Uso na loja',
  'Achado na conferência',
  'Correção de lançamento',
  'Outro',
];

