<!-- Fonte: https://doc.focusnfe.com.br/reference/emitir_evento_econf -->

---
updatedAt: 2026-08-12T19:30:50.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Registrar Conciliação Financeira (ECONF)

Registra um evento de Conciliação Financeira (ECONF) para uma NFe.

A utilização do Evento de Conciliação Financeira é facultativa e tem o objetivo de 
auxiliar as empresas que buscam demonstrar a existência de conformidade fiscal entre 
as informações financeiras e de meios de pagamentos e os documentos fiscais emitidos.

Este método é **síncrono**.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "NFe",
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
      "name": "NFe",
      "description": "Operações relacionadas a Notas Fiscais Eletrônicas (NFe)"
    }
  ],
  "paths": {
    "/nfe/{referencia}/econf": {
      "post": {
        "tags": [
          "NFe"
        ],
        "summary": "Registrar Conciliação Financeira (ECONF)",
        "description": "Registra um evento de Conciliação Financeira (ECONF) para uma NFe.\n\nA utilização do Evento de Conciliação Financeira é facultativa e tem o objetivo de \nauxiliar as empresas que buscam demonstrar a existência de conformidade fiscal entre \nas informações financeiras e de meios de pagamentos e os documentos fiscais emitidos.\n\nEste método é **síncrono**.\n",
        "operationId": "emitir_evento_econf",
        "parameters": [
          {
            "name": "referencia",
            "in": "path",
            "required": true,
            "description": "Referência da NFe",
            "schema": {
              "type": "string",
              "example": "12345"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/EconfRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "ECONF registrado com sucesso",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/EconfResponse"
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
                  "Não autorizada": {
                    "$ref": "#/components/examples/NaoAutorizado"
                  }
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "404": {
            "$ref": "#/components/responses/NotFound"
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
                "example": {
                  "codigo": "erro_validacao_schema",
                  "mensagem": "18:0: ERROR: Element '{http://www.portalfiscal.inf.br/nfe}xPag': This element is not expected. Expected is one of ( {http://www.portalfiscal.inf.br/nfe}indPag, {http://www.portalfiscal.inf.br/nfe}tPag )."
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
              "mensagem": "Recebida requisição vazia quando eram esperados dados."
            }
          }
        }
      },
      "NotFound": {
        "description": "Recurso não encontrado",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "nao_encontrado",
              "mensagem": "Nota fiscal não encontrada."
            }
          }
        }
      }
    },
    "examples": {
      "NaoAutorizado": {
        "value": {
          "codigo": "nfe_nao_autorizada",
          "mensagem": "Nota fiscal não autorizada."
        }
      }
    },
    "schemas": {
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
                "mensagem": {
                  "type": "string",
                  "description": "Mensagem do erro."
                },
                "campo": {
                  "type": "string",
                  "description": "Nome do campo que causou o erro."
                }
              }
            }
          }
        }
      },
      "EconfRequest": {
        "title": "Requisição de Conciliação Financeira (ECONF)",
        "type": "object",
        "required": [
          "detalhes_pagamento"
        ],
        "properties": {
          "detalhes_pagamento": {
            "type": "array",
            "description": "Detalhamento do pagamento (1 a 100 itens)",
            "minItems": 1,
            "maxItems": 100,
            "items": {
              "$ref": "#/components/schemas/DetalhePagamentoEconf"
            }
          }
        }
      },
      "DetalhePagamentoEconf": {
        "title": "Detalhe do Pagamento ECONF",
        "type": "object",
        "required": [
          "forma_pagamento",
          "valor_pagamento",
          "data_pagamento"
        ],
        "properties": {
          "indicador_pagamento": {
            "type": "string",
            "description": "Indicador da Forma de Pagamento:\n- 0: Pagamento à Vista\n- 1: Pagamento à Prazo\n",
            "enum": [
              "0",
              "1"
            ],
            "example": "0"
          },
          "forma_pagamento": {
            "type": "string",
            "description": "Forma de pagamento:\n- 01: Dinheiro\n- 02: Cheque\n- 03: Cartão de Crédito\n- 04: Cartão de Débito\n- 05: Cartão da Loja (Private Label)\n- 10: Vale Alimentação\n- 11: Vale Refeição\n- 12: Vale Presente\n- 13: Vale Combustível\n- 14: Duplicata Mercantil\n- 15: Boleto Bancário\n- 16: Depósito Bancário\n- 17: PIX Dinâmico\n- 18: Transferência bancária, Carteira Digital\n- 19: Cashback, Crédito Virtual\n- 20: PIX Estático\n- 21: Crédito em Loja\n- 22: Pagamento Eletrônico não Informado\n- 90: Sem pagamento\n- 99: Outros\n",
            "example": "01"
          },
          "descricao_pagamento": {
            "type": "string",
            "description": "Descrição do pagamento",
            "example": "Exemplo de evento de conciliação financeira"
          },
          "valor_pagamento": {
            "type": "number",
            "format": "float",
            "description": "Valor do pagamento",
            "example": 1
          },
          "data_pagamento": {
            "type": "string",
            "format": "date",
            "description": "Data do pagamento",
            "example": "2025-02-10"
          },
          "cnpj_transacional": {
            "type": "string",
            "description": "CNPJ do estabelecimento onde o pagamento foi processado",
            "example": "12345678000123"
          },
          "uf_transacional": {
            "type": "string",
            "description": "UF do CNPJ transacional (obrigatório se informado cnpj_transacional)",
            "example": "PR"
          },
          "cnpj_instituicao_financeira": {
            "type": "string",
            "description": "CNPJ da instituição financeira/adquirente",
            "example": "12345678000123"
          },
          "bandeira_operadora": {
            "type": "string",
            "description": "Bandeira da operadora de cartão:\n- 01: Visa\n- 02: Mastercard\n- 03: American Express\n- 04: Sorocred\n- 05: Diners Club\n- 06: Elo\n- 07: Hipercard\n- 08: Aura\n- 09: Cabal\n- 10: Alelo\n- 99: Outros\n",
            "example": "01"
          },
          "numero_autorizacao": {
            "type": "string",
            "description": "Número da autorização da transação",
            "example": "1234"
          },
          "cnpj_beneficiario": {
            "type": "string",
            "description": "CNPJ do estabelecimento beneficiário do pagamento",
            "example": "12345678000123"
          },
          "uf_beneficiario": {
            "type": "string",
            "description": "UF do CNPJ beneficiário (obrigatório se informado cnpj_beneficiario)",
            "example": "PR"
          }
        }
      },
      "EconfResponse": {
        "title": "Resposta Conciliação Financeira (ECONF)",
        "type": "object",
        "properties": {
          "status": {
            "type": "string",
            "description": "Status do evento",
            "enum": [
              "autorizado",
              "erro_autorizacao"
            ],
            "example": "autorizado"
          },
          "status_sefaz": {
            "type": "string",
            "description": "Status na SEFAZ",
            "example": "135"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem descritiva da SEFAZ",
            "example": "Evento registrado e vinculado a NF-e"
          },
          "caminho_xml_conciliacao_financeira": {
            "type": "string",
            "description": "Caminho para download do XML",
            "example": "/arquivos/12345678000123/201906/XMLs/41190612345678000123550010000000221923094166-cf-01.xml"
          },
          "numero_conciliacao_financeira": {
            "type": "integer",
            "description": "Número sequencial do evento",
            "example": 1
          },
          "numero_protocolo": {
            "type": "string",
            "description": "Número do protocolo",
            "example": "335250000000445"
          }
        }
      }
    }
  }
}
```