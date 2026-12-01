import { useEffect, useState } from 'react';
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudSun,
  Moon,
  Sun,
  type LucideIcon,
} from 'lucide-react';
import { climaDoDia, descricaoTempo, LOCAL_CLIMA, type HoraClima } from '../../services/clima';
import { COLUNA_TECNICOS_PX } from './janela';

function iconeTempo(h: HoraClima): LucideIcon {
  const c = h.codigo;
  if (c === 0) return h.dia ? Sun : Moon;
  if (c === 1 || c === 2) return h.dia ? CloudSun : CloudMoon;
  if (c === 3) return Cloud;
  if (c === 45 || c === 48) return CloudFog;
  if (c >= 51 && c <= 57) return CloudDrizzle;
  if ((c >= 61 && c <= 67) || (c >= 80 && c <= 82)) return CloudRain;
  if (c >= 95) return CloudLightning;
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return CloudSnow;
  return Cloud;
}

/** Fundo da hora conforme a chance de chuva: ajuda a ver de longe o período molhado do dia. */
function fundoChuva(chance: number | null): string {
  if (chance == null) return '';
  if (chance >= 60) return 'bg-sky-100';
  if (chance >= 30) return 'bg-sky-50';
  return '';
}

function formatarMm(mm: number): string {
  return mm.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
}

interface FaixaClimaProps {
  dia: string;
  /** Horas mostradas na grade (as mesmas colunas da régua). */
  horas: number[];
  pxPorHora: number;
}

/**
 * Tempo hora a hora em Niterói logo abaixo da régua da linha do tempo (Open-Meteo; só escritório, pedido do
 * Braulio em 2026-11-30). Cada coluna é uma hora: ícone, temperatura e chance de chuva; o fundo fica azul quando a
 * chance passa de 30% (mais forte acima de 60%). Passando o mouse, a descrição completa. Dia fora do alcance da
 * previsão (mais de 16 dias à frente) ou sem internet: a faixa não aparece.
 */
export default function FaixaClima({ dia, horas, pxPorHora }: FaixaClimaProps) {
  const [resultado, setResultado] = useState<{ dia: string; horas: HoraClima[] | null } | null>(null);

  useEffect(() => {
    let ativo = true;
    const buscar = () =>
      climaDoDia(dia).then((h) => {
        if (ativo) setResultado({ dia, horas: h });
      });
    void buscar();
    // A previsão de hoje muda ao longo do dia: atualiza a cada 30 min (o serviço guarda o resto)
    const timer = setInterval(() => void buscar(), 30 * 60 * 1000);
    return () => {
      ativo = false;
      clearInterval(timer);
    };
  }, [dia]);

  const doDia = resultado?.dia === dia ? resultado.horas : null;
  if (!doDia) return null;

  const porHora = new Map(doDia.map((h) => [h.hora, h]));
  const compacto = pxPorHora < 80;

  return (
    <div className="flex border-t border-slate-200">
      <div
        className="sticky left-0 z-40 flex shrink-0 items-center justify-between gap-1 border-r border-slate-200 bg-slate-50 px-3 py-1"
        style={{ width: COLUNA_TECNICOS_PX }}
      >
        <span className="text-[11px] font-semibold text-slate-500">Tempo · {LOCAL_CLIMA.nome}</span>
        <a
          href="https://open-meteo.com/"
          target="_blank"
          rel="noreferrer"
          className="text-[10px] text-slate-400 hover:text-slate-600 hover:underline"
          title="Previsão do tempo: Open-Meteo.com (CC BY 4.0)"
        >
          Open-Meteo
        </a>
      </div>
      <div className="flex">
        {horas.map((hora) => {
          const h = porHora.get(hora);
          if (!h) return <div key={hora} className="shrink-0 border-l border-slate-200 first:border-l-0" style={{ width: pxPorHora }} />;
          const Icone = iconeTempo(h);
          const chance = h.chanceChuva;
          const mostraChance = chance != null && chance >= 20;
          const dica =
            `${String(hora).padStart(2, '0')}:00 · ${descricaoTempo(h.codigo)} · ${Math.round(h.temperatura)} °C` +
            (chance != null ? ` · chance de chuva ${chance}%` : '') +
            (h.chuvaMm > 0 ? ` (${formatarMm(h.chuvaMm)} mm)` : '');
          return (
            <div
              key={hora}
              title={dica}
              className={`flex shrink-0 items-center gap-1 border-l border-slate-200 px-1.5 py-1 text-[11px] first:border-l-0 ${fundoChuva(chance)}`}
              style={{ width: pxPorHora }}
            >
              <Icone size={14} className="shrink-0 text-slate-500" aria-hidden="true" />
              {(!compacto || !mostraChance) && (
                <span className="font-semibold text-slate-700 tabular-nums">{Math.round(h.temperatura)}°</span>
              )}
              {mostraChance && <span className="font-semibold text-sky-700 tabular-nums">{chance}%</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
