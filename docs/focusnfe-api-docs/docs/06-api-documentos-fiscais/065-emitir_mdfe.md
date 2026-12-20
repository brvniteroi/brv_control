<!-- Fonte: https://doc.focusnfe.com.br/reference/emitir_mdfe -->

---
updatedAt: 2026-10-22T19:48:47.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Emitir

Quando um MDF-e é enviado para processamento, é realizada uma pré-validação, caso ocorra algum problema como: ausência de campos essenciais, formato de dados incorreto ou problemas com o cadastro do emitente em nossa base, o MDF-e não será aceito e você receberá uma mensagem de erro de forma **síncrona**.

Caso o MDF-e seja aceito para processamento, ele será enviado para uma fila e será processado de forma **assíncrona**. Com isto, o MDF-e poderá ser autorizado ou retornar um erro, de acordo com a validação da SEFAZ.

Para verificar se o MDF-e já foi autorizado, você terá que efetuar uma consulta ou se utilizar de webhooks (gatilhos).

Se você desejar, é possível configurar a empresa para emissão em modo síncrono.

Abaixo você poderá verificar uma listagem dos principais campos disponíveis. Para verificar a listagem completa de campos veja o link a seguir.

[Documentação completa de campos do MDF-e](https://campos.focusnfe.com.br/mdfe/MDFeXML.html)

Além dos campos básicos todo CT-e deverá possuir um modal, que indica a forma de transporte da carga. Veja a seguir os modais existentes e seus respectivos campos:

* [modal\_rodoviario](https://campos.focusnfe.com.br/mdfe/TransporteRodoviarioXML.html)
* [modal\_aereo](https://campos.focusnfe.com.br/mdfe/TransporteAereoXML.html)
* [moda\_aquaviario](https://campos.focusnfe.com.br/mdfe/TransporteAquaviarioXML.html)
* [modal\_ferroviario](https://campos.focusnfe.com.br/mdfe/TransporteFerroviarioXML.html)


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "MDFe",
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
      "name": "MDFe",
      "description": "Operações relacionadas ao Manifesto Eletrônico de Documentos Fiscais."
    }
  ],
  "paths": {
    "/mdfe": {
      "post": {
        "tags": [
          "MDFe"
        ],
        "summary": "Emitir",
        "description": "Quando um MDF-e é enviado para processamento, é realizada uma pré-validação, caso ocorra algum problema como: ausência de campos essenciais, formato de dados incorreto ou problemas com o cadastro do emitente em nossa base, o MDF-e não será aceito e você receberá uma mensagem de erro de forma **síncrona**.\n\nCaso o MDF-e seja aceito para processamento, ele será enviado para uma fila e será processado de forma **assíncrona**. Com isto, o MDF-e poderá ser autorizado ou retornar um erro, de acordo com a validação da SEFAZ.\n\nPara verificar se o MDF-e já foi autorizado, você terá que efetuar uma consulta ou se utilizar de webhooks (gatilhos).\n\nSe você desejar, é possível configurar a empresa para emissão em modo síncrono.\n\nAbaixo você poderá verificar uma listagem dos principais campos disponíveis. Para verificar a listagem completa de campos veja o link a seguir.\n\n[Documentação completa de campos do MDF-e](https://campos.focusnfe.com.br/mdfe/MDFeXML.html)\n\nAlém dos campos básicos todo CT-e deverá possuir um modal, que indica a forma de transporte da carga. Veja a seguir os modais existentes e seus respectivos campos:\n\n* [modal\\_rodoviario](https://campos.focusnfe.com.br/mdfe/TransporteRodoviarioXML.html)\n* [modal\\_aereo](https://campos.focusnfe.com.br/mdfe/TransporteAereoXML.html)\n* [moda\\_aquaviario](https://campos.focusnfe.com.br/mdfe/TransporteAquaviarioXML.html)\n* [modal\\_ferroviario](https://campos.focusnfe.com.br/mdfe/TransporteFerroviarioXML.html)\n",
        "operationId": "emitir_mdfe",
        "parameters": [
          {
            "name": "ref",
            "in": "query",
            "required": true,
            "description": "Referência única da MDFe",
            "schema": {
              "type": "string",
              "example": "mdfe-ref-001"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/MdfeRequest"
              },
              "examples": {
                "exemplo_basico": {
                  "summary": "MDFe",
                  "value": {
                    "data_emissao": "2024-07-30T14:00:00-03:00",
                    "cnpj_emitente": "12345678000123",
                    "veiculo_tracao": {
                      "placa": "ABC1234"
                    }
                  }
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
                      "codigo": "mdfe_em_processamento",
                      "mensagem": "Já existe um MDF-e utilizando a referencia 123456 em processamento."
                    }
                  },
                  "Já autorizado": {
                    "value": {
                      "codigo": "mdfe_ja_autorizado",
                      "mensagem": "Já existe um MDF-e autorizado utilizando esta referência. Por favor, tente emitir utilizando outra referência."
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
      "MdfeRequest": {
        "title": "Campos de envio",
        "type": "object",
        "required": [
          "data_emissao",
          "cnpj_emitente",
          "veiculo_tracao"
        ],
        "properties": {
          "data_emissao": {
            "type": "string",
            "format": "date-time",
            "example": "2024-07-30T14:00:00-03:00"
          },
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente da MDFe.",
            "example": "12345678000123"
          },
          "veiculo_tracao": {
            "$ref": "#/components/schemas/Veiculo"
          }
        }
      },
      "Veiculo": {
        "type": "object",
        "properties": {
          "placa": {
            "type": "string",
            "description": "Placa do veículo.",
            "example": "ABC1234"
          }
        }
      },
      "ProcessandoAutorizacaoResponse": {
        "title": "Processando autorização",
        "type": "object",
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente."
          },
          "ref": {
            "type": "string",
            "description": "Referência única da MDFe-e."
          },
          "status": {
            "type": "string",
            "description": "Status da MDFe-e."
          }
        }
      },
      "ErrorResponse": {
        "title": "Erro",
        "type": "object",
        "properties": {
          "codigo": {
            "type": "string"
          },
          "mensagem": {
            "type": "string"
          }
        }
      }
    },
    "examples": {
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