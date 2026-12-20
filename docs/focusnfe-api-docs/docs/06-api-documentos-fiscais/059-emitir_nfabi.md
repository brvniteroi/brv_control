<!-- Fonte: https://doc.focusnfe.com.br/reference/emitir_nfabi -->

---
updatedAt: 2026-12-03T21:56:39.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Emitir

Cria uma NFe ABI e a envia para processamento.

O envio é **síncrono**: na maioria dos casos a NFe ABI é autorizada ou rejeitada na mesma requisição (status HTTP 201). Se o autorizador não responder a tempo, a requisição é aceita para processamento (status HTTP 202) e o resultado deve ser obtido pela operação de consulta. A resposta contém o mesmo formato da operação de consulta.

Abaixo você poderá verificar uma listagem dos principais campos disponíveis. Para verificar a listagem completa de campos veja o link a seguir.

[Documentação completa de campos da NF-e ABI](https://campos.focusnfe.com.br/nfabi/NotaFiscalAbiXML.html)


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "NFe ABI",
    "version": "2.0.0",
    "contact": {
      "name": "Focus NFe Suporte",
      "email": "suporte@focusnfe.com.br"
    },
    "license": {
      "name": "Proprietary",
      "url": "https://focusnfe.com.br"
    }
  },
  "servers": [
    {
      "url": "https://api.focusnfe.com.br/v2",
      "description": "Servidor de Produção"
    },
    {
      "url": "https://homologacao.focusnfe.com.br/v2",
      "description": "Servidor de Homologação"
    }
  ],
  "security": [
    {
      "BasicAuth": []
    }
  ],
  "tags": [
    {
      "name": "NFe ABI",
      "description": "Operações relacionadas à Nota Fiscal Eletrônica de Alienação de Bens Imóveis (NFe ABI), modelo 77, utilizada para documentar operações de alienação de bens imóveis. A NFe ABI possui um ambiente nacional único."
    }
  ],
  "paths": {
    "/nfabi": {
      "post": {
        "tags": [
          "NFe ABI"
        ],
        "summary": "Emitir",
        "description": "Cria uma NFe ABI e a envia para processamento.\n\nO envio é **síncrono**: na maioria dos casos a NFe ABI é autorizada ou rejeitada na mesma requisição (status HTTP 201). Se o autorizador não responder a tempo, a requisição é aceita para processamento (status HTTP 202) e o resultado deve ser obtido pela operação de consulta. A resposta contém o mesmo formato da operação de consulta.\n\nAbaixo você poderá verificar uma listagem dos principais campos disponíveis. Para verificar a listagem completa de campos veja o link a seguir.\n\n[Documentação completa de campos da NF-e ABI](https://campos.focusnfe.com.br/nfabi/NotaFiscalAbiXML.html)\n",
        "operationId": "emitir_nfabi",
        "parameters": [
          {
            "name": "ref",
            "in": "query",
            "required": true,
            "description": "Referência única da NFe ABI",
            "schema": {
              "type": "string",
              "example": "123456"
            }
          },
          {
            "name": "contingencia",
            "in": "query",
            "required": false,
            "description": "Informe `1` para emitir em contingência offline. A NFe ABI é gerada e retornada na hora com status `autorizado`, `contingencia_offline: true` e `contingencia_offline_efetivada: false`; a transmissão ao Ambiente Nacional é feita depois, automaticamente. A data e a justificativa de entrada em contingência (`data_entrada_contingencia` e `motivo_entrada_contingencia`) são preenchidas pela API quando não informadas.",
            "schema": {
              "type": "string",
              "enum": [
                "1"
              ]
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/NfabiRequest"
              },
              "examples": {
                "NFe ABI": {
                  "$ref": "#/components/examples/NfabiRequest"
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Recurso criado com sucesso",
            "content": {
              "application/json": {
                "schema": {
                  "oneOf": [
                    {
                      "$ref": "#/components/schemas/NfabiResponseAutorizada"
                    },
                    {
                      "$ref": "#/components/schemas/NfabiErroAutorizacaoResponse"
                    }
                  ]
                },
                "examples": {
                  "Autorizada": {
                    "$ref": "#/components/examples/NfabiResponseAutorizada"
                  },
                  "Autorizada em contingência offline": {
                    "$ref": "#/components/examples/NfabiResponseContingencia"
                  },
                  "Erro autorização": {
                    "$ref": "#/components/examples/NfabiErroAutorizacaoResponse"
                  }
                }
              }
            }
          },
          "202": {
            "description": "Requisição aceita para processamento",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/NfabiResponseProcessando"
                },
                "examples": {
                  "Processando autorização": {
                    "$ref": "#/components/examples/NfabiResponseProcessando"
                  }
                }
              }
            }
          },
          "400": {
            "description": "Empresa não habilitada para emissão de NFe ABI",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                },
                "example": {
                  "codigo": "empresa_nao_habilitada",
                  "mensagem": "Empresa ainda não habilitada para emissão de NF-e ABI, por favor contate o suporte técnico."
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "403": {
            "description": "Ação não permitida",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                },
                "example": {
                  "codigo": "permissao_negada",
                  "mensagem": "CNPJ do emitente não autorizado."
                }
              }
            }
          },
          "409": {
            "description": "Já existe uma NFe ABI autorizada ou em processamento com a mesma referência",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                },
                "examples": {
                  "Já autorizada": {
                    "value": {
                      "codigo": "nfabi_ja_autorizada",
                      "mensagem": "Já existe uma NF-e ABI autorizada utilizando esta referência. Por favor, tente emitir utilizando outra referência."
                    }
                  },
                  "Em processamento": {
                    "value": {
                      "codigo": "nfabi_em_processamento",
                      "mensagem": "Já existe uma NF-e ABI utilizando a referência 123456 em processamento"
                    }
                  }
                }
              }
            }
          },
          "415": {
            "description": "Corpo da requisição vazio ou JSON inválido.",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                },
                "example": {
                  "codigo": "formato_invalido",
                  "mensagem": "Recebida requisição vazia quando eram esperados dados"
                }
              }
            }
          },
          "422": {
            "description": "Erro de validação do XML gerado contra o schema oficial. A mensagem descreve o campo inválido.",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                }
              }
            }
          }
        }
      }
    }
  },
  "components": {
    "securitySchemes": {
      "BasicAuth": {
        "type": "http",
        "scheme": "basic",
        "description": "Autenticação com usuário e senha (HTTP Basic). O usuário é o token da API e a senha deve ser deixada em branco."
      }
    },
    "responses": {
      "AccessDenied": {
        "description": "Não autorizado",
        "content": {
          "text/html": {
            "schema": {
              "type": "string",
              "example": "HTTP Basic: Access denied"
            }
          }
        }
      }
    },
    "schemas": {
      "NfabiRequest": {
        "title": "Campos de envio",
        "type": "object",
        "required": [
          "cnpj_emitente",
          "nome_emitente",
          "logradouro_emitente",
          "numero_emitente",
          "uf_emitente",
          "tipo_emitente",
          "modalidade_operacao",
          "natureza_operacao",
          "transmitentes",
          "adquirentes",
          "imovel_tipo",
          "imovel_especie",
          "imovel_logradouro",
          "imovel_numero_endereco",
          "imovel_codigo_municipio",
          "imovel_municipio",
          "imovel_uf",
          "percentual_transmissao_imovel",
          "valor_total_operacao",
          "incorporacao_lote_indicador",
          "tipo_instrumento",
          "data_instrumento",
          "ibs_cbs_situacao_tributaria",
          "ibs_cbs_classificacao_tributaria",
          "cnpj_responsavel_tecnico",
          "contato_responsavel_tecnico",
          "email_responsavel_tecnico",
          "telefone_responsavel_tecnico"
        ],
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente (sem pontuação; aceita CNPJ alfanumérico). Identifica a empresa cadastrada no Focus NFe que está emitindo a NFe ABI.",
            "example": "12345678000123"
          },
          "nome_emitente": {
            "type": "string",
            "description": "Razão social ou nome do emitente (2 a 60 caracteres). Em homologação é substituído pelo texto exigido pelo Ambiente Nacional.",
            "example": "EMPRESA LTDA"
          },
          "nome_fantasia_emitente": {
            "type": "string",
            "description": "Nome fantasia do emitente.",
            "example": "EMPRESA"
          },
          "tipo_emitente": {
            "type": "string",
            "description": "Tipo do emitente, conforme tabela oficial tpEmit (01 a 10 ou 99).",
            "example": "01"
          },
          "logradouro_emitente": {
            "type": "string",
            "description": "Logradouro do endereço do emitente.",
            "example": "Rua das Flores"
          },
          "numero_emitente": {
            "type": "string",
            "description": "Número do endereço do emitente.",
            "example": "123"
          },
          "complemento_emitente": {
            "type": "string",
            "description": "Complemento do endereço do emitente.",
            "example": "Sala 1"
          },
          "bairro_emitente": {
            "type": "string",
            "description": "Bairro do endereço do emitente.",
            "example": "Centro"
          },
          "codigo_municipio_emitente": {
            "type": "string",
            "description": "Código IBGE do município do emitente (7 dígitos). Informe o código ou o nome do município; o outro é preenchido automaticamente.",
            "example": "2611606"
          },
          "municipio_emitente": {
            "type": "string",
            "description": "Nome do município do emitente. Informe o nome ou o código do município; o outro é preenchido automaticamente.",
            "example": "Recife"
          },
          "uf_emitente": {
            "type": "string",
            "description": "Sigla da UF do emitente. Também é usada para localizar a empresa emitente.",
            "example": "PE"
          },
          "cep_emitente": {
            "type": "string",
            "description": "CEP do endereço do emitente (8 dígitos).",
            "example": "50010000"
          },
          "codigo_pais_emitente": {
            "type": "string",
            "description": "Código do país do emitente (tabela BACEN; 1058=Brasil).",
            "example": "1058"
          },
          "nome_pais_emitente": {
            "type": "string",
            "description": "Nome do país do emitente.",
            "example": "Brasil"
          },
          "telefone_emitente": {
            "type": "string",
            "description": "Telefone do emitente (7 a 12 dígitos).",
            "example": "8132724444"
          },
          "modalidade_operacao": {
            "type": "string",
            "description": "Modalidade da operação, conforme tabela oficial (2 dígitos).",
            "example": "01"
          },
          "natureza_operacao": {
            "type": "string",
            "description": "Natureza da operação, conforme tabela oficial (2 dígitos).",
            "example": "01"
          },
          "detalhamento_operacao": {
            "type": "string",
            "description": "Detalhamento da operação, conforme tabela oficial (2 dígitos).",
            "example": "02"
          },
          "finalidade": {
            "type": "string",
            "description": "Finalidade de emissão. 1=Normal, 2=Substituição. Padrão 1.",
            "enum": [
              "1",
              "2"
            ],
            "example": "1"
          },
          "tipo_impressao": {
            "type": "string",
            "description": "Formato de impressão do DANFE-ABI. 0=Sem geração de DANFE-ABI, 1=Retrato, 2=Paisagem. Padrão 1.",
            "enum": [
              "0",
              "1",
              "2"
            ],
            "example": "1"
          },
          "serie": {
            "type": "string",
            "description": "Série do documento fiscal. Se não informada, será atribuída automaticamente.",
            "example": "1"
          },
          "numero": {
            "type": "string",
            "description": "Número do documento fiscal. Se não informado, será atribuído automaticamente.",
            "example": "1"
          },
          "data_entrada_contingencia": {
            "type": "string",
            "description": "Data e hora da entrada em contingência (formato AAAA-MM-DDThh:mm:ss±hh:mm). Usada apenas na emissão em contingência offline; se não informada, a API usa a data de emissão.",
            "example": "2026-11-10T10:00:00-03:00"
          },
          "motivo_entrada_contingencia": {
            "type": "string",
            "description": "Justificativa da entrada em contingência (15 a 256 caracteres). Usada apenas na emissão em contingência offline; se não informada, a API usa um motivo padrão."
          },
          "notas_referenciadas": {
            "type": "array",
            "description": "NFe ABI referenciadas (0 a 500).",
            "items": {
              "$ref": "#/components/schemas/NotaReferenciada"
            }
          },
          "transmitentes": {
            "type": "array",
            "description": "Transmitentes (vendedores/alienantes) do bem imóvel (1 a 99).",
            "items": {
              "$ref": "#/components/schemas/Transmitente"
            }
          },
          "adquirentes": {
            "type": "array",
            "description": "Adquirentes (compradores) do bem imóvel (1 a 99).",
            "items": {
              "$ref": "#/components/schemas/Adquirente"
            }
          },
          "imovel_tipo": {
            "type": "string",
            "description": "Tipo do imóvel. 1=Urbano, 2=Rural.",
            "enum": [
              "1",
              "2"
            ],
            "example": "1"
          },
          "imovel_cib": {
            "type": "string",
            "description": "Código de Cadastro Imobiliário Brasileiro (CIB), de 2 a 60 caracteres.",
            "example": "1234567-8"
          },
          "imovel_indicador_iptu": {
            "type": "string",
            "description": "Indicador de existência de IPTU. 0=Não, 1=Sim.",
            "enum": [
              "0",
              "1"
            ],
            "example": "1"
          },
          "imovel_numero_iptu": {
            "type": "string",
            "description": "Número da inscrição do IPTU.",
            "example": "0001234567"
          },
          "imovel_indicador_incra": {
            "type": "string",
            "description": "Indicador de existência de registro no INCRA. 0=Não, 1=Sim.",
            "enum": [
              "0",
              "1"
            ],
            "example": "0"
          },
          "imovel_numero_incra": {
            "type": "string",
            "description": "Número do registro no INCRA."
          },
          "imovel_especie": {
            "type": "string",
            "description": "Espécie do imóvel, conforme tabela oficial (2 dígitos). Por exemplo, 01=Terreno, 02=Casa.",
            "example": "03"
          },
          "imovel_especie_outros": {
            "type": "string",
            "description": "Descrição da espécie quando imovel_especie=99 (Outros)."
          },
          "imovel_enquadramento": {
            "type": "string",
            "description": "Enquadramento do imóvel, conforme tabela oficial (2 dígitos).",
            "example": "02"
          },
          "imovel_logradouro": {
            "type": "string",
            "description": "Logradouro do endereço do imóvel.",
            "example": "Avenida Conselheiro Aguiar"
          },
          "imovel_numero_endereco": {
            "type": "string",
            "description": "Número do endereço do imóvel.",
            "example": "2000"
          },
          "imovel_complemento": {
            "type": "string",
            "description": "Complemento do endereço do imóvel.",
            "example": "Apto 501"
          },
          "imovel_bairro": {
            "type": "string",
            "description": "Bairro do endereço do imóvel.",
            "example": "Boa Viagem"
          },
          "imovel_codigo_municipio": {
            "type": "string",
            "description": "Código IBGE do município do imóvel (7 dígitos).",
            "example": "2611606"
          },
          "imovel_municipio": {
            "type": "string",
            "description": "Nome do município do imóvel.",
            "example": "Recife"
          },
          "imovel_uf": {
            "type": "string",
            "description": "Sigla da UF do imóvel.",
            "example": "PE"
          },
          "imovel_cep": {
            "type": "string",
            "description": "CEP do endereço do imóvel (8 dígitos).",
            "example": "51111000"
          },
          "imovel_codigo_pais": {
            "type": "string",
            "description": "Código do país do imóvel (tabela BACEN; 1058=Brasil).",
            "example": "1058"
          },
          "imovel_nome_pais": {
            "type": "string",
            "description": "Nome do país do imóvel.",
            "example": "Brasil"
          },
          "imovel_telefone": {
            "type": "string",
            "description": "Telefone de contato do imóvel (7 a 12 dígitos)."
          },
          "imovel_observacao_local": {
            "type": "string",
            "description": "Observação sobre a localização do imóvel (2 a 200 caracteres)."
          },
          "imovel_area_total": {
            "type": "string",
            "description": "Área total do imóvel.",
            "example": "95.00"
          },
          "imovel_unidade_area_total": {
            "type": "string",
            "description": "Unidade da área total. m2 ou ha.",
            "example": "m2"
          },
          "imovel_cartorio_registro": {
            "type": "string",
            "description": "Cartório de registro do imóvel.",
            "example": "1 OFICIO DE REGISTRO DE IMOVEIS DE RECIFE"
          },
          "imovel_matricula_transcricao": {
            "type": "string",
            "description": "Número da matrícula ou transcrição.",
            "example": "45678"
          },
          "autorizados_download_xml": {
            "type": "array",
            "description": "Autorizados a acessar o XML da NFe ABI (0 a 10).",
            "items": {
              "$ref": "#/components/schemas/AutorizadoDownloadXml"
            }
          },
          "percentual_transmissao_imovel": {
            "type": "string",
            "description": "Percentual de transmissão do imóvel (até 4 casas decimais). Exigido pelo Ambiente Nacional.",
            "example": "100.0000"
          },
          "valor_total_operacao": {
            "type": "string",
            "description": "Valor total da operação.",
            "example": "500000.00"
          },
          "indicador_torna": {
            "type": "string",
            "description": "Indicador de existência de torna. 0=Não, 1=Sim. Informar somente quando houver torna; quando não houver, omitir o campo (o Ambiente Nacional rejeita a presença do indicador sem torna).",
            "enum": [
              "0",
              "1"
            ],
            "example": "1"
          },
          "valor_torna": {
            "type": "string",
            "description": "Valor da torna. Obrigatório quando houver torna."
          },
          "torna_imoveis": {
            "type": "array",
            "description": "Imóveis dados em torna (1 a 30). Obrigatório quando houver torna.",
            "items": {
              "$ref": "#/components/schemas/ImovelTorna"
            }
          },
          "incorporacao_lote_indicador": {
            "type": "string",
            "description": "Indicador de venda inicial de lote ou imóvel na planta (incorporação/loteamento/desmembramento). 0=Não, 1=Sim. Exigido pelo Ambiente Nacional.",
            "enum": [
              "0",
              "1"
            ],
            "example": "0"
          },
          "incorporacao_lote_cnpj_incorporadora": {
            "type": "string",
            "description": "CNPJ da empresa incorporadora/imobiliária (sem pontuação; aceita CNPJ alfanumérico)."
          },
          "incorporacao_lote_cib_obra": {
            "type": "string",
            "description": "Código CIB da obra."
          },
          "reducao_ajuste_imovel_valor_inicial": {
            "type": "string",
            "description": "Valor inicial do imóvel."
          },
          "reducao_ajuste_imovel_valor_itbi": {
            "type": "string",
            "description": "Valor do ITBI."
          },
          "reducao_ajuste_imovel_valor_laudemio": {
            "type": "string",
            "description": "Valor do laudêmio."
          },
          "reducao_ajuste_imovel_valor_contrapartida": {
            "type": "string",
            "description": "Valor da contrapartida."
          },
          "reducao_ajuste_imovel_valor_reducao": {
            "type": "string",
            "description": "Valor total da redução/ajuste do imóvel. Obrigatório quando informado o grupo de redução/ajuste do imóvel."
          },
          "indicador_reducao_social": {
            "type": "string",
            "description": "Indicador de redução social. 0=Não, 1=Sim.",
            "enum": [
              "0",
              "1"
            ],
            "example": "0"
          },
          "valor_reducao_social": {
            "type": "string",
            "description": "Valor da redução social."
          },
          "tipo_instrumento": {
            "type": "string",
            "description": "Tipo do instrumento, conforme tabela oficial (2 dígitos). Por exemplo, 01=Contrato particular, 99=Outros.",
            "example": "03"
          },
          "descricao_instrumento_outros": {
            "type": "string",
            "description": "Descrição do instrumento quando tipo_instrumento=99 (Outros)."
          },
          "data_instrumento": {
            "type": "string",
            "description": "Data do instrumento. Formato AAAA-MM-DD.",
            "example": "2026-10-20"
          },
          "indicador_intermediacao": {
            "type": "string",
            "description": "Indicador de intermediação/corretagem. 0=Não, 1=Sim.",
            "enum": [
              "0",
              "1"
            ],
            "example": "1"
          },
          "intermediarios": {
            "type": "array",
            "description": "Intermediários/corretores da operação (0 a 99).",
            "items": {
              "$ref": "#/components/schemas/Intermediario"
            }
          },
          "tipo_ente_governamental": {
            "type": "string",
            "description": "Tipo do ente governamental (1 a 4). Obrigatório em compra governamental."
          },
          "perc_reducao_aliquota_compra_governamental": {
            "type": "string",
            "description": "Percentual de redutor da alíquota em compra governamental (até 4 casas decimais). Obrigatório em compra governamental."
          },
          "tipo_operacao_governamental": {
            "type": "string",
            "description": "Tipo de operação governamental (1 a 2). Obrigatório em compra governamental."
          },
          "ibs_cbs_situacao_tributaria": {
            "type": "string",
            "description": "Código de Situação Tributária (CST) do IBS/CBS (3 dígitos).",
            "example": "200"
          },
          "ibs_cbs_classificacao_tributaria": {
            "type": "string",
            "description": "Código de Classificação Tributária (cClassTrib), 6 dígitos. Deve ser um código aplicável à NFe ABI (coluna indNFeABI=1 da tabela oficial de cClassTrib), por exemplo 200046 (Operações com bens imóveis). O grupo de pagamento (pagamentos_imovel/pagamentos_incorporacao) é proibido quando o cClassTrib não admite pagamento na NFe ABI (rejeição 860).",
            "example": "200046"
          },
          "ibs_cbs_valor_operacao_individual": {
            "type": "string",
            "description": "Valor da operação individual. Obrigatório quando informado o grupo IBS/CBS.",
            "example": "500000.00"
          },
          "ibs_cbs_valor_torna_individual": {
            "type": "string",
            "description": "Valor da torna individual."
          },
          "ibs_cbs_valor_reducao_ajuste_individual": {
            "type": "string",
            "description": "Valor da redução/ajuste individual."
          },
          "ibs_cbs_valor_reducao_social_individual": {
            "type": "string",
            "description": "Valor da redução social individual."
          },
          "ibs_cbs_base_calculo": {
            "type": "string",
            "description": "Base de cálculo do IBS/CBS. Ao informá-la, o grupo IBS/CBS é enviado e passam a ser obrigatórios ibs_cbs_valor_operacao_individual e os campos de alíquota, percentual de redução, alíquota efetiva e valor de ibs_uf, ibs_mun e cbs. O grupo de totais da NFe ABI é calculado automaticamente a partir desses valores.",
            "example": "500000.00"
          },
          "ibs_uf_aliquota": {
            "type": "string",
            "description": "Alíquota do IBS da UF (até 4 casas decimais). Obrigatório quando informado o grupo IBS/CBS.",
            "example": "0.1000"
          },
          "ibs_uf_percentual_reducao_aliquota": {
            "type": "string",
            "description": "Percentual de redução da alíquota do IBS da UF (até 4 casas decimais). Obrigatório quando informado o grupo IBS/CBS.",
            "example": "50.0000"
          },
          "ibs_uf_aliquota_efetiva": {
            "type": "string",
            "description": "Alíquota efetiva do IBS da UF (até 4 casas decimais). Obrigatório quando informado o grupo IBS/CBS.",
            "example": "0.0500"
          },
          "ibs_uf_valor": {
            "type": "string",
            "description": "Valor do IBS da UF. Obrigatório quando informado o grupo IBS/CBS.",
            "example": "250.00"
          },
          "ibs_mun_aliquota": {
            "type": "string",
            "description": "Alíquota do IBS do município (até 4 casas decimais). Obrigatório quando informado o grupo IBS/CBS.",
            "example": "0.1000"
          },
          "ibs_mun_percentual_reducao_aliquota": {
            "type": "string",
            "description": "Percentual de redução da alíquota do IBS do município (até 4 casas decimais). Obrigatório quando informado o grupo IBS/CBS.",
            "example": "50.0000"
          },
          "ibs_mun_aliquota_efetiva": {
            "type": "string",
            "description": "Alíquota efetiva do IBS do município (até 4 casas decimais). Obrigatório quando informado o grupo IBS/CBS.",
            "example": "0.0500"
          },
          "ibs_mun_valor": {
            "type": "string",
            "description": "Valor do IBS do município. Obrigatório quando informado o grupo IBS/CBS.",
            "example": "250.00"
          },
          "cbs_aliquota": {
            "type": "string",
            "description": "Alíquota da CBS (até 4 casas decimais). Obrigatório quando informado o grupo IBS/CBS.",
            "example": "0.9000"
          },
          "cbs_percentual_reducao_aliquota": {
            "type": "string",
            "description": "Percentual de redução da alíquota da CBS (até 4 casas decimais). Obrigatório quando informado o grupo IBS/CBS.",
            "example": "50.0000"
          },
          "cbs_aliquota_efetiva": {
            "type": "string",
            "description": "Alíquota efetiva da CBS (até 4 casas decimais). Obrigatório quando informado o grupo IBS/CBS.",
            "example": "0.4500"
          },
          "cbs_valor": {
            "type": "string",
            "description": "Valor da CBS. Obrigatório quando informado o grupo IBS/CBS.",
            "example": "2250.00"
          },
          "ibs_uf_aliquota_governamental": {
            "type": "string",
            "description": "Alíquota do IBS da UF em compra governamental (até 4 casas decimais). Obrigatório quando informado o grupo de tributação de compra governamental."
          },
          "ibs_uf_valor_governamental": {
            "type": "string",
            "description": "Valor do tributo do IBS da UF em compra governamental. Obrigatório quando informado o grupo de tributação de compra governamental."
          },
          "ibs_mun_aliquota_governamental": {
            "type": "string",
            "description": "Alíquota do IBS do município em compra governamental (até 4 casas decimais). Obrigatório quando informado o grupo de tributação de compra governamental."
          },
          "ibs_mun_valor_governamental": {
            "type": "string",
            "description": "Valor do tributo do IBS do município em compra governamental. Obrigatório quando informado o grupo de tributação de compra governamental."
          },
          "cbs_aliquota_governamental": {
            "type": "string",
            "description": "Alíquota da CBS em compra governamental (até 4 casas decimais). Obrigatório quando informado o grupo de tributação de compra governamental."
          },
          "cbs_valor_governamental": {
            "type": "string",
            "description": "Valor do tributo da CBS em compra governamental. Obrigatório quando informado o grupo de tributação de compra governamental."
          },
          "ibs_valor_estornado": {
            "type": "string",
            "description": "Valor do IBS de estorno de crédito. Informar junto com cbs_valor_estornado."
          },
          "cbs_valor_estornado": {
            "type": "string",
            "description": "Valor da CBS de estorno de crédito. Informar junto com ibs_valor_estornado."
          },
          "pagamentos_imovel": {
            "type": "array",
            "description": "Detalhes de pagamento do imóvel (0 a 99). Obrigatório quando incorporacao_lote_indicador=0 ou modalidade_operacao for diferente de 01; proibido quando incorporacao_lote_indicador=1.",
            "items": {
              "$ref": "#/components/schemas/PagamentoImovel"
            }
          },
          "pagamentos_incorporacao": {
            "type": "array",
            "description": "Detalhes de pagamento de incorporação/lote - parcelamento (0 a 99). Obrigatório quando incorporacao_lote_indicador=1; proibido quando incorporacao_lote_indicador=0 ou modalidade_operacao for diferente de 01.",
            "items": {
              "$ref": "#/components/schemas/PagamentoIncorporacao"
            }
          },
          "informacoes_adicionais_fisco": {
            "type": "string",
            "description": "Informações adicionais de interesse do Fisco (até 5000 caracteres)."
          },
          "informacoes_adicionais": {
            "type": "string",
            "description": "Informações complementares de interesse do contribuinte (até 5000 caracteres).",
            "example": "NFe ABI referente à alienação de bem imóvel."
          },
          "observacoes_contribuinte": {
            "type": "array",
            "description": "Observações do contribuinte (0 a 10).",
            "items": {
              "$ref": "#/components/schemas/Observacao"
            }
          },
          "observacoes_fisco": {
            "type": "array",
            "description": "Observações do Fisco (0 a 10).",
            "items": {
              "$ref": "#/components/schemas/Observacao"
            }
          },
          "cnpj_responsavel_tecnico": {
            "type": "string",
            "description": "CNPJ do responsável técnico (sem pontuação; aceita CNPJ alfanumérico).",
            "example": "12345678000123"
          },
          "contato_responsavel_tecnico": {
            "type": "string",
            "description": "Nome do contato do responsável técnico.",
            "example": "SUPORTE TECNICO"
          },
          "email_responsavel_tecnico": {
            "type": "string",
            "description": "E-mail do responsável técnico.",
            "example": "suporte@exemplo.com.br"
          },
          "telefone_responsavel_tecnico": {
            "type": "string",
            "description": "Telefone do responsável técnico (6 a 14 dígitos).",
            "example": "8132724444"
          }
        }
      },
      "Transmitente": {
        "title": "Transmitente",
        "type": "object",
        "required": [
          "numero",
          "nome"
        ],
        "properties": {
          "numero": {
            "type": "string",
            "description": "Número sequencial do transmitente (1 a 99).",
            "example": "1"
          },
          "indicador_declarante": {
            "type": "string",
            "description": "Indicador de declarante. 0=Não, 1=Sim.",
            "enum": [
              "0",
              "1"
            ],
            "example": "1"
          },
          "cnpj": {
            "type": "string",
            "description": "CNPJ do transmitente (sem pontuação; aceita CNPJ alfanumérico). Informe cnpj ou cpf.",
            "example": "12345678000123"
          },
          "cpf": {
            "type": "string",
            "description": "CPF do transmitente (somente números). Informe cnpj ou cpf.",
            "example": "11122233344"
          },
          "nome": {
            "type": "string",
            "description": "Razão social ou nome do transmitente.",
            "example": "JOAO DA SILVA TRANSMITENTE"
          },
          "logradouro": {
            "type": "string",
            "description": "Logradouro do endereço do transmitente. Obrigatório quando informado o endereço do transmitente.",
            "example": "Rua das Flores"
          },
          "numero_endereco": {
            "type": "string",
            "description": "Número do endereço do transmitente. Obrigatório quando informado o endereço do transmitente.",
            "example": "100"
          },
          "complemento": {
            "type": "string",
            "description": "Complemento do endereço do transmitente.",
            "example": "Casa"
          },
          "bairro": {
            "type": "string",
            "description": "Bairro do endereço do transmitente.",
            "example": "Boa Viagem"
          },
          "codigo_municipio": {
            "type": "string",
            "description": "Código IBGE do município do transmitente (7 dígitos). Obrigatório quando informado o endereço do transmitente.",
            "example": "2611606"
          },
          "municipio": {
            "type": "string",
            "description": "Nome do município do transmitente. Obrigatório quando informado o endereço do transmitente.",
            "example": "Recife"
          },
          "uf": {
            "type": "string",
            "description": "Sigla da UF do transmitente. Obrigatório quando informado o endereço do transmitente.",
            "example": "PE"
          },
          "cep": {
            "type": "string",
            "description": "CEP do endereço do transmitente (8 dígitos).",
            "example": "51020000"
          },
          "codigo_pais": {
            "type": "string",
            "description": "Código do país do transmitente (tabela BACEN; 1058=Brasil).",
            "example": "1058"
          },
          "nome_pais": {
            "type": "string",
            "description": "Nome do país do transmitente.",
            "example": "Brasil"
          },
          "telefone": {
            "type": "string",
            "description": "Telefone do transmitente (7 a 12 dígitos).",
            "example": "8199999999"
          },
          "percentual_transmissao": {
            "type": "string",
            "description": "Percentual de transmissão individual (até 4 casas decimais).",
            "example": "100.0000"
          },
          "indicador_contribuinte": {
            "type": "string",
            "description": "Indicador se o transmitente é contribuinte do IBS/CBS. 0=Não, 1=Sim, 2=Isento.",
            "enum": [
              "0",
              "1",
              "2"
            ],
            "example": "0"
          }
        }
      },
      "Adquirente": {
        "title": "Adquirente",
        "type": "object",
        "required": [
          "numero",
          "nome",
          "logradouro",
          "numero_endereco",
          "codigo_municipio",
          "municipio",
          "uf"
        ],
        "properties": {
          "numero": {
            "type": "string",
            "description": "Número sequencial do adquirente (1 a 99).",
            "example": "1"
          },
          "indicador_declarante": {
            "type": "string",
            "description": "Indicador de declarante. 0=Não, 1=Sim.",
            "enum": [
              "0",
              "1"
            ],
            "example": "0"
          },
          "cnpj": {
            "type": "string",
            "description": "CNPJ do adquirente (sem pontuação; aceita CNPJ alfanumérico). Informe cnpj ou cpf.",
            "example": "98765432000188"
          },
          "cpf": {
            "type": "string",
            "description": "CPF do adquirente (somente números). Informe cnpj ou cpf.",
            "example": "55566677788"
          },
          "nome": {
            "type": "string",
            "description": "Razão social ou nome do adquirente.",
            "example": "MARIA DE SOUZA ADQUIRENTE"
          },
          "logradouro": {
            "type": "string",
            "description": "Logradouro do endereço do adquirente.",
            "example": "Avenida Conselheiro Aguiar"
          },
          "numero_endereco": {
            "type": "string",
            "description": "Número do endereço do adquirente.",
            "example": "2000"
          },
          "complemento": {
            "type": "string",
            "description": "Complemento do endereço do adquirente.",
            "example": "Apto 501"
          },
          "bairro": {
            "type": "string",
            "description": "Bairro do endereço do adquirente.",
            "example": "Boa Viagem"
          },
          "codigo_municipio": {
            "type": "string",
            "description": "Código IBGE do município do adquirente (7 dígitos).",
            "example": "2611606"
          },
          "municipio": {
            "type": "string",
            "description": "Nome do município do adquirente.",
            "example": "Recife"
          },
          "uf": {
            "type": "string",
            "description": "Sigla da UF do adquirente.",
            "example": "PE"
          },
          "cep": {
            "type": "string",
            "description": "CEP do endereço do adquirente (8 dígitos).",
            "example": "51111000"
          },
          "codigo_pais": {
            "type": "string",
            "description": "Código do país do adquirente (tabela BACEN; 1058=Brasil).",
            "example": "1058"
          },
          "nome_pais": {
            "type": "string",
            "description": "Nome do país do adquirente.",
            "example": "Brasil"
          },
          "telefone": {
            "type": "string",
            "description": "Telefone do adquirente (7 a 12 dígitos).",
            "example": "8188888888"
          },
          "percentual_aquisicao": {
            "type": "string",
            "description": "Percentual de aquisição individual (até 4 casas decimais).",
            "example": "100.0000"
          },
          "indicador_contribuinte": {
            "type": "string",
            "description": "Indicador se o adquirente é contribuinte do IBS/CBS. 0=Não, 1=Sim, 2=Isento.",
            "enum": [
              "0",
              "1",
              "2"
            ],
            "example": "0"
          }
        }
      },
      "Intermediario": {
        "title": "Intermediário/corretor",
        "type": "object",
        "required": [
          "numero",
          "nome",
          "valor_corretagem"
        ],
        "properties": {
          "numero": {
            "type": "string",
            "description": "Número sequencial do intermediário/corretor (1 a 99).",
            "example": "1"
          },
          "cnpj": {
            "type": "string",
            "description": "CNPJ do intermediário/corretor (sem pontuação; aceita CNPJ alfanumérico). Informe cnpj ou cpf.",
            "example": "12345678000199"
          },
          "cpf": {
            "type": "string",
            "description": "CPF do intermediário/corretor (somente números). Informe cnpj ou cpf."
          },
          "nome": {
            "type": "string",
            "description": "Nome do intermediário/corretor.",
            "example": "IMOBILIARIA EXEMPLO LTDA"
          },
          "valor_corretagem": {
            "type": "string",
            "description": "Valor da corretagem.",
            "example": "30000.00"
          }
        }
      },
      "PagamentoImovel": {
        "title": "Pagamento do imóvel",
        "type": "object",
        "required": [
          "numero",
          "meio_pagamento",
          "valor"
        ],
        "properties": {
          "numero": {
            "type": "string",
            "description": "Número sequencial do pagamento (1 a 99).",
            "example": "1"
          },
          "meio_pagamento": {
            "type": "string",
            "description": "Tipo/meio de pagamento, conforme tabela oficial de meios de pagamento (2 dígitos).",
            "example": "01"
          },
          "descricao_pagamento": {
            "type": "string",
            "description": "Descrição do meio de pagamento.",
            "example": "PAGAMENTO A VISTA"
          },
          "valor": {
            "type": "string",
            "description": "Valor do pagamento.",
            "example": "500000.00"
          }
        }
      },
      "NotaReferenciada": {
        "title": "NFe ABI referenciada",
        "type": "object",
        "required": [
          "chave_nfabi"
        ],
        "properties": {
          "chave_nfabi": {
            "type": "string",
            "description": "Chave de acesso da NFe ABI referenciada (44 caracteres, sem o prefixo NFeABI).",
            "example": "26261012345678000123770010000000011012345674"
          }
        }
      },
      "Observacao": {
        "title": "Observação",
        "type": "object",
        "required": [
          "campo",
          "texto"
        ],
        "properties": {
          "campo": {
            "type": "string",
            "description": "Identificação do campo da observação (1 a 20 caracteres)."
          },
          "texto": {
            "type": "string",
            "description": "Conteúdo da observação (1 a 60 caracteres)."
          }
        }
      },
      "PagamentoIncorporacao": {
        "title": "Pagamento de incorporação/lote",
        "type": "object",
        "required": [
          "numero",
          "tipo_parcela",
          "numero_parcela"
        ],
        "properties": {
          "numero": {
            "type": "string",
            "description": "Número sequencial do pagamento (1 a 99).",
            "example": "1"
          },
          "tipo_parcela": {
            "type": "string",
            "description": "Tipo da parcela (1 a 16 caracteres)."
          },
          "numero_parcela": {
            "type": "string",
            "description": "Número da parcela (1 a 3 caracteres).",
            "example": "1"
          },
          "descricao_parcela": {
            "type": "string",
            "description": "Descrição da parcela (6 a 400 caracteres)."
          }
        }
      },
      "ImovelTorna": {
        "title": "Imóvel dado em torna",
        "type": "object",
        "required": [
          "tipo",
          "especie",
          "logradouro",
          "numero_endereco",
          "codigo_municipio",
          "municipio",
          "uf"
        ],
        "properties": {
          "tipo": {
            "type": "string",
            "description": "Tipo do imóvel dado em torna. 1=Urbano, 2=Rural.",
            "enum": [
              "1",
              "2"
            ],
            "example": "1"
          },
          "codigo_cib": {
            "type": "string",
            "description": "Código de Cadastro Imobiliário Brasileiro (CIB)."
          },
          "indicador_iptu": {
            "type": "string",
            "description": "Indicador de existência de IPTU. 0=Não, 1=Sim.",
            "enum": [
              "0",
              "1"
            ]
          },
          "numero_iptu": {
            "type": "string",
            "description": "Número da inscrição do IPTU."
          },
          "indicador_incra": {
            "type": "string",
            "description": "Indicador de existência de registro no INCRA. 0=Não, 1=Sim.",
            "enum": [
              "0",
              "1"
            ]
          },
          "numero_incra": {
            "type": "string",
            "description": "Número do registro no INCRA."
          },
          "especie": {
            "type": "string",
            "description": "Espécie do imóvel, conforme tabela oficial (2 dígitos).",
            "example": "03"
          },
          "especie_outros": {
            "type": "string",
            "description": "Descrição da espécie quando especie=99 (Outros)."
          },
          "enquadramento": {
            "type": "string",
            "description": "Enquadramento do imóvel, conforme tabela oficial (2 dígitos)."
          },
          "logradouro": {
            "type": "string",
            "description": "Logradouro do endereço do imóvel."
          },
          "numero_endereco": {
            "type": "string",
            "description": "Número do endereço do imóvel."
          },
          "complemento": {
            "type": "string",
            "description": "Complemento do endereço do imóvel."
          },
          "bairro": {
            "type": "string",
            "description": "Bairro do endereço do imóvel."
          },
          "codigo_municipio": {
            "type": "string",
            "description": "Código IBGE do município do imóvel (7 dígitos)."
          },
          "municipio": {
            "type": "string",
            "description": "Nome do município do imóvel."
          },
          "uf": {
            "type": "string",
            "description": "Sigla da UF do imóvel."
          },
          "cep": {
            "type": "string",
            "description": "CEP do endereço do imóvel (8 dígitos)."
          },
          "codigo_pais": {
            "type": "string",
            "description": "Código do país do imóvel (tabela BACEN; 1058=Brasil)."
          },
          "nome_pais": {
            "type": "string",
            "description": "Nome do país do imóvel."
          },
          "telefone": {
            "type": "string",
            "description": "Telefone de contato do imóvel (7 a 12 dígitos)."
          },
          "observacao_local": {
            "type": "string",
            "description": "Observação sobre a localização do imóvel (2 a 200 caracteres)."
          },
          "area_total": {
            "type": "string",
            "description": "Área total do imóvel."
          },
          "unidade_area_total": {
            "type": "string",
            "description": "Unidade da área total. m2 ou ha."
          },
          "cartorio_registro": {
            "type": "string",
            "description": "Cartório de registro do imóvel."
          },
          "matricula_transcricao": {
            "type": "string",
            "description": "Número da matrícula ou transcrição."
          }
        }
      },
      "AutorizadoDownloadXml": {
        "title": "Autorizado para download XML",
        "type": "object",
        "required": [
          "numero"
        ],
        "properties": {
          "numero": {
            "type": "string",
            "description": "Número sequencial do autorizado (1 a 10).",
            "example": "1"
          },
          "cnpj": {
            "type": "string",
            "description": "CNPJ do autorizado (sem pontuação; aceita CNPJ alfanumérico). Informe cnpj ou cpf.",
            "example": "12345678000199"
          },
          "cpf": {
            "type": "string",
            "description": "CPF do autorizado (somente números). Informe cnpj ou cpf.",
            "example": "12345678901"
          }
        }
      },
      "NfabiResponseProcessando": {
        "title": "Processando autorização",
        "type": "object",
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente"
          },
          "ref": {
            "type": "string",
            "description": "Referência única da NFe ABI."
          },
          "status": {
            "type": "string",
            "description": "Status da NFe ABI",
            "enum": [
              "processando_autorizacao"
            ]
          }
        }
      },
      "NfabiResponseAutorizada": {
        "title": "Autorizada",
        "type": "object",
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente"
          },
          "ref": {
            "type": "string",
            "description": "Referência única da NFe ABI."
          },
          "status": {
            "type": "string",
            "description": "Status da NFe ABI",
            "enum": [
              "autorizado"
            ]
          },
          "status_sefaz": {
            "type": "string",
            "description": "Código de status retornado pelo autorizador"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem retornada pelo autorizador"
          },
          "chave": {
            "type": "string",
            "description": "Chave de acesso da NFe ABI, precedida do prefixo NFeABI"
          },
          "numero": {
            "type": "string",
            "description": "Número da NFe ABI"
          },
          "serie": {
            "type": "string",
            "description": "Série da NFe ABI"
          },
          "modelo": {
            "type": "string",
            "description": "Modelo da NFe ABI (77)"
          },
          "protocolo": {
            "type": "string",
            "description": "Número do protocolo de autorização. Ausente em contingência offline enquanto a NFe ABI não é efetivada."
          },
          "caminho_xml": {
            "type": "string",
            "description": "URL para download do XML da NFe ABI autorizada"
          },
          "caminho_danfeabi": {
            "type": "string",
            "description": "URL para download do DANFE-ABI (Documento Auxiliar da NF-e ABI) em PDF. Ausente quando tipo_impressao=0. Em contingência offline, o DANFE-ABI é gerado com a indicação de pendente de autorização e gerado novamente com o protocolo após a efetivação."
          },
          "contingencia_offline": {
            "type": "boolean",
            "description": "Indica que a NFe ABI foi emitida em contingência offline. Presente apenas nesse caso."
          },
          "contingencia_offline_efetivada": {
            "type": "boolean",
            "description": "Indica se a NFe ABI emitida em contingência offline já foi transmitida e autorizada pelo Ambiente Nacional. Presente apenas em contingência offline."
          }
        }
      },
      "NfabiErroAutorizacaoResponse": {
        "title": "Erro autorização",
        "type": "object",
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente"
          },
          "ref": {
            "type": "string",
            "description": "Referência única da NFe ABI."
          },
          "status": {
            "type": "string",
            "description": "Status da NFe ABI",
            "enum": [
              "erro_autorizacao"
            ]
          },
          "status_sefaz": {
            "type": "string",
            "description": "Código de status retornado pelo autorizador"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem retornada pelo autorizador"
          },
          "chave": {
            "type": "string",
            "description": "Chave de acesso da NFe ABI, precedida do prefixo NFeABI"
          },
          "numero": {
            "type": "string",
            "description": "Número da NFe ABI"
          },
          "serie": {
            "type": "string",
            "description": "Série da NFe ABI"
          },
          "modelo": {
            "type": "string",
            "description": "Modelo da NFe ABI (77)"
          }
        }
      },
      "ErrorResponse": {
        "title": "Erro",
        "type": "object",
        "properties": {
          "codigo": {
            "type": "string",
            "description": "Código do erro."
          },
          "mensagem": {
            "type": "string",
            "description": "Mensagem do erro."
          }
        }
      }
    },
    "examples": {
      "NfabiRequest": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "uf_emitente": "PE",
          "modalidade_operacao": "01",
          "natureza_operacao": "01",
          "detalhamento_operacao": "02",
          "finalidade": "1",
          "nome_emitente": "EMPRESA LTDA",
          "nome_fantasia_emitente": "EMPRESA",
          "logradouro_emitente": "R ENGENHO SAO JOAO DA VARZEA",
          "numero_emitente": "SN",
          "bairro_emitente": "VARZEA",
          "codigo_municipio_emitente": "2611606",
          "municipio_emitente": "Recife",
          "cep_emitente": "50810360",
          "codigo_pais_emitente": "1058",
          "nome_pais_emitente": "Brasil",
          "telefone_emitente": "8132724444",
          "tipo_emitente": "01",
          "transmitentes": [
            {
              "numero": "1",
              "indicador_declarante": "1",
              "cpf": "44258894010",
              "nome": "JOAO DA SILVA TRANSMITENTE",
              "logradouro": "RUA DAS FLORES",
              "numero_endereco": "100",
              "bairro": "BOA VIAGEM",
              "codigo_municipio": "2611606",
              "municipio": "Recife",
              "uf": "PE",
              "cep": "51020000",
              "percentual_transmissao": "100.0000",
              "indicador_contribuinte": "0"
            }
          ],
          "adquirentes": [
            {
              "numero": "1",
              "cpf": "44258894010",
              "nome": "MARIA DE SOUZA ADQUIRENTE",
              "logradouro": "AVENIDA CONSELHEIRO AGUIAR",
              "numero_endereco": "2000",
              "complemento": "APTO 501",
              "bairro": "BOA VIAGEM",
              "codigo_municipio": "2611606",
              "municipio": "Recife",
              "uf": "PE",
              "cep": "51111000",
              "indicador_contribuinte": "0"
            }
          ],
          "imovel_tipo": "1",
          "imovel_cib": "1234567-8",
          "imovel_indicador_iptu": "1",
          "imovel_numero_iptu": "0001234567",
          "imovel_especie": "03",
          "imovel_enquadramento": "02",
          "imovel_logradouro": "AVENIDA CONSELHEIRO AGUIAR",
          "imovel_numero_endereco": "2000",
          "imovel_complemento": "APTO 501",
          "imovel_bairro": "BOA VIAGEM",
          "imovel_codigo_municipio": "2611606",
          "imovel_municipio": "Recife",
          "imovel_uf": "PE",
          "imovel_cep": "51111000",
          "imovel_area_total": "95.00",
          "imovel_unidade_area_total": "m2",
          "imovel_cartorio_registro": "1 OFICIO DE REGISTRO DE IMOVEIS DE RECIFE",
          "imovel_matricula_transcricao": "45678",
          "percentual_transmissao_imovel": "100.0000",
          "valor_total_operacao": "500000.00",
          "incorporacao_lote_indicador": "0",
          "indicador_reducao_social": "0",
          "tipo_instrumento": "03",
          "data_instrumento": "2026-10-20",
          "indicador_intermediacao": "1",
          "intermediarios": [
            {
              "numero": "1",
              "cnpj": "12345678000199",
              "nome": "IMOBILIARIA EXEMPLO LTDA",
              "valor_corretagem": "30000.00"
            }
          ],
          "ibs_cbs_situacao_tributaria": "200",
          "ibs_cbs_classificacao_tributaria": "200046",
          "ibs_cbs_valor_operacao_individual": "500000.00",
          "ibs_cbs_base_calculo": "500000.00",
          "ibs_uf_aliquota": "0.1000",
          "ibs_uf_percentual_reducao_aliquota": "50.0000",
          "ibs_uf_aliquota_efetiva": "0.0500",
          "ibs_uf_valor": "250.00",
          "ibs_mun_aliquota": "0.1000",
          "ibs_mun_percentual_reducao_aliquota": "50.0000",
          "ibs_mun_aliquota_efetiva": "0.0500",
          "ibs_mun_valor": "250.00",
          "cbs_aliquota": "0.9000",
          "cbs_percentual_reducao_aliquota": "50.0000",
          "cbs_aliquota_efetiva": "0.4500",
          "cbs_valor": "2250.00",
          "pagamentos_imovel": [
            {
              "numero": "1",
              "meio_pagamento": "01",
              "descricao_pagamento": "PAGAMENTO A VISTA",
              "valor": "500000.00"
            }
          ],
          "informacoes_adicionais": "NFe ABI referente à alienação de bem imóvel.",
          "cnpj_responsavel_tecnico": "12345678000123",
          "contato_responsavel_tecnico": "SUPORTE TECNICO",
          "email_responsavel_tecnico": "suporte@exemplo.com.br",
          "telefone_responsavel_tecnico": "8132724444"
        }
      },
      "NfabiResponseProcessando": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "123456",
          "status": "processando_autorizacao"
        }
      },
      "NfabiResponseAutorizada": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "123456",
          "status": "autorizado",
          "status_sefaz": "100",
          "mensagem_sefaz": "Autorizado o uso da NFe ABI",
          "chave": "NFeABI26261012345678000123770010000000011012345674",
          "numero": "1",
          "serie": "1",
          "modelo": "77",
          "protocolo": "3262600000000001",
          "caminho_xml": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202610/XMLs/NFeABI26261012345678000123770010000000011012345674-nfabi.xml",
          "caminho_danfeabi": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202610/DANFEsABI/26261012345678000123770010000000011012345674-danfeabi.pdf"
        }
      },
      "NfabiResponseContingencia": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "123456",
          "status": "autorizado",
          "status_sefaz": "100",
          "mensagem_sefaz": "Autorizado o uso da NF-e ABI (contingência offline)",
          "chave": "NFeABI26261112345678000123770010000000019012345673",
          "numero": "1",
          "serie": "1",
          "modelo": "77",
          "caminho_xml": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202611/XMLs/NFeABI26261112345678000123770010000000019012345673-nfabi.xml",
          "caminho_danfeabi": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202611/DANFEsABI/26261112345678000123770010000000019012345673-danfeabi.pdf",
          "contingencia_offline": true,
          "contingencia_offline_efetivada": false
        }
      },
      "NfabiErroAutorizacaoResponse": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "123456",
          "status": "erro_autorizacao",
          "status_sefaz": "204",
          "mensagem_sefaz": "Duplicidade de NF-e ABI",
          "chave": "NFeABI26261012345678000123770010000000011012345674",
          "numero": "1",
          "serie": "1",
          "modelo": "77"
        }
      }
    }
  }
}
```