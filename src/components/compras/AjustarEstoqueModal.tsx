import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, X } from 'lucide-react';
import { useAuth } from '../../contexts/useAuth';
import { useNavegacaoLista } from '../../hooks/useNavegacaoLista';
import type { CatalogLinkCandidate, StockItem } from '../../types/compras';
import ModalDialogoVendas from '../vendas/ModalDialogoVendas';
import { MOTIVOS_AJUSTE_ESTOQUE } from './cores';
import { ajustarEstoque, buscarProdutosParaVinculo } from './fonteDeDados';
import { formatarQuantidade, parseNumeroPtBr } from './regrasCompras';

interface AjustarEstoqueModalProps {
  aberto: boolean;
  produtoInicial?: Pick<StockItem, 'catalog_item_id' | 'code' | 'name' | 'unit' | 'stock_quantity'> | null;
  onFechar: () => void;
  onAjustado: () => void;
}

const INPUT =
  'mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none';

export default function AjustarEstoqueModal({
  aberto,
  produtoInicial = null,
  onFechar,
  onAjustado,
}: AjustarEstoqueModalProps) {
  const { profile } = useAuth();
  const atorNome = profile?.full_name || 'Usuário';

  const [produto, setProduto] = useState<{
    catalog_item_id: string;
    code: string;
    name: string;
    unit: string;
    stock_quantity: number;
  } | null>(null);
  const [busca, setBusca] = useState('');
  const [abertaLista, setAbertaLista] = useState(false);
  const [opcoes, setOpcoes] = useState<CatalogLinkCandidate[]>([]);

  const [modo, setModo] = useState<'nova_qtd' | 'diferenca'>('nova_qtd');
  const [valorTexto, setValorTexto] = useState('');
  const [motivoTipo, setMotivoTipo] = useState<string>(MOTIVOS_AJUSTE_ESTOQUE[0]);
  const [motivoOutro, setMotivoOutro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [chaveAbertura, setChaveAbertura] = useState('');

  const chaveAtual = aberto ? `aberto-${produtoInicial?.catalog_item_id ?? 'livre'}` : '';
  if (chaveAtual !== chaveAbertura) {
    setChaveAbertura(chaveAtual);
    if (aberto) {
      setProduto(produtoInicial ? { ...produtoInicial } : null);
      setBusca('');
      setModo('nova_qtd');
      setValorTexto('');
      setMotivoTipo(MOTIVOS_AJUSTE_ESTOQUE[0]);
      setMotivoOutro('');
      setErro(null);
    }
  }

  useEffect(() => {
    if (!aberto || !abertaLista) return;
    let ativo = true;
    const timer = setTimeout(() => {
      buscarProdutosParaVinculo(busca)
        .then((lista) => {
          if (ativo) setOpcoes(lista.filter((p) => p.controls_stock));
        })
        .catch(() => {
          if (ativo) setOpcoes([]);
        });
    }, 100);
    return () => {
      ativo = false;
      clearTimeout(timer);
    };
  }, [aberto, abertaLista, busca]);

  const { ativo, setAtivo, aoTeclar } = useNavegacaoLista({
    itens: opcoes,
    aberta: abertaLista,
    idPrefixo: 'ajuste-estoque-prod',
    aoEscolher: (item) => {
      setProduto({
        catalog_item_id: item.catalog_item_id,
        code: item.code,
        name: item.name,
        unit: item.unit,
        stock_quantity: item.stock_quantity,
      });
      setBusca('');
      setAbertaLista(false);
    },
    aoAbrir: () => setAbertaLista(true),
    aoFechar: () => setAbertaLista(false),
  });

  const numeroDigitado = parseNumeroPtBr(valorTexto);
  const saldoAtual = produto?.stock_quantity ?? 0;
  const deltaCalculado =
    numeroDigitado === null
      ? null
      : modo === 'nova_qtd'
        ? Math.round((numeroDigitado - saldoAtual) * 1000) / 1000
        : Math.round(numeroDigitado * 1000) / 1000;
  const novaQtdCalculada =
    deltaCalculado === null ? null : Math.round((saldoAtual + deltaCalculado) * 1000) / 1000;

  const handleTrocarModo = (novoModo: 'nova_qtd' | 'diferenca') => {
    if (novoModo === modo) return;
    if (novoModo === 'diferenca' && deltaCalculado !== null) {
      setValorTexto(formatarQuantidade(deltaCalculado));
    } else if (novoModo === 'nova_qtd' && novaQtdCalculada !== null) {
      setValorTexto(formatarQuantidade(novaQtdCalculada));
    }
    setModo(novoModo);
  };

  const handleSalvar = async (e: FormEvent) => {
    e.preventDefault();
    setErro(null);
    if (!produto) {
      setErro('Escolha o produto.');
      return;
    }
    if (deltaCalculado === null || deltaCalculado === 0) {
      setErro('Informe um valor que altere o saldo atual.');
      return;
    }
    const motivoFinal = motivoTipo === 'Outro' ? motivoOutro.trim() : motivoTipo;
    if (!motivoFinal) {
      setErro('Informe o motivo do ajuste.');
      return;
    }

    setSalvando(true);
    try {
      await ajustarEstoque(
        {
          catalog_item_id: produto.catalog_item_id,
          quantity_delta: deltaCalculado,
          reason: motivoFinal,
        },
        atorNome,
      );
      onAjustado();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível ajustar o estoque.');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <ModalDialogoVendas
      aberto={aberto}
      onFechar={() => {
        if (!salvando) onFechar();
      }}
      titulo="Ajustar estoque"
      larguraMax="max-w-md"
    >
      <form onSubmit={(e) => void handleSalvar(e)} className="space-y-4">
        {erro && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {erro}
          </div>
        )}

        {/* Produto */}
        <div>
          <label className="block text-xs font-semibold text-slate-700">Produto *</label>
          {produto ? (
            <div className="mt-1.5 flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900">
                  {produto.code} — {produto.name}
                </p>
                <p className="text-slate-500">
                  Saldo atual:{' '}
                  <strong className="tabular-nums text-slate-800">
                    {formatarQuantidade(produto.stock_quantity)} {produto.unit}
                  </strong>
                </p>
              </div>
              {!produtoInicial && (
                <button
                  type="button"
                  onClick={() => setProduto(null)}
                  aria-label="Trocar produto"
                  className="shrink-0 rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          ) : (
            <div className="relative mt-1.5">
              <input
                type="text"
                value={busca}
                onFocus={() => setAbertaLista(true)}
                onBlur={() => setTimeout(() => setAbertaLista(false), 150)}
                onChange={(e) => {
                  setBusca(e.target.value);
                  setAbertaLista(true);
                }}
                onKeyDown={aoTeclar}
                placeholder="Buscar produto por código ou nome..."
                className="block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
              />
              {abertaLista && opcoes.length > 0 && (
                <div
                  role="listbox"
                  className="absolute right-0 left-0 z-30 mt-1 max-h-52 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-sm"
                >
                  {opcoes.map((p, idx) => (
                    <button
                      key={p.catalog_item_id}
                      id={`ajuste-estoque-prod-${idx}`}
                      type="button"
                      role="option"
                      aria-selected={idx === ativo}
                      onMouseEnter={() => setAtivo(idx)}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setProduto({
                          catalog_item_id: p.catalog_item_id,
                          code: p.code,
                          name: p.name,
                          unit: p.unit,
                          stock_quantity: p.stock_quantity,
                        });
                        setBusca('');
                        setAbertaLista(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs ${
                        idx === ativo ? 'bg-blue-50 text-blue-900' : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate font-semibold">
                        {p.code} — {p.name}
                      </span>
                      <span className="shrink-0 tabular-nums text-slate-500">
                        {formatarQuantidade(p.stock_quantity)} {p.unit}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Nova quantidade ou Diferença */}
        <div className="space-y-2">
          <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => handleTrocarModo('nova_qtd')}
              className={`flex-1 rounded-lg px-3 py-1.5 transition ${
                modo === 'nova_qtd'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Nova quantidade
            </button>
            <button
              type="button"
              onClick={() => handleTrocarModo('diferenca')}
              className={`flex-1 rounded-lg px-3 py-1.5 transition ${
                modo === 'diferenca'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Diferença
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {modo === 'nova_qtd' ? 'Nova quantidade' : 'Diferença (+ entra, − sai)'}
              {produto ? ` (${produto.unit})` : ''} *
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={valorTexto}
              onChange={(e) => setValorTexto(e.target.value)}
              placeholder={modo === 'nova_qtd' ? 'Ex.: 15' : 'Ex.: -2 ou 5'}
              className={`${INPUT} tabular-nums`}
            />
          </div>

          {produto && deltaCalculado !== null && novaQtdCalculada !== null && (
            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
              <span className="text-slate-600">
                {modo === 'nova_qtd' ? 'Diferença' : 'Novo saldo'}
              </span>
              <strong
                className={`tabular-nums ${
                  deltaCalculado > 0
                    ? 'text-emerald-700'
                    : deltaCalculado < 0
                      ? 'text-red-700'
                      : 'text-slate-700'
                }`}
              >
                {modo === 'nova_qtd'
                  ? `${deltaCalculado > 0 ? '+' : ''}${formatarQuantidade(deltaCalculado)} ${produto.unit}`
                  : `${formatarQuantidade(novaQtdCalculada)} ${produto.unit}`}
              </strong>
            </div>
          )}
        </div>

        {/* Motivo obrigatório */}
        <div>
          <label className="block text-xs font-semibold text-slate-700">Motivo *</label>
          <select
            value={motivoTipo}
            onChange={(e) => setMotivoTipo(e.target.value)}
            className={INPUT}
          >
            {MOTIVOS_AJUSTE_ESTOQUE.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          {motivoTipo === 'Outro' && (
            <input
              type="text"
              value={motivoOutro}
              onChange={(e) => setMotivoOutro(e.target.value)}
              placeholder="Descreva o motivo do ajuste"
              className={INPUT}
            />
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            disabled={salvando}
            onClick={onFechar}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={salvando}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {salvando && <Loader2 size={14} className="animate-spin" />}
            Salvar ajuste
          </button>
        </div>
      </form>
    </ModalDialogoVendas>
  );
}
