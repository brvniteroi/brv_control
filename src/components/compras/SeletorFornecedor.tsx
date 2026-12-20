import { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { useNavegacaoLista } from '../../hooks/useNavegacaoLista';
import type { Supplier } from '../../types/financeiro';
import { formatarDocumento } from '../../utils/documento';
import { semAcentoCompras } from './regrasCompras';

interface SeletorFornecedorProps {
  idPrefixo: string;
  fornecedores: readonly Supplier[];
  valor: Supplier | null;
  onEscolher: (fornecedor: Supplier | null) => void;
  placeholder?: string;
  desabilitado?: boolean;
}

/**
 * Campo de busca de fornecedor com navegação pelas setas do teclado (`useNavegacaoLista`, regra 7 do GEMINI.md).
 */
export default function SeletorFornecedor({
  idPrefixo,
  fornecedores,
  valor,
  onEscolher,
  placeholder = 'Buscar fornecedor por nome ou CPF/CNPJ...',
  desabilitado = false,
}: SeletorFornecedorProps) {
  const [busca, setBusca] = useState('');
  const [aberta, setAberta] = useState(false);

  const opcoes = useMemo(() => {
    const ativos = fornecedores.filter((f) => f.active);
    const termo = semAcentoCompras(busca);
    if (!termo) return ativos.slice(0, 15);
    return ativos
      .filter((f) => {
        const doc = (f.document ?? '').replace(/\D/g, '');
        return semAcentoCompras(f.name).includes(termo) || doc.includes(termo.replace(/\D/g, ''));
      })
      .slice(0, 15);
  }, [fornecedores, busca]);

  const { ativo, setAtivo, aoTeclar } = useNavegacaoLista({
    itens: opcoes,
    aberta,
    idPrefixo,
    aoEscolher: (forn) => {
      onEscolher(forn);
      setBusca('');
      setAberta(false);
    },
    aoAbrir: () => setAberta(true),
    aoFechar: () => setAberta(false),
  });

  if (valor) {
    return (
      <div className="mt-1.5 flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800">
        <div className="min-w-0">
          <p className="truncate font-semibold text-slate-900">{valor.name}</p>
          {valor.document && (
            <p className="text-xs text-slate-500">
              {formatarDocumento(valor.document, valor.person_type)}
            </p>
          )}
        </div>
        {!desabilitado && (
          <button
            type="button"
            onClick={() => {
              onEscolher(null);
              setBusca('');
            }}
            aria-label="Limpar fornecedor"
            className="shrink-0 rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
          >
            <X size={15} />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="relative mt-1.5">
      <input
        type="text"
        value={busca}
        disabled={desabilitado}
        onFocus={() => setAberta(true)}
        onBlur={() => setTimeout(() => setAberta(false), 150)}
        onChange={(e) => {
          setBusca(e.target.value);
          setAberta(true);
        }}
        onKeyDown={aoTeclar}
        placeholder={placeholder}
        className="block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none disabled:bg-slate-50"
      />

      {aberta && opcoes.length > 0 && (
        <div
          role="listbox"
          className="absolute right-0 left-0 z-30 mt-1 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-sm"
        >
          {opcoes.map((f, idx) => (
            <button
              key={f.id}
              id={`${idPrefixo}-${idx}`}
              type="button"
              role="option"
              aria-selected={idx === ativo}
              onMouseEnter={() => setAtivo(idx)}
              onMouseDown={(e) => {
                e.preventDefault();
                onEscolher(f);
                setBusca('');
                setAberta(false);
              }}
              className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs ${
                idx === ativo ? 'bg-blue-50 text-blue-900' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span className="truncate font-semibold">{f.name}</span>
              {f.document && (
                <span className="shrink-0 text-[11px] tabular-nums text-slate-500">
                  {formatarDocumento(f.document, f.person_type)}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {aberta && busca.trim() && opcoes.length === 0 && (
        <div className="absolute right-0 left-0 z-30 mt-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-500 shadow-sm">
          Nenhum fornecedor encontrado.
        </div>
      )}
    </div>
  );
}

