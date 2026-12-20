<!-- Fonte: https://doc.focusnfe.com.br/reference/emitir_evento_insucesso_entrega -->

---
updatedAt: 2026-08-12T19:30:50.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Registrar Insucesso na Entrega

Registra um evento de insucesso na entrega da NFe.

O objetivo do evento é permitir ao remetente registrar, por meio de um evento fiscal, 
na respectiva nota fiscal eletrônica que acoberta a entrega da mercadoria os motivos 
que impediram a entrega.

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
    "/nfe/{referencia}/insucesso_entrega": {
      "post": {
        "tags": [
          "NFe"
        ],
        "summary": "Registrar Insucesso na Entrega",
        "description": "Registra um evento de insucesso na entrega da NFe.\n\nO objetivo do evento é permitir ao remetente registrar, por meio de um evento fiscal, \nna respectiva nota fiscal eletrônica que acoberta a entrega da mercadoria os motivos \nque impediram a entrega.\n\nEste método é **síncrono**.\n",
        "operationId": "emitir_evento_insucesso_entrega",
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
                "$ref": "#/components/schemas/InsucessoEntregaRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Insucesso na entrega registrado",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/InsucessoEntregaResponse"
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
                      "mensagem": "Por favor, informe a data da tentativa de entrega."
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
      "InsucessoEntregaRequest": {
        "title": "Requisição de Insucesso na Entrega",
        "type": "object",
        "required": [
          "data_tentativa_entrega",
          "motivo_insucesso",
          "hash_tentativa_entrega"
        ],
        "properties": {
          "data_tentativa_entrega": {
            "type": "string",
            "format": "date-time",
            "description": "Data e hora da tentativa de entrega (formato ISO)",
            "example": "2024-07-24T10:30:56-03:00"
          },
          "numero_tentativas": {
            "type": "integer",
            "description": "Número da tentativa de entrega",
            "example": 4
          },
          "motivo_insucesso": {
            "type": "integer",
            "description": "Motivo do insucesso:\n- 1: Recebedor não encontrado\n- 2: Recusa do recebedor\n- 3: Endereço inexistente\n- 4: Outros (exige justificativa)\n",
            "enum": [
              1,
              2,
              3,
              4
            ],
            "example": 4
          },
          "justificativa_insucesso": {
            "type": "string",
            "description": "Justificativa do motivo do insucesso (obrigatório para motivo_insucesso=4)",
            "example": "Não foi possível realizar a entrega por erro no cadastro do endereço."
          },
          "latitude_entrega": {
            "type": "string",
            "description": "Latitude do ponto de entrega",
            "example": "-25.428400"
          },
          "longitude_entrega": {
            "type": "string",
            "description": "Longitude do ponto de entrega",
            "example": "-49.273300"
          },
          "hash_tentativa_entrega": {
            "type": "string",
            "description": "Hash SHA-1 no formato Base64 da concatenação da chave da NFe + Base64 da imagem",
            "example": "yzmPGyT1YM5KqilP56w+oPlVkx8="
          },
          "data_hash_tentativa": {
            "type": "string",
            "format": "date-time",
            "description": "Data e hora da geração do hash"
          }
        }
      },
      "InsucessoEntregaResponse": {
        "title": "Resposta Insucesso na Entrega",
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
          "caminho_xml_insucesso_entrega": {
            "type": "string",
            "description": "Caminho para download do XML",
            "example": "/arquivos/123456789/202406/XMLs/4124061234567800012355003000000743180111111-ie.xml"
          },
          "numero_insucesso_entrega": {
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