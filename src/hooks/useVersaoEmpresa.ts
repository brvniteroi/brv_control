import { useSyncExternalStore } from 'react';
import { assinarEmpresa, versaoEmpresa } from '../services/empresa';

/**
 * Redesenha a tela quando os dados da empresa chegam do banco (logo e nome no login, no menu e no app de campo).
 * As demais telas leem EMPRESA ao abrir e já pegam o valor atual.
 */
export function useVersaoEmpresa(): number {
  return useSyncExternalStore(assinarEmpresa, versaoEmpresa);
}
