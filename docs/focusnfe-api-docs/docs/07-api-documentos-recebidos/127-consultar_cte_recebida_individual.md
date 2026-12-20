<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_cte_recebida_individual -->

---
updatedAt: 2026-12-03T21:56:39.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Consultar por chave

Este endpoint possibilita a consulta individual de conhecimentos de transporte já recebidos, informando sua chave de acesso. Como retorno você receberá os campos descritos nos exemplos abaixo, de acordo com o status do CT-e.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "CTe Recebidas",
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
      "name": "CTe Recebidas",
      "description": "Operações relacionadas a Conhecimentos de Transporte Eletrônicos recebidos"
    }
  ],
  "paths": {
    "/ctes_recebidas/{chave}": {
      "get": {
        "tags": [
          "CTe Recebidas"
        ],
        "summary": "Consultar por chave",
        "description": "Este endpoint possibilita a consulta individual de conhecimentos de transporte já recebidos, informando sua chave de acesso. Como retorno você receberá os campos descritos nos exemplos abaixo, de acordo com o status do CT-e.\n",
        "operationId": "consultar_cte_recebida_individual",
        "parameters": [
          {
            "name": "chave",
            "in": "path",
            "required": true,
            "description": "Chave de acesso do CT-e",
            "schema": {
              "type": "string",
              "example": "35191008165642000152570020004201831004201839"
            }
          },
          {
            "name": "cnpj",
            "in": "query",
            "required": false,
            "description": "CNPJ da empresa recebedora, utilizado para desambiguar em caso de múltiplas empresas com a mesma chave",
            "schema": {
              "type": "string",
              "example": "12345678000123"
            }
          },
          {
            "name": "completa",
            "in": "query",
            "required": false,
            "description": "Se informado o valor 1, retorna os dados completos da nota, caso esses estejam disponíveis. Caso contrário, retorna apenas os dados resumidos.",
            "schema": {
              "type": "integer",
              "enum": [
                1,
                0
              ],
              "example": 1
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Requisição processada com sucesso",
            "content": {
              "application/json": {
                "schema": {
                  "oneOf": [
                    {
                      "$ref": "#/components/schemas/CTeResumo"
                    },
                    {
                      "$ref": "#/components/schemas/CTeCompleto"
                    }
                  ]
                },
                "examples": {
                  "CTe Resumido": {
                    "$ref": "#/components/examples/CTeResumo"
                  },
                  "CTe Completo": {
                    "$ref": "#/components/examples/CTeCompleto"
                  }
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "404": {
            "$ref": "#/components/responses/CTeRecebidaNaoEncontrada"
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
      "CTeRecebidaNaoEncontrada": {
        "description": "Recurso não encontrado",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "nao_encontrada",
              "mensagem": "Documento fiscal não encontrado"
            }
          }
        }
      },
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
      "CTeResumo": {
        "title": "CTe Resumo",
        "type": "object",
        "properties": {
          "nome_emitente": {
            "type": "string",
            "description": "Nome do emitente do conhecimento de transporte",
            "example": "EMPRESA TRANSPORTADORA LTDA"
          },
          "documento_emitente": {
            "type": "string",
            "description": "CNPJ ou CPF do emitente do conhecimento de transporte",
            "example": "123456780001233"
          },
          "cnpj_destinatario": {
            "type": "string",
            "description": "CNPJ do destinatário do conhecimento de transporte (o CNPJ de sua empresa)",
            "example": "123456780001234"
          },
          "chave_cte": {
            "type": "string",
            "description": "Chave do CT-e",
            "example": "35191008165642000152570020004201831004201839"
          },
          "valor_total": {
            "type": "string",
            "description": "Valor total do CT-e",
            "example": "295.66"
          },
          "data_emissao": {
            "type": "string",
            "format": "date-time",
            "description": "Data e hora de emissão do CT-e",
            "example": "2019-10-07T23:44:00-03:00"
          },
          "situacao": {
            "type": "string",
            "description": "Situação do CT-e",
            "enum": [
              "autorizado",
              "cancelado",
              "denegado"
            ],
            "example": "autorizado"
          },
          "tipo_cte": {
            "type": "string",
            "description": "Tipo do CT-e:\n- 0: CT-e normal\n- 1: CT-e de complementação de valores\n- 2: CT-e de anulação\n- 3: CT-e substituto\n",
            "enum": [
              "0",
              "1",
              "2",
              "3"
            ],
            "example": "0"
          },
          "versao": {
            "type": "number",
            "description": "Versão do conhecimento de transporte. Este número irá mudar apenas se o conhecimento de transporte for alterado de alguma forma",
            "example": 1709
          },
          "digest_value": {
            "type": "string",
            "description": "Valor do resumo digital do XML do conhecimento",
            "example": "Xa/AO4zX/qSMh13ILIh1V7GTAQ3="
          },
          "carta_correcao": {
            "type": "string",
            "description": "Conteúdo da carta de correção, se houver",
            "example": "Correção de dados do destinatário"
          },
          "data_carta_correcao": {
            "type": "string",
            "format": "date-time",
            "description": "Data da carta de correção, se houver",
            "example": "2019-10-08T10:30:00-03:00"
          },
          "data_cancelamento": {
            "type": "string",
            "format": "date-time",
            "description": "Data do cancelamento, se o documento estiver cancelado",
            "example": "2019-10-09T14:20:00-03:00"
          },
          "justificativa_cancelamento": {
            "type": "string",
            "description": "Justificativa do cancelamento, se o documento estiver cancelado",
            "example": "Erro na emissão do documento"
          }
        }
      },
      "CTeCompleto": {
        "title": "CTe completo",
        "type": "object",
        "allOf": [
          {
            "$ref": "#/components/schemas/CTeResumo"
          },
          {
            "type": "object"
          }
        ],
        "properties": {
          "nome_emitente": {
            "type": "string",
            "description": "Nome/Razão Social do emitente do CT-e"
          },
          "documento_emitente": {
            "type": "string",
            "description": "CNPJ do emitente (sem pontuação; aceita CNPJ alfanumérico)"
          },
          "chave": {
            "type": "string",
            "description": "Chave de acesso do CT-e"
          },
          "valor_total": {
            "type": "string",
            "description": "Valor total do CT-e"
          },
          "data_emissao": {
            "type": "string",
            "format": "date-time",
            "description": "Data e hora de emissão do CT-e"
          },
          "situacao": {
            "type": "string",
            "description": "Situação atual do CT-e",
            "enum": [
              "autorizado",
              "cancelado",
              "denegado",
              "pendente"
            ]
          },
          "tipo_cte": {
            "type": "string",
            "description": "Tipo do CT-e (0=Normal, 1=Complementação, 2=Anulação, 3=Substituto)",
            "enum": [
              "0",
              "1",
              "2",
              "3"
            ]
          },
          "versao": {
            "type": "integer",
            "description": "Versão do CT-e"
          },
          "digest_value": {
            "type": "string",
            "description": "Valor do digest (hash) do CT-e"
          },
          "cnpj_destinatario": {
            "type": "string",
            "description": "CNPJ do destinatário"
          },
          "cpf_destinatario": {
            "type": "string",
            "description": "CPF do destinatário (se aplicável)"
          },
          "mdfes": {
            "type": "array",
            "description": "Lista de todas as MDFes associadas o CT-e, se aplicável",
            "items": {
              "type": "object",
              "description": "Dados da MDFe associada"
            }
          },
          "requisicao": {
            "$ref": "#/components/schemas/Requisicao"
          },
          "protocolo": {
            "$ref": "#/components/schemas/Protocolo"
          }
        }
      },
      "ObservacaoContribuinte": {
        "title": "Observação Contribuinte",
        "type": "object",
        "description": "Detalhes de uma observação de interesse do contribuinte.",
        "properties": {
          "campo": {
            "type": "string",
            "description": "O campo da observação."
          },
          "conteudo": {
            "type": "string",
            "description": "O conteúdo da observação."
          }
        }
      },
      "ComponenteValor": {
        "title": "Componente Valor",
        "type": "object",
        "description": "Detalhe de um componente de valor do serviço.",
        "properties": {
          "nome": {
            "type": "string",
            "description": "Nome do componente de valor (exemplo: Frete)."
          },
          "valor": {
            "type": "string",
            "format": "decimal",
            "description": "Valor do componente."
          }
        }
      },
      "QuantidadeCarga": {
        "title": "Quantidade Carga",
        "type": "object",
        "description": "Detalhes da quantidade da carga.",
        "properties": {
          "codigo_unidade_medida": {
            "type": "string",
            "description": "Código da unidade de medida (exemplo: 01 para Peso Bruto)."
          },
          "tipo_medida": {
            "type": "string",
            "description": "Tipo da medida (exemplo: PESO BRUTO)."
          },
          "quantidade": {
            "type": "string",
            "format": "decimal",
            "description": "Quantidade da medida."
          }
        }
      },
      "NFeVinculada": {
        "title": "NFe Vinculada",
        "type": "object",
        "description": "Detalhes de uma Nota Fiscal Eletrônica (NF-e) vinculada.",
        "properties": {
          "chave_nfe": {
            "type": "string",
            "description": "Chave de acesso da NF-e."
          },
          "unidades_carga": {
            "type": "array",
            "description": "Lista de unidades de carga (vazio no exemplo).",
            "items": {}
          },
          "unidades_transporte": {
            "type": "array",
            "description": "Lista de unidades de transporte (vazio no exemplo).",
            "items": {}
          }
        }
      },
      "PessoaAutorizada": {
        "title": "Pessoa Autorizada",
        "type": "object",
        "description": "Pessoa autorizada a acessar o XML do CT-e.",
        "properties": {
          "cnpj": {
            "type": "string",
            "description": "CNPJ da pessoa autorizada."
          }
        }
      },
      "Requisicao": {
        "title": "Requisição",
        "type": "object",
        "description": "Esquema para a requisição de emissão de Conhecimento de Transporte Eletrônico (CT-e).",
        "properties": {
          "versao": {
            "type": "string",
            "description": "Versão do leiaute do CT-e."
          },
          "chave_cte": {
            "type": "string",
            "description": "Chave de acesso do CT-e."
          },
          "uf": {
            "type": "string",
            "description": "Código da Unidade da Federação."
          },
          "codigo_unico": {
            "type": "string",
            "description": "Código único de controle."
          },
          "cfop": {
            "type": "string",
            "description": "Código Fiscal de Operações e Prestações."
          },
          "natureza_operacao": {
            "type": "string",
            "description": "Descrição da Natureza da Operação."
          },
          "modelo": {
            "type": "string",
            "description": "Modelo do documento fiscal (ex: 57 para CT-e)."
          },
          "serie": {
            "type": "string",
            "description": "Série do documento fiscal."
          },
          "numero": {
            "type": "string",
            "description": "Número do documento fiscal."
          },
          "data_emissao": {
            "type": "string",
            "format": "date-time",
            "description": "Data e hora da emissão no formato UTC com fuso horário."
          },
          "formato_impressao": {
            "type": "string",
            "description": "Tipo do Formato de Impressão do DACTE."
          },
          "forma_emissao": {
            "type": "string",
            "description": "Forma de Emissão do CT-e."
          },
          "digito_verificador": {
            "type": "string",
            "description": "Dígito Verificador da Chave de Acesso do CT-e."
          },
          "ambiente": {
            "type": "string",
            "description": "Identificação do Ambiente (1=Produção, 2=Homologação)."
          },
          "tipo_documento": {
            "type": "string",
            "description": "Tipo de CT-e (0=CT-e Normal)."
          },
          "processo_emissao": {
            "type": "string",
            "description": "Processo de emissão do CT-e."
          },
          "versao_aplicativo": {
            "type": "string",
            "description": "Versão do aplicativo que gerou o CT-e."
          },
          "codigo_municipio_envio": {
            "type": "string",
            "description": "Código do município de envio."
          },
          "municipio_envio": {
            "type": "string",
            "description": "Nome do município de envio."
          },
          "uf_envio": {
            "type": "string",
            "description": "UF de envio."
          },
          "modal": {
            "type": "string",
            "description": "Modal de transporte (ex: 01=Rodoviário)."
          },
          "tipo_servico": {
            "type": "string",
            "description": "Tipo do Serviço de Transporte (ex: 0=Normal)."
          },
          "codigo_municipio_inicio": {
            "type": "string",
            "description": "Código do município de início da prestação."
          },
          "municipio_inicio": {
            "type": "string",
            "description": "Nome do município de início da prestação."
          },
          "uf_inicio": {
            "type": "string",
            "description": "UF de início da prestação."
          },
          "codigo_municipio_fim": {
            "type": "string",
            "description": "Código do município de fim da prestação."
          },
          "municipio_fim": {
            "type": "string",
            "description": "Nome do município de fim da prestação."
          },
          "uf_fim": {
            "type": "string",
            "description": "UF de fim da prestação."
          },
          "retirar_mercadoria": {
            "type": "string",
            "description": "Indicador se a mercadoria deve ser retirada no local."
          },
          "indicador_inscricao_estadual_tomador": {
            "type": "string",
            "description": "Indicador da IE do Tomador."
          },
          "servico_tomador3": {
            "type": "string",
            "description": "Indicador do serviço tomado."
          },
          "passagens": {
            "type": "array",
            "description": "Lista de passagens (vazio no exemplo).",
            "items": {}
          },
          "observacoes_contribuinte": {
            "type": "array",
            "description": "Observações de interesse do contribuinte.",
            "items": {
              "$ref": "#/components/schemas/ObservacaoContribuinte"
            }
          },
          "observacoes_fisco": {
            "type": "array",
            "description": "Observações de interesse do Fisco (vazio no exemplo).",
            "items": {}
          },
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente."
          },
          "inscricao_estadual_emitente": {
            "type": "string",
            "description": "Inscrição Estadual do emitente."
          },
          "nome_emitente": {
            "type": "string",
            "description": "Razão social do emitente."
          },
          "nome_fantasia_emitente": {
            "type": "string",
            "description": "Nome fantasia do emitente."
          },
          "logradouro_emitente": {
            "type": "string",
            "description": "Logradouro do emitente."
          },
          "numero_emitente": {
            "type": "string",
            "description": "Número do emitente."
          },
          "complemento_emitente": {
            "type": "string",
            "description": "Complemento do endereço do emitente."
          },
          "bairro_emitente": {
            "type": "string",
            "description": "Bairro do emitente."
          },
          "codigo_municipio_emitente": {
            "type": "string",
            "description": "Código do município do emitente."
          },
          "municipio_emitente": {
            "type": "string",
            "description": "Nome do município do emitente."
          },
          "cep_emitente": {
            "type": "string",
            "description": "CEP do emitente."
          },
          "uf_emitente": {
            "type": "string",
            "description": "UF do emitente."
          },
          "telefone_emitente": {
            "type": "string",
            "description": "Telefone do emitente."
          },
          "regime_tributario_emitente": {
            "type": "string",
            "description": "Regime tributário do emitente."
          },
          "cnpj_remetente": {
            "type": "string",
            "description": "CNPJ do remetente."
          },
          "inscricao_estadual_remetente": {
            "type": "string",
            "description": "Inscrição Estadual do remetente."
          },
          "nome_remetente": {
            "type": "string",
            "description": "Razão social do remetente."
          },
          "nome_fantasia_remetente": {
            "type": "string",
            "description": "Nome fantasia do remetente."
          },
          "logradouro_remetente": {
            "type": "string",
            "description": "Logradouro do remetente."
          },
          "numero_remetente": {
            "type": "string",
            "description": "Número do remetente."
          },
          "bairro_remetente": {
            "type": "string",
            "description": "Bairro do remetente."
          },
          "codigo_municipio_remetente": {
            "type": "string",
            "description": "Código do município do remetente."
          },
          "municipio_remetente": {
            "type": "string",
            "description": "Nome do município do remetente."
          },
          "cep_remetente": {
            "type": "string",
            "description": "CEP do remetente."
          },
          "uf_remetente": {
            "type": "string",
            "description": "UF do remetente."
          },
          "codigo_pais_remetente": {
            "type": "string",
            "description": "Código do país do remetente."
          },
          "pais_remetente": {
            "type": "string",
            "description": "Nome do país do remetente."
          },
          "cnpj_recebedor": {
            "type": "string",
            "description": "CNPJ do recebedor."
          },
          "inscricao_estadual_recebedor": {
            "type": "string",
            "description": "Inscrição Estadual do recebedor."
          },
          "nome_recebedor": {
            "type": "string",
            "description": "Razão social do recebedor."
          },
          "telefone_recebedor": {
            "type": "string",
            "description": "Telefone do recebedor."
          },
          "logradouro_recebedor": {
            "type": "string",
            "description": "Logradouro do recebedor."
          },
          "numero_recebedor": {
            "type": "string",
            "description": "Número do recebedor."
          },
          "bairro_recebedor": {
            "type": "string",
            "description": "Bairro do recebedor."
          },
          "codigo_municipio_recebedor": {
            "type": "string",
            "description": "Código do município do recebedor."
          },
          "municipio_recebedor": {
            "type": "string",
            "description": "Nome do município do recebedor."
          },
          "cep_recebedor": {
            "type": "string",
            "description": "CEP do recebedor."
          },
          "uf_recebedor": {
            "type": "string",
            "description": "UF do recebedor."
          },
          "codigo_pais_recebedor": {
            "type": "string",
            "description": "Código do país do recebedor."
          },
          "pais_recebedor": {
            "type": "string",
            "description": "Nome do país do recebedor."
          },
          "email_recebedor": {
            "type": "string",
            "format": "email",
            "description": "E-mail do recebedor."
          },
          "cnpj_destinatario": {
            "type": "string",
            "description": "CNPJ do destinatário."
          },
          "inscricao_estadual_destinatario": {
            "type": "string",
            "description": "Inscrição Estadual do destinatário."
          },
          "nome_destinatario": {
            "type": "string",
            "description": "Razão social do destinatário."
          },
          "logradouro_destinatario": {
            "type": "string",
            "description": "Logradouro do destinatário."
          },
          "numero_destinatario": {
            "type": "string",
            "description": "Número do destinatário."
          },
          "bairro_destinatario": {
            "type": "string",
            "description": "Bairro do destinatário."
          },
          "codigo_municipio_destinatario": {
            "type": "string",
            "description": "Código do município do destinatário."
          },
          "municipio_destinatario": {
            "type": "string",
            "description": "Nome do município do destinatário."
          },
          "cep_destinatario": {
            "type": "string",
            "description": "CEP do destinatário."
          },
          "uf_destinatario": {
            "type": "string",
            "description": "UF do destinatário."
          },
          "codigo_pais_destinatario": {
            "type": "string",
            "description": "Código do país do destinatário."
          },
          "pais_destinatario": {
            "type": "string",
            "description": "Nome do país do destinatário."
          },
          "valor_total": {
            "type": "string",
            "format": "decimal",
            "description": "Valor total da prestação."
          },
          "valor_receber": {
            "type": "string",
            "format": "decimal",
            "description": "Valor total a receber."
          },
          "componentes_valor": {
            "type": "array",
            "description": "Detalhamento dos componentes de valor da prestação.",
            "items": {
              "$ref": "#/components/schemas/ComponenteValor"
            }
          },
          "ibs_valor_total": {
            "type": "string",
            "format": "decimal",
            "description": "Valor total do IBS."
          },
          "valor_total_carga": {
            "type": "string",
            "format": "decimal",
            "description": "Valor total da carga."
          },
          "produto_predominante": {
            "type": "string",
            "description": "Descrição do produto predominante da carga."
          },
          "quantidades": {
            "type": "array",
            "description": "Quantidade e unidade de medida da carga.",
            "items": {
              "$ref": "#/components/schemas/QuantidadeCarga"
            }
          },
          "valor_carga_averbacao": {
            "type": "string",
            "format": "decimal",
            "description": "Valor da carga para fins de averbação."
          },
          "nfs": {
            "type": "array",
            "description": "Lista de Notas Fiscais de Serviço (vazio no exemplo).",
            "items": {}
          },
          "nfes": {
            "type": "array",
            "description": "Lista de Notas Fiscais Eletrônicas (NF-e) vinculadas.",
            "items": {
              "$ref": "#/components/schemas/NFeVinculada"
            }
          },
          "outros_documentos": {
            "type": "array",
            "description": "Lista de outros documentos (vazio no exemplo).",
            "items": {}
          },
          "emissores_documento_transporte_anterior": {
            "type": "array",
            "description": "Lista de emissores de documento de transporte anterior (vazio no exemplo).",
            "items": {}
          },
          "versao_modal": {
            "type": "string",
            "description": "Versão do modal (Rodoviário, Aquaviário, etc.)."
          },
          "veiculos_transportados": {
            "type": "array",
            "description": "Lista de veículos transportados (vazio no exemplo).",
            "items": {}
          },
          "duplicatas": {
            "type": "array",
            "description": "Lista de duplicatas (faturas) (vazio no exemplo).",
            "items": {}
          },
          "ctes_multimodais_vinculados": {
            "type": "array",
            "description": "Lista de CT-es multimodais vinculados (vazio no exemplo).",
            "items": {}
          },
          "pessoas_autorizadas": {
            "type": "array",
            "description": "Pessoas autorizadas a acessar o XML do CT-e.",
            "items": {
              "$ref": "#/components/schemas/PessoaAutorizada"
            }
          },
          "cnpj_responsavel_tecnico": {
            "type": "string",
            "description": "CNPJ do responsável técnico."
          },
          "contato_responsavel_tecnico": {
            "type": "string",
            "description": "Nome de contato do responsável técnico."
          },
          "email_responsavel_tecnico": {
            "type": "string",
            "format": "email",
            "description": "E-mail do responsável técnico."
          },
          "telefone_responsavel_tecnico": {
            "type": "string",
            "description": "Telefone do responsável técnico."
          },
          "qrcode": {
            "type": "string",
            "format": "url",
            "description": "URL do QR Code para consulta."
          },
          "icms_situacao_tributaria": {
            "type": "string",
            "description": "Código da Situação Tributária do ICMS."
          },
          "icms_indicador_simples_nacional": {
            "type": "string",
            "description": "Indicador de Simples Nacional para o ICMS."
          }
        }
      },
      "Protocolo": {
        "type": "object",
        "description": "Esquema para o protocolo de autorização de uso do CT-e.",
        "properties": {
          "versao": {
            "type": "string",
            "description": "Versão do leiaute do protocolo."
          },
          "ambiente": {
            "type": "string",
            "description": "Identificação do Ambiente (1=Produção, 2=Homologação)."
          },
          "versao_aplicativo": {
            "type": "string",
            "description": "Versão do aplicativo que recebeu a requisição e gerou o protocolo."
          },
          "chave": {
            "type": "string",
            "description": "Chave de acesso do CT-e."
          },
          "data_recebimento": {
            "type": "string",
            "format": "date-time",
            "description": "Data e hora do recebimento da mensagem no formato UTC com fuso horário."
          },
          "protocolo": {
            "type": "string",
            "description": "Número do Protocolo de Autorização."
          },
          "digest_value": {
            "type": "string",
            "description": "Hash de segurança que representa o documento autorizado."
          },
          "status": {
            "type": "string",
            "description": "Código do status da resposta do órgão autorizador (ex: 100 para Autorizado)."
          },
          "motivo": {
            "type": "string",
            "description": "Descrição do motivo da resposta."
          }
        }
      },
      "ErrorResponse": {
        "title": "Erro",
        "type": "object",
        "properties": {
          "codigo": {
            "type": "string",
            "description": "Código do erro"
          },
          "mensagem": {
            "type": "string",
            "description": "Mensagem do erro"
          }
        }
      }
    },
    "examples": {
      "CTeResumo": {
        "value": {
          "nome_emitente": "Empresa emitente Ltda.",
          "documento_emitente": "12345678000123",
          "chave_cte": "35191008165642000152570020004201831004201839",
          "valor_total": "295.66",
          "data_emissao": "2019-10-07T23:44:00-03:00",
          "situacao": "autorizado",
          "tipo_cte": "0",
          "versao": 1709,
          "digest_value": "Xa/AO4zX/qSMh13ILIh1V7GTAQ3=",
          "cnpj_destinatario": "12345678000123"
        }
      },
      "CTeCompleto": {
        "value": {
          "nome_emitente": "M SILVA PRIME TRANSPORTES E LOGISTICA LTDA",
          "documento_emitente": "12345678000123",
          "chave": "35250912345678000123570010000002161461986590",
          "valor_total": "489.20",
          "data_emissao": "2025-09-24T22:50:57-03:00",
          "situacao": "autorizado",
          "tipo_cte": "0",
          "versao": 630,
          "digest_value": "kI24V/oBkR6rIu2Fa5FjHb3yK1o=",
          "cnpj_destinatario": "12345678000123",
          "cpf_destinatario": "",
          "requisicao": {
            "versao": "4.00",
            "chave_cte": "CTe35250912345678000123570010000002161461986590",
            "uf": "35",
            "codigo_unico": "46198659",
            "cfop": "5352",
            "natureza_operacao": "Prestação de serviço de transporte a estabeleciment",
            "modelo": "57",
            "serie": "1",
            "numero": "216",
            "data_emissao": "2025-09-24T22:50:57-03:00",
            "formato_impressao": "1",
            "forma_emissao": "1",
            "digito_verificador": "0",
            "ambiente": "1",
            "tipo_documento": "0",
            "processo_emissao": "0",
            "versao_aplicativo": "2019.1",
            "codigo_municipio_envio": "3505708",
            "municipio_envio": "Barueri",
            "uf_envio": "SP",
            "modal": "01",
            "tipo_servico": "0",
            "codigo_municipio_inicio": "3515004",
            "municipio_inicio": "Embu das Artes",
            "uf_inicio": "SP",
            "codigo_municipio_fim": "3518800",
            "municipio_fim": "Guarulhos",
            "uf_fim": "SP",
            "retirar_mercadoria": "1",
            "indicador_inscricao_estadual_tomador": "1",
            "servico_tomador3": "0",
            "passagens": [],
            "observacoes_contribuinte": [
              {
                "campo": "Lei da Transparencia",
                "conteudo": "Lei 12.741/2012: Empresas do Simples Nacional devem destacar uma estimativa da carga tributária. Valor aproximado dos tributos R$ 77,78, fonte IBPT"
              }
            ],
            "observacoes_fisco": [],
            "cnpj_emitente": "12345678000123",
            "inscricao_estadual_emitente": "123456789123",
            "nome_emitente": "M SILVA PRIME TRANSPORTES E LOGISTICA LTDA",
            "nome_fantasia_emitente": "M.SILVA TRANSPORTES",
            "logradouro_emitente": "Alameda Rio Negro",
            "numero_emitente": "1030",
            "complemento_emitente": "Cond Stadium Escritório 2304",
            "bairro_emitente": "Alphaville Centro Industrial",
            "codigo_municipio_emitente": "3505708",
            "municipio_emitente": "Barueri",
            "cep_emitente": "06454000",
            "uf_emitente": "SP",
            "telefone_emitente": "1147811818",
            "regime_tributario_emitente": "1",
            "cnpj_remetente": "12345678000123",
            "inscricao_estadual_remetente": "298440353111",
            "nome_remetente": "KANAFLEX IND.COM.DE PLASTICOS LTDA",
            "nome_fantasia_remetente": "KANAFLEX IND.COM.DE PLASTICOS LTDA",
            "logradouro_remetente": "R: JOSE SEMIAO RODRIGUES AGOSTINHO",
            "numero_remetente": "272",
            "bairro_remetente": "QUINHAU",
            "codigo_municipio_remetente": "3515004",
            "municipio_remetente": "Embu das Artes",
            "cep_remetente": "06833300",
            "uf_remetente": "SP",
            "codigo_pais_remetente": "1058",
            "pais_remetente": "BRASIL",
            "cnpj_recebedor": "12345678000123",
            "inscricao_estadual_recebedor": "127985940116",
            "nome_recebedor": "DEZLOG TRANSPORTES LTDA",
            "telefone_recebedor": "1129878853",
            "logradouro_recebedor": "RUA INDIAPORA",
            "numero_recebedor": "22",
            "bairro_recebedor": "CIDADE INDUSTRIAL SATELITE DE SAO PAULO",
            "codigo_municipio_recebedor": "3518800",
            "municipio_recebedor": "Guarulhos",
            "cep_recebedor": "07232090",
            "uf_recebedor": "SP",
            "codigo_pais_recebedor": "1058",
            "pais_recebedor": "BRASIL",
            "email_recebedor": "point1@uol.com.br",
            "cnpj_destinatario": "12345678000123",
            "inscricao_estadual_destinatario": "128241128",
            "nome_destinatario": "BIOFIX AGRI LTDA",
            "logradouro_destinatario": "R: DAS ANDIROBAS QD 44",
            "numero_destinatario": "18",
            "bairro_destinatario": "RENASCENCA",
            "codigo_municipio_destinatario": "2111300",
            "municipio_destinatario": "São Luís",
            "cep_destinatario": "65075040",
            "uf_destinatario": "MA",
            "codigo_pais_destinatario": "1058",
            "pais_destinatario": "BRASIL",
            "valor_total": "489.20",
            "valor_receber": "489.20",
            "componentes_valor": [
              {
                "nome": "Frete",
                "valor": "489.20"
              }
            ],
            "ibs_valor_total": null,
            "valor_total_carga": "6195.00",
            "produto_predominante": "TUBO PEAD KANADREN SW DN 65 CINZA COM 50M",
            "quantidades": [
              {
                "codigo_unidade_medida": "01",
                "tipo_medida": "PESO BRUTO",
                "quantidade": "330.0000"
              }
            ],
            "valor_carga_averbacao": "6195.00",
            "nfs": [],
            "nfes": [
              {
                "chave_nfe": "35250912345678000123550010000352391509639750",
                "unidades_carga": [],
                "unidades_transporte": []
              }
            ],
            "outros_documentos": [],
            "emissores_documento_transporte_anterior": [],
            "versao_modal": "4.00",
            "veiculos_transportados": [],
            "duplicatas": [],
            "ctes_multimodais_vinculados": [],
            "pessoas_autorizadas": [
              {
                "cnpj": "12345678000123"
              }
            ],
            "cnpj_responsavel_tecnico": "12345678000123",
            "contato_responsavel_tecnico": "Luís Antônio Ben",
            "email_responsavel_tecnico": "luisantonio@sbsistemas.com.br",
            "telefone_responsavel_tecnico": "5433426666",
            "qrcode": "https://nfe.fazenda.sp.gov.br/CTeConsulta/qrCode?chCTe=35250912345678000123570010000002161461986590&tpAmb=1",
            "icms_situacao_tributaria": "90",
            "icms_indicador_simples_nacional": "1"
          },
          "protocolo": {
            "versao": "4.00",
            "ambiente": "1",
            "versao_aplicativo": "SP-CTe-2025-08-11-1",
            "chave": "35250912345678000123570010000002161461986590",
            "data_recebimento": "2025-09-24T22:50:58-03:00",
            "protocolo": "135253015968603",
            "digest_value": "kI24V/oBkR6rIu2Fa5FjHb3yK1o=",
            "status": "100",
            "motivo": "Autorizado o uso do CT-e"
          }
        }
      }
    }
  }
}
```