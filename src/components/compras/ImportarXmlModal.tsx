import { useRef, useState, type DragEvent } from 'react';
import { AlertTriangle, CheckCircle2, FileUp, Loader2, Trash2, XCircle } from 'lucide-react';
import { EMPRESA } from '../../config/instalacao';
import { formatarReais } from '../../utils/dinheiro';
import {
  ErroXmlNfe,
  avisosXmlNfe,
  lerXmlNfe,
  type NotaXmlNfe,
} from '../../utils/xmlNfe';
import ModalDialogoVendas from '../vendas/ModalDialogoVendas';
import { importarNotasXml, verificarChavesExistentes } from './fonteDeDados';

interface ImportarXmlModalProps {
  aberto: boolean;
  onFechar: () => void;
  onImportado: (quantidade: number) => void;
}

interface ArquivoLido {
  uid: string;
  nomeArquivo: string;
  status: 'pronta' | 'duplicada' | 'erro';
  mensagem: string;
  nota: NotaXmlNfe | null;
  avisos: string[];
}

export default function ImportarXmlModal({
  aberto,
  onFechar,
  onImportado,
}: ImportarXmlModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [arrastando, setArrastando] = useState(false);
  const [arquivos, setArquivos] = useState<ArquivoLido[]>([]);
  const [importando, setImportando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const cnpjEmpresa = EMPRESA.cnpj.replace(/\D/g, '');

  const processarArquivos = async (lista: FileList | File[]) => {
    setErro(null);
    const selecionados = Array.from(lista);
    if (selecionados.length === 0) return;

    const lidos: ArquivoLido[] = [];
    const chavesLote = new Set<string>(
      arquivos
        .filter((a) => a.nota)
        .map((a) => a.nota!.chave),
    );
    const chavesNovas: string[] = [];

    for (const arq of selecionados) {
      const uid = `${arq.name}-${arq.size}-${Date.now()}-${Math.random()}`;
      try {
        const texto = await arq.text();
        const nota = lerXmlNfe(texto);
        if (chavesLote.has(nota.chave)) {
          lidos.push({
            uid,
            nomeArquivo: arq.name,
            status: 'duplicada',
            mensagem: 'Já importada',
            nota,
            avisos: [],
          });
          continue;
        }
        chavesLote.add(nota.chave);
        chavesNovas.push(nota.chave);
        lidos.push({
          uid,
          nomeArquivo: arq.name,
          status: 'pronta',
          mensagem: 'Pronta para importar',
          nota,
          avisos: avisosXmlNfe(nota, cnpjEmpresa),
        });
      } catch (e) {
        const msg =
          e instanceof ErroXmlNfe
            ? e.message
            : 'Não foi possível ler o arquivo XML.';
        lidos.push({
          uid,
          nomeArquivo: arq.name,
          status: 'erro',
          mensagem: msg,
          nota: null,
          avisos: [],
        });
      }
    }

    if (chavesNovas.length > 0) {
      try {
        const jaExistem = await verificarChavesExistentes(chavesNovas);
        for (const item of lidos) {
          if (item.nota && jaExistem.has(item.nota.chave)) {
            item.status = 'duplicada';
            item.mensagem = 'Já importada';
          }
        }
      } catch {
        // se falhar a checagem prévia, `importarNotasXml` valida novamente ao enviar
      }
    }

    setArquivos((prev) => [...prev, ...lidos]);
  };

  const aoSoltar = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setArrastando(false);
    if (e.dataTransfer.files?.length) {
      void processarArquivos(e.dataTransfer.files);
    }
  };

  const prontas = arquivos.filter((a) => a.status === 'pronta' && a.nota !== null);

  const handleImportar = async () => {
    if (prontas.length === 0) return;
    setImportando(true);
    setErro(null);
    try {
      const notas = prontas.map((a) => a.nota!);
      await importarNotasXml(notas);
      setArquivos([]);
      onImportado(notas.length);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível importar as notas.');
    } finally {
      setImportando(false);
    }
  };

  const handleFechar = () => {
    if (importando) return;
    setArquivos([]);
    setErro(null);
    onFechar();
  };

  return (
    <ModalDialogoVendas
      aberto={aberto}
      onFechar={handleFechar}
      titulo="Importar XML"
      larguraMax="max-w-2xl"
    >
      <div className="space-y-4">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setArrastando(true);
          }}
          onDragLeave={() => setArrastando(false)}
          onDrop={aoSoltar}
          className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition ${
            arrastando
              ? 'border-blue-500 bg-blue-50/60'
              : 'border-slate-300 bg-slate-50/70'
          }`}
        >
          <FileUp size={24} className="text-slate-400" />
          <p className="mt-2 text-sm font-medium text-slate-700">
            Solte arquivos .xml de NF-e aqui
          </p>
          <input
            ref={inputRef}
            type="file"
            accept=".xml,text/xml,application/xml"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files) void processarArquivos(e.target.files);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="mt-3 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Escolher arquivos
          </button>
        </div>

        {erro && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {erro}
          </div>
        )}

        {arquivos.length > 0 && (
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <div className="divide-y divide-slate-100">
              {arquivos.map((item) => (
                <div key={item.uid} className="space-y-1.5 bg-white px-3.5 py-2.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        {item.status === 'pronta' && (
                          <CheckCircle2 size={14} className="shrink-0 text-emerald-600" />
                        )}
                        {item.status === 'duplicada' && (
                          <AlertTriangle size={14} className="shrink-0 text-amber-600" />
                        )}
                        {item.status === 'erro' && (
                          <XCircle size={14} className="shrink-0 text-red-600" />
                        )}
                        <span className="font-semibold text-slate-900">
                          {item.nota
                            ? `NF ${item.nota.numero}${item.nota.serie ? ` · série ${item.nota.serie}` : ''}`
                            : item.nomeArquivo}
                        </span>
                        {item.nota && (
                          <span className="truncate text-slate-600">
                            {item.nota.emitente.nome}
                          </span>
                        )}
                        {item.nota && (
                          <span className="font-semibold tabular-nums text-slate-900">
                            {formatarReais(item.nota.totais.notaCentavos)}
                          </span>
                        )}
                      </div>
                      <p
                        className={`mt-0.5 ${
                          item.status === 'pronta'
                            ? 'text-emerald-700'
                            : item.status === 'duplicada'
                              ? 'text-amber-700'
                              : 'text-red-700'
                        }`}
                      >
                        {item.mensagem}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setArquivos((prev) => prev.filter((x) => x.uid !== item.uid))}
                      aria-label="Remover arquivo da lista"
                      className="shrink-0 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  {item.avisos.length > 0 && (
                    <ul className="space-y-0.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-800">
                      {item.avisos.map((aviso, i) => (
                        <li key={i}>{aviso}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={handleFechar}
            disabled={importando}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={prontas.length === 0 || importando}
            onClick={() => void handleImportar()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {importando && <Loader2 size={14} className="animate-spin" />}
            {prontas.length === 1
              ? 'Importar 1 nota'
              : `Importar ${prontas.length} notas`}
          </button>
        </div>
      </div>
    </ModalDialogoVendas>
  );
}

