<!-- Fonte: https://doc.focusnfe.com.br/reference/inutilizar_numeracao -->

---
updatedAt: 2026-08-12T19:30:50.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Inutilizar Numeração

Inutiliza uma faixa de numeração de NFe.

Em uma situação normal você não precisará informar ao SEFAZ a inutilização de um número 
da NFe, pois a API controla automaticamente a numeração das notas. Porém, se por alguma 
situação específica for necessário a inutilização de alguma faixa de números você poderá 
usar este endpoint.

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
    "/nfe/inutilizacao": {
      "post": {
        "tags": [
          "NFe"
        ],
        "summary": "Inutilizar Numeração",
        "description": "Inutiliza uma faixa de numeração de NFe.\n\nEm uma situação normal você não precisará informar ao SEFAZ a inutilização de um número \nda NFe, pois a API controla automaticamente a numeração das notas. Porém, se por alguma \nsituação específica for necessário a inutilização de alguma faixa de números você poderá \nusar este endpoint.\n\nEste método é **síncrono**.\n",
        "operationId": "inutilizar_numeracao",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/InutilizacaoRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Inutilização realizada",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/InutilizacaoResponse"
                },
                "examples": {
                  "Autorização": {
                    "value": {
                      "status_sefaz": 102,
                      "mensagem_sefaz": "Inutilizacao de numero homologado",
                      "serie": 1,
                      "numero_inicial": 999,
                      "numero_final": 1000,
                      "modelo": 55,
                      "cnpj": 12345678000123,
                      "status": "autorizado",
                      "caminho_xml": "/arquivos_development/123456789/201906/XMLs/190750450500010000001000000999000001000-inu.xml",
                      "protocolo_sefaz": 135210002233889
                    }
                  },
                  "Rejeição": {
                    "value": {
                      "status_sefaz": 215,
                      "mensagem_sefaz": "Rejeição: Falha no schema XML",
                      "cnpj": 12345678000123,
                      "modelo": 55,
                      "serie": 1,
                      "numero_inicial": 1,
                      "numero_final": 1000,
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
                  "Não autorizada": {
                    "$ref": "#/components/examples/NaoAutorizado"
                  },
                  "Requisição inválida": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "Parâmetros \"cnpj\" ou \"cpf\" não informados."
                    }
                  },
                  "Número inválido": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "Parâmetro \"numero_inicial\" inválido: informe apenas números (dígitos de 0 a 9)"
                    }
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
                "examples": {
                  "Permissão negada": {
                    "$ref": "#/components/examples/PermissaoNegada"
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
      },
      "PermissaoNegada": {
        "value": {
          "codigo": "permissao_negada",
          "mensagem": "CNPJ do emitente não autorizado."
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
      "InutilizacaoRequest": {
        "title": "Requisição de Inutilização",
        "type": "object",
        "required": [
          "cnpj",
          "serie",
          "numero_inicial",
          "numero_final",
          "justificativa"
        ],
        "properties": {
          "cnpj": {
            "type": "string",
            "description": "CNPJ da empresa emitente",
            "example": "12345678000123"
          },
          "serie": {
            "type": "string",
            "description": "Série da numeração da NFe",
            "example": "1"
          },
          "numero_inicial": {
            "type": "integer",
            "description": "Número inicial a ser inutilizado",
            "example": 7
          },
          "numero_final": {
            "type": "integer",
            "description": "Número final a ser inutilizado",
            "example": 9
          },
          "justificativa": {
            "type": "string",
            "description": "Justificativa da inutilização (mínimo 15 caracteres)",
            "minLength": 15,
            "example": "Teste de inutilização de nota"
          }
        }
      },
      "InutilizacaoResponse": {
        "title": "Resposta Inutilização",
        "type": "object",
        "properties": {
          "status": {
            "type": "string",
            "description": "Status da inutilização",
            "enum": [
              "autorizado",
              "erro_autorizacao"
            ],
            "example": "autorizado"
          },
          "status_sefaz": {
            "type": "string",
            "description": "Status na SEFAZ",
            "example": "102"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem descritiva da SEFAZ",
            "example": "Inutilizacao de numero homologado"
          },
          "serie": {
            "type": "string",
            "description": "Série da numeração",
            "example": "1"
          },
          "numero_inicial": {
            "type": "string",
            "description": "Número inicial inutilizado",
            "example": "999"
          },
          "numero_final": {
            "type": "string",
            "description": "Número final inutilizado",
            "example": "1000"
          },
          "modelo": {
            "type": "string",
            "description": "Modelo do documento (55 para NFe)",
            "example": "55"
          },
          "cnpj": {
            "type": "string",
            "description": "CNPJ da empresa",
            "example": "12345678000123"
          },
          "caminho_xml": {
            "type": "string",
            "description": "Caminho do XML para download"
          },
          "protocolo_sefaz": {
            "type": "string",
            "description": "Número de protocolo da inutilização",
            "example": "135210002233889"
          }
        }
      }
    }
  }
}
```