import { useEffect, useState } from 'react';
import { supabase } from '../services/supabase';
import { listarPresencas, type PresencaTecnico } from '../services/mapa';

/** Presença mais velha que isso = app fechado, tela apagada ou sem internet (o app avisa a cada 1 min). */
export const MINUTOS_ONLINE = 3;

const EVENTO_RECARREGAR_PRESENCAS = 'presencas:recarregar';

/** Pede a quem usa `usePresencasTecnicos` que leia a presença de novo (botão "Atualizar"). */
export function recarregarPresencas() {
  window.dispatchEvent(new Event(EVENTO_RECARREGAR_PRESENCAS));
}

/** Último sinal de vida de cada técnico, por id do colaborador, em tempo real. */
export function usePresencasTecnicos() {
  const [presencas, setPresencas] = useState<Record<string, string>>({});

  useEffect(() => {
    let ativo = true;
    const carregar = () => {
      listarPresencas()
        .then((lista: PresencaTecnico[]) => {
          if (ativo) setPresencas(Object.fromEntries(lista.map((p) => [p.employee_id, p.last_seen])));
        })
        .catch(() => {
          /* sem presença, o técnico aparece como offline */
        });
    };

    // Rede de segurança: se o Realtime parar de chegar, a presença não fica velha
    const timer = setInterval(carregar, 60_000);
    const aoVoltar = () => {
      if (document.visibilityState === 'visible') carregar();
    };
    document.addEventListener('visibilitychange', aoVoltar);
    // Botão "Atualizar" das telas
    window.addEventListener(EVENTO_RECARREGAR_PRESENCAS, carregar);

    const canal = supabase
      .channel(`rt:presencas:${crypto.randomUUID()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'technician_presence' }, (ev) => {
        if (ev.eventType === 'DELETE') return;
        const p = ev.new as PresencaTecnico;
        setPresencas((atual) => ({ ...atual, [p.employee_id]: p.last_seen }));
      })
      // A cada (re)conexão recarrega tudo
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') carregar();
      });

    return () => {
      ativo = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', aoVoltar);
      window.removeEventListener(EVENTO_RECARREGAR_PRESENCAS, carregar);
      supabase.removeChannel(canal);
    };
  }, []);

  return presencas;
}
