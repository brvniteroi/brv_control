import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  ExternalLink,
  FileText,
  History,
  Link2,
  Loader2,
  MessageCircle,
  Printer,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/useAuth';
import { listarEnderecosDoCliente } from '../../services/ordens';
import type { Customer, CustomerAddress, PersonType } from '../../types/fsm';
import type {
  CatalogItem,
  CatalogItemKind,
  Quote,
  QuoteEvent,
  QuoteStandardText,
  SellerOption,
} from '../../types/vendas';
import {
  calcularLinhaItemCentavos,
  centavosParaTextoInput,
  converterTextoParaCentavos,
  formatarReais,
  type ModoDescontoLinha,
} from '../../utils/dinheiro';
import { formatarData, formatarDataHora, rotuloEndereco } from '../../utils/ordens';
import { formatarTelefone } from '../../utils/telefone';
import SeletorCliente from '../ordens/SeletorCliente';
import { CORES_SITUACAO_ORCAMENTO, ROTULO_CANAL_ORCAMENTO } from './cores';
import { OrcamentoDocumentoModal } from './FolhaOrcamentoVenda';
import TabelaItensVenda, { type LinhaItemVenda } from './TabelaItensVenda';
import ModelosItens from './ModelosItens';
import { aplicarModeloNasLinhas, confirmarItensSemQuantidade, focarQuantidade } from './linhasModelo';
import type { ItemDoModelo } from '../../services/modelosOrcamento';
import { useNivelFinanceiro } from '../financeiro/fonteDeDados';
import { useTelaAjuda } from '../../ajuda/contextoAjuda';
import {
  anotarNoHistoricoOrcamento,
  buscarOrcamento,
  duplicarOrcamento,
  excluirOrcamento,
  gerarNovoLinkOrcamento,
  gerarOsDoOrcamento,
  historicoDoOrcamento,
  listarTextosPadraoOrcamento,
  listarVendedores,
  reabrirOrcamento,
  registrarEnvioOrcamento,
  salvarOrcamento,
} from './fonteDeDados';
import {
  ModalItemAvulso,
  ModalRegistrarRespostaOrcamento,
  ModalTextosPadraoOrcamento,
  type ItemAvulsoResultado,
} from './OrcamentoModais';
import {
  abrirLinkNaJanelaWhatsApp,
  diasOrcamentoVencido,
  linkPublicoOrcamento,
  prepararJanelaWhatsApp,
  recalcularTotaisOrcamentoOuVenda,
  situacaoOrcamento,
  textoWhatsAppOrcamento,
} from './regrasVendas';

const INPUT =
  'mt-1.5 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none disabled:bg-slate-50 disabled:text-slate-500';

type LinhaEditor = LinhaItemVenda;

function parseQuantidade(texto: string): number {
  const n = Number(texto.trim().replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function parseDescontoEntrada(modo: ModoDescontoLinha, texto: string): number {
  if (!texto.trim()) return 0;
  if (modo === 'percentual') {
    const pct = Number(texto.trim().replace(',', '.'));
    return Number.isFinite(pct) && pct >= 0 ? Math.min(100, pct) : 0;
  }
  return converterTextoParaCentavos(texto) ?? 0;
}

interface OrcamentoEditorProps {
  orcamentoId: string | 'novo';
  onFechar: () => void;
  onSalvo: () => void;
  onTrocarOrcamento: (novoId: string) => void;
}

export default function OrcamentoEditor({
  orcamentoId,
  onFechar,
  onSalvo,
  onTrocarOrcamento,
}: OrcamentoEditorProps) {
  useTelaAjuda('orcamento');
  const navigate = useNavigate();
  const { profile } = useAuth();
  const atorNome = profile?.full_name || 'Equipe BRV';
  const { nivel } = useNivelFinanceiro(profile);
  const podeVerCusto = nivel === 'completo';
  const ehNovo = orcamentoId === 'novo';

  const [orcamento, setOrcamento] = useState<Quote | null>(null);
  const [carregando, setCarregando] = useState(!ehNovo);
  const [erroCarga, setErroCarga] = useState<string | null>(null);

  const [consumidorFinal, setConsumidorFinal] = useState(false);
  const [cliente, setCliente] = useState<{
    id: string;
    name: string;
    person_type?: PersonType;
    document?: string | null;
  } | null>(null);
  const [enderecos, setEnderecos] = useState<{ id: string; rotulo: string }[]>([]);
  const [enderecoId, setEnderecoId] = useState('');
  const [enderecoTextoLivre, setEnderecoTextoLivre] = useState('');
  const [contatoNome, setContatoNome] = useState('');
  const [contatoTelefone, setContatoTelefone] = useState('');
  const [vendedores, setVendedores] = useState<SellerOption[]>([]);
  const [vendedorId, setVendedorId] = useState('');

  const [linhas, setLinhas] = useState<LinhaEditor[]>([]);

  const [validadeDias, setValidadeDias] = useState('10');
  const [descontoGeralTexto, setDescontoGeralTexto] = useState('');
  const [freteTexto, setFreteTexto] = useState('');
  const [condicaoPagamento, setCondicaoPagamento] = useState(
    'PIX à vista ou cartão de crédito em até 3x (juros da maquininha por conta do contratante)',
  );
  const [observacoes, setObservacoes] = useState('');
  const [observacaoInterna, setObservacaoInterna] = useState('');
  const [textosPadrao, setTextosPadrao] = useState<QuoteStandardText[]>([]);

  const [eventos, setEventos] = useState<QuoteEvent[]>([]);
  const [notaHistorico, setNotaHistorico] = useState('');
  const [salvandoNota, setSalvandoNota] = useState(false);

  const [salvando, setSalvando] = useState(false);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [copiadoLink, setCopiadoLink] = useState(false);

  const [modalAvulsoAberto, setModalAvulsoAberto] = useState(false);
  const [modalTextosAberto, setModalTextosAberto] = useState(false);
  const [modalRespostaAberto, setModalRespostaAberto] = useState(false);
  const [modalDocAberto, setModalDocAberto] = useState(false);

  const preencherDoOrcamento = useCallback((orc: Quote) => {
    setOrcamento(orc);
    if (orc.customer_id) {
      setConsumidorFinal(false);
      setCliente({
        id: orc.customer_id,
        name: orc.customer_name,
        person_type: orc.customer_person_type,
        document: orc.customer_document,
      });
    } else {
      setConsumidorFinal(true);
      setCliente(null);
    }
    setEnderecoId(orc.address_id ?? '');
    setEnderecoTextoLivre(orc.address_text ?? '');
    setContatoNome(orc.contact_name ?? '');
    setContatoTelefone(orc.contact_phone ? formatarTelefone(orc.contact_phone) : '');
    setVendedorId(orc.seller_id ?? '');
    setValidadeDias(String(orc.validity_days || 10));
    setDescontoGeralTexto(
      orc.general_discount_cents > 0
        ? centavosParaTextoInput(orc.general_discount_cents)
        : '',
    );
    setFreteTexto(
      orc.freight_cents > 0 ? centavosParaTextoInput(orc.freight_cents) : '',
    );
    setCondicaoPagamento(orc.payment_terms_note ?? '');
    setObservacoes(orc.notes ?? '');
    setObservacaoInterna(orc.internal_notes ?? '');
    setLinhas(
      orc.items.map((item) => ({
        uid: item.id,
        catalog_item_id: item.catalog_item_id,
        is_custom: item.is_custom,
        kind: item.kind,
        code: item.code,
        name: item.name,
        unit: item.unit,
        quantityTexto: String(item.quantity).replace('.', ','),
        unitPriceTexto: centavosParaTextoInput(item.unit_price_cents),
        discountMode: item.discount_mode,
        discountTexto:
          item.discount_input > 0
            ? item.discount_mode === 'percentual'
              ? String(item.discount_input).replace('.', ',')
              : centavosParaTextoInput(item.discount_input)
            : '',
      })),
    );
  }, []);

  useEffect(() => {
    let ativo = true;
    Promise.all([listarVendedores(), listarTextosPadraoOrcamento()])
      .then(([listaVend, listaTxt]) => {
        if (!ativo) return;
        setVendedores(listaVend);
        setTextosPadrao(listaTxt);
        if (ehNovo) {
          setVendedorId(listaVend[0]?.id ?? '');
          setObservacoes(
            listaTxt
              .slice(0, 2)
              .map((t) => t.content)
              .join('\n'),
          );
        }
      })
      .catch(() => {});

    if (!ehNovo) {
      Promise.all([buscarOrcamento(orcamentoId), historicoDoOrcamento(orcamentoId)])
        .then(([achado, hist]) => {
          if (!ativo) return;
          if (!achado) {
            setErroCarga('Orçamento não encontrado.');
            return;
          }
          preencherDoOrcamento(achado);
          setEventos(hist);
        })
        .catch((e: unknown) => {
          if (ativo) {
            setErroCarga(e instanceof Error ? e.message : 'Erro ao carregar orçamento.');
          }
        })
        .finally(() => {
          if (ativo) setCarregando(false);
        });
    }
    return () => {
      ativo = false;
    };
  }, [orcamentoId, ehNovo, preencherDoOrcamento]);

  const clienteId = cliente?.id ?? null;
  useEffect(() => {
    if (!clienteId) return;
    let ativo = true;
    listarEnderecosDoCliente(clienteId)
      .then((lista: CustomerAddress[]) => {
        if (!ativo) return;
        const ativos = lista.filter((e) => e.active);
        const opcoes = ativos.map((e) => ({ id: e.id, rotulo: rotuloEndereco(e) }));
        setEnderecos(opcoes);
        const princ = ativos.find((e) => e.is_primary) ?? ativos[0];
        if (princ) {
          setEnderecoId((atual) => atual || princ.id);
          setEnderecoTextoLivre((atual) => atual || rotuloEndereco(princ));
        }
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, [clienteId]);

  const situacaoExibida = useMemo(() => {
    if (!orcamento) return 'rascunho' as const;
    return situacaoOrcamento(orcamento);
  }, [orcamento]);

  const somenteLeitura =
    !ehNovo &&
    orcamento !== null &&
    (orcamento.status === 'aprovado' ||
      orcamento.status === 'convertido' ||
      orcamento.status === 'enviado');

  const adicionarItemCatalogo = (item: CatalogItem, quantidade = 1) => {
    setLinhas((atuais) => {
      const existenteIdx = atuais.findIndex(
        (l) => !l.is_custom && l.catalog_item_id === item.id,
      );
      if (existenteIdx >= 0) {
        const copia = atuais.slice();
        const atual = copia[existenteIdx];
        const novaQtd = Math.round((parseQuantidade(atual.quantityTexto) + quantidade) * 1000) / 1000;
        copia[existenteIdx] = {
          ...atual,
          quantityTexto: String(novaQtd).replace('.', ','),
        };
        return copia;
      }
      return [
        ...atuais,
        {
          uid: `lin-${atuais.length + 1}-${item.id}`,
          catalog_item_id: item.id,
          is_custom: false,
          kind: item.kind,
          code: item.code,
          name: item.name,
          unit: item.unit,
          quantityTexto: String(quantidade).replace('.', ','),
          unitPriceTexto: centavosParaTextoInput(item.sale_price_cents),
          discountMode: 'valor',
          discountTexto: '',
          controlsStock: item.controls_stock,
          stockQuantity: item.stock_quantity,
        },
      ];
    });
  };

  const aplicarModelo = (doModelo: ItemDoModelo[]) => {
    const { novasLinhas, primeiraEmBranco } = aplicarModeloNasLinhas(linhas, doModelo, 'lin-mod');
    setLinhas(novasLinhas);
    focarQuantidade('orc', primeiraEmBranco);
  };

  const adicionarItemAvulso = (av: ItemAvulsoResultado) => {
    setLinhas((atuais) => [
      ...atuais,
      {
        uid: `avulso-${atuais.length + 1}`,
        catalog_item_id: null,
        is_custom: true,
        kind: av.kind,
        code: 'AVULSO',
        name: av.name,
        unit: av.unit,
        quantityTexto: String(av.quantity).replace('.', ','),
        unitPriceTexto: centavosParaTextoInput(av.unit_price_cents),
        discountMode: 'valor',
        discountTexto: '',
      },
    ]);
  };

  const atualizarLinha = (uid: string, parcial: Partial<LinhaEditor>) => {
    setLinhas((atuais) => atuais.map((l) => (l.uid === uid ? { ...l, ...parcial } : l)));
  };

  const removerLinha = (uid: string) => {
    setLinhas((atuais) => atuais.filter((l) => l.uid !== uid));
  };

  const reordenarPorTipo = (tipoTabela: CatalogItemKind, origIdx: number, destIdx: number) => {
    if (somenteLeitura) return;
    setLinhas((atuais) => {
      const doTipo = atuais.filter((l) => l.kind === tipoTabela);
      const outros = atuais.filter((l) => l.kind !== tipoTabela);
      const [movido] = doTipo.splice(origIdx, 1);
      doTipo.splice(destIdx, 0, movido);
      return tipoTabela === 'produto' ? [...doTipo, ...outros] : [...outros, ...doTipo];
    });
  };

  const itensCalculados = useMemo(
    () =>
      linhas.map((l) => {
        const quantity = parseQuantidade(l.quantityTexto);
        const unit_price_cents = converterTextoParaCentavos(l.unitPriceTexto) ?? 0;
        const discount_input = parseDescontoEntrada(l.discountMode, l.discountTexto);
        const calc = calcularLinhaItemCentavos(
          quantity,
          unit_price_cents,
          l.discountMode,
          discount_input,
        );
        return {
          ...l,
          quantity,
          unit_price_cents,
          discount_input,
          discount_cents: calc.descontoCentavos,
          total_cents: calc.totalCentavos,
        };
      }),
    [linhas],
  );

  const totais = useMemo(() => {
    const descGeral = converterTextoParaCentavos(descontoGeralTexto) ?? 0;
    const frete = converterTextoParaCentavos(freteTexto) ?? 0;
    return recalcularTotaisOrcamentoOuVenda(
      itensCalculados.map((i) => ({
        kind: i.kind,
        quantity: i.quantity,
        unit_price_cents: i.unit_price_cents,
        discount_mode: i.discountMode,
        discount_input: i.discount_input,
      })),
      descGeral,
      frete,
    );
  }, [itensCalculados, descontoGeralTexto, freteTexto]);

  const servicosLista = itensCalculados.filter((i) => i.kind === 'servico');

  const escolherCliente = (c: Customer | null) => {
    if (!c) {
      setCliente(null);
      setEnderecos([]);
      setEnderecoId('');
      setEnderecoTextoLivre('');
      return;
    }
    setConsumidorFinal(false);
    setCliente({
      id: c.id,
      name: c.name,
      person_type: c.person_type,
      document: c.document,
    });
    if (c.phone) setContatoTelefone(formatarTelefone(c.phone));
  };

  const handleSalvar = async (e?: FormEvent): Promise<Quote | null> => {
    e?.preventDefault();
    setErro(null);
    setSucesso(null);

    if (!consumidorFinal && !cliente) {
      setErro('Escolha um cliente cadastrado ou marque "Consumidor final".');
      return null;
    }
    if (itensCalculados.length === 0) {
      setErro('Adicione ao menos um produto ou serviço ao orçamento.');
      return null;
    }
    // Linha com a quantidade em branco (veio de um modelo e não foi usada) fica de fora
    const comQuantidade = confirmarItensSemQuantidade(itensCalculados);
    if (!comQuantidade) return null;
    if (comQuantidade.some((i) => i.quantity <= 0)) {
      setErro('Todas as linhas devem ter quantidade maior que zero.');
      return null;
    }

    setSalvando(true);
    try {
      const salvo = await salvarOrcamento(
        {
          id: ehNovo ? undefined : orcamento?.id,
          customer_id: consumidorFinal ? null : (cliente?.id ?? null),
          customer_name: consumidorFinal ? 'Consumidor final' : (cliente?.name ?? 'Consumidor final'),
          customer_person_type: consumidorFinal ? 'PF' : (cliente?.person_type ?? 'PF'),
          customer_document: consumidorFinal ? null : (cliente?.document ?? null),
          address_id: consumidorFinal ? null : (enderecoId || null),
          address_text: consumidorFinal ? null : (enderecoTextoLivre || null),
          contact_name: contatoNome.trim() || null,
          contact_phone: contatoTelefone.trim() || null,
          seller_id: vendedorId || null,
          validity_days: Math.max(1, Number(validadeDias) || 10),
          general_discount_cents: converterTextoParaCentavos(descontoGeralTexto) ?? 0,
          freight_cents: converterTextoParaCentavos(freteTexto) ?? 0,
          payment_terms_note: condicaoPagamento.trim() || null,
          notes: observacoes.trim() || null,
          internal_notes: observacaoInterna.trim() || null,
          items: comQuantidade.map((i) => ({
            id: i.uid.startsWith('lin-') || i.uid.startsWith('avulso-') ? undefined : i.uid,
            catalog_item_id: i.catalog_item_id,
            is_custom: i.is_custom,
            kind: i.kind,
            code: i.code,
            name: i.name,
            unit: i.unit,
            quantity: i.quantity,
            unit_price_cents: i.unit_price_cents,
            discount_mode: i.discountMode,
            discount_input: i.discount_input,
          })),
        },
        atorNome,
      );
      preencherDoOrcamento(salvo);
      const hist = await historicoDoOrcamento(salvo.id);
      setEventos(hist);
      setSucesso('Salvo com sucesso!');
      setTimeout(() => setSucesso(null), 2500);
      onSalvo();
      if (ehNovo) onTrocarOrcamento(salvo.id);
      return salvo;
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível salvar o orçamento.');
      return null;
    } finally {
      setSalvando(false);
    }
  };

  const handleEnviarWhatsApp = async () => {
    setErro(null);
    let fone = contatoTelefone.trim();
    if (!fone) {
      const digitado = window.prompt(
        'Informe o WhatsApp do cliente com DDD (ex.: 21999990000):',
        '',
      );
      if (!digitado?.trim()) return;
      fone = formatarTelefone(digitado.trim());
      setContatoTelefone(fone);
    }

    const janela = prepararJanelaWhatsApp();
    try {
      let alvo = orcamento;
      if (ehNovo || !alvo || !somenteLeitura) {
        alvo = await handleSalvar();
      }
      if (!alvo) {
        janela?.close();
        return;
      }
      const enviado = await registrarEnvioOrcamento(alvo.id, atorNome);
      preencherDoOrcamento(enviado);
      setEventos(await historicoDoOrcamento(enviado.id));
      onSalvo();
      abrirLinkNaJanelaWhatsApp(janela, fone, textoWhatsAppOrcamento(enviado));
    } catch (err) {
      janela?.close();
      setErro(err instanceof Error ? err.message : 'Não foi possível enviar pelo WhatsApp.');
    }
  };

  const handleDuplicar = async () => {
    if (!orcamento) return;
    setErro(null);
    try {
      const copia = await duplicarOrcamento(orcamento.id, atorNome);
      onSalvo();
      onTrocarOrcamento(copia.id);
      setSucesso(`Duplicado como ${copia.number}.`);
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível duplicar o orçamento.');
    }
  };

  const handleReabrir = async () => {
    if (!orcamento) return;
    if (
      !window.confirm(
        'Reabrir este orçamento como Rascunho para editar valores? O link público enviado anteriormente será revogado.',
      )
    ) {
      return;
    }
    setErro(null);
    try {
      const reaberto = await reabrirOrcamento(orcamento.id, atorNome);
      preencherDoOrcamento(reaberto);
      setEventos(await historicoDoOrcamento(reaberto.id));
      onSalvo();
      setSucesso('Orçamento reaberto.');
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível reabrir o orçamento.');
    }
  };

  const handleGerarNovoLink = async () => {
    if (!orcamento) return;
    if (
      !window.confirm(
        'Gerar um novo link público de aprovação? O link anterior deixará de funcionar.',
      )
    ) {
      return;
    }
    try {
      const atualizado = await gerarNovoLinkOrcamento(orcamento.id, atorNome);
      preencherDoOrcamento(atualizado);
      setEventos(await historicoDoOrcamento(atualizado.id));
      setSucesso('Novo link gerado.');
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível gerar novo link.');
    }
  };

  const confirmarSeVencido = (orc: Quote): boolean => {
    const dias = diasOrcamentoVencido(orc.valid_until);
    if (dias <= 0) return true;
    return window.confirm(
      `Orçamento vencido há ${dias} ${dias === 1 ? 'dia' : 'dias'}, os preços podem ter mudado. Deseja prosseguir mesmo assim?`,
    );
  };

  const handleConverterEmVenda = async () => {
    let alvo = orcamento;
    if (ehNovo || !alvo) {
      alvo = await handleSalvar();
    }
    if (!alvo) return;
    // Já virou OS: o preço foi combinado e o serviço feito; vencimento do orçamento não importa mais
    if (!alvo.converted_service_order_id && !confirmarSeVencido(alvo)) return;
    navigate(`/vendas?orcamento=${alvo.id}`);
  };

  const handleGerarOs = async () => {
    let alvo = orcamento;
    if (ehNovo || !alvo) {
      alvo = await handleSalvar();
    }
    if (!alvo) return;
    if (!confirmarSeVencido(alvo)) return;
    setErro(null);
    try {
      const res = await gerarOsDoOrcamento(alvo.id, atorNome);
      preencherDoOrcamento(res.quote);
      setEventos(await historicoDoOrcamento(alvo.id));
      onSalvo();
      setSucesso(`OS nº ${res.service_order_number} gerada!`);
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível gerar a OS.');
    }
  };

  const handleExcluir = async () => {
    if (!orcamento || orcamento.status !== 'rascunho') return;
    if (!window.confirm(`Excluir o rascunho ${orcamento.number}?`)) {
      return;
    }
    try {
      await excluirOrcamento(orcamento.id);
      onSalvo();
      onFechar();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível excluir o rascunho.');
    }
  };

  const handleAnotarHistorico = async (e: FormEvent) => {
    e.preventDefault();
    if (!orcamento || !notaHistorico.trim()) return;
    setSalvandoNota(true);
    try {
      const ev = await anotarNoHistoricoOrcamento(orcamento.id, notaHistorico, atorNome);
      setEventos((atuais) => [ev, ...atuais]);
      setNotaHistorico('');
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível salvar a anotação.');
    } finally {
      setSalvandoNota(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-50 pb-16">
      {carregando ? (
        <div className="flex h-96 items-center justify-center">
          <div className="flex flex-col items-center gap-2 text-slate-500">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />
            <span className="text-sm font-medium">Carregando orçamento...</span>
          </div>
        </div>
      ) : erroCarga ? (
        <div className="mx-auto mt-16 max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center">
          <p className="text-sm font-semibold text-red-700">{erroCarga}</p>
          <button
            type="button"
            onClick={onFechar}
            className="mt-4 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
          >
            Voltar
          </button>
        </div>
      ) : (
        <>
          {/* Cabeçalho fixo igual a OrdemDetalhes */}
          <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-6 py-4 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                <FileText size={18} />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-bold tracking-tight text-slate-900">
                    {ehNovo ? 'Novo orçamento' : orcamento?.number}
                  </h1>
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold ${CORES_SITUACAO_ORCAMENTO[situacaoExibida].selo}`}
                  >
                    {CORES_SITUACAO_ORCAMENTO[situacaoExibida].rotulo}
                  </span>
                </div>
                <span className="text-xs text-slate-500">
                  Total: <strong className="text-slate-900">{formatarReais(totais.totalCentavos)}</strong>
                  {orcamento?.valid_until && (
                    <> · Válido até {formatarData(orcamento.valid_until)}</>
                  )}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {sucesso && (
                <span className="flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-600">
                  <Check size={14} /> {sucesso}
                </span>
              )}

              {!somenteLeitura && (
                <button
                  type="button"
                  disabled={salvando}
                  onClick={() => void handleSalvar()}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-50"
                >
                  {salvando ? 'Salvando...' : 'Salvar'}
                </button>
              )}

              {!ehNovo &&
                orcamento &&
                (orcamento.status === 'enviado' || orcamento.status === 'recusado') && (
                  <button
                    type="button"
                    onClick={() => void handleReabrir()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                  >
                    <RotateCcw size={14} />
                    Reabrir para editar
                  </button>
                )}

              {!ehNovo && orcamento && (
                <>
                  <button
                    type="button"
                    onClick={() => void handleDuplicar()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Copy size={14} />
                    Duplicar
                  </button>

                  <button
                    type="button"
                    onClick={() => setModalDocAberto(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Printer size={14} />
                    Imprimir / PDF
                  </button>
                </>
              )}

              {(!orcamento || orcamento.status !== 'convertido') && (
                <button
                  type="button"
                  onClick={() => void handleEnviarWhatsApp()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <MessageCircle size={14} />
                  Enviar pelo WhatsApp
                </button>
              )}

              {!ehNovo && orcamento && orcamento.status !== 'convertido' && (
                <button
                  type="button"
                  onClick={() => setModalRespostaAberto(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <CheckCircle2 size={14} className="text-emerald-600" />
                  Registrar resposta
                </button>
              )}

              {/* Orçamento -> OS -> técnico executa -> cliente paga: quem virou OS ainda pode virar venda (e vice-versa) */}
              {!ehNovo &&
                orcamento &&
                !orcamento.converted_sale_id &&
                (orcamento.status !== 'convertido' || !!orcamento.converted_service_order_id) && (
                  <button
                    type="button"
                    onClick={() => void handleConverterEmVenda()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-blue-600 hover:bg-blue-50"
                  >
                    <ShoppingBag size={14} />
                    Converter em venda
                  </button>
                )}

              {!ehNovo &&
                orcamento &&
                servicosLista.length > 0 &&
                !orcamento.converted_service_order_id &&
                (orcamento.status !== 'convertido' || !!orcamento.converted_sale_id) && (
                  <button
                    type="button"
                    onClick={() => void handleGerarOs()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-blue-600 hover:bg-blue-50"
                  >
                    <ClipboardList size={14} />
                    Gerar OS
                  </button>
                )}

              {!ehNovo && orcamento?.status === 'rascunho' && (
                <button
                  type="button"
                  onClick={() => void handleExcluir()}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                >
                  <Trash2 size={14} />
                  Excluir
                </button>
              )}

              <button
                type="button"
                onClick={onFechar}
                aria-label="Fechar"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {erro && (
            <div className="mx-6 mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              {erro}
            </div>
          )}

          <div className="mx-auto mt-6 max-w-5xl space-y-6 px-6">
            {orcamento &&
              (orcamento.converted_sale_id || orcamento.converted_service_order_id) && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-xs shadow-xs">
                  <span className="font-semibold text-slate-700">
                    Orçamento convertido (somente leitura)
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {orcamento.converted_sale_id && (
                      <button
                        type="button"
                        onClick={() => navigate(`/vendas?venda=${orcamento.converted_sale_id}`)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                      >
                        Venda nº {orcamento.converted_sale_number}
                        <ExternalLink size={13} />
                      </button>
                    )}
                    {orcamento.converted_service_order_number && (
                      <button
                        type="button"
                        onClick={() => navigate('/ordens-de-servico')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-50"
                      >
                        OS nº {orcamento.converted_service_order_number}
                        <ExternalLink size={13} />
                      </button>
                    )}
                  </div>
                </div>
              )}

            {/* Seção 1: Cliente */}
            <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-800">Cliente</h2>
                {!somenteLeitura && (
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={consumidorFinal}
                      onChange={(e) => {
                        setConsumidorFinal(e.target.checked);
                        if (e.target.checked) {
                          setCliente(null);
                          setEnderecos([]);
                          setEnderecoId('');
                          setEnderecoTextoLivre('');
                        }
                      }}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600"
                    />
                    Consumidor final
                  </label>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <span className="block text-xs font-medium text-slate-700">
                    Cliente {!consumidorFinal && '*'}
                  </span>
                  {consumidorFinal ? (
                    <div className="mt-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
                      Consumidor final
                    </div>
                  ) : (
                    <SeletorCliente
                      valor={cliente}
                      onChange={escolherCliente}
                      desabilitado={somenteLeitura}
                    />
                  )}
                </div>

                <div>
                  <label htmlFor="orc-endereco" className="block text-xs font-medium text-slate-700">
                    Endereço
                  </label>
                  {enderecos.length > 1 ? (
                    <select
                      id="orc-endereco"
                      disabled={somenteLeitura || consumidorFinal}
                      value={enderecoId}
                      onChange={(e) => {
                        setEnderecoId(e.target.value);
                        const achado = enderecos.find((x) => x.id === e.target.value);
                        if (achado) setEnderecoTextoLivre(achado.rotulo);
                      }}
                      className={INPUT}
                    >
                      {enderecos.map((end) => (
                        <option key={end.id} value={end.id}>
                          {end.rotulo}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id="orc-endereco"
                      type="text"
                      disabled={somenteLeitura || consumidorFinal}
                      value={enderecoTextoLivre}
                      onChange={(e) => setEnderecoTextoLivre(e.target.value)}
                      placeholder="Endereço do atendimento"
                      className={INPUT}
                    />
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="orc-contato" className="block text-xs font-medium text-slate-700">
                    Contato
                  </label>
                  <input
                    id="orc-contato"
                    type="text"
                    disabled={somenteLeitura}
                    value={contatoNome}
                    onChange={(e) => setContatoNome(e.target.value)}
                    placeholder="Nome do contato"
                    className={INPUT}
                  />
                </div>

                <div>
                  <label htmlFor="orc-telefone" className="block text-xs font-medium text-slate-700">
                    Telefone / WhatsApp
                  </label>
                  <input
                    id="orc-telefone"
                    type="tel"
                    disabled={somenteLeitura}
                    value={contatoTelefone}
                    onChange={(e) => setContatoTelefone(formatarTelefone(e.target.value))}
                    placeholder="(21) 99999-0000"
                    className={INPUT}
                  />
                </div>

                <div>
                  <label htmlFor="orc-vendedor" className="block text-xs font-medium text-slate-700">
                    Vendedor(a)
                  </label>
                  <select
                    id="orc-vendedor"
                    disabled={somenteLeitura}
                    value={vendedorId}
                    onChange={(e) => setVendedorId(e.target.value)}
                    className={INPUT}
                  >
                    {vendedores.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            {/* Seção 2: Itens */}
            <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="text-base font-bold text-slate-800">Itens</h2>

              {!somenteLeitura && <ModelosItens linhas={linhas} onAplicar={aplicarModelo} />}

              <TabelaItensVenda
                idPrefixo="orc"
                itens={itensCalculados}
                somenteLeitura={somenteLeitura}
                podeVerCusto={podeVerCusto}
                onAdicionar={adicionarItemCatalogo}
                onAtualizar={atualizarLinha}
                onRemover={removerLinha}
                onItemAvulso={() => setModalAvulsoAberto(true)}
                onReordenar={reordenarPorTipo}
              />

              <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-4">
                <div>
                  <label htmlFor="orc-validade" className="block text-xs font-medium text-slate-700">
                    Validade (dias)
                  </label>
                  <input
                    id="orc-validade"
                    type="text"
                    inputMode="numeric"
                    disabled={somenteLeitura}
                    value={validadeDias}
                    onChange={(e) => setValidadeDias(e.target.value.replace(/\D/g, ''))}
                    className={INPUT}
                  />
                </div>

                <div>
                  <label htmlFor="orc-desc-geral" className="block text-xs font-medium text-slate-700">
                    Desconto geral (R$)
                  </label>
                  <input
                    id="orc-desc-geral"
                    type="text"
                    inputMode="decimal"
                    disabled={somenteLeitura}
                    value={descontoGeralTexto}
                    onChange={(e) => setDescontoGeralTexto(e.target.value)}
                    placeholder="0,00"
                    className={INPUT}
                  />
                </div>

                <div>
                  <label htmlFor="orc-frete" className="block text-xs font-medium text-slate-700">
                    Frete (R$)
                  </label>
                  <input
                    id="orc-frete"
                    type="text"
                    inputMode="decimal"
                    disabled={somenteLeitura}
                    value={freteTexto}
                    onChange={(e) => setFreteTexto(e.target.value)}
                    placeholder="0,00"
                    className={INPUT}
                  />
                </div>

                <div>
                  <label htmlFor="orc-forma-prev" className="block text-xs font-medium text-slate-700">
                    Condição de pagamento
                  </label>
                  <input
                    id="orc-forma-prev"
                    type="text"
                    disabled={somenteLeitura}
                    value={condicaoPagamento}
                    onChange={(e) => setCondicaoPagamento(e.target.value)}
                    placeholder="Ex.: PIX ou cartão em até 3x"
                    className={INPUT}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-600">
                <div className="flex flex-wrap items-center gap-4">
                  <span>
                    Produtos: <strong className="text-slate-900">{formatarReais(totais.produtosSubtotalCentavos)}</strong>
                  </span>
                  <span>
                    Serviços: <strong className="text-slate-900">{formatarReais(totais.servicosSubtotalCentavos)}</strong>
                  </span>
                </div>
                <div className="text-sm font-bold text-slate-900">
                  Total: {formatarReais(totais.totalCentavos)}
                </div>
              </div>
            </section>

            {/* Seção 3: Observações */}
            <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-800">Observações</h2>
                {!somenteLeitura && (
                  <button
                    type="button"
                    onClick={() => setModalTextosAberto(true)}
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    Textos padrão
                  </button>
                )}
              </div>

              {!somenteLeitura && textosPadrao.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {textosPadrao.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() =>
                        setObservacoes((atual) =>
                          atual.includes(t.content)
                            ? atual
                            : atual.trim()
                              ? `${atual.trim()}\n${t.content}`
                              : t.content,
                        )
                      }
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                    >
                      + {t.title}
                    </button>
                  ))}
                </div>
              )}

              <div>
                <label htmlFor="orc-obs" className="block text-xs font-medium text-slate-700">
                  Observações
                </label>
                <textarea
                  id="orc-obs"
                  rows={3}
                  disabled={somenteLeitura}
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  className={INPUT}
                />
              </div>

              <div>
                <label htmlFor="orc-obs-int" className="block text-xs font-medium text-slate-700">
                  Observações internas (só o escritório)
                </label>
                <textarea
                  id="orc-obs-int"
                  rows={2}
                  disabled={somenteLeitura}
                  value={observacaoInterna}
                  onChange={(e) => setObservacaoInterna(e.target.value)}
                  className={INPUT}
                />
              </div>
            </section>

            {/* Seção 4: Link público e resposta */}
            {!ehNovo && orcamento && (
              <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="flex items-center gap-2 text-slate-800">
                  <Link2 size={16} className="text-blue-600" />
                  <h2 className="text-base font-bold">Link do cliente</h2>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                  <span className="truncate font-mono text-slate-700">
                    {linkPublicoOrcamento(orcamento.public_token)}
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard.writeText(
                          linkPublicoOrcamento(orcamento.public_token),
                        );
                        setCopiadoLink(true);
                        setTimeout(() => setCopiadoLink(false), 2000);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      {copiadoLink ? <Check size={12} /> : <Copy size={12} />}
                      {copiadoLink ? 'Copiado!' : 'Copiar link'}
                    </button>

                    <a
                      href={`/orcamento/${orcamento.public_token}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-blue-600 hover:bg-blue-50"
                    >
                      Abrir link <ExternalLink size={12} />
                    </a>

                    {orcamento.status !== 'convertido' && (
                      <button
                        type="button"
                        onClick={() => void handleGerarNovoLink()}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-600 hover:bg-slate-100"
                      >
                        <RefreshCw size={12} />
                        Novo link
                      </button>
                    )}
                  </div>
                </div>

                {orcamento.responded_at && (
                  <div
                    className={`rounded-lg border p-3 text-xs ${
                      orcamento.status === 'recusado'
                        ? 'border-red-200 bg-red-50 text-red-800'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    }`}
                  >
                    <p className="font-semibold">
                      {orcamento.status === 'recusado' ? 'Recusado' : 'Aprovado'} em{' '}
                      {formatarDataHora(orcamento.responded_at)}
                      {orcamento.responded_by_name ? ` por ${orcamento.responded_by_name}` : ''}
                      {orcamento.response_channel
                        ? ` (${ROTULO_CANAL_ORCAMENTO[orcamento.response_channel]})`
                        : ''}
                    </p>
                    {orcamento.response_note && (
                      <p className="mt-1">{orcamento.response_note}</p>
                    )}
                  </div>
                )}
              </section>
            )}

            {/* Seção 5: Histórico */}
            {!ehNovo && orcamento && (
              <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="flex items-center gap-2 text-slate-800">
                  <History size={16} className="text-blue-600" />
                  <h2 className="text-base font-bold">Histórico ({eventos.length})</h2>
                </div>

                <form onSubmit={(e) => void handleAnotarHistorico(e)} className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={notaHistorico}
                    onChange={(e) => setNotaHistorico(e.target.value)}
                    placeholder="Adicionar anotação..."
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={salvandoNota || !notaHistorico.trim()}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-40"
                  >
                    {salvandoNota && <Loader2 size={13} className="animate-spin" />}
                    Anotar
                  </button>
                </form>

                {eventos.length === 0 ? (
                  <p className="text-xs text-slate-400">Nenhum evento registrado.</p>
                ) : (
                  <ol className="space-y-2.5 divide-y divide-slate-100 text-xs">
                    {eventos.map((ev) => (
                      <li key={ev.id} className="pt-2.5 first:pt-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-slate-800">{ev.actor_name}</span>
                          <span className="text-[11px] text-slate-400">
                            {formatarDataHora(ev.created_at)}
                          </span>
                        </div>
                        {ev.note && <p className="mt-0.5 text-slate-600">{ev.note}</p>}
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            )}
          </div>

          {modalAvulsoAberto && (
            <ModalItemAvulso
              aberto={modalAvulsoAberto}
              onFechar={() => setModalAvulsoAberto(false)}
              onAdicionar={adicionarItemAvulso}
            />
          )}

          {modalTextosAberto && (
            <ModalTextosPadraoOrcamento
              aberto={modalTextosAberto}
              onFechar={() => setModalTextosAberto(false)}
              onAlterado={setTextosPadrao}
            />
          )}

          {modalRespostaAberto && orcamento && (
            <ModalRegistrarRespostaOrcamento
              aberto={modalRespostaAberto}
              orcamento={orcamento}
              atorNome={atorNome}
              onFechar={() => setModalRespostaAberto(false)}
              onSalvo={async (atualizado) => {
                preencherDoOrcamento(atualizado);
                setEventos(await historicoDoOrcamento(atualizado.id));
                onSalvo();
              }}
            />
          )}

          {modalDocAberto && orcamento && (
            <OrcamentoDocumentoModal
              orcamento={orcamento}
              onFechar={() => setModalDocAberto(false)}
              onEnviarWhatsApp={() => {
                setModalDocAberto(false);
                void handleEnviarWhatsApp();
              }}
            />
          )}
        </>
      )}
    </div>,
    document.body,
  );
}
