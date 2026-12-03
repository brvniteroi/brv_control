// App de campo: o técnico registra a placa eletrônica que está levando para o laboratório (2026-12-03).
// A placa nasce "Em trânsito" no quadro das Placas, já com número OS-DDMMAA-NNN, ligada à OS e ao cliente da
// atividade; o escritório só confirma a chegada (move para Entrada). Mesmo jeito do "Recolher equipamento":
// precisa de internet e as fotos sobem logo depois de salvar (foto que falhar não desfaz o registro).
import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Cpu, ImagePlus, Loader2, Truck, X } from 'lucide-react';
import {
  anexarFotoRetiradaPlaca,
  placasDaAtividade,
  retirarPlacaNoCampo,
  type PlacaRetiradaCampo,
} from '../../services/placas';
import type { AtividadeCampo } from '../../services/campo';
import { ROTULO_ETAPA_CURTO_PLACA, SUGESTOES_TIPO_EQUIPAMENTO_PLACA } from '../placas/regrasPlacas';
import { Miniatura } from './RecolherEquipamento';

const CAMPO =
  'mt-1 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-base text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none';
const TEXTO = `${CAMPO} resize-none [field-sizing:content] min-h-[4.5rem]`;
const ROTULO = 'block text-xs font-semibold text-slate-600';

type Equipamento = NonNullable<NonNullable<AtividadeCampo['ordem']>['equipamentos'][number]['equipamento']>;

interface Props {
  taskId: string;
  equipamentosDaOs: Equipamento[];
  online: boolean;
  /** Pode registrar retirada (atividade a caminho, em execução ou concluída) */
  podeRetirar: boolean;
}

export default function RetirarPlaca({ taskId, equipamentosDaOs, online, podeRetirar }: Props) {
  const [placas, setPlacas] = useState<PlacaRetiradaCampo[]>([]);
  const [abrindo, setAbrindo] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  const carregar = useCallback(() => {
    if (!online) return;
    placasDaAtividade(taskId).then(setPlacas).catch(() => {
      /* sem sinal: mantém a lista anterior */
    });
  }, [taskId, online]);

  useEffect(carregar, [carregar]);

  const visiveis = placas.filter((p) => !p.cancelled_entry);

  return (
    <div>
      {visiveis.length > 0 && (
        <ul className="mb-3 space-y-2">
          {visiveis.map((p) => (
            <li key={p.id} className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-2.5">
              <Cpu size={16} className="mt-0.5 shrink-0 text-orange-600" />
              <div className="min-w-0 text-xs">
                <div className="font-semibold text-slate-800">Placa {p.board_number}</div>
                <div className="text-slate-500">{[p.equipment_type, p.brand_model, p.board_code].filter(Boolean).join(' · ')}</div>
                <div className="mt-0.5 font-medium text-slate-600">
                  {p.status === 'em_transito' ? 'A caminho da loja' : `No laboratório: ${ROTULO_ETAPA_CURTO_PLACA[p.status]}`}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {aviso && <p className="mb-2 rounded-lg bg-green-50 px-2.5 py-2 text-xs font-medium text-green-800">{aviso}</p>}

      {podeRetirar && online && (
        <button
          type="button"
          onClick={() => {
            setAviso(null);
            setAbrindo(true);
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-orange-300 bg-orange-50 py-3.5 text-sm font-bold text-orange-700 active:bg-orange-100"
        >
          <Cpu size={18} /> Retirar placa eletrônica
        </button>
      )}

      {abrindo && (
        <FormularioRetiradaPlaca
          taskId={taskId}
          equipamentosDaOs={equipamentosDaOs}
          onFechar={() => setAbrindo(false)}
          onSalvo={(msg) => {
            setAbrindo(false);
            setAviso(msg);
            carregar();
          }}
        />
      )}
    </div>
  );
}

function FormularioRetiradaPlaca({
  taskId,
  equipamentosDaOs,
  onFechar,
  onSalvo,
}: {
  taskId: string;
  equipamentosDaOs: Equipamento[];
  onFechar: () => void;
  onSalvo: (mensagem: string) => void;
}) {
  const [tipo, setTipo] = useState('Split Inverter');
  const [marcaModelo, setMarcaModelo] = useState('');
  const [codigo, setCodigo] = useState('');
  const [defeito, setDefeito] = useState('');
  const [erroAparelho, setErroAparelho] = useState('');
  const [perifericos, setPerifericos] = useState('');
  const [equipamentoId, setEquipamentoId] = useState<string | null>(null);
  const [fotos, setFotos] = useState<File[]>([]);
  const [salvando, setSalvando] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const camera = useRef<HTMLInputElement>(null);
  const galeria = useRef<HTMLInputElement>(null);

  const escolherEquipamento = (eq: Equipamento) => {
    setEquipamentoId(eq.id);
    setMarcaModelo([eq.brand, eq.model].filter(Boolean).join(' '));
  };

  const salvar = async () => {
    setErro(null);
    if (!marcaModelo.trim()) return setErro('Informe a marca e o modelo do aparelho.');
    if (!codigo.trim()) return setErro('Informe o código da placa (o que vem impresso nela).');
    if (!defeito.trim()) return setErro('Descreva o defeito.');

    setSalvando('Registrando...');
    let id: string;
    try {
      id = await retirarPlacaNoCampo(taskId, {
        equipment_type: tipo.trim() || 'Split Inverter',
        brand_model: marcaModelo.trim(),
        board_code: codigo.trim(),
        reported_defect: defeito.trim(),
        error_code: erroAparelho.trim() || null,
        peripherals: perifericos.trim() || null,
      });
    } catch (e) {
      setSalvando(null);
      setErro(e instanceof Error ? e.message : 'Não foi possível registrar. Tente de novo.');
      return;
    }

    let falhas = 0;
    for (let i = 0; i < fotos.length; i++) {
      setSalvando(`Enviando fotos (${i + 1} de ${fotos.length})...`);
      try {
        await anexarFotoRetiradaPlaca(fotos[i], id);
      } catch {
        falhas++;
      }
    }
    setSalvando(null);
    onSalvo(
      falhas > 0
        ? `Retirada registrada, mas ${falhas} foto(s) não subiram. O laboratório tira de novo na chegada.`
        : 'Retirada registrada. O escritório já está vendo a placa a caminho.',
    );
  };

  const preenchido = Boolean(marcaModelo || codigo || defeito || erroAparelho || perifericos || fotos.length);
  const fechar = () => {
    if (salvando) return;
    if (preenchido && !window.confirm('Descartar o que foi preenchido?')) return;
    onFechar();
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-50" role="dialog" aria-modal="true" aria-labelledby="retirar-placa-titulo">
      <div className="flex items-center gap-2 border-b border-slate-200 bg-white px-3 py-3">
        <button type="button" onClick={fechar} className="rounded-lg p-1.5 text-slate-600" aria-label="Fechar">
          <X size={22} />
        </button>
        <h2 id="retirar-placa-titulo" className="text-base font-bold text-slate-900">Retirar placa eletrônica</h2>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {equipamentosDaOs.length > 0 && (
          <div>
            <span className={ROTULO}>Aparelho desta OS (toque para preencher)</span>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {equipamentosDaOs.map((eq) => (
                <button
                  key={eq.id}
                  type="button"
                  onClick={() => escolherEquipamento(eq)}
                  className={`rounded-xl border px-3 py-2 text-left text-xs ${
                    equipamentoId === eq.id ? 'border-orange-500 bg-orange-50 text-orange-800' : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <b>{eq.category}</b>
                  {[eq.brand, eq.model].some(Boolean) && <span> · {[eq.brand, eq.model].filter(Boolean).join(' ')}</span>}
                  {eq.location && <span className="block text-slate-500">{eq.location}</span>}
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <label htmlFor="ret-tipo" className={ROTULO}>Tipo de aparelho</label>
          <input id="ret-tipo" list="ret-tipos" value={tipo} onChange={(e) => setTipo(e.target.value)} className={CAMPO} />
          <datalist id="ret-tipos">
            {SUGESTOES_TIPO_EQUIPAMENTO_PLACA.map((t) => <option key={t} value={t} />)}
          </datalist>
        </div>

        <div>
          <label htmlFor="ret-marca" className={ROTULO}>Marca e modelo do aparelho *</label>
          <input id="ret-marca" value={marcaModelo} onChange={(e) => setMarcaModelo(e.target.value)} className={CAMPO}
            placeholder="Ex.: Samsung AR12" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="ret-codigo" className={ROTULO}>Código da placa *</label>
            <input id="ret-codigo" value={codigo} onChange={(e) => setCodigo(e.target.value)} className={CAMPO}
              placeholder="Impresso na placa" />
          </div>
          <div>
            <label htmlFor="ret-erro" className={ROTULO}>Código de erro</label>
            <input id="ret-erro" value={erroAparelho} onChange={(e) => setErroAparelho(e.target.value)} className={CAMPO}
              placeholder="Ex.: E1" />
          </div>
        </div>

        <div>
          <label htmlFor="ret-defeito" className={ROTULO}>Defeito *</label>
          <textarea id="ret-defeito" rows={2} value={defeito} onChange={(e) => setDefeito(e.target.value)} className={TEXTO}
            placeholder="Ex.: Não liga, desarma o disjuntor, compressor não parte..." />
        </div>

        <div>
          <label htmlFor="ret-perifericos" className={ROTULO}>Foi junto com a placa</label>
          <input id="ret-perifericos" value={perifericos} onChange={(e) => setPerifericos(e.target.value)} className={CAMPO}
            placeholder="Ex.: sensores, display, chicote" />
        </div>

        <div>
          <span className={ROTULO}>Fotos da placa (opcional)</span>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => camera.current?.click()}
              className="flex items-center justify-center gap-2 rounded-xl bg-slate-800 py-3 text-sm font-semibold text-white active:bg-slate-900">
              <Camera size={18} /> Tirar foto
            </button>
            <button type="button" onClick={() => galeria.current?.click()}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-700">
              <ImagePlus size={18} /> Galeria
            </button>
          </div>
          <input ref={camera} type="file" accept="image/*" capture="environment" hidden
            onChange={(e) => { const f = e.target.files; if (f?.length) setFotos((a) => [...a, ...f]); e.target.value = ''; }} />
          <input ref={galeria} type="file" accept="image/*" multiple hidden
            onChange={(e) => { const f = e.target.files; if (f?.length) setFotos((a) => [...a, ...f]); e.target.value = ''; }} />
          {fotos.length > 0 && (
            <div className="mt-2 grid grid-cols-4 gap-2">
              {fotos.map((f, i) => (
                <Miniatura key={`${f.name}-${i}`} arquivo={f} onRemover={() => setFotos((a) => a.filter((_, j) => j !== i))} />
              ))}
            </div>
          )}
        </div>

        {erro && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2.5 text-sm font-medium text-red-700">{erro}</p>}
      </div>

      <div className="border-t border-slate-200 bg-white p-3">
        <button
          type="button"
          onClick={salvar}
          disabled={!!salvando}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 py-3.5 text-sm font-bold text-white active:bg-orange-700 disabled:opacity-60"
        >
          {salvando ? <Loader2 size={18} className="animate-spin" /> : <Truck size={18} />}
          {salvando ?? 'Registrar retirada da placa'}
        </button>
      </div>
    </div>
  );
}
