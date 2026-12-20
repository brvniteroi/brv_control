// Leitor do XML de uma NF-e (modelo 55) ou NFC-e (65) recebida de fornecedor (2026-12-20; docs/compras-estoque.md).
//
// Lê o arquivo que o fornecedor manda (nfeProc, com o protocolo de autorização, ou só a NFe) e devolve os dados que a
// entrada de nota usa: emitente, destinatário, itens com o custo de cada linha, totais e duplicatas. Roda no navegador
// (DOMParser) e também no XML que a Edge Function traz da Focus (notas recebidas). Não guarda nada: quem grava é o banco.
//
// Valores monetários viram centavos inteiros (texto "123.45" -> 12345, sem passar por float solto).

/** Item da nota como veio do fornecedor, com o custo total da linha já calculado. */
export interface ItemXmlNfe {
  numero: number;
  codigo: string;
  /** `null` quando vem "SEM GTIN" ou vazio. */
  codigoBarras: string | null;
  descricao: string;
  ncm: string | null;
  cfop: string | null;
  unidade: string;
  quantidade: number;
  valorUnitarioCentavos: number;
  brutoCentavos: number;
  descontoCentavos: number;
  freteCentavos: number;
  seguroCentavos: number;
  outrasCentavos: number;
  ipiCentavos: number;
  icmsStCentavos: number;
  /** bruto − desconto + frete + seguro + outras + IPI + ICMS-ST */
  custoTotalCentavos: number;
}

export interface DuplicataXmlNfe {
  numero: string;
  /** `AAAA-MM-DD` */
  vencimento: string;
  valorCentavos: number;
}

export interface NotaXmlNfe {
  /** 44 dígitos. */
  chave: string;
  modelo: '55' | '65';
  numero: string;
  serie: string;
  /** Data e hora de emissão como veio (ISO com fuso). */
  emitidaEm: string;
  naturezaOperacao: string;
  /** 0 = entrada, 1 = saída (para o emitente). Nota de compra normal é 1. */
  tipoOperacao: '0' | '1';
  /** 1 normal, 2 complementar, 3 ajuste, 4 devolução. */
  finalidade: string;
  emitente: {
    documento: string;
    nome: string;
    fantasia: string | null;
    inscricaoEstadual: string | null;
    telefone: string | null;
    endereco: string | null;
    uf: string | null;
  };
  /** CPF/CNPJ do destinatário (para conferir que a nota é da empresa). */
  destinatarioDocumento: string | null;
  destinatarioNome: string | null;
  itens: ItemXmlNfe[];
  totais: {
    produtosCentavos: number;
    freteCentavos: number;
    seguroCentavos: number;
    descontoCentavos: number;
    outrasCentavos: number;
    ipiCentavos: number;
    icmsStCentavos: number;
    notaCentavos: number;
  };
  duplicatas: DuplicataXmlNfe[];
  informacoesComplementares: string | null;
  /** Protocolo de autorização (só quando o XML é o `nfeProc`). */
  protocolo: string | null;
  /** Código de situação da SEFAZ no protocolo (100 = autorizada). */
  situacaoSefaz: string | null;
}

export class ErroXmlNfe extends Error {}

/** "123.45" / "123,45" / "123" -> 12345 centavos. Vazio/nulo -> 0. */
export function decimalParaCentavos(texto: string | null | undefined): number {
  const t = (texto ?? '').trim().replace(',', '.');
  if (!t) return 0;
  if (!/^-?\d+(\.\d+)?$/.test(t)) throw new ErroXmlNfe(`Valor inválido no XML: "${texto}".`);
  const negativo = t.startsWith('-');
  const [inteiro, frac = ''] = t.replace('-', '').split('.');
  // arredonda na 3ª casa (o XML pode trazer 4 a 10 casas em vUnCom)
  const doisDigitos = Number((frac + '000').slice(0, 2));
  const terceiro = Number((frac + '000')[2]);
  let centavos = Number(inteiro) * 100 + doisDigitos + (terceiro >= 5 ? 1 : 0);
  if (negativo) centavos = -centavos;
  return centavos;
}

function filho(pai: Element | Document | null | undefined, nome: string): Element | null {
  if (!pai) return null;
  const lista = pai.getElementsByTagName(nome);
  return lista.length > 0 ? lista[0] : null;
}

/** Filho direto (não neto) com o nome dado. */
function filhoDireto(pai: Element | null | undefined, nome: string): Element | null {
  if (!pai) return null;
  for (let n = pai.firstChild; n; n = n.nextSibling) {
    if (n.nodeType === 1 && ((n as Element).localName ?? (n as Element).nodeName) === nome) return n as Element;
  }
  return null;
}

function texto(pai: Element | null | undefined, nome: string): string | null {
  const el = filhoDireto(pai, nome);
  const t = el?.textContent?.trim();
  return t ? t : null;
}

function soDigitos(t: string | null): string | null {
  const d = (t ?? '').replace(/\D/g, '');
  return d ? d : null;
}

/** Soma o valor de uma tag em qualquer grupo abaixo de `pai` (ex.: vIPI dentro de imposto/IPI/IPITrib). */
function valorEmQualquerNivel(pai: Element | null, nome: string): number {
  if (!pai) return 0;
  const lista = pai.getElementsByTagName(nome);
  let soma = 0;
  for (let i = 0; i < lista.length; i++) soma += decimalParaCentavos(lista[i].textContent);
  return soma;
}

/**
 * Lê o XML da NF-e. `parser` existe para os testes fora do navegador (ex.: @xmldom/xmldom); no app, deixe o padrão.
 * Lança `ErroXmlNfe` com mensagem em português quando o arquivo não é uma NF-e.
 */
export function lerXmlNfe(xml: string, parser?: { parseFromString(s: string, tipo: string): Document }): NotaXmlNfe {
  const conteudo = xml.replace(/^\uFEFF/, '').trim();
  if (!conteudo.startsWith('<')) throw new ErroXmlNfe('O arquivo não é um XML.');
  const p = parser ?? new DOMParser();
  const doc = p.parseFromString(conteudo, 'text/xml');
  if (doc.getElementsByTagName('parsererror').length > 0) throw new ErroXmlNfe('O arquivo XML está danificado.');

  const infNFe = filho(doc, 'infNFe');
  if (!infNFe) throw new ErroXmlNfe('O arquivo não é de uma NF-e (falta o grupo infNFe). Pode ser NFS-e, CT-e ou outro documento.');

  const chave = (infNFe.getAttribute('Id') ?? '').replace(/^NFe/, '');
  if (!/^\d{44}$/.test(chave)) throw new ErroXmlNfe('A chave de acesso da nota não foi encontrada no XML.');

  const ide = filhoDireto(infNFe, 'ide');
  const modelo = texto(ide, 'mod');
  if (modelo !== '55' && modelo !== '65') throw new ErroXmlNfe(`Modelo de nota não suportado (${modelo ?? 'vazio'}).`);

  const emit = filhoDireto(infNFe, 'emit');
  const ender = filhoDireto(emit, 'enderEmit');
  const endereco = ender
    ? [
        [texto(ender, 'xLgr'), texto(ender, 'nro')].filter(Boolean).join(', '),
        texto(ender, 'xCpl'),
        texto(ender, 'xBairro'),
        [texto(ender, 'xMun'), texto(ender, 'UF')].filter(Boolean).join(' - '),
        texto(ender, 'CEP') ? `CEP ${texto(ender, 'CEP')}` : null,
      ]
        .filter(Boolean)
        .join(', ')
    : null;
  const dest = filhoDireto(infNFe, 'dest');

  const itens: ItemXmlNfe[] = [];
  const dets = infNFe.getElementsByTagName('det');
  for (let i = 0; i < dets.length; i++) {
    const det = dets[i];
    const prod = filhoDireto(det, 'prod');
    const imposto = filhoDireto(det, 'imposto');
    const bruto = decimalParaCentavos(texto(prod, 'vProd'));
    const desconto = decimalParaCentavos(texto(prod, 'vDesc'));
    const frete = decimalParaCentavos(texto(prod, 'vFrete'));
    const seguro = decimalParaCentavos(texto(prod, 'vSeg'));
    const outras = decimalParaCentavos(texto(prod, 'vOutro'));
    const ipi = valorEmQualquerNivel(filhoDireto(imposto, 'IPI'), 'vIPI');
    // ICMS-ST cobrado nesta nota: vICMSST (não confundir com vICMSSTRet, retido antes)
    const icms = filhoDireto(imposto, 'ICMS');
    const icmsSt = valorEmQualquerNivel(icms, 'vICMSST');
    const ean = texto(prod, 'cEAN');
    itens.push({
      numero: Number(det.getAttribute('nItem') ?? i + 1),
      codigo: texto(prod, 'cProd') ?? '',
      codigoBarras: ean && /^\d{8,14}$/.test(ean) ? ean : null,
      descricao: texto(prod, 'xProd') ?? '',
      ncm: texto(prod, 'NCM'),
      cfop: texto(prod, 'CFOP'),
      unidade: (texto(prod, 'uCom') ?? 'UN').toUpperCase(),
      quantidade: Number(texto(prod, 'qCom') ?? '0'),
      valorUnitarioCentavos: decimalParaCentavos(texto(prod, 'vUnCom')),
      brutoCentavos: bruto,
      descontoCentavos: desconto,
      freteCentavos: frete,
      seguroCentavos: seguro,
      outrasCentavos: outras,
      ipiCentavos: ipi,
      icmsStCentavos: icmsSt,
      custoTotalCentavos: bruto - desconto + frete + seguro + outras + ipi + icmsSt,
    });
  }
  if (itens.length === 0) throw new ErroXmlNfe('A nota não tem itens.');

  const tot = filho(infNFe, 'ICMSTot');
  const duplicatas: DuplicataXmlNfe[] = [];
  const dups = filho(infNFe, 'cobr')?.getElementsByTagName('dup');
  if (dups) {
    for (let i = 0; i < dups.length; i++) {
      const venc = texto(dups[i], 'dVenc');
      if (!venc || !/^\d{4}-\d{2}-\d{2}$/.test(venc)) continue;
      duplicatas.push({
        numero: texto(dups[i], 'nDup') ?? String(i + 1).padStart(3, '0'),
        vencimento: venc,
        valorCentavos: decimalParaCentavos(texto(dups[i], 'vDup')),
      });
    }
  }

  const infProt = filho(doc, 'infProt');

  return {
    chave,
    modelo,
    numero: texto(ide, 'nNF') ?? '',
    serie: texto(ide, 'serie') ?? '',
    emitidaEm: texto(ide, 'dhEmi') ?? texto(ide, 'dEmi') ?? '',
    naturezaOperacao: texto(ide, 'natOp') ?? '',
    tipoOperacao: texto(ide, 'tpNF') === '0' ? '0' : '1',
    finalidade: texto(ide, 'finNFe') ?? '1',
    emitente: {
      documento: soDigitos(texto(emit, 'CNPJ') ?? texto(emit, 'CPF')) ?? '',
      nome: texto(emit, 'xNome') ?? '',
      fantasia: texto(emit, 'xFant'),
      inscricaoEstadual: texto(emit, 'IE'),
      telefone: soDigitos(texto(ender, 'fone')),
      endereco,
      uf: texto(ender, 'UF'),
    },
    destinatarioDocumento: soDigitos(texto(dest, 'CNPJ') ?? texto(dest, 'CPF')),
    destinatarioNome: texto(dest, 'xNome'),
    itens,
    totais: {
      produtosCentavos: decimalParaCentavos(texto(tot, 'vProd')),
      freteCentavos: decimalParaCentavos(texto(tot, 'vFrete')),
      seguroCentavos: decimalParaCentavos(texto(tot, 'vSeg')),
      descontoCentavos: decimalParaCentavos(texto(tot, 'vDesc')),
      outrasCentavos: decimalParaCentavos(texto(tot, 'vOutro')),
      ipiCentavos: decimalParaCentavos(texto(tot, 'vIPI')),
      icmsStCentavos: decimalParaCentavos(texto(tot, 'vST')),
      notaCentavos: decimalParaCentavos(texto(tot, 'vNF')),
    },
    duplicatas,
    informacoesComplementares: texto(filhoDireto(infNFe, 'infAdic'), 'infCpl'),
    protocolo: texto(infProt, 'nProt'),
    situacaoSefaz: texto(infProt, 'cStat'),
  };
}

/**
 * Avisos que não impedem a entrada, mas o usuário precisa ver (em português, prontos para a tela).
 * `documentoEmpresa`: CNPJ da empresa (só dígitos), para conferir o destinatário.
 */
export function avisosXmlNfe(nota: NotaXmlNfe, documentoEmpresa: string): string[] {
  const avisos: string[] = [];
  if (nota.destinatarioDocumento && nota.destinatarioDocumento !== documentoEmpresa) {
    avisos.push(`A nota foi emitida para outro CPF/CNPJ (${nota.destinatarioDocumento}), não para a empresa.`);
  }
  if (nota.situacaoSefaz && nota.situacaoSefaz !== '100' && nota.situacaoSefaz !== '150') {
    avisos.push(`A nota não consta como autorizada no XML (situação ${nota.situacaoSefaz}).`);
  }
  if (!nota.protocolo) avisos.push('O XML não tem o protocolo de autorização (veio só a nota, sem o "nfeProc").');
  if (nota.tipoOperacao === '0') avisos.push('Para o fornecedor esta é uma nota de entrada (ex.: devolução), não uma venda.');
  if (nota.finalidade === '4') avisos.push('É uma nota de devolução.');
  const somaItens = nota.itens.reduce((s, i) => s + i.custoTotalCentavos, 0);
  if (Math.abs(somaItens - nota.totais.notaCentavos) > nota.itens.length) {
    avisos.push('A soma dos itens não bate com o total da nota: confira frete, descontos e impostos antes de lançar.');
  }
  return avisos;
}
