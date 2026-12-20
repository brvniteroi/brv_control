<!-- Fonte: https://doc.focusnfe.com.br/reference/emitir_nfce -->

---
updatedAt: 2026-10-22T19:49:01.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Emitir

Cria uma NFC-e e a envia para processamento.
O envio é **síncrono**: a nota é autorizada ou rejeitada na mesma requisição. A resposta contém o mesmo formato da operação de consulta.
A numeração (número e série) pode ser definida automaticamente pela API. Para controlar manualmente, informe os campos **numero** e **serie** no corpo. Opcionalmente use o parâmetro **forma_emissao=offline** para emissão manual em contingência.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "NFCe",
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
      "name": "NFCe",
      "description": "Operações relacionadas a Notas Fiscais de Consumidor Eletrônicas (NFC-e)"
    }
  ],
  "paths": {
    "/nfce": {
      "post": {
        "tags": [
          "NFCe"
        ],
        "summary": "Emitir",
        "description": "Cria uma NFC-e e a envia para processamento.\nO envio é **síncrono**: a nota é autorizada ou rejeitada na mesma requisição. A resposta contém o mesmo formato da operação de consulta.\nA numeração (número e série) pode ser definida automaticamente pela API. Para controlar manualmente, informe os campos **numero** e **serie** no corpo. Opcionalmente use o parâmetro **forma_emissao=offline** para emissão manual em contingência.\n",
        "operationId": "emitir_nfce",
        "parameters": [
          {
            "name": "ref",
            "in": "query",
            "required": true,
            "description": "Referência única da NFC-e no seu sistema",
            "schema": {
              "type": "string",
              "example": "12345"
            }
          },
          {
            "name": "completa",
            "in": "query",
            "required": false,
            "description": "Se 1, retorna dados completos da requisição e protocolo em caso de autorização",
            "schema": {
              "type": "integer",
              "enum": [
                0,
                1
              ],
              "example": 0
            }
          },
          {
            "name": "forma_emissao",
            "in": "query",
            "required": false,
            "description": "Use \"offline\" para emissão manual em contingência (informar numero, serie e codigo_unico no corpo)",
            "schema": {
              "type": "string",
              "example": "offline"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/NFCeRequest"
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
                  "$ref": "#/components/schemas/NFCeAutorizadaResponse"
                },
                "examples": {
                  "Autorizado": {
                    "$ref": "#/components/examples/NFCeAutorizada"
                  },
                  "Erro de autorização": {
                    "$ref": "#/components/examples/NFCeErroAutorizacao"
                  },
                  "Contingência offline": {
                    "$ref": "#/components/examples/NFCeContingenciaOffline"
                  }
                }
              }
            }
          },
          "400": {
            "description": "Requisição inválida",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                },
                "examples": {
                  "Erro de referência": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "Parâmetro \"ref\" não informado"
                    }
                  },
                  "Erro de forma de emissão": {
                    "value": {
                      "codigo": "forma_emissao_nao_informada",
                      "mensagem": "Parâmetro \"forma_emissao\" inválido ou não informado"
                    }
                  }
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "403": {
            "$ref": "#/components/responses/PermissaoNegada"
          },
          "415": {
            "$ref": "#/components/responses/InvalidMediaType"
          },
          "422": {
            "description": "O servidor entendeu a requisição, mas os dados são inválidos ou não podem ser processados",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                },
                "examples": {
                  "Permissão negada": {
                    "value": {
                      "codigo": "permissao_negada",
                      "mensagem": "CNPJ do emitente não autorizado."
                    }
                  },
                  "Referência em processamento": {
                    "value": {
                      "codigo": "pending_operation",
                      "mensagem": "A nota fiscal ainda está em processamento"
                    }
                  },
                  "Referência já utilizada": {
                    "value": {
                      "codigo": "already_processed",
                      "mensagem": "A nota fiscal já foi autorizada"
                    }
                  },
                  "Campos obrigatórios não informados": {
                    "value": {
                      "codigo": "erro_validacao_schema",
                      "mensagem": "data_emissao não pode ser vazio"
                    }
                  },
                  "Ambiente não configurado": {
                    "value": {
                      "codigo": "ambiente_nao_configurado",
                      "mensagem": "Ambiente não configurado para emissão de NFCe"
                    }
                  },
                  "Empresa não configurada": {
                    "value": {
                      "codigo": "empresa_nao_configurada",
                      "mensagem": "Empresa não configurada para emissão de NFCe"
                    }
                  },
                  "Código CSC não configurado": {
                    "value": {
                      "codigo": "erro_validacao",
                      "mensagem": "Erro de validação (Código CSC não configurado. Solicite ao suporte técnico.)"
                    }
                  }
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
      },
      "InvalidMediaType": {
        "description": "O tipo de mídia especificado no cabeçalho Content-Type da requisição não é suportado pelo servidor.",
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
      "PermissaoNegada": {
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
      }
    },
    "examples": {
      "NFCeAutorizada": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "referencia_000899",
          "status": "autorizado",
          "status_sefaz": "100",
          "mensagem_sefaz": "Autorizado o uso da NF-e",
          "chave_nfe": "NFe41190612345678000123650010000000121743484310",
          "numero": "12",
          "serie": "1",
          "caminho_xml_nota_fiscal": "/arquivos_development/12345678000123/201906/XMLs/41190612345678000123650010000000121743484310-nfe.xml",
          "caminho_danfe": "/notas_fiscais_consumidor/NFe41190612345678000123650010000000121743484310.html",
          "qrcode_url": "http://www.fazenda.pr.gov.br/nfce/qrcode/?p=41190612345678000123650010000000121743484310|2|2|1|5E264C0E28D801197219894CDFCF2FCCC5237F08",
          "url_consulta_nf": "http://www.fazenda.pr.gov.br/nfce/consulta"
        }
      },
      "NFCeErroAutorizacao": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "referencia_000899",
          "status": "erro_autorizacao",
          "status_sefaz": "704",
          "mensagem_sefaz": "Rejeição: NFC-e com Data-Hora de emissão atrasada"
        }
      },
      "NFCeContingenciaOffline": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "referencia_000899",
          "status": "autorizado",
          "status_sefaz": "100",
          "mensagem_sefaz": "Autorizado o uso da NF-e",
          "chave_nfe": "NFe41190612345678000123650010000000121743484310",
          "numero": "12",
          "serie": "1",
          "caminho_xml_nota_fiscal": "/arquivos_development/12345678000123/201906/XMLs/41190612345678000123650010000000121743484310-nfe.xml",
          "caminho_danfe": "/notas_fiscais_consumidor/NFe41190612345678000123650010000000121743484310.html",
          "qrcode_url": "http://www.fazenda.pr.gov.br/nfce/qrcode/?p=41190612345678000123650010000000121743484310|2|2|1|5E264C0E28D801197219894CDFCF2FCCC5237F08",
          "url_consulta_nf": "http://www.fazenda.pr.gov.br/nfce/consulta",
          "contingencia_offline": true,
          "contingencia_offline_efetivada": false
        }
      }
    },
    "schemas": {
      "ErrorResponse": {
        "title": "Resposta de erro",
        "type": "object",
        "properties": {
          "codigo": {
            "type": "string",
            "description": "Código do erro"
          },
          "mensagem": {
            "type": "string",
            "description": "Mensagem descritiva"
          },
          "erros": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "mensagem": {
                  "type": "string"
                },
                "campo": {
                  "type": "string"
                }
              }
            }
          }
        }
      },
      "NFCeRequest": {
        "title": "Requisição de emissão NFC-e",
        "type": "object",
        "description": "A NFC-e possui centenas de campos. Consulte a documentação completa em https://campos.focusnfe.com.br/nfe/NotaFiscalXML.html (versão 4.00 NFe/NFC-e). Campos de uso mais comum abaixo.\n",
        "required": [
          "cnpj_emitente",
          "data_emissao",
          "presenca_comprador",
          "modalidade_frete",
          "local_destino",
          "natureza_operacao",
          "items",
          "formas_pagamento"
        ],
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ da empresa emitente",
            "example": "12345678000123"
          },
          "data_emissao": {
            "type": "string",
            "format": "date-time",
            "description": "Data e hora de emissão com timezone (ISO). Diferença máxima 5 min do horário atual.",
            "example": "2015-11-19T13:54:31-02:00"
          },
          "indicador_inscricao_estadual_destinatario": {
            "type": "string",
            "description": "1 – Contribuinte ICMS; 2 – Isento; 9 – Não contribuinte",
            "example": "9"
          },
          "modalidade_frete": {
            "type": "string",
            "description": "0 – Emitente; 1 – Destinatário; 2 – Terceiros; 9 – Sem frete",
            "example": "9"
          },
          "local_destino": {
            "type": "string",
            "description": "1 – Interna; 2 – Interestadual; 3 – Exterior",
            "example": "1"
          },
          "presenca_comprador": {
            "type": "string",
            "description": "1 – Presencial; 4 – Entrega a domicílio",
            "example": "1"
          },
          "natureza_operacao": {
            "type": "string",
            "description": "Natureza da operação. Omitido será \"VENDA AO CONSUMIDOR\"",
            "example": "VENDA AO CONSUMIDOR"
          },
          "informacoes_adicionais_contribuinte": {
            "type": "string",
            "description": "Informações adicionais"
          },
          "nome_destinatario": {
            "type": "string"
          },
          "cnpj_destinatario": {
            "type": "string"
          },
          "cpf_destinatario": {
            "type": "string"
          },
          "items": {
            "type": "array",
            "description": "Itens da NFC-e (array \"items\")",
            "items": {
              "$ref": "#/components/schemas/ItemNFCe"
            }
          },
          "formas_pagamento": {
            "type": "array",
            "description": "Formas de pagamento (array \"formas_pagamento\")",
            "items": {
              "$ref": "#/components/schemas/FormaPagamentoNFCe"
            }
          },
          "numero": {
            "type": "string",
            "description": "Número da nota (opcional; API pode definir)"
          },
          "serie": {
            "type": "string",
            "description": "Série da nota (opcional)"
          },
          "codigo_unico": {
            "type": "string",
            "description": "Código único (tag cNF) para emissão em contingência offline"
          }
        }
      },
      "ItemNFCe": {
        "type": "object",
        "required": [
          "numero_item",
          "codigo_ncm",
          "codigo_produto",
          "descricao",
          "quantidade_comercial",
          "quantidade_tributavel",
          "cfop",
          "valor_unitario_comercial",
          "valor_unitario_tributavel",
          "valor_bruto",
          "unidade_comercial",
          "unidade_tributavel",
          "icms_origem",
          "icms_situacao_tributaria"
        ],
        "properties": {
          "numero_item": {
            "type": "string",
            "example": "1"
          },
          "codigo_ncm": {
            "type": "string",
            "example": "62044200"
          },
          "codigo_produto": {
            "type": "string",
            "example": "251887"
          },
          "descricao": {
            "type": "string"
          },
          "quantidade_comercial": {
            "type": "number",
            "example": 1
          },
          "quantidade_tributavel": {
            "type": "number",
            "example": 1
          },
          "cfop": {
            "type": "string",
            "example": "5102"
          },
          "valor_unitario_comercial": {
            "type": "number",
            "example": 79
          },
          "valor_unitario_tributavel": {
            "type": "number",
            "example": 79
          },
          "valor_bruto": {
            "type": "number",
            "example": 79
          },
          "valor_desconto": {
            "type": "number",
            "example": 0
          },
          "unidade_comercial": {
            "type": "string",
            "example": "un"
          },
          "unidade_tributavel": {
            "type": "string",
            "example": "un"
          },
          "icms_origem": {
            "type": "string",
            "example": "0"
          },
          "icms_situacao_tributaria": {
            "type": "string",
            "example": "102"
          },
          "valor_total_tributos": {
            "type": "number"
          }
        }
      },
      "FormaPagamentoNFCe": {
        "type": "object",
        "required": [
          "forma_pagamento",
          "valor_pagamento"
        ],
        "properties": {
          "forma_pagamento": {
            "type": "string",
            "description": "01: Dinheiro; 02: Cheque; 03: Crédito; 04: Débito; 05: Crédito Loja; 10-13: Vales; 99: Outros",
            "example": "03"
          },
          "valor_pagamento": {
            "type": "number",
            "example": 79
          },
          "tipo_integracao": {
            "type": "string",
            "description": "1: Integrado (informar cnpj_credenciadora e numero_autorizacao); 2: Não integrado"
          },
          "nome_credenciadora": {
            "type": "string",
            "example": "Cielo"
          },
          "bandeira_operadora": {
            "type": "string",
            "description": "01: Visa; 02: Mastercard; 03: American Express; 99: Outros",
            "example": "02"
          },
          "numero_autorizacao": {
            "type": "string",
            "example": "R07242"
          }
        }
      },
      "NFCeAutorizadaResponse": {
        "title": "Resposta NFC-e autorizada / resultado emissão",
        "type": "object",
        "properties": {
          "cnpj_emitente": {
            "type": "string"
          },
          "ref": {
            "type": "string"
          },
          "status": {
            "type": "string",
            "enum": [
              "autorizado",
              "erro_autorizacao"
            ],
            "description": "autorizado ou erro_autorizacao (emissão síncrona)"
          },
          "status_sefaz": {
            "type": "string"
          },
          "mensagem_sefaz": {
            "type": "string"
          },
          "chave_nfe": {
            "type": "string"
          },
          "numero": {
            "type": "string"
          },
          "serie": {
            "type": "string"
          },
          "caminho_xml_nota_fiscal": {
            "type": "string"
          },
          "caminho_danfe": {
            "type": "string",
            "description": "Formato .html (DANFCe)"
          },
          "qrcode_url": {
            "type": "string",
            "description": "URL do QR Code para consulta pelo consumidor"
          },
          "url_consulta_nf": {
            "type": "string"
          },
          "contingencia_offline": {
            "type": "boolean",
            "description": "Presente quando a nota foi emitida em contingência offline"
          },
          "contingencia_offline_efetivada": {
            "type": "boolean",
            "description": "Se a contingência já foi efetivada na SEFAZ"
          }
        }
      }
    }
  }
}
```