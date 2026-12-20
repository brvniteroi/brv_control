import type { ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { rotaDisponivel } from './config/instalacao';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import RotaRestrita from './components/RotaRestrita';
import { AuthProvider } from './contexts/AuthContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Clientes from './pages/Clientes';
import LinhaDoTempo from './pages/LinhaDoTempo';
import Calendario from './pages/Calendario';
import Mapa from './pages/Mapa';
import Equipe from './pages/Equipe';
import OrdensServico from './pages/OrdensServico';
import Estoque from './pages/Estoque';
import EstoqueMovimentacoes from './pages/EstoqueMovimentacoes';
import EstoqueNotas from './pages/EstoqueNotas';
import EstoqueContagem from './pages/EstoqueContagem';
import Oficina from './pages/Oficina';
import Equipamentos from './pages/Equipamentos';
import Formularios from './pages/Formularios';
import TiposServico from './pages/TiposServico';
import Etiquetas from './pages/Etiquetas';
import Cargos from './pages/Cargos';
import RelatorioAtividades from './pages/RelatorioAtividades';
import RelatorioGraficos from './pages/RelatorioGraficos';
import RelatorioTiposServico from './pages/RelatorioTiposServico';
import RelatorioGarantia from './pages/RelatorioGarantia';
import RelatorioManutencao from './pages/RelatorioManutencao';
import Pmoc from './pages/Pmoc';
import PmocEditorPage from './pages/PmocEditorPage';
import PmocModelo from './pages/PmocModelo';
import PlacasKanban from './pages/PlacasKanban';
import PlacasClientes from './pages/PlacasClientes';
import PlacasFinanceiro from './pages/PlacasFinanceiro';
import PlacasFichas from './pages/PlacasFichas';
import PlacasErros from './pages/PlacasErros';
import PlacasManuais from './pages/PlacasManuais';
import AcompanhamentoPlaca from './pages/AcompanhamentoPlaca';
import AcompanhamentoOficina from './pages/AcompanhamentoOficina';
import OrcamentoPlacaPublico from './pages/OrcamentoPlacaPublico';
import OrcamentoPublico from './pages/OrcamentoPublico';
import Catalogo from './pages/Catalogo';
import Vendedores from './pages/Vendedores';
import ConfiguracaoFiscal from './pages/ConfiguracaoFiscal';
import OrcamentosAntigos from './pages/OrcamentosAntigos';
import Orcamentos from './pages/Orcamentos';
import Vendas from './pages/Vendas';
import RelatorioVendas from './pages/RelatorioVendas';
import RelatorioProdutos from './pages/RelatorioProdutos';
import RelatorioDespesas from './pages/RelatorioDespesas';
import VendasSicweb from './pages/VendasSicweb';
import FinanceiroVisaoGeral from './pages/FinanceiroVisaoGeral';
import FinanceiroCaixa from './pages/FinanceiroCaixa';
import FinanceiroRecebimentos from './pages/FinanceiroRecebimentos';
import FinanceiroMovimentos from './pages/FinanceiroMovimentos';
import FinanceiroContasPagar from './pages/FinanceiroContasPagar';
import FinanceiroCadastros from './pages/FinanceiroCadastros';
import FinanceiroNotasFiscais from './pages/FinanceiroNotasFiscais';
import RelatorioPmocPublico from './pages/RelatorioPmocPublico';
import EquipamentoPublico from './pages/EquipamentoPublico';
import PortalRoute from './components/portal/PortalRoute';
import Avaliar from './pages/Avaliar';
import Ajuda from './pages/Ajuda';
import Configuracoes from './pages/Configuracoes';
import PortalLogin from './pages/portal/PortalLogin';
import PortalHome from './pages/portal/PortalHome';
import CampoLayout from './components/campo/CampoLayout';
import CampoAgenda from './pages/campo/CampoAgenda';
import CampoAtividade from './pages/campo/CampoAtividade';

/** Rota de módulo desligado nesta instalação (src/config/instalacoes.ts) não abre: volta para o início. */
function SoModulosLigados({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return rotaDisponivel(pathname) ? children : <Navigate to="/" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <SoModulosLigados>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route path="/portal/login" element={<PortalLogin />} />
        {/* Avaliação do atendimento: pública, o cliente abre pelo link do WhatsApp */}
        <Route path="/avaliar/:token" element={<Avaliar />} />
        {/* Acompanhamento público de reparo de placa (sem login, link do comprovante) */}
        <Route path="/placa/:token" element={<AcompanhamentoPlaca />} />
        {/* Orçamento de placa: público, o cliente vê, salva em PDF e aprova (link da mensagem do orçamento) */}
        <Route path="/orcamento-placa/:token" element={<OrcamentoPlacaPublico />} />
        {/* Orçamento comercial (serviços, peças e aparelhos): público, o cliente vê, salva em PDF e aprova pelo link */}
        <Route path="/orcamento/:token" element={<OrcamentoPublico />} />
        {/* Relatório mensal PMOC: público, o cliente abre pelo link do WhatsApp ou QR Code e salva em PDF */}
        <Route path="/relatorio-pmoc/:token" element={<RelatorioPmocPublico />} />
        {/* Ficha pública do equipamento PMOC: aberta pela etiqueta QR Code (100 × 50 mm) colada no aparelho */}
        <Route path="/equipamento/:token" element={<EquipamentoPublico />} />
        {/* Acompanhamento público de equipamento na oficina (sem login, link do comprovante de entrada) */}
        <Route path="/acompanhar-oficina/:token" element={<AcompanhamentoOficina />} />
        <Route path="/portal" element={<PortalRoute />}>
          <Route index element={<PortalHome />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          {/* App do técnico (celular) */}
          <Route path="campo" element={<CampoLayout />}>
            <Route index element={<CampoAgenda />} />
            <Route path="atividade/:id" element={<CampoAtividade />} />
            {/* Consulta de códigos de erro (IA), só com internet: 6 consultas por hora por técnico */}
            <Route path="erros" element={<PlacasErros simples />} />
          </Route>

          <Route element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="clientes" element={<Clientes />} />
            <Route path="linha-do-tempo" element={<LinhaDoTempo />} />
            <Route path="calendario" element={<Calendario />} />
            <Route path="mapa" element={<Mapa />} />
            <Route path="ordens-de-servico" element={<OrdensServico />} />
            <Route path="pmoc" element={<Pmoc />} />
            <Route path="pmoc/modelo" element={<PmocModelo />} />
            <Route path="pmoc/novo" element={<PmocEditorPage />} />
            <Route path="pmoc/:id" element={<PmocEditorPage />} />
            <Route element={<RotaRestrita exige="vendas" />}>
              <Route path="orcamentos" element={<Orcamentos />} />
              <Route path="orcamentos/textos" element={<Orcamentos />} />
              <Route path="orcamentos/sicweb" element={<OrcamentosAntigos />} />
              <Route path="vendas" element={<Vendas />} />
              <Route path="catalogo" element={<Catalogo />} />
              <Route path="vendas/fiscal" element={<ConfiguracaoFiscal />} />
            </Route>
            <Route element={<RotaRestrita exige="admin" />}>
              <Route path="vendas/vendedores" element={<Vendedores />} />
              <Route path="vendas/sicweb" element={<VendasSicweb />} />
              <Route path="relatorios/vendas" element={<RelatorioVendas />} />
              <Route path="relatorios/produtos" element={<RelatorioProdutos />} />
              {/* Dados da empresa (instalações com o módulo 'dadosEmpresa'; na BRV, desligado) */}
              <Route path="configuracoes" element={<Configuracoes />} />
            </Route>
            <Route path="financeiro" element={<FinanceiroVisaoGeral />} />
            <Route path="financeiro/caixa" element={<FinanceiroCaixa />} />
            <Route path="financeiro/recebimentos" element={<FinanceiroRecebimentos />} />
            <Route path="financeiro/movimentos" element={<FinanceiroMovimentos />} />
            <Route path="financeiro/contas-a-pagar" element={<FinanceiroContasPagar />} />
            <Route path="financeiro/cadastros" element={<FinanceiroCadastros />} />
            <Route path="financeiro/notas-fiscais" element={<FinanceiroNotasFiscais />} />
            {/* Só nível financeiro completo: a página e o banco conferem */}
            <Route path="relatorios/despesas" element={<RelatorioDespesas />} />
            <Route path="estoque" element={<Estoque />} />
            <Route path="estoque/movimentacoes" element={<EstoqueMovimentacoes />} />
            <Route path="estoque/notas" element={<EstoqueNotas />} />
            <Route path="estoque/contagem" element={<EstoqueContagem />} />
            <Route path="oficina" element={<Oficina />} />
            {/* Consulta de códigos de erro para o técnico da oficina (Gustavo): sem o resto do módulo Placas */}
            <Route path="codigos-de-erro" element={<PlacasErros simples />} />
            <Route path="placas" element={<PlacasKanban />} />
            <Route path="placas/clientes" element={<PlacasClientes />} />
            <Route path="placas/financeiro" element={<PlacasFinanceiro />} />
            <Route path="placas/fichas" element={<PlacasFichas />} />
            <Route path="placas/erros" element={<PlacasErros />} />
            <Route path="placas/manuais" element={<PlacasManuais />} />
            <Route path="equipamentos" element={<Equipamentos />} />
            <Route path="formularios" element={<Formularios />} />
            <Route path="tipos-de-servico" element={<TiposServico />} />
            <Route path="etiquetas" element={<Etiquetas />} />
            <Route path="cargos" element={<Cargos />} />
            <Route path="relatorios/atividades" element={<RelatorioAtividades />} />
            <Route path="relatorios/graficos" element={<RelatorioGraficos />} />
            <Route path="relatorios/tipos-de-servico" element={<RelatorioTiposServico />} />
            <Route path="relatorios/garantia-brv" element={<RelatorioGarantia />} />
            <Route path="relatorios/manutencao-a-oferecer" element={<RelatorioManutencao />} />
            <Route path="equipe" element={<Equipe />} />
            <Route path="ajuda" element={<Ajuda />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </SoModulosLigados>
    </AuthProvider>
  );
}
