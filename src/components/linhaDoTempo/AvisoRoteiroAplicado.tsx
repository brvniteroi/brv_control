// Aviso na Linha do Tempo: último roteiro aplicado no dia, com "Desfazer roteiro" (2026-12-03; ver docs/roteirizacao.md).
import { useEffect, useState } from 'react';
import { Loader2, Route, Undo2, X } from 'lucide-react';
import { desfazerRoteiro, ultimoRoteiroAplicado, type RoteiroAplicado } from '../../services/roteirizacao';
import { dataLocal } from '../../utils/linhaDoTempo';

interface Props {
  dia: string;
  /** Desfeito: a tela recarrega as atividades. */
  aoDesfeito: () => void;
}

/** Montar com `key` mudando a cada dia e a cada roteiro aplicado, para buscar de novo. */
export default function AvisoRoteiroAplicado({ dia, aoDesfeito }: Props) {
  const [roteiro, setRoteiro] = useState<RoteiroAplicado | null>(null);
  const [escondido, setEscondido] = useState(false);
  const [desfazendo, setDesfazendo] = useState(false);
  const [resultado, setResultado] = useState<string | null>(null);
  const diaPassado = dia < dataLocal();

  useEffect(() => {
    if (diaPassado) return;
    let ativo = true;
    ultimoRoteiroAplicado(dia)
      .then((r) => ativo && setRoteiro(r))
      .catch(() => ativo && setRoteiro(null)); // sem a migration ou sem rede: só não mostra o aviso
    return () => {
      ativo = false;
    };
  }, [dia, diaPassado]);

  const desfazer = async () => {
    if (!roteiro) return;
    if (!window.confirm('Voltar as atividades deste roteiro ao técnico e horário de antes?')) return;
    setDesfazendo(true);
    try {
      const r = await desfazerRoteiro(roteiro.id);
      setResultado(
        `Roteiro desfeito: ${r.restauradas} atividade(s) voltaram ao que eram.` +
          (r.puladas.length > 0 ? ` Ficaram como estão: ${r.puladas.join('; ')}.` : ''),
      );
      setRoteiro(null);
      aoDesfeito();
    } catch (e) {
      setResultado(e instanceof Error ? e.message : String(e));
    } finally {
      setDesfazendo(false);
    }
  };

  if (resultado) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
        <span>{resultado}</span>
        <button type="button" onClick={() => setResultado(null)} aria-label="Fechar" className="text-slate-400 hover:text-slate-600">
          <X size={14} />
        </button>
      </div>
    );
  }
  if (!roteiro || escondido || diaPassado) return null;

  const quando = new Date(roteiro.aplicado_em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const economia = roteiro.minutos_antes != null && roteiro.minutos_depois != null ? roteiro.minutos_antes - roteiro.minutos_depois : null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-900">
      <span className="flex items-center gap-2">
        <Route size={14} className="shrink-0" />
        Roteiro aplicado em {quando}
        {roteiro.aplicado_por_nome ? ` por ${roteiro.aplicado_por_nome}` : ''}: {roteiro.itens.length} atividade(s) mudaram
        {economia != null && economia > 0 ? ` (carro: ${roteiro.minutos_antes} → ${roteiro.minutos_depois} min)` : ''}.
      </span>
      <span className="flex items-center gap-2">
        <button
          type="button"
          onClick={desfazer}
          disabled={desfazendo}
          className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 font-semibold text-blue-700 shadow-2xs hover:bg-blue-100 disabled:opacity-50"
        >
          {desfazendo ? <Loader2 size={12} className="animate-spin" /> : <Undo2 size={12} />} Desfazer roteiro
        </button>
        <button type="button" onClick={() => setEscondido(true)} aria-label="Esconder aviso" className="text-blue-400 hover:text-blue-700">
          <X size={14} />
        </button>
      </span>
    </div>
  );
}
