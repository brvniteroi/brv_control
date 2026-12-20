<!-- Fonte: https://doc.focusnfe.com.br/reference/carta_correcao_cte_cte_os -->

---
updatedAt: 2026-07-08T16:55:29.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Carta de correção

Uma Carta de Correção eletrônica (CCe) pode ser utilizada para corrigir eventuais erros na CTe. As seguintes informações não podem ser corrigidas:

* As variáveis que determinam o valor do imposto tais como: base de cálculo, alíquota, diferença de preço, quantidade e etc...
* A correção de dados cadastrais que implique mudança do remetente ou do destinatário.
* A data de emissão ou de saída.

Não existe prazo especificado para emissão de cartas de correção. É possível enviar até 20 correções diferentes, sendo que será válido somente a última correção enviada.

Este endpoint possui retorno **síncrono**.

Na carta de correção para CT-e é obrigatório informar o campo que será alterado. Você pode utilizar os próprios nomes dos campos da API.

Veja abaixo os campos que podem ser enviados na requisição.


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
    "/cte/{referencia}/carta_correcao": {
      "post": {
        "tags": [
          "CTe/CTeOs"
        ],
        "summary": "Carta de correção",
        "description": "Uma Carta de Correção eletrônica (CCe) pode ser utilizada para corrigir eventuais erros na CTe. As seguintes informações não podem ser corrigidas:\n\n* As variáveis que determinam o valor do imposto tais como: base de cálculo, alíquota, diferença de preço, quantidade e etc...\n* A correção de dados cadastrais que implique mudança do remetente ou do destinatário.\n* A data de emissão ou de saída.\n\nNão existe prazo especificado para emissão de cartas de correção. É possível enviar até 20 correções diferentes, sendo que será válido somente a última correção enviada.\n\nEste endpoint possui retorno **síncrono**.\n\nNa carta de correção para CT-e é obrigatório informar o campo que será alterado. Você pode utilizar os próprios nomes dos campos da API.\n\nVeja abaixo os campos que podem ser enviados na requisição.\n",
        "operationId": "carta_correcao_cte_cte_os",
        "parameters": [
          {
            "name": "referencia",
            "in": "path",
            "required": true,
            "description": "Referência do CT-e",
            "schema": {
              "type": "string",
              "example": 123456
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CartaCorrecaoRequest"
              },
              "examples": {
                "CCe": {
                  "$ref": "#/components/examples/CartaCorrecaoRequest"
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
                  "$ref": "#/components/schemas/CartaCorrecaoResponse"
                },
                "examples": {
                  "Autorizada": {
                    "$ref": "#/components/examples/CartaCorrecaoResponse"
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
                    "value": {
                      "codigo": "nao_autorizado",
                      "mensagem": "CT-e não autorizado."
                    }
                  },
                  "Requisição inválida": {
                    "value": {
                      "codigo": "requisicao_invalida",
                      "mensagem": "Existem inconsistências em uma ou mais correções.",
                      "erros": [
                        {
                          "numero_correcao": 1,
                          "erros": [
                            "Campo 'uf_nicio' inválido."
                          ]
                        }
                      ]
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
            "$ref": "#/components/responses/CteNaoEncontrado"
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
      "CteNaoEncontrado": {
        "description": "Recurso não encontrado",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "nao_encontrado",
              "mensagem": "CT-e não encontrado."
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
      "CartaCorrecaoRequest": {
        "title": "Campos de envio",
        "type": "object",
        "required": [
          "campo_corrigido",
          "valor_corrigido"
        ],
        "properties": {
          "grupo_corrigido": {
            "type": "string",
            "description": "Indica o grupo onde se encontra o campo, por exemplo \"cargas\". Pode ser omitido se não houver grupo relacionado."
          },
          "campo_corrigido": {
            "type": "string",
            "description": "Indica o campo a ser corrigido"
          },
          "valor_corrigido": {
            "type": "string",
            "description": "Indica o novo valor do campo"
          },
          "numero_item_grupo_corrigido": {
            "type": "string",
            "description": "Caso o campo pertença a uma lista de itens, o número do item a ser corrigido é informado aqui. O primeiro número começa em 1."
          },
          "campo_api": {
            "type": "string",
            "description": "Se igual a 1 será usado o nome do campo da API nos campos 'grupo_corrigido' e 'campo_corrigido'. Se igual a 0 você deverá informar a tag XML. Valor default é 1."
          }
        }
      },
      "CartaCorrecaoResponse": {
        "title": "Autorizada",
        "type": "object",
        "properties": {
          "status": {
            "type": "string",
            "description": "Status do CCe"
          },
          "status_sefaz": {
            "type": "string",
            "description": "Status da SEFAZ"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem da SEFAZ"
          },
          "caminho_xml": {
            "type": "string",
            "description": "Caminho do XML da CCe"
          },
          "numero_carta_correcao": {
            "type": "string",
            "description": "Número da CCe"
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
      "CartaCorrecaoRequest": {
        "value": {
          "campo_corrigido": "observacoes",
          "valor_corrigido": "Nova observação"
        }
      },
      "CartaCorrecaoResponse": {
        "value": {
          "status": "autorizado",
          "status_sefaz": "135",
          "mensagem_sefaz": "Evento registrado e vinculado a CT-e",
          "caminho_xml": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202507/XMLs/CTe31250712345678000123570010000000071621015277-eventoCTe.xml",
          "numero_carta_correcao": 1
        }
      }
    }
  }
}
```