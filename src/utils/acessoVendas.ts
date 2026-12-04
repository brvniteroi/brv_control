import { temModulo } from '../config/instalacao';
import type { Profile } from '../types/fsm';

/**
 * Quem entra em Vendas, Orçamentos e Catálogo: o admin sempre; o escritório só se for vendedor.
 * A mesma regra de `public.pode_vender()` no banco, que é quem de fato protege os dados.
 * Instalação sem o módulo Vendas: ninguém (some menu, abas do cliente, avisos e cartões de orçamento).
 */
export function podeVender(profile: Pick<Profile, 'role' | 'sales_access'> | null | undefined): boolean {
  if (!profile || !temModulo('vendas')) return false;
  return profile.role === 'admin' || (profile.role === 'escritorio' && !!profile.sales_access);
}
