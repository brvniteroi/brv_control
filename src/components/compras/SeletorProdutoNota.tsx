import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Plus, X } from 'lucide-react';
import { useNavegacaoLista } from '../../hooks/useNavegacaoLista';
import type { CatalogLinkCandidate, EnterPurchaseItemInput } from '../../types/compras';
import { formatarReais } from '../../utils/dinheiro';
import { buscarProdutosParaVinculo } from './fonteDeDados';

interface SeletorProdutoNotaProps {
  idPrefixo: string;
  produtoEscolhido: CatalogLinkCandidate | null;
  produtoNovo: EnterPurchaseItemInput['new_catalog_item'];
  origemVinculo: 'lembrado' | 'codigo_barras' | 'nenhum';
  desabilitado?: boolean;
  onEscolher: (produto: CatalogLinkCandidate | null) => void;
  onAbrirCadastroNovo: () => void;
  onLimparNovo: () => void;
}

/**
 * Busca de produto do catálogo dentro de cada linha da tabela de itens da nota.
 * Usa `useNavegacaoLista` (↓/↑ marcam, Enter escolhe, Esc fecha) conforme regra 7 do GEMINI.md.
 */
export default function SeletorProdutoNota({
  idPrefixo,
  produtoEscolhido,
  produtoNovo,
  origemVinculo,
  desabilitado = false,
  onEscolher,
  onAbrirCadastroNovo,
  onLimparNovo,
}: SeletorProdutoNotaProps) {
  const [busca, setBusca] = useState('');
  const [aberta, setAberta] = useState(false);
  const [resultados, setResultados] = useState<CatalogLinkCandidate[]>([]);
  // A lista abre por portal, presa à tela (fixed): dentro da tabela, o overflow
  // cortava a lista e escondia "Cadastrar este produto".
  const campoRef = useRef<HTMLInputElement>(null);
  const [posicao, setPosicao] = useState<{ top: number; left: number; width: number } | null>(null);

  useLayoutEffect(() => {
    if (!aberta) return;
    const medir = () => {
      const r = campoRef.current?.getBoundingClientRect();
      if (r) setPosicao({ top: r.bottom + 4, left: r.left, width: Math.max(r.width, 280) });
    };
    medir();
    window.addEventListener('scroll', medir, true);
    window.addEventListener('resize', medir);
    return () => {
      window.removeEventListener('scroll', medir, true);
      window.removeEventListener('resize', medir);
    };
  }, [aberta]);

  useEffect(() => {
    if (!aberta) return;
    let ativo = true;
    const timer = setTimeout(() => {
      buscarProdutosParaVinculo(busca)
        .then((lista) => {
          if (ativo) setResultados(lista);
        })
        .catch(() => {
          if (ativo) setResultados([]);
        });
    }, 120);
    return () => {
      ativo = false;
      clearTimeout(timer);
    };
  }, [aberta, busca]);

  const { ativo, setAtivo, aoTeclar } = useNavegacaoLista({
    itens: resultados,
    aberta,
    idPrefixo,
    aoEscolher: (item) => {
      onEscolher(item);
      setBusca('');
      setAberta(false);
    },
    aoAbrir: () => setAberta(true),
    aoFechar: () => setAberta(false),
  });

  if (desabilitado) {
    return <span className="text-[11px] text-slate-400">Item ignorado</span>;
  }

  if (produtoNovo) {
    return (
      <div className="flex items-start justify-between gap-1.5 rounded-lg border border-blue-200 bg-blue-50/70 px-2 py-1 text-xs">
        <div className="min-w-0">
          <div className="flex items-center gap-1">
            <span className="rounded bg-blue-100 px-1 py-0.5 text-[10px] font-semibold text-blue-700">
              novo
            </span>
            <span className="truncate font-semibold text-slate-900">{produtoNovo.name}</span>
          </div>
          <p className="text-[10px] text-slate-500">
            {produtoNovo.code} · {produtoNovo.unit} · Venda {formatarReais(produtoNovo.sale_price_cents)}
          </p>
        </div>
        <button
          type="button"
          onClick={onLimparNovo}
          aria-label="Remover cadastro de produto novo"
          className="shrink-0 rounded p-0.5 text-slate-400 hover:bg-blue-100 hover:text-slate-700"
        >
          <X size={13} />
        </button>
      </div>
    );
  }

  if (produtoEscolhido) {
    return (
      <div className="flex items-start justify-between gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1">
            <span className="font-mono text-[10px] text-slate-500">{produtoEscolhido.code}</span>
            {origemVinculo === 'lembrado' && (
              <span className="rounded bg-emerald-50 px-1 py-0.5 text-[10px] font-semibold text-emerald-700">
                lembrado
              </span>
            )}
            {origemVinculo === 'codigo_barras' && (
              <span className="rounded bg-sky-50 px-1 py-0.5 text-[10px] font-semibold text-sky-700">
                cód. barras
              </span>
            )}
          </div>
          <p className="truncate font-medium text-slate-900" title={produtoEscolhido.name}>
            {produtoEscolhido.name}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onEscolher(null)}
          aria-label="Trocar produto vinculado"
          className="shrink-0 rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
        >
          <X size={13} />
        </button>
      </div>
    );
  }

  return (
    <div className="relative">
      <input
        ref={campoRef}
        type="text"
        value={busca}
        onFocus={() => setAberta(true)}
        onBlur={() => setTimeout(() => setAberta(false), 160)}
        onChange={(e) => {
          setBusca(e.target.value);
          setAberta(true);
        }}
        onKeyDown={aoTeclar}
        placeholder="Buscar produto do catálogo..."
        className="block w-full rounded-md border border-amber-300 bg-white px-2 py-1 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
      />

      <button
        type="button"
        onClick={onAbrirCadastroNovo}
        className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline"
      >
        <Plus size={12} />
        Cadastrar este produto
      </button>

      {aberta && posicao && createPortal(
        <div
          role="listbox"
          style={{ top: posicao.top, left: posicao.left, width: posicao.width }}
          className="fixed z-[70] max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-sm"
        >
          {resultados.map((p, idx) => (
            <button
              key={p.catalog_item_id}
              id={`${idPrefixo}-${idx}`}
              type="button"
              role="option"
              aria-selected={idx === ativo}
              onMouseEnter={() => setAtivo(idx)}
              onMouseDown={(e) => {
                e.preventDefault();
                onEscolher(p);
                setBusca('');
                setAberta(false);
              }}
              className={`block w-full px-2.5 py-1.5 text-left text-xs ${
                idx === ativo ? 'bg-blue-50 text-blue-900' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-semibold">{p.name}</span>
                <span className="shrink-0 font-mono text-[10px] text-slate-500">
                  {p.code} · {p.unit}
                </span>
              </div>
              <div className="mt-0.5 flex items-center justify-between text-[10px] text-slate-500">
                <span>Saldo: {p.stock_quantity}</span>
                <span>Venda: {formatarReais(p.sale_price_cents)}</span>
              </div>
            </button>
          ))}

          {resultados.length === 0 && (
            <div className="px-2.5 py-2 text-[11px] text-slate-500">
              Nenhum produto encontrado.
            </div>
          )}

          <div className="border-t border-slate-100 pt-1">
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                setAberta(false);
                onAbrirCadastroNovo();
              }}
              className="flex w-full items-center gap-1.5 px-2.5 py-1.5 text-left text-xs font-semibold text-blue-600 hover:bg-blue-50"
            >
              <Plus size={13} />
              Cadastrar este produto
            </button>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}

