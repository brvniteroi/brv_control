<!-- Fonte: https://doc.focusnfe.com.br/reference/emitir_cte_simp -->

---
updatedAt: 2026-07-08T16:55:29.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Emitir CT-e Simplificado

O CT-e Simplificado possui processamento **síncrono**, de forma análoga ao CT-e OS. A resposta da requisição já poderá conter o status final de autorização ou erro.

A consulta, o cancelamento e a carta de correção utilizam os mesmos endpoints do CT-e (`/cte/{referencia}`).

Abaixo você poderá verificar uma listagem dos principais campos disponíveis. Para verificar a listagem completa de campos veja o link a seguir.

[Documentação completa dos campos do CT-e Simplificado](https://campos.focusnfe.com.br/cte_cteos/ConhecimentoTransporteSimpXML.html)

O CT-e Simplificado utiliza o array `detalhes` para informar as entregas/prestações. Veja a documentação dos itens de detalhe:

* [detalhes](https://campos.focusnfe.com.br/cte_cteos/DetalheEntregaSimpXML.html)

É obrigatório informar o modal. Os modais disponíveis e seus respectivos campos são:

* [modal\_rodoviario](https://campos.focusnfe.com.br/cte_cteos/TransporteRodoviarioXML.html)
* [modal\_aereo](https://campos.focusnfe.com.br/cte_cteos/TransporteAereoXML.html)
* [modal\_aquaviario](https://campos.focusnfe.com.br/cte_cteos/TransporteAquaviarioXML.html)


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
    "/cte_simp": {
      "post": {
        "tags": [
          "CTe/CTeOs"
        ],
        "summary": "Emitir CT-e Simplificado",
        "description": "O CT-e Simplificado possui processamento **síncrono**, de forma análoga ao CT-e OS. A resposta da requisição já poderá conter o status final de autorização ou erro.\n\nA consulta, o cancelamento e a carta de correção utilizam os mesmos endpoints do CT-e (`/cte/{referencia}`).\n\nAbaixo você poderá verificar uma listagem dos principais campos disponíveis. Para verificar a listagem completa de campos veja o link a seguir.\n\n[Documentação completa dos campos do CT-e Simplificado](https://campos.focusnfe.com.br/cte_cteos/ConhecimentoTransporteSimpXML.html)\n\nO CT-e Simplificado utiliza o array `detalhes` para informar as entregas/prestações. Veja a documentação dos itens de detalhe:\n\n* [detalhes](https://campos.focusnfe.com.br/cte_cteos/DetalheEntregaSimpXML.html)\n\nÉ obrigatório informar o modal. Os modais disponíveis e seus respectivos campos são:\n\n* [modal\\_rodoviario](https://campos.focusnfe.com.br/cte_cteos/TransporteRodoviarioXML.html)\n* [modal\\_aereo](https://campos.focusnfe.com.br/cte_cteos/TransporteAereoXML.html)\n* [modal\\_aquaviario](https://campos.focusnfe.com.br/cte_cteos/TransporteAquaviarioXML.html)\n",
        "operationId": "emitir_cte_simp",
        "parameters": [
          {
            "name": "ref",
            "in": "query",
            "required": true,
            "description": "Referência do CT-e Simplificado",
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
                "CteSimp": {
                  "$ref": "#/components/examples/CteSimpRequest"
                }
              }
            }
          }
        },
        "responses": {
          "202": {
            "description": "Requisição processada (autorização síncrona)",
            "content": {
              "application/json": {
                "schema": {
                  "oneOf": [
                    {
                      "$ref": "#/components/schemas/AutorizadaResumidoResponse"
                    },
                    {
                      "$ref": "#/components/schemas/ErroAutorizacaoResponse"
                    }
                  ]
                },
                "examples": {
                  "Autorizado": {
                    "$ref": "#/components/examples/CteSimpAutorizadaResumidoResponse"
                  },
                  "Erro autorização": {
                    "$ref": "#/components/examples/ErroAutorizacaoResponse"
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
                  "Modelo inválido": {
                    "value": {
                      "codigo": "modelo_invalido",
                      "mensagem": "Para esta URL só é permitida a emissão de CT-e Simplificado (modelo 57s)."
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
                      "mensagem": "Já existe um CT-e utilizando a referencia 123456 em processamento."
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
      "AutorizadaResumidoResponse": {
        "title": "Autorizado Resumido",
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
          },
          "status_sefaz": {
            "type": "string",
            "description": "Status da SEFAZ"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem da SEFAZ"
          },
          "chave": {
            "type": "string",
            "description": "Chave do CTe/CTeOS"
          },
          "numero": {
            "type": "string",
            "description": "Número do CTe/CTeOS"
          },
          "serie": {
            "type": "string",
            "description": "Série do CTe/CTeOS"
          },
          "modelo": {
            "type": "string",
            "description": "Modelo do CTe/CTeOS"
          },
          "caminho_xml": {
            "type": "string",
            "description": "Caminho do XML do CTe/CTeOS"
          },
          "caminho_dacte": {
            "type": "string",
            "description": "Caminho do DACTe do CTe/CTeOS"
          }
        }
      },
      "ErroAutorizacaoResponse": {
        "title": "Erro autorização",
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
            "description": "Status do CTe/CTeOS",
            "enum": [
              "erro_autorizacao"
            ]
          },
          "status_sefaz": {
            "type": "string",
            "description": "Status da SEFAZ"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem da SEFAZ"
          },
          "erros": {
            "type": "array",
            "description": "Lista de erros de validação ou rejeição",
            "items": {
              "$ref": "#/components/schemas/ErrorResponse"
            }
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
      "CteSimpRequest": {
        "value": {
          "cfop": "6353",
          "natureza_operacao": "PRESTACAO DE SERVICO DE TRANSPORTE A ESTABELECIMENTO COMERCIAL",
          "data_emissao": "2026-03-30T12:18:40-03:00",
          "tipo_documento": 5,
          "codigo_municipio_envio": "3125101",
          "municipio_envio": "Extrema",
          "uf_envio": "MG",
          "modal": "01",
          "tipo_servico": 0,
          "uf_inicio": "MG",
          "uf_fim": "SP",
          "recebedor_retira": 1,
          "servico_tomador": 4,
          "indicador_inscricao_estadual_tomador": "1",
          "cnpj_emitente": "12345678000123",
          "inscricao_estadual_emitente": "44510540078",
          "nome_emitente": "TRANSPORTES EXEMPLO FICTICIO LTDA",
          "nome_fantasia_emitente": "Transp. Exemplo",
          "logradouro_emitente": "Rua das Flores",
          "numero_emitente": "1500",
          "bairro_emitente": "Industrial",
          "codigo_municipio_emitente": "3106200",
          "municipio_emitente": "Belo Horizonte",
          "cep_emitente": "31255170",
          "uf_emitente": "MG",
          "telefone_emitente": "3133334400",
          "regime_tributario_emitente": "3",
          "cnpj_tomador": "11222333000181",
          "inscricao_estadual_tomador": "112223330001",
          "nome_tomador": "DISTRIBUIDORA BETA FICTICIA LTDA",
          "logradouro_tomador": "Av. Central",
          "numero_tomador": "471",
          "bairro_tomador": "Centro",
          "codigo_municipio_tomador": "3552205",
          "municipio_tomador": "Sorocaba",
          "cep_tomador": "18035070",
          "uf_tomador": "SP",
          "valor_total_prestacao": "2935.80",
          "valor_total_receber": "2935.80",
          "valor_total_carga": "20210.00",
          "produto_predominante": "Autopeças diversas",
          "quantidades": [
            {
              "codigo_unidade_medida": "01",
              "tipo_medida": "peso bruto",
              "quantidade": "300.0000"
            }
          ],
          "detalhes": [
            {
              "numero_item": 1,
              "codigo_municipio_inicio": "3125101",
              "municipio_inicio": "Extrema",
              "codigo_municipio_fim": "3552205",
              "municipio_fim": "Sorocaba",
              "valor_prestacao": "2935.80",
              "valor_receber": "2935.80",
              "nfes": [
                {
                  "chave_nfe": "35122225222278000855550010000002821510931504"
                }
              ]
            }
          ],
          "icms_situacao_tributaria": "00",
          "icms_base_calculo": "2935.80",
          "icms_aliquota": "12.00",
          "icms_valor": "352.30",
          "modal_rodoviario": {
            "rntrc": "12345678"
          }
        }
      },
      "CteSimpAutorizadaResumidoResponse": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "123456",
          "status": "autorizado",
          "status_sefaz": "100",
          "mensagem_sefaz": "Autorizado o uso do CT-e",
          "chave": "CTe31250712345678000123570010000000071621015277",
          "numero": "1",
          "serie": "1",
          "modelo": "57s",
          "caminho_xml": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202507/XMLs/CTe31250712345678000123570010000000071621015277-cte.xml",
          "caminho_dacte": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202507/DACTEs/31250712345678000123570010000000071621015277.pdf"
        }
      },
      "ErroAutorizacaoResponse": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "123456",
          "status": "erro_autorizacao",
          "status_sefaz": "704",
          "mensagem_sefaz": "Rejeição: Data de emissão atrasada",
          "erros": [
            {
              "codigo": "",
              "mensagem": "Data de emissão atrasada"
            }
          ]
        }
      }
    }
  }
}
```