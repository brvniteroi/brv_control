# BRV Niterói: perguntas para a contabilidade (25/11/2026)

Estamos trocando o sistema atual (SicWeb) por um sistema próprio, que vai emitir **NFC-e, NF-e e NFS-e** por um provedor de emissão.
A empresa é do Simples Nacional. Hoje a NFC-e sai pelo SicWeb (CFOP padrão 5.102, CSOSN 102) e a NFS-e é digitada no Emissor Nacional (nfse.gov.br).
Uma venda nossa costuma ter produtos e mão de obra juntos.

## A. Notas de serviço (NFS-e)
1. Qual **código de tributação nacional** e qual item da LC 116 usar em cada serviço?
   - instalação de ar-condicionado split e de janela (seria 14.06, 14.01 ou 7.02?);
   - manutenção preventiva, limpeza e manutenção mensal;
   - conserto: troca de capacitor, relé ou sensor, carga de gás e solda;
   - conserto de placa eletrônica e de equipamento levado para a nossa oficina;
   - passagem de tubulação e serviço de elétrica;
   - visita técnica e avaliação de placa;
   - PMOC (plano de manutenção);
   - aluguel de andaime cobrado do cliente (é serviço, locação ou não entra em nota de serviço?).
2. Qual a **alíquota de ISS** de cada um em Niterói? No Simples, o que vai informado na nota?
3. Serviço feito em **outro município** (São Gonçalo, Maricá, Rio): muda onde o ISS é devido?
4. Quando o cliente é **empresa**, há retenção de ISS ou de outro tributo? Como identificar?
5. É preciso informar CNAE ou código municipal na nota? Quais?

## B. Notas de produto (NFC-e e NF-e)
6. **Substituição tributária:** hoje o cadastro usa CSOSN 102. Algum dos nossos produtos deveria sair com **CSOSN 500 e CFOP 5.405**, com **CEST**?
   Os grupos principais, pelos 4 primeiros dígitos do NCM, são: 8415 (ar-condicionado e peças), 8414 (compressores), 8532 (capacitores), 8536 e 8544 (material elétrico e cabos),
   7411 e 7412 (tubos e conexões de cobre), 3917, 3904, 3925 e 3926 (plásticos: conduíte, canaleta, abraçadeira), 8205 (ferramentas), 9032 e 8543 (sensores, termostatos, controles).
7. Podem **revisar a lista de produtos** (NCM, CSOSN, CFOP e CEST)? Temos 720 produtos ativos e **160 estão sem NCM ou sem CSOSN**. Podemos mandar a planilha.
8. **PIS e Cofins:** há produto monofásico ou com outro tratamento que precise de código próprio na nota ou de separação na apuração do Simples?
9. Quando devemos emitir **NF-e** e quando basta **NFC-e**? (cliente com CNPJ, entrega no endereço do cliente, valor alto, venda para outro estado)
10. Na venda para empresa de outro estado ou para quem não é consumidor final, o que muda (CFOP, diferencial de alíquota)?

## C. Produto e serviço no mesmo trabalho
11. Na instalação cobramos **material e mão de obra separados**: hoje o material sai em nota de produto e a mão de obra em NFS-e. Está correto? Em algum serviço o material deve ir **dentro** da NFS-e?
12. Na manutenção, a **peça trocada** (capacitor, sensor, gás) vai em nota de produto à parte? E quando o preço do serviço já inclui a peça?
13. Material de consumo usado no serviço e não cobrado precisa de algum documento ou baixa?
14. Recebemos **sinal** antes do serviço: emite nota no sinal ou só na conclusão?

## D. Equipamento do cliente, garantia e devoluções
15. Equipamento ou placa do cliente que **vem para a oficina** e volta depois: precisa de nota de remessa e retorno? Quem emite quando o cliente é pessoa física e quando é empresa?
16. Transporte de equipamento e de material no carro até o cliente precisa de algum documento?
17. **Troca em garantia** de peça (nossa ou do fabricante): qual nota e qual CFOP?
18. **Devolução** de venda: qual o procedimento depois do prazo de cancelamento?

## E. Emissão pelo sistema novo
19. **Certificado digital:** o atual vence em **01/09/2027**. É **A1** (arquivo .pfx)? Quem tem o arquivo e a senha?
20. **CSC** da NFC-e (Sefaz-RJ): o que já usamos serve para o sistema novo ou devemos gerar outro?
21. Vocês já trabalham com algum **provedor de emissão** (Focus NFe ou outro)? Têm preferência ou restrição?
22. **Numeração e série:** o sistema novo deve usar uma série nova para NFC-e, NF-e e para a DPS da NFS-e, ou continuar a numeração atual?
23. **Reforma tributária (IBS e CBS):** a opção de enviar os novos tributos está desligada no SicWeb. Para uma empresa do Simples, o que já é obrigatório nas três notas, a partir de quando, e quais códigos usar? Há alguma decisão da empresa sobre o regime com prazo a vencer?
24. Há **rascunhos parados** no portal da NFS-e (3/09, 8/09, 27/10 e 18/11). Vocês sabem de algo que impeça a emissão nesses casos?

## F. O que a contabilidade precisa receber
25. Como querem receber os **XML** (e-mail, pasta compartilhada, acesso ao provedor) e com que frequência?
26. Precisam de **relatório mensal**? Quais colunas e em que formato (Excel, PDF)?
27. Precisam do **movimento financeiro** (caixa, bancos, cartões) ou só das notas?
28. Há algo do SicWeb que devemos **guardar ou exportar antes de desligá-lo** (XML antigos, inventário de estoque, livros)? Por quanto tempo?
29. Podemos fazer a **virada** em qualquer dia ou é melhor no início de um mês?

> **Mais urgentes** (travam o sistema): 1, 2, 6, 11, 19 e 23.

## Respostas recebidas (27/11/2026)

**1 (parte) e 23 (parte, só NFS-e).** Ver os dois PDFs "Parametrizacao NFS-e IBS-CBS" nesta pasta.
| Serviço | Tributação nacional | NBS | Indicador da operação |
|---|---|---|---|
| Instalação, desinstalação, reinstalação | 14.06.01 | 1.0106.32.00 (central/industrial: 1.2003.29.00) | 020201 (fixado no imóvel); 050101/050102 sem fixação |
| Manutenção, limpeza, preventiva, corretiva, recarga de gás | 14.01.01 | 1.0106.32.00 (não doméstico: 1.2001.60.00) | 050101 oficina; 050102 endereço de quem paga; 050103 do destinatário; 050104 outro; 020201 sistema central |
- **Visita técnica** para identificar o defeito, com ou sem conserto depois: 14.01.
- IBS/CBS na NFS-e: exigidos a partir de **01/01/2027** (até 31/12/2026 a nota vai sem); CST 000, cClassTrib 000001. Alíquotas CBS 0,9% / IBS 0,1% **não aplicar até confirmação**.

**2.** O emissor pede a **alíquota efetiva** do Simples; com RBT12 acima de R$ 180.000,00 é calculada no início de cada mês. **Notas de 12/2026: 7,97%.** Alíquota de ISS só importaria com retenção, que não ocorre na BRV.

**11 (e 12, em parte).** Está correto separar: peça/material em **nota de venda**, serviço em **nota de serviço** (imposto bem menor que tudo na nota de serviço). Continuar assim. **Evitar o termo "mão de obra"** (não permitido para empresa do Simples). Peças da manutenção (gás, capacitor, placa) não entram na NFS-e.

**23 (parte).** Sobre a opção dos novos tributos desligada no SicWeb: a BRV deve **verificar com o SicWeb**. Muitos sistemas estão deixando a opção desabilitada para empresas do Simples, porque a obrigatoriedade passa a valer em **01/01/2027**.

**9 (prática atual, informada pela BRV em 27/11/2026).** A BRV usa **NFC-e no balcão para PF e PJ**; só algumas empresas pedem NF-e.
- Conferido no Confaz em 27/11/2026: a proibição de NFC-e para CNPJ (Ajuste SINIEF 11/25) foi **revogada** pelo Ajuste 12/26 (DOU 09/04/2026).
- O **Ajuste SINIEF 23/26** (efeitos desde 05/10/2026) obriga **NF-e no lugar da NFC-e** nas vendas de varejo **que permitam ao comprador aproveitar crédito de ICMS**; a lei estadual pode impor condições (RJ não conferido). Confirmar com o contador se alcança as vendas da BRV (CSOSN 102 não dá crédito).

### O que ainda falta
- **1:** elétrica ou tubulação cobradas sozinhas; aluguel de andaime; conserto de placa eletrônica, inclusive avulsa de parceiro (é 14.01?); troca de suporte sem instalar o aparelho (14.01 ou 14.06?). PMOC: só perguntar se for cobrar à parte a elaboração do plano / responsabilidade técnica.
- **3:** confirmar (pela regra geral da LC 116, em 14.01 e 14.06 o ISS é de Niterói; se usarem 7.02, é do local da obra).
- **4:** retenção de outro tributo em venda para empresa (a de ISS não ocorre).
- **6** (urgente) e **7 a 10**.
- **11/12:** o PDF diz que peça vai em NF-e: no balcão ou para pessoa física pode ser NFC-e? Preço fechado (ex.: carga de gás): como dividir entre as duas notas?
- **13 a 18**, **19** (urgente), **20 a 22**, **24 a 29**.
- **Falar com o suporte do SicWeb:** se vai habilitar IBS/CBS na NFC-e e NF-e para o Simples a tempo de 01/01/2027 e o que configurar.
- **23** (urgente): códigos de IBS/CBS na NFC-e e NF-e; alíquotas das notas de 2027 (os PDFs citam as do ano-teste, que pela lei é 2026) e o que muda no Simples.
  - Decisão sobre o regime (conferido em 27/11/2026 na Receita/CGIBS): a opção pelo **regime regular** de IBS/CBS (fora do DAS) para jan-jun/2027 foi de 01/09 a **30/10/2026** (encerrada); quem optou pode cancelar de 03/11 a **20/12/2026**.
  - **A BRV não optou pelo regime regular** (informado pela BRV em 27/11/2026): não há nada a cancelar até 20/12. Confirmar com o contador: IBS/CBS ficam dentro do DAS em 2027, e o que precisa ir nas notas nesse caso?
- Quem calcula a alíquota efetiva todo mês e até que dia envia?
- **29:** a virada passou para **10/01/2027** (decisão da BRV em 27/11/2026). Há problema em trocar no meio do mês? Entre 01/01 e a virada as notas ainda saem pelo SicWeb e pelo Emissor Nacional.
- Há problema em, depois da virada, redigitar no SicWeb as vendas que precisam de NFC-e, só para emitir a nota?

---

## LISTA FINAL para enviar ao contador (02/12/2026)

Depois de ler o PGDAS-D de 10/2026 (`docs/130_EXT_102026.pdf`) saíram da lista: **3** (o ISS vai para Niterói), **8** (mercadorias declaradas sem ST/monofásica),
**2** (já respondida: alíquota efetiva do mês; sem retenção de ISS) e a parte de ISS da **4**. A **6** virou uma confirmação. Numeração nova abaixo.
Cada pergunta diz **por que precisamos** e **onde a resposta entra no sistema**.

### Urgentes (valem a partir de 01/01/2027, antes da virada de 10/01)

**1. IBS/CBS nas notas de 2027.** Como não optamos pelo regime regular (IBS/CBS ficam dentro do DAS), o que deve ir preenchido na NFC-e, NF-e e NFS-e a partir de 01/01/2027 (CST, cClassTrib, valores ou zero)? Em que dia isso passa a ser exigido para o Simples?
- *Por quê:* de 01/01 a 10/01 as notas ainda saem pelo SicWeb; precisamos dizer ao suporte dele o que configurar.
- *No sistema:* campos fiscais do item/nota no Control (CST e classificação) e a regra que bloqueia a emissão sem eles.

**2. NF-e ou NFC-e?** O Ajuste SINIEF 23/26 obriga NF-e nas vendas de varejo em que o comprador aproveita crédito de ICMS. Hoje emitimos NFC-e no balcão para PF e PJ. Venda de CSOSN 102 para empresa pode continuar em NFC-e? Quando a NF-e é obrigatória (entrega, valor, outro estado)?
- *Por quê:* define o tipo de nota de cada venda.
- *No sistema:* a venda escolhe o documento pelo cliente (PF/PJ), entrega e valor; sem a regra o vendedor teria de adivinhar.

**3. Certificado digital: RESOLVIDO (02/12/2026).** A BRV já tem o arquivo A1 (.pfx) e a senha; não precisa perguntar ao contador.
- *Falta só:* conferir a validade (`certutil -dump <arquivo>`; esperado 01/09/2027) e, na hora de emitir pelo Control, enviar o arquivo direto ao painel do provedor (nunca para projeto, banco ou e-mail). O aviso de vencimento entra no Dashboard.

**4. Alíquota efetiva do Simples (NFS-e): RESOLVIDO (02/12/2026).** A Romac calcula e envia no início de cada mês; não precisa perguntar.
- *Por quê:* o emissor exige a alíquota efetiva na nota (12/2026 = 7,97%).
- *No sistema:* cadastro "alíquota do mês" no Financeiro; a NFS-e do mês fica bloqueada até ele ser informado. Alguém da BRV digita o valor que a Romac mandar, no início do mês.

### NFS-e (notas de serviço)

**5. Códigos dos serviços que faltam.** Já temos instalação (14.06.01) e manutenção/visita (14.01.01). Faltam: elétrica ou tubulação cobradas sozinhas; aluguel de andaime; conserto de placa eletrônica (inclusive de parceiro); troca de suporte sem instalar o aparelho; elaboração do plano PMOC cobrada à parte.
- *Por quê:* cada serviço do catálogo precisa de um código.
- *No sistema:* hoje `catalog_items.service_code` é um campo livre; viram três campos (código de tributação nacional, NBS e indicador da operação) por serviço. Serviço sem código não emite.

**6. Retenção de outros tributos** (além do ISS) quando o cliente é empresa: existe? Como identificar?
- *Por quê:* a nota para empresa pode exigir informar retenção.
- *No sistema:* marcação no cadastro do cliente PJ e campo de retenção na NFS-e.

### NFC-e e NF-e (notas de produto)

**7. Confirmação:** todos os produtos ficam em **CSOSN 102 e CFOP 5.102**, sem substituição tributária nem CEST (como o PGDAS-D indica)?
- *Por quê:* evita erro em massa nos 720 produtos.
- *No sistema:* valor padrão do catálogo; produto fora do padrão precisaria de CSOSN/CEST próprios.

**8. Revisão da lista de produtos.** Mandamos a planilha: 160 produtos ativos estão sem NCM ou sem CSOSN. Podem revisar?
- *Por quê:* nota com NCM errado ou vazio é rejeitada.
- *No sistema:* o catálogo é corrigido uma vez e a emissão bloqueia item sem NCM.

**9. Venda para empresa de outro estado ou para quem não é consumidor final:** CFOP e diferencial de alíquota.
- *Por quê:* a regra muda CFOP e impostos.
- *No sistema:* cliente de outro estado usaria outro CFOP; precisamos saber se o caso existe.

### Produto e serviço no mesmo trabalho

**10. Peça e serviço na mesma venda.** A peça vai em nota de venda e o serviço em NFS-e. A peça pode ser NFC-e (balcão, pessoa física) ou tem de ser NF-e? Em **preço fechado** (ex.: carga de gás com serviço), como dividir o valor entre as duas notas?
- *Por quê:* o sistema vai emitir as duas notas de uma venda só.
- *No sistema:* a venda separa itens de produto e de serviço em duas notas; o preço fechado precisa de uma regra de divisão.

**11. Sinal.** Recebemos sinal antes do serviço: emite nota no sinal ou só na conclusão?
- *Por quê:* define quando a nota sai.
- *No sistema:* o sinal é um pagamento da venda; a nota sairia nele ou só na venda concluída.

**12. Material de consumo** usado no serviço e não cobrado: precisa de baixa ou documento?
- *Por quê:* afeta a baixa de estoque.
- *No sistema:* a baixa de estoque nas vendas ainda não existe; define se haverá "uso interno".

### Equipamento do cliente, garantia e devolução

**13. Oficina e placas.** Equipamento ou placa do cliente que vem para nossa bancada e volta: precisa de nota de remessa e retorno? Quem emite, para PF e PJ?
- *Por quê:* hoje só emitimos nota do serviço.
- *No sistema:* Oficina e Placas teriam um documento de remessa/retorno na entrada e na entrega.

**14. Transporte** de equipamento e material no carro até o cliente: precisa de documento?
- *Por quê:* regra de trânsito de mercadoria.
- *No sistema:* se precisar, a OS de campo gera o documento ao sair.

**15. Garantia.** Troca de peça em garantia (nossa ou do fabricante): qual nota e CFOP?
- *Por quê:* o retorno em garantia volta sem cobrança e a peça sai do estoque.
- *No sistema:* o retorno em garantia (Placas e OS) precisa de um tipo de operação sem cobrança.

**16. Devolução** depois do prazo de cancelamento da nota: qual o procedimento?
- *Por quê:* hoje o Control cancela a venda inteira com estorno.
- *No sistema:* depois do prazo, "Cancelar venda" teria de virar "Devolver" com nota de devolução.

### Emissão pelo sistema novo

**17. CSC da NFC-e (Sefaz-RJ):** o atual serve ou geramos outro?
**18. Provedor de emissão:** têm preferência ou restrição (Focus NFe ou outro)?
- *Por quê:* provedor e CSC são a base da emissão.
- *No sistema:* configuração do provedor; o CSC fica só no cofre dele.

**19. Série e numeração:** série nova para NFC-e, NF-e e NFS-e, ou continuar a atual?
- *Por quê:* evita número repetido entre SicWeb e Control.
- *No sistema:* a numeração fica no provedor.

**20. Rascunhos parados** no portal da NFS-e (3/09, 8/09, 27/10 e 18/11): impedem algo?
- *Por quê:* pendência pode atrapalhar a emissão nova.

### O que a contabilidade recebe

**21. XML:** como querem receber (e-mail, pasta, acesso ao provedor) e com que frequência?
- *Por quê:* XML não vai para o banco (regra de espaço).
- *No sistema:* o provedor guarda; o Control guarda número, situação e link; a entrega segue a resposta.

**22. Relatório mensal e financeiro:** quais colunas e formato (Excel, PDF)? Precisam também de caixa, bancos e cartões ou só das notas?
- *Por quê:* a conciliação do Simples depende do que vocês usam.
- *No sistema:* o fechamento mensal (vendido, com nota, sem nota) sai no formato pedido; Visão geral e Movimentos já têm o financeiro.

**23. SicWeb:** há algo para guardar ou exportar antes de desligar (XML antigos, inventário, livros)? Por quanto tempo?
- *Por quê:* o SicWeb deixa de ser usado em 01/01/2027 (data mudada em 19/12/2026).
- *No sistema:* o histórico de vendas já foi importado; XML e livros precisam de cópia à parte.

**24. Virada em 01/01/2027** (mudada de 10/01 em 19/12/2026; importação no fim do dia 31/12): há problema? Enquanto a NFC-e/NF-e do Control não estiver em produção, **redigitar** no SicWeb as vendas só para emitir a nota é aceitável?
- *Por quê:* fixa o calendário de dezembro.
- *No sistema:* a data decide a função `virada_sicweb()` e o relatório de vendas.

## Conferência com duas NFS-e reais (19/12/2026)

O usuário mandou duas NFS-e emitidas pelo Emissor Nacional em 16 e 17/12/2026 (uma para pessoa física, outra para jurídica; os PDFs ficam fora do git).
Elas **não batem** com a parametrização de 27/11 em um ponto. Perguntar ao contador:

**25. NBS da manutenção:** as duas notas (reparo de placa da condensadora e manutenção preventiva de splits) saíram com **14.01.01 e NBS 1.2001.89.00**.
A parametrização de 27/11 diz **NBS 1.0106.32.00** (doméstico) ou **1.2001.60.00** (não doméstico). Qual vale em 2027? O NBS escolhe o indicador da
operação e a classificação do IBS/CBS, então precisa estar certo antes de 01/01/2027.
- *No sistema:* o catálogo foi pré-preenchido com 1.0106.32.00 (pela parametrização). Se a resposta for outra, troca-se em lote.

**26. Código de tributação municipal:** as notas mostram **14.01.01 / 001** (o "001" é o código municipal de Niterói). Para a instalação (14.06.01), qual é o
código municipal? O Emissor Nacional escolhe sozinho ou é preciso informar?
- *No sistema:* hoje o código municipal não é enviado. Se a prefeitura exigir, entra um campo por serviço no catálogo.

**27. Série da DPS:** o emissor web usa a série **70000** (DPS 245 e 249 em dez/2026). O sistema vai usar a série **1**, com numeração própria. A NFS-e
(279, 280...) continua uma sequência só, dada pelo Emissor Nacional. Há algum problema?

**28. Nota parcelada:** a nota da igreja diz "Parcela 1 de 3": um contrato vira uma NFS-e por parcela? O sistema emite uma NFS-e por venda (lançar uma venda
por parcela resolve, se for o caso).

## NFC-e e NF-e pelo sistema (19/12/2026)

O sistema já monta a NFC-e e a NF-e pela Focus NFe (falta testar em homologação). Valores que usamos e precisam de confirmação:

**29. CST de PIS e COFINS** na NFC-e/NF-e do Simples: o sistema manda **49** (outras operações de saída). Está certo ou é outro (ex.: 99)?

**30. IBS/CBS nos produtos:** a partir de quando a NFC-e/NF-e do Simples precisa levar IBS/CBS (o sistema está com **01/03/2027**)? Qual CST, cClassTrib e
quais alíquotas de teste (CBS, IBS estadual, IBS municipal) usar em 2027?
- *No sistema:* data e alíquotas ficam na Configuração fiscal; sem as alíquotas, a nota com IBS/CBS não sai.

**31. Série da NFC-e e da NF-e:** quais séries o SicWeb usa hoje? A nota do Control precisa de **série diferente** (para não repetir número), e o CSC de
produção da NFC-e precisa ser gerado na SEFAZ-RJ. Quem faz e quando?

**32. Venda para outro estado:** o sistema bloqueia NF-e para cliente fora do RJ (CFOP 6xxx e DIFAL não estão prontos). Isso acontece na BRV? Se sim, como emitir?

**33. Natureza da operação e consumidor final:** "Venda de mercadoria", consumidor final = sim e comprador presente em toda nota. Venda para empresa
que revende (não consumidor final) acontece?

**34. Parte não paga da venda:** a nota informa o que falta pagar como "a receber" (forma 99, pagamento a prazo). Está certo?

**35. NFS-e sem tomador identificado:** na venda de balcão (consumidor final, sem cadastro) o sistema emite a NFS-e com "Tomador não identificado"
(sem CPF/CNPJ). O leiaute nacional permite e a nota de teste saiu autorizada em 19/12/2026 (NFS-e nº 2, homologação). A BRV pode emitir assim para
pessoa física, ou o contador prefere que toda NFS-e tenha CPF/CNPJ?
- *No sistema:* hoje a tela só avisa ("o tomador fica como não identificado"). Se o contador preferir, a NFS-e passa a ser bloqueada sem CPF/CNPJ.

**36. Valores de IBS/CBS na NFS-e:** na NFS-e de teste (homologação, 19/12/2026, manutenção de R$ 324,80, CST 000 / cClassTrib 000001) o Sistema
Nacional calculou **CBS 11,20% (R$ 36,38)** e **IBS 0,05% estadual + 0,05% municipal (R$ 0,32)**. O sistema da BRV só informa CST e cClassTrib: as
alíquotas vêm do Sistema Nacional. Para o Simples Nacional, esses valores são só informativos (o imposto segue no DAS) e é isso que deve aparecer em
2027? O cliente paga só o valor do serviço (R$ 324,80)?

## Catálogo de produtos (20/12/2026)

**37. Item genérico "Ferragens":** usamos um item só, "Ferragens", para miudezas compradas avulsas na hora do serviço (parafusos, buchas, pedaços de
barra) e cobradas num valor total. Na nota de produto (NFC-e/NF-e) ele vai com o NCM **7318.12.00** (o mesmo dos nossos kits de parafusos). Pode ser
assim, com um NCM só para o item genérico, ou precisamos lançar cada peça separada com o seu NCM?
- *No sistema:* o NCM já está gravado no item; se o contador pedir outro jeito, troca-se no Catálogo.

## Mensagens de 29/12/2026: IBS/CBS a partir de 01/03/2027 (a enviar)

Escritas depois do comunicado da Receita e do Comitê Gestor do IBS de 24/12/2026 (resumo no `CLAUDE.md`). Atualizam as perguntas 30 e 36.
Ao receber as respostas, registrar aqui.

### Para o contador

**Assunto: IBS/CBS nas notas da BRV a partir de 01/03/2027**

Olá, tudo bem?

A Receita e o Comitê Gestor do IBS informaram, em comunicado de 24/12/2026, que as empresas do Simples que não optaram pelo regime regular não precisam destacar IBS e CBS nas notas até 28/02/2027. A BRV não fez essa opção. Por isso, ajustamos nosso sistema para informar IBS/CBS somente a partir de 01/03/2027, inclusive na NFS-e.

Para prepararmos as notas de março, preciso da sua ajuda:

1. Você confirma que a BRV pode emitir todas as notas de janeiro e fevereiro sem IBS/CBS?
2. Nas NF-e e NFC-e, qual código de atividade do Simples (cAtivSN) devemos usar? Entendemos que é o 01, revenda de mercadorias (Anexo I), para todos os produtos. Está certo?
3. Na NFS-e, qual código de atividade (cAtvSN) devemos usar para instalação (14.06.01) e para manutenção (14.01.01)? Entendemos que é o 7, serviços com ISS tributados pelo Anexo III. Está certo?
4. As notas vão pedir a alíquota efetiva do IBS e a da CBS dentro do Simples. Você pode nos enviar as duas todo mês, separadas para produtos (Anexo I) e serviços (Anexo III)? Até que dia do mês conseguimos recebê-las?
5. O CST 000 e o cClassTrib 000001 continuam corretos para os nossos produtos e serviços?

Se puder, me responda até o fim de janeiro, para termos fevereiro para os testes.

Obrigado,
BRV Niterói

### Para o suporte da Focus NFe

**Assunto: Campos do Simples Nacional (IBS/CBS) na NFS-e Nacional e na NF-e/NFC-e**

Olá,

Somos uma empresa do Simples Nacional (ME/EPP), sem opção pelo regime regular do IBS/CBS, e usamos a API de vocês para NFS-e Nacional, NF-e e NFC-e. Estamos nos preparando para a obrigatoriedade de 01/03/2027 e temos estas dúvidas:

**NFS-e Nacional (NT 009)**

1. Não encontramos na documentação os campos `regApIBSCBSSN`, `cAtvSN`, `vReceitaBrutaSN` e o grupo `gTribSN`. Eles já são aceitos pela API? Se sim, com quais nomes? Se não, qual é a previsão, em homologação e em produção?
2. A alíquota efetiva e os valores de IBS e CBS do Simples deverão ser enviados por nós ou serão calculados por vocês ou pelo Sistema Nacional?

**NF-e e NFC-e (NT 2026.005)**

3. Para o nosso caso, basta enviar em cada item `codigo_atividade_simples_nacional`, `ibs_aliquota_simples_nacional`, `ibs_valor_simples_nacional`, `cbs_aliquota_simples_nacional` e `cbs_valor_simples_nacional`, sem os campos do grupo comum (`gIBSCBS`)?
4. Nesse caso, `ibs_cbs_situacao_tributaria` e `ibs_cbs_classificacao_tributaria` continuam sendo enviados?
5. Esses campos já podem ser testados em homologação, tanto na NF-e quanto na NFC-e?

Se tiverem um exemplo de JSON de cada documento para o Simples Nacional, ajudaria muito.

Obrigado,
BRV Niterói
