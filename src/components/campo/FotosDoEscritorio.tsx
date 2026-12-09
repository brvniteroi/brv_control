import { useEffect, useState } from 'react';
import { fotosDoEscritorio } from '../../services/campo';
import { useOnline } from '../../hooks/useCampo';
import type { Attachment } from '../../types/fsm';

/** Fotos que o escritório anexou na OS (só leitura). Some quando não há nenhuma ou sem internet. */
export default function FotosDoEscritorio({ serviceOrderId }: { serviceOrderId: string }) {
  const online = useOnline();
  const [fotos, setFotos] = useState<Attachment[]>([]);

  useEffect(() => {
    if (!online) return;
    fotosDoEscritorio(serviceOrderId)
      .then(setFotos)
      .catch(() => {
        /* sem sinal: não mostra */
      });
  }, [serviceOrderId, online]);

  if (fotos.length === 0) return null;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
      <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wide text-slate-500">Fotos do escritório</h2>
      <div className="grid grid-cols-3 gap-2">
        {fotos.map((f) => (
          <a key={f.id} href={f.public_url} target="_blank" rel="noreferrer" className="block aspect-square overflow-hidden rounded-xl bg-slate-100">
            <img src={f.public_url} alt={f.caption ?? ''} loading="lazy" className="h-full w-full object-cover" />
          </a>
        ))}
      </div>
    </section>
  );
}
