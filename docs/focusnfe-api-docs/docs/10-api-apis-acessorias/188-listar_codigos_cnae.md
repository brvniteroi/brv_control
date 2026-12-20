<!-- Fonte: https://doc.focusnfe.com.br/reference/listar_codigos_cnae -->

---
updatedAt: 2026-10-22T19:48:19.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Consultar

Permite buscar todos os códigos CNAE ou filtrá-los por parâmetros de pesquisa. A resposta é paginada com até 50 registros por requisição.

Para obter o total de registros da pesquisa, utilize o cabeçalho HTTP "X-Total-Count" retornado na resposta e o parâmetro de consulta "offset" para navegar pelas próximas páginas.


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
    "/codigos_cnae": {
      "get": {
        "tags": [
          "CNAE"
        ],
        "summary": "Consultar",
        "description": "Permite buscar todos os códigos CNAE ou filtrá-los por parâmetros de pesquisa. A resposta é paginada com até 50 registros por requisição.\n\nPara obter o total de registros da pesquisa, utilize o cabeçalho HTTP \"X-Total-Count\" retornado na resposta e o parâmetro de consulta \"offset\" para navegar pelas próximas páginas.\n",
        "operationId": "listar_codigos_cnae",
        "parameters": [
          {
            "name": "codigo",
            "in": "query",
            "required": false,
            "description": "Busca pelo código ou trecho do código CNAE.",
            "schema": {
              "type": "string",
              "example": "8599603"
            }
          },
          {
            "name": "descricao",
            "in": "query",
            "required": false,
            "description": "Busca pela descrição ou pelo trecho da descrição.",
            "schema": {
              "type": "string",
              "example": "informatica"
            }
          },
          {
            "name": "secao",
            "in": "query",
            "required": false,
            "description": "Busca pelo código exato da seção.",
            "schema": {
              "type": "string",
              "example": "P"
            }
          },
          {
            "name": "descricao_secao",
            "in": "query",
            "required": false,
            "description": "Busca pela descrição da seção ou pelo trecho da descrição.",
            "schema": {
              "type": "string",
              "example": "EDUCAÇÃO"
            }
          },
          {
            "name": "divisao",
            "in": "query",
            "required": false,
            "description": "Busca pelo código exato da divisão.",
            "schema": {
              "type": "string",
              "example": "85"
            }
          },
          {
            "name": "descricao_divisao",
            "in": "query",
            "required": false,
            "description": "Busca pela descrição da divisão ou pelo trecho da descrição.",
            "schema": {
              "type": "string",
              "example": "COMÉRCIO VAREJISTA"
            }
          },
          {
            "name": "grupo",
            "in": "query",
            "required": false,
            "description": "Busca pelo código exato do grupo.",
            "schema": {
              "type": "string",
              "example": "9"
            }
          },
          {
            "name": "descricao_grupo",
            "in": "query",
            "required": false,
            "description": "Busca pela descrição do grupo ou pelo trecho da descrição.",
            "schema": {
              "type": "string",
              "example": "Outras atividades de ensino"
            }
          },
          {
            "name": "classe",
            "in": "query",
            "required": false,
            "description": "Busca pelo código exato da classe.",
            "schema": {
              "type": "string",
              "example": "7"
            }
          },
          {
            "name": "descricao_classe",
            "in": "query",
            "required": false,
            "description": "Busca pela descrição da classe ou pelo trecho da descrição.",
            "schema": {
              "type": "string",
              "example": "Atividades de ensino não especificadas anteriormente"
            }
          },
          {
            "name": "subclasse",
            "in": "query",
            "required": false,
            "description": "Busca pelo código exato da subclasse.",
            "schema": {
              "type": "string",
              "example": "03"
            }
          },
          {
            "name": "descricao_subclasse",
            "in": "query",
            "required": false,
            "description": "Busca pela descrição da subclasse ou pelo trecho da descrição.",
            "schema": {
              "type": "string",
              "example": "Treinamento em informática"
            }
          },
          {
            "name": "offset",
            "in": "query",
            "required": false,
            "description": "Deslocamento para paginação. Cada página retorna até 50 registros.",
            "schema": {
              "type": "integer",
              "minimum": 0,
              "example": 50
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Requisição processada com sucesso",
            "headers": {
              "X-Total-Count": {
                "description": "Total de ocorrências da consulta",
                "schema": {
                  "type": "integer"
                },
                "example": 123
              }
            },
            "content": {
              "application/json": {
                "schema": {
                  "type": "array",
                  "items": {
                    "$ref": "#/components/schemas/CodigoCNAE"
                  }
                },
                "example": [
                  {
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
                  },
                  {
                    "codigo": "4757100",
                    "descricao": "Comércio varejista especializado de peças e acessórios para aparelhos eletroeletrônicos para uso doméstico, exceto informática e comunicação",
                    "secao": "G",
                    "descricao_secao": "COMÉRCIO; REPARAÇÃO DE VEÍCULOS AUTOMOTORES E MOTOCICLETAS",
                    "divisao": "47",
                    "descricao_divisao": "COMÉRCIO VAREJISTA",
                    "grupo": "5",
                    "descricao_grupo": "Comércio varejista de equipamentos de informática e comunicação; equipamentos e artigos de uso doméstico",
                    "classe": "7",
                    "descricao_classe": "Comércio varejista especializado de peças e acessórios para aparelhos eletroeletrônicos para uso doméstico, exceto informática e comunicação",
                    "subclasse": "00",
                    "descricao_subclasse": "Comércio varejista especializado de peças e acessórios para aparelhos eletroeletrônicos para uso doméstico, exceto informática e comunicação",
                    "codigo_formatado": "4757-1/00"
                  }
                ]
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
              "type": "string"
            },
            "example": "HTTP Basic: Access denied"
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
      }
    }
  }
}
```