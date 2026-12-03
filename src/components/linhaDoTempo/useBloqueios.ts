import { useCallback, useEffect, useState } from 'react';
import { definirBloqueio, listarBloqueiosDoDia, type PeriodoBloqueio } from '../../services/linhaDoTempo';

/**
 * Bloqueios de período dos técnicos no dia aberto da Linha do Tempo (pedido do Braulio, 2026-12-02).
 * `mudar` grava no banco (que recusa se o período tiver atividade em aberto) e devolve a mensagem de erro, se houver.
 */
export function useBloqueios(dia: string) {
  const [resultado, setResultado] = useState<{ dia: string; bloqueios: Record<string, PeriodoBloqueio> }>({ dia: '', bloqueios: {} });
  const [salvando, setSalvando] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    listarBloqueiosDoDia(dia)
      .then((b) => ativo && setResultado({ dia, bloqueios: b }))
      .catch(() => ativo && setResultado({ dia, bloqueios: {} }));
    return () => {
      ativo = false;
    };
  }, [dia]);

  const bloqueios = resultado.dia === dia ? resultado.bloqueios : {};

  const mudar = useCallback(
    async (employeeId: string, periodo: PeriodoBloqueio | null): Promise<string | null> => {
      setSalvando(employeeId);
      try {
        await definirBloqueio(employeeId, dia, periodo);
        setResultado((atual) => {
          const novos = { ...(atual.dia === dia ? atual.bloqueios : {}) };
          if (periodo) novos[employeeId] = periodo;
          else delete novos[employeeId];
          return { dia, bloqueios: novos };
        });
        return null;
      } catch (e) {
        return e instanceof Error ? e.message : 'Não foi possível mudar o bloqueio.';
      } finally {
        setSalvando(null);
      }
    },
    [dia],
  );

  return { bloqueios, mudar, salvando };
}
