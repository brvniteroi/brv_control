<!-- Fonte: https://doc.focusnfe.com.br/reference/emitir_carta_correcao -->

---
updatedAt: 2026-08-12T19:30:50.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Emitir Carta de Correção

Emite uma Carta de Correção Eletrônica (CCe) para uma NFe autorizada.

Este método é **síncrono**, ou seja, a comunicação com a SEFAZ será feita imediatamente.

A CCe pode ser utilizada para corrigir eventuais erros na NFe. As seguintes informações 
**não podem ser corrigidas**:
- As variáveis que determinam o valor do imposto (base de cálculo, alíquota, etc.)
- A correção de dados cadastrais que implique mudança do remetente ou do destinatário
- A data de emissão ou de saída

É possível enviar até 20 correções diferentes, sendo que será válido sempre a última correção enviada.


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
    "/nfe/{referencia}/carta_correcao": {
      "post": {
        "tags": [
          "NFe"
        ],
        "summary": "Emitir Carta de Correção",
        "description": "Emite uma Carta de Correção Eletrônica (CCe) para uma NFe autorizada.\n\nEste método é **síncrono**, ou seja, a comunicação com a SEFAZ será feita imediatamente.\n\nA CCe pode ser utilizada para corrigir eventuais erros na NFe. As seguintes informações \n**não podem ser corrigidas**:\n- As variáveis que determinam o valor do imposto (base de cálculo, alíquota, etc.)\n- A correção de dados cadastrais que implique mudança do remetente ou do destinatário\n- A data de emissão ou de saída\n\nÉ possível enviar até 20 correções diferentes, sendo que será válido sempre a última correção enviada.\n",
        "operationId": "emitir_carta_correcao",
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
                "$ref": "#/components/schemas/CartaCorrecaoRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Carta de correção autorizada",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/CartaCorrecaoResponse"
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
                  "Requisição inválida": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "Parâmetro \"correcao\" deve ter entre 15 e 1000 caracteres."
                    }
                  },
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
      "CartaCorrecaoRequest": {
        "title": "Requisição de Carta de Correção",
        "type": "object",
        "required": [
          "correcao"
        ],
        "properties": {
          "correcao": {
            "type": "string",
            "description": "Texto da carta de correção (15 a 1000 caracteres)",
            "minLength": 15,
            "maxLength": 1000,
            "example": "Correção do endereço do destinatário"
          },
          "data_evento": {
            "type": "string",
            "format": "date-time",
            "description": "Data do evento (se não informado será usado a data atual)"
          }
        }
      },
      "CartaCorrecaoResponse": {
        "title": "Resposta Carta de Correção",
        "type": "object",
        "properties": {
          "status": {
            "type": "string",
            "description": "Status da carta de correção",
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
          "caminho_xml_carta_correcao": {
            "type": "string",
            "description": "Caminho para download do XML"
          },
          "caminho_pdf_carta_correcao": {
            "type": "string",
            "description": "Caminho para download do PDF"
          },
          "numero_carta_correcao": {
            "type": "integer",
            "description": "Número da carta de correção",
            "example": 1
          }
        }
      }
    }
  }
}
```