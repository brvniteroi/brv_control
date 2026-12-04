// Primeiro import do main.tsx (antes do App): aplica os dados da empresa guardados no aparelho antes de qualquer tela
// ou constante de módulo ler EMPRESA, e busca a versão atual no banco em segundo plano. Ver src/services/empresa.ts.
import { aplicarDadosEmpresaDoAparelho, atualizarDadosEmpresaPublicos } from '../services/empresa';

aplicarDadosEmpresaDoAparelho();
void atualizarDadosEmpresaPublicos();
