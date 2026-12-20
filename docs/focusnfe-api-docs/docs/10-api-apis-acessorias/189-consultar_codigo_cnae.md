<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_codigo_cnae -->

---
updatedAt: 2026-10-22T19:48:19.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Consultar por código

Busca um código CNAE específico.

# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "CNAE",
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
      "name": "CNAE",
      "description": "Operações relacionadas à Classificação Nacional de Atividades Econômicas (CNAE)"
    }
  ],
  "paths": {
    "/codigos_cnae/{codigo}": {
      "get": {
        "tags": [
          "CNAE"
        ],
        "summary": "Consultar por código",
        "description": "Busca um código CNAE específico.",
        "operationId": "consultar_codigo_cnae",
        "parameters": [
          {
            "name": "codigo",
            "in": "path",
            "required": true,
            "description": "Código CNAE exato.",
            "schema": {
              "type": "string",
              "example": "8599603"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Requisição processada com sucesso",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/CodigoCNAE"
                },
                "example": {
                  "codigo": "8599603",
                  "descricao": "Treinamento em informática",
                  "secao": "P",
                  "descricao_secao": "EDUCAÇÃO",
                  "divisao": "85",
                  "descricao_divisao": "EDUCAÇÃO",
                  "grupo": "9",
                  "descricao_grupo": "Outras atividades de ensino",
                  "classe": "9",
                  "descricao_classe": "Atividades de ensino não especificadas anteriormente",
                  "subclasse": "03",
                  "descricao_subclasse": "Treinamento em informática",
                  "codigo_formatado": "8599-6/03"
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "404": {
            "$ref": "#/components/responses/CnaeNaoEncontrado"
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
              "type": "string"
            },
            "example": "HTTP Basic: Access denied"
          }
        }
      },
      "CnaeNaoEncontrado": {
        "description": "Recurso não encontrado",
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ErrorResponse"
            },
            "example": {
              "codigo": "nao_encontrado",
              "mensagem": "Código CNAE não encontrado"
            }
          }
        }
      }
    },
    "schemas": {
      "CodigoCNAE": {
        "title": "Código CNAE",
        "type": "object",
        "properties": {
          "codigo": {
            "type": "string",
            "description": "Representa o código CNAE frente ao IBGE.",
            "example": "8599603"
          },
          "descricao": {
            "type": "string",
            "description": "Representa a descrição da atividade econômica à qual o código faz referência.",
            "example": "Treinamento em informática"
          },
          "secao": {
            "type": "string",
            "description": "Representa a seção à qual o código CNAE pertence.",
            "example": "P"
          },
          "descricao_secao": {
            "type": "string",
            "description": "Representa a descrição da seção da atividade econômica à qual o código faz referência.",
            "example": "EDUCAÇÃO"
          },
          "divisao": {
            "type": "string",
            "description": "Representa a divisão à qual o código CNAE pertence.",
            "example": "85"
          },
          "descricao_divisao": {
            "type": "string",
            "description": "Representa a descrição da divisão da atividade econômica à qual o código faz referência.",
            "example": "EDUCAÇÃO"
          },
          "grupo": {
            "type": "string",
            "description": "Representa o grupo ao qual o código CNAE pertence.",
            "example": "9"
          },
          "descricao_grupo": {
            "type": "string",
            "description": "Representa a descrição do grupo da atividade econômica à qual o código faz referência.",
            "example": "Outras atividades de ensino"
          },
          "classe": {
            "type": "string",
            "description": "Representa a classe à qual o código CNAE pertence.",
            "example": "7"
          },
          "descricao_classe": {
            "type": "string",
            "description": "Representa a descrição da classe da atividade econômica à qual o código faz referência.",
            "example": "Atividades de ensino não especificadas anteriormente"
          },
          "subclasse": {
            "type": "string",
            "description": "Representa a subclasse à qual o código CNAE pertence.",
            "example": "03"
          },
          "descricao_subclasse": {
            "type": "string",
            "description": "Representa a descrição da subclasse da atividade econômica à qual o código faz referência.",
            "example": "Treinamento em informática"
          },
          "codigo_formatado": {
            "type": "string",
            "description": "Representa o código CNAE formatado frente ao IBGE.",
            "example": "8599-6/03"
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
            "description": "Mensagem descritiva do erro"
          },
          "correcao": {
            "type": "string",
            "description": "Correção do erro"
          }
        }
      }
    }
  }
}
```