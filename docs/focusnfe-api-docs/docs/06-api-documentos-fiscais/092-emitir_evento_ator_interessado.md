<!-- Fonte: https://doc.focusnfe.com.br/reference/emitir_evento_ator_interessado -->

---
updatedAt: 2026-08-12T19:30:50.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Registrar Ator Interessado

Registra um ator interessado para uma NFe autorizada.

O objetivo do evento **Ator Interessado** é permitir que o emitente informe a identificação 
do transportador (ou outra pessoa interessada) a qualquer momento, como uma das pessoas 
autorizadas a acessar o XML da NF-e.

Este método é **síncrono**.

Este evento somente pode ser gerado no prazo de 6 meses após a data de autorização da NF-e.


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
    "/nfe/{referencia}/ator_interessado": {
      "post": {
        "tags": [
          "NFe"
        ],
        "summary": "Registrar Ator Interessado",
        "description": "Registra um ator interessado para uma NFe autorizada.\n\nO objetivo do evento **Ator Interessado** é permitir que o emitente informe a identificação \ndo transportador (ou outra pessoa interessada) a qualquer momento, como uma das pessoas \nautorizadas a acessar o XML da NF-e.\n\nEste método é **síncrono**.\n\nEste evento somente pode ser gerado no prazo de 6 meses após a data de autorização da NF-e.\n",
        "operationId": "emitir_evento_ator_interessado",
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
                "$ref": "#/components/schemas/AtorInteressadoRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Ator interessado registrado",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/AtorInteressadoResponse"
                },
                "examples": {
                  "Ator interessado registrado": {
                    "value": {
                      "status": "autorizado",
                      "status_sefa": 135,
                      "mensagem_sefaz": "Evento registrado e vinculado a NF-e",
                      "caminho_xml_evento_ator_interessado": "/arquivos/123456789/202406/XMLs/4124061234567800012355003000000743180111111-ato-01.xml",
                      "numero_evento_ator_interessado\"": 1
                    }
                  },
                  "Erro de autorização": {
                    "value": {
                      "status_sefaz": 371,
                      "mensagem_sefaz": "Rejeicao: CNPJ/CPF Autorizado nao e emitente de CT-e.",
                      "status": "erro_autorizacao"
                    }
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
                  "Requisição inválida": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "Por favor, informe o CNPJ ou CPF do ator interessado."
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
      "AtorInteressadoRequest": {
        "title": "Requisição de Ator Interessado",
        "type": "object",
        "properties": {
          "cpf": {
            "type": "string",
            "description": "CPF do ator interessado",
            "example": "12345678901"
          },
          "cnpj": {
            "type": "string",
            "description": "CNPJ do ator interessado"
          },
          "permite_autorizacao_terceiros": {
            "type": "boolean",
            "description": "Permite que o transportador ou destinatário adicionem outros fornecedores",
            "example": true
          }
        }
      },
      "AtorInteressadoResponse": {
        "title": "Resposta Ator Interessado",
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
          "caminho_xml_evento_ator_interessado": {
            "type": "string",
            "description": "Caminho para download do XML"
          },
          "numero_evento_ator_interessado": {
            "type": "integer",
            "description": "Número sequencial do evento",
            "example": 1
          }
        }
      }
    }
  }
}
```