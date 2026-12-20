<!-- Fonte: https://doc.focusnfe.com.br/docs/operacoes-disponiveis-na-api -->

---
updatedAt: 2026-10-28T18:11:19.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Operações disponíveis na API

* # Operações da API de NF-e

  A API de NF-e (Nota Fiscal Eletrônica, modelo **55**) permite emitir, consultar, cancelar, corrigir e inutilizar notas em todos os estados do país, além de registrar os eventos fiscais vinculados ao documento.

  Diferente da NFC-e, a emissão da NF-e é **assíncrona por padrão**: a API confirma o recebimento e a nota segue em fila até ser autorizada pela SEFAZ. Quando o estado e a configuração da conta permitem, a emissão pode ser **síncrona**, com o resultado na mesma requisição. Para acompanhar o status até a autorização, use a consulta da nota ou os *webhooks*.

  Esta página lista as operações disponíveis, o que cada uma faz e quando usá-la. Para o detalhe de campos de cada requisição, consulte a página de referência da operação.

  <Callout icon="📘" theme="info">
    ### **Base de todas as chamadas**&#xD;

    As operações usam a URL base `https://api.focusnfe.com.br/v2/` (produção) ou `https://homologacao.focusnfe.com.br/v2/` (homologação), autenticação **HTTP Basic** com o token no usuário e a senha em branco, e corpo em **JSON** (exceto a importação, que recebe XML).
  </Callout>

  <Callout icon="📘" theme="info">
    ### **A referência completa de campos vive em outro lugar**&#xD;

    A NF-e versão 4.00 admite centenas de campos. A correspondência campo da API ↔ tag XML está em [campos.focusnfe.com.br/nfe](https://campos.focusnfe.com.br/nfe/NotaFiscalXML.html). Esta página cobre as **operações**, não o preenchimento da nota.
  </Callout>

  ## Emissão e ciclo de vida da nota

  **Emitir** — `POST /nfe?ref={ref}`. Recebe o *payload* da NF-e e inicia o envio para a SEFAZ. O `ref` (referência única no seu sistema) é obrigatório e é por ele que você consulta, cancela ou aplica eventos depois. Retorna **HTTP 202** com `status: processando_autorizacao` na emissão assíncrona, ou **HTTP 201** com `status: autorizado` quando a emissão é síncrona.

  **Consultar** — `GET /nfe/{ref}`. Retorna o status de processamento da nota, com os caminhos de download do XML e da **DANFe** (em `.pdf`) e os dados de eventos associados. Use `?completa=1` para incluir toda a requisição e o protocolo de autorização na resposta.

  **Cancelar** — `DELETE /nfe/{ref}`. Cancela uma NF-e já autorizada. O prazo-padrão é de **24 horas** após a emissão (alguns estados permitem mais) e exige o campo `justificativa` com **15 a 255 caracteres**.

  **Emitir Carta de Correção** — `POST /nfe/{ref}/carta_correcao`. Corrige erros da nota via CCe, com o campo `correcao` (**15 a 1000 caracteres**). Vale sempre a **última** correção enviada, até **20** por nota. Não corrige valores de imposto, dados que mudem remetente/destinatário, nem data de emissão/saída.

  **Enviar NF-e por email** — `POST /nfe/{ref}/email`. Envia a nota por email para os destinatários do campo `emails` (máximo **10**). O envio ocorre em segundo plano.

  ## Numeração

  **Inutilizar numeração** — `POST /nfe/inutilizacao`. Inutiliza uma faixa de números perante a SEFAZ. Em situação normal a API controla a numeração sozinha e esta operação não é necessária. Exige `cnpj`, `serie`, `numero_inicial`, `numero_final` e `justificativa` (mínimo **15 caracteres**).

  **Consultar inutilizações** — `GET /nfe/inutilizacoes`. Lista os XMLs de numerações inutilizadas. Filtra por `cnpj` ou `cpf` (um dos dois obrigatório), por data de recebimento e por faixa de números.

  <Callout icon="📘" theme="info">
    ### **Cancelar ≠ Inutilizar**&#xD;

    **Cancelar** desfaz uma nota que foi autorizada. **Inutilizar** descarta uma faixa de números que nunca gerou nota, para justificar o salto na sequência perante a SEFAZ.
  </Callout>

  ## Documentos e visualização

  **Importar NF-e** — `POST /nfe/importacao?ref={ref}`. Importa uma nota a partir do seu **XML** (corpo `application/xml`). Valida apenas o emitente, que precisa estar cadastrado para aceitar importações — **não exige certificado digital**. A nota importada fica disponível para cancelamento, carta de correção e demais operações. Se `ref` for omitido, usa a chave da nota.

  **Pré-visualização de DANFe** — `POST /nfe/danfe`. Gera uma DANFe de *preview* em PDF a partir dos dados da nota (JSON ou XML), **sem valor fiscal**. Serve para conferir o layout antes da emissão real.

  **DANFe Etiqueta HTML** — `GET /nfe/{ref}/danfe_etiqueta.html`. Renderiza a DANFe no formato etiqueta (simplificado) em HTML.

  **DANFe Etiqueta PDF** — `GET /nfe/{ref}/danfe_etiqueta.pdf`. Mesma etiqueta no formato PDF.

  ## Eventos vinculados à nota

  **Registrar Ator Interessado** — `POST /nfe/{ref}/ator_interessado`. Autoriza um transportador ou outra pessoa (`cnpj` ou `cpf`) a acessar o XML da NF-e. Só pode ser gerado em até **6 meses** após a autorização da nota.

  **Registrar Insucesso na Entrega** — `POST /nfe/{ref}/insucesso_entrega`. Registra que a entrega não ocorreu, com `data_tentativa_entrega`, `motivo_insucesso` (1 recebedor não encontrado, 2 recusa, 3 endereço inexistente, 4 outros — exige justificativa) e `hash_tentativa_entrega`.

  **Cancelar Insucesso na Entrega** — `DELETE /nfe/{ref}/insucesso_entrega`. Cancela o evento de insucesso registrado.

  **Emitir Evento** — `POST /nfe/{ref}/evento`. Registra um dos eventos fiscais da nota pelo campo `tipo_evento`. Inclui eventos ligados à Reforma Tributária (IBS/CBS), como `prorrogacao_suspensao_icms`, `liberacao_credito_presumido`, `importacao_sem_isencao_alc_zfm`, `ocorrencia_transporte_fornecedor`, `nao_fornecimento_pagamento_antecipado`, `atualizacao_previsao_entrega` e `destinacao_consumo_pessoal`.

  **Cancelar Evento** — `DELETE /nfe/{ref}/evento`. Cancela o último evento registrado do `tipo_evento` informado (quando o evento admite cancelamento).

  ## Conciliação Financeira (ECONF)

  Evento **facultativo** que demonstra a conformidade entre informações financeiras/meios de pagamento e o documento fiscal. Todas as operações são síncronas.

  **Registrar ECONF** — `POST /nfe/{ref}/econf`. Registra o evento com o array `detalhes_pagamento` (**1 a 100** itens; `forma_pagamento`, `valor_pagamento` e `data_pagamento` obrigatórios). Retorna o `numero_protocolo`.

  **Consultar ECONF** — `GET /nfe/{ref}/econf/{numero_protocolo}`. Consulta o evento pelo protocolo.

  **Cancelar ECONF** — `DELETE /nfe/{ref}/econf/{numero_protocolo}`. Cancela o evento. Com mais de um registro, cancele na ordem dos envios (do mais antigo ao mais recente).

  ## Webhooks

  **Solicitar reenvio de notificação** — `POST /nfe/{ref}/hook`. Reenvia a notificação da nota para todos os gatilhos (*webhooks*) cadastrados. Útil para testes ou para recuperar notificações perdidas.

  ## Resumo das operações

  | Operação                         | Método e rota                                | Para quê                                  |
  | -------------------------------- | -------------------------------------------- | ----------------------------------------- |
  | Emitir                           | `POST /nfe?ref={ref}`                        | Criar e enviar a nota para autorização    |
  | Consultar                        | `GET /nfe/{ref}`                             | Ver status, XML, DANFe e eventos          |
  | Cancelar                         | `DELETE /nfe/{ref}`                          | Cancelar nota autorizada (até 24h)        |
  | Carta de Correção                | `POST /nfe/{ref}/carta_correcao`             | Corrigir erros (CCe)                      |
  | Enviar por email                 | `POST /nfe/{ref}/email`                      | Enviar a nota por email (até 10)          |
  | Inutilizar numeração             | `POST /nfe/inutilizacao`                     | Descartar faixa de números não usada      |
  | Consultar inutilizações          | `GET /nfe/inutilizacoes`                     | Listar numerações inutilizadas            |
  | Importar NF-e                    | `POST /nfe/importacao?ref={ref}`             | Importar nota a partir do XML             |
  | Pré-visualização de DANFe        | `POST /nfe/danfe`                            | Gerar DANFe de preview (sem valor fiscal) |
  | DANFe Etiqueta HTML              | `GET /nfe/{ref}/danfe_etiqueta.html`         | Renderizar etiqueta em HTML               |
  | DANFe Etiqueta PDF               | `GET /nfe/{ref}/danfe_etiqueta.pdf`          | Renderizar etiqueta em PDF                |
  | Registrar Ator Interessado       | `POST /nfe/{ref}/ator_interessado`           | Autorizar acesso ao XML (até 6 meses)     |
  | Registrar Insucesso na Entrega   | `POST /nfe/{ref}/insucesso_entrega`          | Registrar entrega não realizada           |
  | Cancelar Insucesso na Entrega    | `DELETE /nfe/{ref}/insucesso_entrega`        | Cancelar o evento de insucesso            |
  | Emitir Evento                    | `POST /nfe/{ref}/evento`                     | Registrar evento fiscal (inclui IBS/CBS)  |
  | Cancelar Evento                  | `DELETE /nfe/{ref}/evento`                   | Cancelar o último evento registrado       |
  | Registrar ECONF                  | `POST /nfe/{ref}/econf`                      | Registrar conciliação financeira          |
  | Consultar ECONF                  | `GET /nfe/{ref}/econf/{numero_protocolo}`    | Consultar o evento de conciliação         |
  | Cancelar ECONF                   | `DELETE /nfe/{ref}/econf/{numero_protocolo}` | Cancelar o evento de conciliação          |
  | Solicitar reenvio de notificação | `POST /nfe/{ref}/hook`                       | Reenviar notificação aos webhooks         |

  ***

  *Fonte: documentação de referência da API de NF-e da Focus NFe (v2.0).*