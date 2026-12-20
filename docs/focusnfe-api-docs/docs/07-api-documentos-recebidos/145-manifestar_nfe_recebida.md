<!-- Fonte: https://doc.focusnfe.com.br/reference/manifestar_nfe_recebida -->

---
updatedAt: 2026-07-30T14:51:22.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Manifestar

Você pode realizar as seguintes operações de manifestação em uma NFe recebida:

* **Ciência da operação**: Significa que a operação é conhecida pela empresa, mas ainda não há informações suficientes para saber se ela foi concluída ou não.
* **Desconhecimento da operação**: Significa que a empresa não reconhece a nota fiscal emitida.
* **Operação realizada (confirmação)**: Significa que a operação é conhecida e foi realizada com sucesso.
* **Operação não realizada**: Significa que a operação é conhecida e por algum motivo não foi realizada. Esta manifestação requer o envio de uma justificativa.

Para mais detalhes sobre manifestação do destinatário, veja [este artigo](https://focusnfe.com.br/blog/manifestacao-do-destinatario/) em nosso blog.

Este endpoint possui retorno **síncrono**.

Veja abaixo os campos que podem ser enviados na requisição.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "NFe Recebidas",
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
      "name": "NFe Recebidas",
      "description": "Operações relacionadas às NFe recebidas e manifestação do destinatário (MDe)."
    }
  ],
  "paths": {
    "/nfes_recebidas/{chave}/manifesto": {
      "post": {
        "tags": [
          "NFe Recebidas"
        ],
        "summary": "Manifestar",
        "description": "Você pode realizar as seguintes operações de manifestação em uma NFe recebida:\n\n* **Ciência da operação**: Significa que a operação é conhecida pela empresa, mas ainda não há informações suficientes para saber se ela foi concluída ou não.\n* **Desconhecimento da operação**: Significa que a empresa não reconhece a nota fiscal emitida.\n* **Operação realizada (confirmação)**: Significa que a operação é conhecida e foi realizada com sucesso.\n* **Operação não realizada**: Significa que a operação é conhecida e por algum motivo não foi realizada. Esta manifestação requer o envio de uma justificativa.\n\nPara mais detalhes sobre manifestação do destinatário, veja [este artigo](https://focusnfe.com.br/blog/manifestacao-do-destinatario/) em nosso blog.\n\nEste endpoint possui retorno **síncrono**.\n\nVeja abaixo os campos que podem ser enviados na requisição.\n",
        "operationId": "manifestar_nfe_recebida",
        "parameters": [
          {
            "name": "chave",
            "in": "path",
            "required": true,
            "description": "Chave de acesso da NFe",
            "schema": {
              "type": "string",
              "example": "35122225222278000855550010000002821510931504"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/ManifestoRequest"
              },
              "examples": {
                "Ciência": {
                  "$ref": "#/components/examples/ManifestoCiencia"
                },
                "Não realizada": {
                  "$ref": "#/components/examples/ManifestoNaoRealizada"
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Requisição processada com sucesso",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ManifestoResponse"
                },
                "examples": {
                  "Evento registrado": {
                    "$ref": "#/components/examples/ManifestoRespostaEventoRegistrado"
                  },
                  "Duplicidade evento": {
                    "$ref": "#/components/examples/ManifestoRespostaDuplicidadeEvento"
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
                "example": {
                  "codigo": "requisicao_invalida",
                  "mensagem": "Tipo de manifestação não permitida para esta Nota Fiscal."
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "404": {
            "$ref": "#/components/responses/NfeRecebidaNaoEncontrada"
          },
          "415": {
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
      "NfeRecebidaNaoEncontrada": {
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
      "ManifestoRequest": {
        "type": "object",
        "required": [
          "tipo"
        ],
        "properties": {
          "tipo": {
            "type": "string",
            "description": "Tipo de manifestação a ser realizada",
            "enum": [
              "ciencia",
              "confirmacao",
              "desconhecimento",
              "nao_realizada"
            ],
            "example": "ciencia"
          },
          "justificativa": {
            "type": "string",
            "description": "Caso o tipo seja nao_realizada, você deverá informar a justificativa (mínimo de 15 caracteres e máximo de 255)",
            "example": "Fornecedor cancelou a operação devido a falta dos produtos em estoque"
          }
        }
      },
      "ManifestoResponse": {
        "title": "Manifesto",
        "type": "object",
        "properties": {
          "status": {
            "type": "string",
            "description": "Status da manifestação",
            "example": "aceita"
          },
          "status_sefaz": {
            "type": "string",
            "description": "Código de status retornado pela SEFAZ",
            "example": "135"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem retornada pela SEFAZ",
            "example": "Evento registrado e vinculado a NF-e"
          },
          "protocolo": {
            "type": "string",
            "description": "Número do protocolo de manifestação",
            "example": "123456789"
          },
          "data_manifesto": {
            "type": "string",
            "format": "date-time",
            "description": "Data e hora da manifestação",
            "example": "2024-01-15T10:10:00-03:00"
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
      "ManifestoCiencia": {
        "value": {
          "tipo": "ciencia"
        }
      },
      "ManifestoNaoRealizada": {
        "value": {
          "tipo": "nao_realizada",
          "justificativa": "Fornecedor cancelou a operação devido a falta dos produtos em estoque"
        }
      },
      "ManifestoRespostaEventoRegistrado": {
        "value": {
          "status": "evento_registrado",
          "status_sefaz": "135",
          "mensagem_sefaz": "Evento registrado e vinculado a NF-e",
          "protocolo": "891170005150285",
          "tipo": "nao_realizada",
          "justificativa": "Fornecedor cancelou a operação devido a falta dos produtos em estoque"
        }
      },
      "ManifestoRespostaDuplicidadeEvento": {
        "value": {
          "status": "erro",
          "status_sefaz": "573",
          "mensagem_sefaz": "Rejeicao: Duplicidade de evento",
          "tipo": "confirmacao"
        }
      }
    }
  }
}
```