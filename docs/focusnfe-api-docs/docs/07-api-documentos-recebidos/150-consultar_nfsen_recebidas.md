<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_nfsen_recebidas -->

---
updatedAt: 2026-04-08T19:36:29.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Consultar

Quando a receita informa que uma nota fiscal foi emitida contra a empresa, recebemos o xml completo da nota fiscal.

As notas fiscais recebidas possuem um campo chamado "**versao**" que é único entre todos os documentos do mesmo CNPJ. Isto facilita a busca apenas dos documentos que seu sistema ainda não conhece, sendo necessário que você armazene apenas um número por CNPJ.
        
**Este endpoint retorna as 100 primeiras notas encontradas**. Para recuperar as demais notas você deverá fazer uma nova requisição alterando o parâmetro versao. 

Para auxiliar o processo de consultar a API irá devolver os seguintes cabeçalhos HTTP:
* **X-Total-Count**: O número total de registros (incluindo aqueles que não foram devolvidos pelo limite de 100 registros)
* **X-Max-Version**: Valor máximo da versão dos documentos devolvidos. Utilize este cabeçalho para utilizar na próxima busca de versão, caso seja necessário.

Como retorno você receberá os campos descritos nos exemplos abaixo, de acordo com o status da nota.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "NFSe Nacional Recebidas",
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
      "name": "NFSe Nacional Recebidas",
      "description": "Operações relacionadas às NFSe Nacional Recebidas."
    }
  ],
  "paths": {
    "/nfsens_recebidas": {
      "get": {
        "tags": [
          "NFSe Nacional Recebidas"
        ],
        "summary": "Consultar",
        "description": "Quando a receita informa que uma nota fiscal foi emitida contra a empresa, recebemos o xml completo da nota fiscal.\n\nAs notas fiscais recebidas possuem um campo chamado \"**versao**\" que é único entre todos os documentos do mesmo CNPJ. Isto facilita a busca apenas dos documentos que seu sistema ainda não conhece, sendo necessário que você armazene apenas um número por CNPJ.\n        \n**Este endpoint retorna as 100 primeiras notas encontradas**. Para recuperar as demais notas você deverá fazer uma nova requisição alterando o parâmetro versao. \n\nPara auxiliar o processo de consultar a API irá devolver os seguintes cabeçalhos HTTP:\n* **X-Total-Count**: O número total de registros (incluindo aqueles que não foram devolvidos pelo limite de 100 registros)\n* **X-Max-Version**: Valor máximo da versão dos documentos devolvidos. Utilize este cabeçalho para utilizar na próxima busca de versão, caso seja necessário.\n\nComo retorno você receberá os campos descritos nos exemplos abaixo, de acordo com o status da nota.\n",
        "operationId": "consultar_nfsen_recebidas",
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
            "name": "completa",
            "in": "query",
            "required": false,
            "description": "Se informado com o valor \"1\", devolve os dados completos do XML da nota. Caso contrário, devolve os dados resumidos de forma simplificada.",
            "schema": {
              "type": "string",
              "example": "1"
            }
          },
          {
            "name": "versao",
            "in": "query",
            "required": false,
            "description": "Busca apenas os documentos cuja versão seja maior que o parâmetro recebido. Utilize este parâmetro para buscar apenas as notas que seu sistema ainda não conhece.",
            "schema": {
              "type": "number",
              "example": 123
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
                  "maximum": 100,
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
                    "$ref": "#/components/schemas/NfsenRecebidaResumo"
                  }
                },
                "example": [
                  {
                    "nome_prestador": "Empresa emitente Ltda",
                    "documento_prestador": "12345678000123",
                    "chave_nfse": "10690212345678000123000000000023025115480913123",
                    "valor_total": "91.95",
                    "data_emissao": "2025-11-21T06:08:40-03:00",
                    "data_geracao": "2025-11-21T06:57:22-03:00",
                    "situacao": "cancelado",
                    "versao": 72,
                    "data_cancelamento": "2025-11-21T11:54:59-03:00",
                    "motivo_cancelamento": "Nota emitida durante integração com WebService"
                  },
                  {
                    "nome_prestador": "Empresa emitente Ltda",
                    "documento_prestador": "12345678000123",
                    "chave_nfse": "10690212345678000123000000000023025115480913124",
                    "valor_total": "50.00",
                    "data_emissao": "2025-11-21T08:49:55-03:00",
                    "data_geracao": "2025-11-21T11:49:18-03:00",
                    "situacao": "autorizado",
                    "versao": 73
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
                  "codigo": "empresa_nao_habilitada",
                  "mensagem": "Empresa ainda não habilitada para consulta de NFSes recebidas neste ambiente, por favor contate o suporte técnico."
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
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
      "NfsenRecebidaResumo": {
        "title": "NFSe Nacional recebida resumo",
        "type": "object",
        "properties": {
          "nome_prestador": {
            "type": "string",
            "description": "Nome do emitente da nota fiscal"
          },
          "documento_prestador": {
            "type": "string",
            "description": "CNPJ ou CPF do emitente da nota fiscal"
          },
          "chave_nfse": {
            "type": "string",
            "description": "Chave da NFSe"
          },
          "valor_total": {
            "type": "string",
            "description": "Valor total da NFSe"
          },
          "data_emissao": {
            "type": "string",
            "format": "date-time",
            "description": "Data e hora de emissão da NFSe"
          },
          "data_geracao": {
            "type": "string",
            "format": "date-time",
            "description": "Data e hora de geração da NFSe"
          },
          "situacao": {
            "type": "string",
            "description": "Situação da NFe",
            "enum": [
              "autorizado",
              "cancelado",
              "substituido"
            ]
          },
          "versao": {
            "type": "number",
            "description": "Versão da nota fiscal"
          },
          "data_cancelamento": {
            "type": "string",
            "format": "date-time",
            "description": "Data de cancelamento da nota fiscal, caso ela tenha sido cancelada"
          },
          "motivo_cancelamento": {
            "type": "string",
            "description": "Justificativa de cancelamento da nota fiscal, caso ela tenha sido cancelada"
          },
          "chave_nfse_substituta": {
            "type": "string",
            "description": "Chave da NFS-e substituta, caso ela tenha sido substituida"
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