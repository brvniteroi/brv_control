<!-- Fonte: https://doc.focusnfe.com.br/reference/emitir_nfgas -->

---
updatedAt: 2026-12-03T21:56:39.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Emitir

Quando uma NFGás é enviada para processamento, é realizada uma pré-validação, caso ocorra algum problema como: ausência de campos essenciais, formato de dados incorreto ou problemas com o cadastro do emitente em nossa base, a NFGás não será aceita e você receberá uma mensagem de erro de forma **síncrona**.

Caso a NFGás seja aceita para processamento, ela será enviada para uma fila e será processada de forma **assíncrona**. Com isto, a NFGás poderá ser autorizada ou retornar um erro, de acordo com a validação da SEFAZ.

Para verificar se a NFGás já foi autorizada, você terá que efetuar uma consulta ou se utilizar de webhooks (gatilhos).

Abaixo você poderá verificar uma listagem dos principais campos disponíveis. Para acompanhar publicações técnicas oficiais consulte o portal da NFGás.

[Documentação completa de campos da NFGás](https://campos.focusnfe.com.br/nfgas/NotaFiscalGasXML.html)


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "NFGás (Beta)",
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
      "name": "NFGás (Beta)",
      "description": "Operações relacionadas à Nota Fiscal Eletrônica do Gás (NFGás)."
    }
  ],
  "paths": {
    "/nfgas": {
      "post": {
        "tags": [
          "NFGás (Beta)"
        ],
        "summary": "Emitir",
        "description": "Quando uma NFGás é enviada para processamento, é realizada uma pré-validação, caso ocorra algum problema como: ausência de campos essenciais, formato de dados incorreto ou problemas com o cadastro do emitente em nossa base, a NFGás não será aceita e você receberá uma mensagem de erro de forma **síncrona**.\n\nCaso a NFGás seja aceita para processamento, ela será enviada para uma fila e será processada de forma **assíncrona**. Com isto, a NFGás poderá ser autorizada ou retornar um erro, de acordo com a validação da SEFAZ.\n\nPara verificar se a NFGás já foi autorizada, você terá que efetuar uma consulta ou se utilizar de webhooks (gatilhos).\n\nAbaixo você poderá verificar uma listagem dos principais campos disponíveis. Para acompanhar publicações técnicas oficiais consulte o portal da NFGás.\n\n[Documentação completa de campos da NFGás](https://campos.focusnfe.com.br/nfgas/NotaFiscalGasXML.html)\n",
        "operationId": "emitir_nfgas",
        "parameters": [
          {
            "name": "ref",
            "in": "query",
            "required": true,
            "description": "Referência da NFGás",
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
                "$ref": "#/components/schemas/NfgasRequest"
              },
              "examples": {
                "NFGás": {
                  "$ref": "#/components/examples/NfgasRequest"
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
                  "$ref": "#/components/schemas/NfgasResponseProcessando"
                },
                "examples": {
                  "Processando autorização": {
                    "$ref": "#/components/examples/NfgasResponseProcessando"
                  }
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
      "NfgasRequest": {
        "title": "Campos de envio",
        "type": "object",
        "required": [
          "natureza_operacao",
          "data_emissao",
          "tipo_documento",
          "cnpj_emitente",
          "inscricao_estadual_emitente",
          "nome_emitente",
          "cnpj_destinatario",
          "inscricao_estadual_destinatario",
          "nome_destinatario",
          "valor_total",
          "cfop",
          "codigo_municipio",
          "municipio",
          "uf"
        ],
        "properties": {
          "natureza_operacao": {
            "type": "string",
            "description": "Natureza da Operação.",
            "example": "Venda de mercadoria"
          },
          "data_emissao": {
            "type": "string",
            "format": "date-time",
            "description": "Data e hora de emissão da NFGás.",
            "example": "2024-01-15T10:00:00-03:00"
          },
          "tipo_documento": {
            "type": "string",
            "description": "Tipo de documento da NFGás.",
            "example": "0"
          },
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente (sem pontuação; aceita CNPJ alfanumérico).",
            "example": "12345678000123"
          },
          "inscricao_estadual_emitente": {
            "type": "string",
            "description": "Inscrição Estadual do emitente.",
            "example": "123456789"
          },
          "nome_emitente": {
            "type": "string",
            "description": "Nome/Razão Social do emitente.",
            "example": "EMPRESA LTDA"
          },
          "nome_fantasia_emitente": {
            "type": "string",
            "description": "Nome fantasia do emitente.",
            "example": "EMPRESA"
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
            "description": "Código IBGE do município do emitente.",
            "example": "3550308"
          },
          "municipio_emitente": {
            "type": "string",
            "description": "Nome do município do emitente.",
            "example": "São Paulo"
          },
          "cep_emitente": {
            "type": "string",
            "description": "CEP do endereço do emitente.",
            "example": "01234-567"
          },
          "uf_emitente": {
            "type": "string",
            "description": "UF do emitente.",
            "example": "SP"
          },
          "telefone_emitente": {
            "type": "string",
            "description": "Telefone do emitente.",
            "example": "11999999999"
          },
          "cnpj_destinatario": {
            "type": "string",
            "description": "CNPJ do destinatário (sem pontuação; aceita CNPJ alfanumérico).",
            "example": "12345678000123"
          },
          "inscricao_estadual_destinatario": {
            "type": "string",
            "description": "Inscrição Estadual do destinatário.",
            "example": "987654321"
          },
          "nome_destinatario": {
            "type": "string",
            "description": "Nome/Razão Social do destinatário.",
            "example": "CLIENTE LTDA"
          },
          "nome_fantasia_destinatario": {
            "type": "string",
            "description": "Nome fantasia do destinatário.",
            "example": "CLIENTE"
          },
          "logradouro_destinatario": {
            "type": "string",
            "description": "Logradouro do endereço do destinatário.",
            "example": "Av. Principal"
          },
          "numero_destinatario": {
            "type": "string",
            "description": "Número do endereço do destinatário.",
            "example": "456"
          },
          "complemento_destinatario": {
            "type": "string",
            "description": "Complemento do endereço do destinatário.",
            "example": "Andar 2"
          },
          "bairro_destinatario": {
            "type": "string",
            "description": "Bairro do endereço do destinatário.",
            "example": "Vila Nova"
          },
          "codigo_municipio_destinatario": {
            "type": "string",
            "description": "Código IBGE do município do destinatário.",
            "example": "3550308"
          },
          "municipio_destinatario": {
            "type": "string",
            "description": "Nome do município do destinatário.",
            "example": "São Paulo"
          },
          "cep_destinatario": {
            "type": "string",
            "description": "CEP do endereço do destinatário.",
            "example": "01234-567"
          },
          "uf_destinatario": {
            "type": "string",
            "description": "UF do destinatario.",
            "example": "SP"
          },
          "telefone_destinatario": {
            "type": "string",
            "description": "Telefone do destinatario.",
            "example": "11988888888"
          },
          "valor_total": {
            "type": "string",
            "description": "Valor total da NFGás.",
            "example": "100.00"
          },
          "valor_frete": {
            "type": "string",
            "description": "Valor do frete.",
            "example": "10.00"
          },
          "valor_seguro": {
            "type": "string",
            "description": "Valor do seguro.",
            "example": "5.00"
          },
          "valor_desconto": {
            "type": "string",
            "description": "Valor do desconto.",
            "example": "15.00"
          },
          "valor_outras_despesas": {
            "type": "string",
            "description": "Valor de outras despesas.",
            "example": "2.00"
          },
          "cfop": {
            "type": "string",
            "description": "CFOP - Código Fiscal de Operações e Prestações.",
            "example": "5102"
          },
          "codigo_municipio": {
            "type": "string",
            "description": "Código IBGE do município de ocorrência.",
            "example": "3550308"
          },
          "municipio": {
            "type": "string",
            "description": "Nome do município de ocorrência.",
            "example": "São Paulo"
          },
          "uf": {
            "type": "string",
            "description": "UF de ocorrência.",
            "example": "SP"
          },
          "observacoes": {
            "type": "string",
            "description": "Observações adicionais.",
            "example": "Observação importante"
          },
          "itens": {
            "type": "array",
            "description": "Lista de itens da NFGás.",
            "items": {
              "$ref": "#/components/schemas/ItemNfgas"
            }
          },
          "forma_pagamento": {
            "type": "string",
            "description": "Forma de pagamento.",
            "example": "01"
          },
          "condicao_pagamento": {
            "type": "string",
            "description": "Condição de pagamento.",
            "example": "À vista"
          }
        }
      },
      "ItemNfgas": {
        "title": "Item NFGás",
        "type": "object",
        "required": [
          "codigo_produto",
          "descricao",
          "quantidade",
          "valor_unitario",
          "valor_total"
        ],
        "properties": {
          "codigo_produto": {
            "type": "string",
            "description": "Código do produto.",
            "example": "001"
          },
          "descricao": {
            "type": "string",
            "description": "Descrição do produto.",
            "example": "Produto exemplo"
          },
          "quantidade": {
            "type": "string",
            "description": "Quantidade do produto.",
            "example": "10.00"
          },
          "valor_unitario": {
            "type": "string",
            "description": "Valor unitário do produto.",
            "example": "10.00"
          },
          "valor_total": {
            "type": "string",
            "description": "Valor total do item.",
            "example": "100.00"
          },
          "unidade_comercial": {
            "type": "string",
            "description": "Unidade comercial.",
            "example": "UN"
          },
          "codigo_ncm": {
            "type": "string",
            "description": "Código NCM do produto.",
            "example": "12345678"
          },
          "cfop": {
            "type": "string",
            "description": "CFOP específico do item.",
            "example": "5102"
          }
        }
      },
      "NfgasResponseProcessando": {
        "title": "Processando autorização",
        "type": "object",
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente"
          },
          "ref": {
            "type": "string",
            "description": "Referência única da NFGás."
          },
          "status": {
            "type": "string",
            "description": "Status da NFGás"
          }
        }
      },
      "ErrorResponse": {
        "title": "Erro",
        "type": "object",
        "properties": {
          "codigo": {
            "type": "string",
            "description": "Codigo do erro."
          },
          "mensagem": {
            "type": "string",
            "description": "Mensagem do erro."
          }
        }
      }
    },
    "examples": {
      "NfgasRequest": {
        "value": {
          "natureza_operacao": "Venda de mercadoria",
          "data_emissao": "2024-01-15T10:00:00-03:00",
          "tipo_documento": "0",
          "cnpj_emitente": "12345678000123",
          "inscricao_estadual_emitente": "123456789",
          "nome_emitente": "EMPRESA LTDA",
          "nome_fantasia_emitente": "EMPRESA",
          "logradouro_emitente": "Rua das Flores",
          "numero_emitente": "123",
          "complemento_emitente": "Sala 1",
          "bairro_emitente": "Centro",
          "codigo_municipio_emitente": "3550308",
          "municipio_emitente": "São Paulo",
          "cep_emitente": "01234-567",
          "uf_emitente": "SP",
          "telefone_emitente": "11999999999",
          "cnpj_destinatario": "12345678000123",
          "inscricao_estadual_destinatario": "987654321",
          "nome_destinatario": "CLIENTE LTDA",
          "nome_fantasia_destinatario": "CLIENTE",
          "logradouro_destinatario": "Av. Principal",
          "numero_destinatario": "456",
          "complemento_destinatario": "Andar 2",
          "bairro_destinatario": "Vila Nova",
          "codigo_municipio_destinatario": "3550308",
          "municipio_destinatario": "São Paulo",
          "cep_destinatario": "01234-567",
          "uf_destinatario": "SP",
          "telefone_destinatario": "11988888888",
          "valor_total": "100.00",
          "valor_frete": "10.00",
          "valor_seguro": "5.00",
          "valor_desconto": "15.00",
          "valor_outras_despesas": "2.00",
          "cfop": "5102",
          "codigo_municipio": "3550308",
          "municipio": "São Paulo",
          "uf": "SP",
          "observacoes": "Observação importante",
          "itens": [
            {
              "codigo_produto": "001",
              "descricao": "Produto exemplo",
              "quantidade": "10.00",
              "valor_unitario": "10.00",
              "valor_total": "100.00",
              "unidade_comercial": "UN",
              "codigo_ncm": "12345678",
              "cfop": "5102"
            }
          ],
          "forma_pagamento": "01",
          "condicao_pagamento": "À vista"
        }
      },
      "NfgasResponseProcessando": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "123456",
          "status": "processando_autorizacao"
        }
      }
    }
  }
}
```