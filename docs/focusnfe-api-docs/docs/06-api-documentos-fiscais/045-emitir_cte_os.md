<!-- Fonte: https://doc.focusnfe.com.br/reference/emitir_cte_os -->

---
updatedAt: 2026-07-08T16:55:29.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Emitir CT-e OS

Diferente do CT-e, o CT-es OS (CT-e para outros serviços) possui processamento **síncrono**.

Abaixo você poderá verificar uma listagem dos principais campos disponíveis. Para verificar a listagem completa de campos veja o link a seguir.

[Documentação completa dos campos do CT-e OS](https://focusnfe.com.br/doc/#cte-e-cte-os_campos-de-um-cte)

Para o CT-e OS é necessário informar do modal apenas quando este for rodoviário. Nos outros casos não é necessário. O link a seguir destaca todos os campos do modal rodoviário.

* [modal\_rodoviario](https://campos.focusnfe.com.br/cte_cteos/TransporteRodoviarioOsXML.html)


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "CTe/CTeOs",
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
      "name": "CTe/CTeOs",
      "description": "Operações relacionadas ao Conhecimento de Transporte Eletrônico (CT-e, CT-e OS e CT-e Simplificado)."
    }
  ],
  "paths": {
    "/cte_os": {
      "post": {
        "tags": [
          "CTe/CTeOs"
        ],
        "summary": "Emitir CT-e OS",
        "description": "Diferente do CT-e, o CT-es OS (CT-e para outros serviços) possui processamento **síncrono**.\n\nAbaixo você poderá verificar uma listagem dos principais campos disponíveis. Para verificar a listagem completa de campos veja o link a seguir.\n\n[Documentação completa dos campos do CT-e OS](https://focusnfe.com.br/doc/#cte-e-cte-os_campos-de-um-cte)\n\nPara o CT-e OS é necessário informar do modal apenas quando este for rodoviário. Nos outros casos não é necessário. O link a seguir destaca todos os campos do modal rodoviário.\n\n* [modal\\_rodoviario](https://campos.focusnfe.com.br/cte_cteos/TransporteRodoviarioOsXML.html)\n",
        "operationId": "emitir_cte_os",
        "parameters": [
          {
            "name": "ref",
            "in": "query",
            "required": true,
            "description": "Referência do CT-e OS",
            "schema": {
              "type": "string",
              "example": "123456"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CteRequest"
              },
              "examples": {
                "CteOs": {
                  "$ref": "#/components/examples/CteOsRequest"
                }
              }
            }
          }
        },
        "responses": {
          "202": {
            "description": "Requisição aceita para processamento",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ProcessandoAutorizacaoResponse"
                },
                "examples": {
                  "Processando autorização": {
                    "$ref": "#/components/examples/ProcessandoAutorizacaoResponse"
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
                  "Modal não informado": {
                    "value": {
                      "codigo": "parametros_modal_nao_informados",
                      "mensagem": "Parâmetros do modal não informados."
                    }
                  },
                  "Requisição inválida": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "Parâmetro \"ref\" não informado."
                    }
                  }
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "409": {
            "description": "A requisição não pôde ser concluída devido a um conflito com o estado atual do recurso",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                },
                "examples": {
                  "Em processamento": {
                    "value": {
                      "codigo": "cte_em_processamento",
                      "mensagem": "Já existe um CT-e utilizando a referencia ticket182538_2 em processamento."
                    }
                  },
                  "Já autorizado": {
                    "value": {
                      "codigo": "cte_ja_autorizado",
                      "mensagem": "Já existe um CT-e autorizado utilizando esta referência. Por favor, tente emitir utilizando outra referência."
                    }
                  }
                }
              }
            }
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
      }
    },
    "schemas": {
      "CteRequest": {
        "title": "Campos de envio",
        "type": "object",
        "properties": {
          "cfop": {
            "type": "string",
            "description": "CFOP - Código Fiscal de Operações e Prestações."
          },
          "natureza_operacao": {
            "type": "string",
            "description": "Natureza da Operação."
          },
          "data_emissao": {
            "type": "string",
            "format": "date-time",
            "description": "Data e hora de emissão do CT-e."
          },
          "tipo_documento": {
            "type": "string",
            "description": "Tipo de Serviço do CT-e."
          },
          "codigo_municipio_envio": {
            "type": "string",
            "description": "Código IBGE do município de início da prestação."
          },
          "municipio_envio": {
            "type": "string",
            "description": "Nome do município de término da prestação.\""
          }
        }
      },
      "ProcessandoAutorizacaoResponse": {
        "title": "Processando autorização",
        "type": "object",
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente"
          },
          "ref": {
            "type": "string",
            "description": "Referência única do CT-e."
          },
          "status": {
            "type": "string",
            "description": "Status do CTe/CTeOS"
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
          },
          "erros": {
            "type": "array",
            "description": "Lista de erros.",
            "items": {
              "type": "object",
              "properties": {
                "numero_correcao": {
                  "type": "integer",
                  "description": "Número da correção com erro."
                },
                "erros": {
                  "type": "array",
                  "description": "Lista de mensagens de erro associadas à correção.",
                  "items": {
                    "type": "string"
                  }
                }
              }
            }
          }
        }
      }
    },
    "examples": {
      "CteOsRequest": {
        "value": {
          "bairro_emitente": "São Francisco",
          "bairro_tomador": "Centro",
          "cep_emitente": "30130100",
          "cep_tomador": "01310100",
          "cfop": "5932",
          "cnpj_emitente": "12345678000123",
          "cnpj_tomador": "55667788000144",
          "codigo_municipio_emitente": "3106200",
          "codigo_municipio_envio": "3106200",
          "codigo_municipio_fim": "3550308",
          "codigo_municipio_inicio": "3106200",
          "codigo_municipio_tomador": "3550308",
          "codigo_pais_tomador": "1058",
          "complemento_emitente": "Sala 201",
          "complemento_tomador": "5º andar",
          "data_emissao": "2026-03-30T14:00:00-03:00",
          "descricao_servico": "Transporte de documentos e pequenas encomendas urbanas",
          "email": "operacoes@transporte-exemplo-ficticio.com.br",
          "email_tomador": "compras@cliente-exemplo-ficticio.com.br",
          "funcionario_emissor": "João da Silva (fictício)",
          "icms_situacao_tributaria": "000",
          "indicador_inscricao_estadual_tomador": "1",
          "inscricao_estadual_emitente": "062345678",
          "inscricao_estadual_tomador": "112223334",
          "logradouro_emitente": "Av. Afonso Pena",
          "logradouro_tomador": "Av. Paulista",
          "modal": "00",
          "municipio_emitente": "Belo Horizonte",
          "municipio_envio": "Belo Horizonte",
          "municipio_fim": "São Paulo",
          "municipio_inicio": "Belo Horizonte",
          "municipio_tomador": "São Paulo",
          "natureza_operacao": "TRANSPORTE DE SERVICO DE CORREIO OU DE CARGA",
          "nome_emitente": "TRANSPORTES EXEMPLO FICTICIO LTDA",
          "nome_fantasia_emitente": "Transp. Exemplo",
          "nome_tomador": "EMPRESA TOMADORA FICTICIA LTDA",
          "numero_emitente": "3000",
          "numero_tomador": "1000",
          "observacoes": "Coleta agendada; CT-e OS emitido em ambiente de homologação fictício.",
          "pais_tomador": "Brasil",
          "quantidade": "1",
          "telefone_emitente": "3133334400",
          "tipo_documento": 0,
          "tipo_servico": 6,
          "uf_emitente": "MG",
          "uf_envio": "MG",
          "uf_fim": "SP",
          "uf_inicio": "MG",
          "uf_tomador": "SP",
          "valor_inss": "0.00",
          "valor_receber": "450.00",
          "valor_total": "450.00"
        }
      },
      "ProcessandoAutorizacaoResponse": {
        "value": {
          "cnpj_prestador": "12345678000123",
          "ref": "123456",
          "status": "processando_autorizacao"
        }
      }
    }
  }
}
```