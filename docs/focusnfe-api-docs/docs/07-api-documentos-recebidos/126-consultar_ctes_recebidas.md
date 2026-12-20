<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_ctes_recebidas -->

---
updatedAt: 2026-09-29T19:12:47.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Consultar

Quando a receita informa que um CT-e foi emitido contra a empresa, recebemos o XML completo deste CT-e e a receita poderá posteriormente notificar quando o CT-e recebe uma carta de correção ou quando ele for cancelado. 

Por isso, os CT-es recebidos possuem um campo chamado **versao** que é único entre todos os documentos do mesmo CNPJ e que é atualizado a cada alteração neste CT-e. Isto facilita a busca apenas dos documentos que seu sistema ainda não conhece, sendo necessário que você armazene apenas um número por CNPJ.

**Exemplo**: Se você recebe um conhecimento de transporte, com versao = 60, e ele posteriormente receber uma carta de correção ou for cancelado, sua versão será atualizada para algum número maior que 60.

**Este endpoint retorna os 100 primeiros CT-es encontrados**. Para recuperar os demais CT-es você deverá fazer uma nova requisição alterando o parâmetro versao. 

Para auxiliar o processo de consultar a API irá devolver os seguintes cabeçalhos HTTP:
* **X-Total-Count**: O número total de registros (incluindo aqueles que não foram devolvidos pelo limite de 100 registros)
* **X-Max-Version**: Valor máximo da versão dos documentos devolvidos. Utilize este cabeçalho para utilizar na próxima busca de versão, caso seja necessário.

Como retorno você receberá os campos descritos nos exemplos abaixo, de acordo com o status do CT-e.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "CTe Recebidas",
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
      "name": "CTe Recebidas",
      "description": "Operações relacionadas a Conhecimentos de Transporte Eletrônicos recebidos"
    }
  ],
  "paths": {
    "/ctes_recebidas": {
      "get": {
        "tags": [
          "CTe Recebidas"
        ],
        "summary": "Consultar",
        "description": "Quando a receita informa que um CT-e foi emitido contra a empresa, recebemos o XML completo deste CT-e e a receita poderá posteriormente notificar quando o CT-e recebe uma carta de correção ou quando ele for cancelado. \n\nPor isso, os CT-es recebidos possuem um campo chamado **versao** que é único entre todos os documentos do mesmo CNPJ e que é atualizado a cada alteração neste CT-e. Isto facilita a busca apenas dos documentos que seu sistema ainda não conhece, sendo necessário que você armazene apenas um número por CNPJ.\n\n**Exemplo**: Se você recebe um conhecimento de transporte, com versao = 60, e ele posteriormente receber uma carta de correção ou for cancelado, sua versão será atualizada para algum número maior que 60.\n\n**Este endpoint retorna os 100 primeiros CT-es encontrados**. Para recuperar os demais CT-es você deverá fazer uma nova requisição alterando o parâmetro versao. \n\nPara auxiliar o processo de consultar a API irá devolver os seguintes cabeçalhos HTTP:\n* **X-Total-Count**: O número total de registros (incluindo aqueles que não foram devolvidos pelo limite de 100 registros)\n* **X-Max-Version**: Valor máximo da versão dos documentos devolvidos. Utilize este cabeçalho para utilizar na próxima busca de versão, caso seja necessário.\n\nComo retorno você receberá os campos descritos nos exemplos abaixo, de acordo com o status do CT-e.\n",
        "operationId": "consultar_ctes_recebidas",
        "parameters": [
          {
            "name": "cnpj",
            "in": "query",
            "required": true,
            "description": "CNPJ da empresa recebedora",
            "schema": {
              "type": "string",
              "example": "12345678000123"
            }
          },
          {
            "name": "versao",
            "in": "query",
            "required": false,
            "description": "Busca apenas os documentos cuja versão seja maior que o parâmetro recebido. Utilize este parâmetro para buscar apenas as notas que seu sistema ainda não conhece.",
            "schema": {
              "type": "number",
              "example": 1
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Requisição processada com sucesso",
            "headers": {
              "X-Total-Count": {
                "description": "O número total de registros (incluindo aqueles que não foram devolvidos pelo limite de 100 registros)",
                "schema": {
                  "type": "integer",
                  "minimum": 0,
                  "maximum": 1000,
                  "example": 10
                }
              },
              "X-Max-Version": {
                "description": "Valor máximo da versão dos documentos devolvidos. Utilize este cabeçalho para utilizar na próxima busca de versão, caso seja necessário",
                "schema": {
                  "type": "integer",
                  "minimum": 0,
                  "example": 2
                }
              }
            },
            "content": {
              "application/json": {
                "schema": {
                  "type": "array",
                  "items": {
                    "$ref": "#/components/schemas/CTeResumo"
                  }
                },
                "example": [
                  {
                    "nome_emitente": "Empresa emitente Ltda.",
                    "documento_emitente": "12345678000123",
                    "chave_cte": "35191008165642000152570020004201831004201839",
                    "valor_total": "295.66",
                    "data_emissao": "2025-10-07T23:44:00-03:00",
                    "situacao": "autorizado",
                    "tipo_cte": "0",
                    "versao": 1709,
                    "digest_value": "Xa/AO4zX/qSMh13ILIh1V7GTAQ3=",
                    "cnpj_destinatario": "12345678000123"
                  },
                  {
                    "nome_emitente": "Empresa emitente Ltda.",
                    "documento_emitente": "12345678000123",
                    "chave_cte": "35191008165642000152570020004201831004201839",
                    "valor_total": "295.66",
                    "data_emissao": "2025-10-08T03:44:00-03:00",
                    "situacao": "autorizado",
                    "tipo_cte": "0",
                    "versao": 1709,
                    "digest_value": "Xa/AO4zX/qSMh13ILIh1V7GTAQ3=",
                    "cnpj_destinatario": "12345678000123"
                  }
                ]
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
                  "mensagem": "CNPJ do emitente não autorizado ou não informado"
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "404": {
            "$ref": "#/components/responses/CTeRecebidaNaoEncontrada"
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
      "CTeRecebidaNaoEncontrada": {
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
      "CTeResumo": {
        "title": "CTe Resumo",
        "type": "object",
        "properties": {
          "nome_emitente": {
            "type": "string",
            "description": "Nome do emitente do conhecimento de transporte",
            "example": "EMPRESA TRANSPORTADORA LTDA"
          },
          "documento_emitente": {
            "type": "string",
            "description": "CNPJ ou CPF do emitente do conhecimento de transporte",
            "example": "123456780001233"
          },
          "cnpj_destinatario": {
            "type": "string",
            "description": "CNPJ do destinatário do conhecimento de transporte (o CNPJ de sua empresa)",
            "example": "123456780001234"
          },
          "chave_cte": {
            "type": "string",
            "description": "Chave do CT-e",
            "example": "35191008165642000152570020004201831004201839"
          },
          "valor_total": {
            "type": "string",
            "description": "Valor total do CT-e",
            "example": "295.66"
          },
          "data_emissao": {
            "type": "string",
            "format": "date-time",
            "description": "Data e hora de emissão do CT-e",
            "example": "2019-10-07T23:44:00-03:00"
          },
          "situacao": {
            "type": "string",
            "description": "Situação do CT-e",
            "enum": [
              "autorizado",
              "cancelado",
              "denegado"
            ],
            "example": "autorizado"
          },
          "tipo_cte": {
            "type": "string",
            "description": "Tipo do CT-e:\n- 0: CT-e normal\n- 1: CT-e de complementação de valores\n- 2: CT-e de anulação\n- 3: CT-e substituto\n",
            "enum": [
              "0",
              "1",
              "2",
              "3"
            ],
            "example": "0"
          },
          "versao": {
            "type": "number",
            "description": "Versão do conhecimento de transporte. Este número irá mudar apenas se o conhecimento de transporte for alterado de alguma forma",
            "example": 1709
          },
          "digest_value": {
            "type": "string",
            "description": "Valor do resumo digital do XML do conhecimento",
            "example": "Xa/AO4zX/qSMh13ILIh1V7GTAQ3="
          },
          "carta_correcao": {
            "type": "string",
            "description": "Conteúdo da carta de correção, se houver",
            "example": "Correção de dados do destinatário"
          },
          "data_carta_correcao": {
            "type": "string",
            "format": "date-time",
            "description": "Data da carta de correção, se houver",
            "example": "2019-10-08T10:30:00-03:00"
          },
          "data_cancelamento": {
            "type": "string",
            "format": "date-time",
            "description": "Data do cancelamento, se o documento estiver cancelado",
            "example": "2019-10-09T14:20:00-03:00"
          },
          "justificativa_cancelamento": {
            "type": "string",
            "description": "Justificativa do cancelamento, se o documento estiver cancelado",
            "example": "Erro na emissão do documento"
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
    }
  }
}
```