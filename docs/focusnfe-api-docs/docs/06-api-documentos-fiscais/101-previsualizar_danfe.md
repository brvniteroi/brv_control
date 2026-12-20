<!-- Fonte: https://doc.focusnfe.com.br/reference/previsualizar_danfe -->

---
updatedAt: 2026-08-12T19:30:50.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Pré-visualização de DANFe

Gera uma DANFe de preview para visualização.

A DANFe gerada por este endpoint é apenas para fins de visualização e **não possui valor fiscal**.
Para a emissão de uma NFe com valor fiscal, utilize o processo de emissão padrão.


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
    "/nfe/danfe": {
      "post": {
        "tags": [
          "NFe"
        ],
        "summary": "Pré-visualização de DANFe",
        "description": "Gera uma DANFe de preview para visualização.\n\nA DANFe gerada por este endpoint é apenas para fins de visualização e **não possui valor fiscal**.\nPara a emissão de uma NFe com valor fiscal, utilize o processo de emissão padrão.\n",
        "operationId": "previsualizar_danfe",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/NFeRequest"
              }
            },
            "application/xml": {
              "schema": {
                "type": "string",
                "description": "Conteúdo do XML da NFe"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "DANFe gerada com sucesso",
            "content": {
              "application/pdf": {
                "schema": {
                  "type": "string",
                  "format": "binary"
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
      "NFeRequest": {
        "title": "Dados da NFe",
        "type": "object",
        "required": [
          "natureza_operacao",
          "data_emissao",
          "tipo_documento",
          "finalidade_emissao",
          "items"
        ],
        "properties": {
          "natureza_operacao": {
            "type": "string",
            "description": "Descrição da natureza da operação a ser realizada pela nota fiscal",
            "example": "Remessa"
          },
          "data_emissao": {
            "type": "string",
            "format": "date-time",
            "description": "Data da emissão da NFe (formato ISO)",
            "example": "2024-01-15T12:00:00-03:00"
          },
          "data_entrada_saida": {
            "type": "string",
            "format": "date-time",
            "description": "Data de entrada ou saída da mercadoria",
            "example": "2024-01-15T12:00:00-03:00"
          },
          "tipo_documento": {
            "type": "integer",
            "description": "Tipo da NFe:\n- 0: Nota Fiscal de Entrada\n- 1: Nota Fiscal de Saída\n",
            "enum": [
              0,
              1
            ],
            "example": 1
          },
          "local_destino": {
            "type": "integer",
            "description": "Local onde a operação irá acontecer:\n- 1: Operação interna\n- 2: Operação interestadual\n- 3: Operação com exterior\n",
            "enum": [
              1,
              2,
              3
            ],
            "example": 1
          },
          "finalidade_emissao": {
            "type": "integer",
            "description": "Finalidade da emissão da nota:\n- 1: Normal\n- 2: Complementar\n- 3: Nota de ajuste\n- 4: Devolução\n",
            "enum": [
              1,
              2,
              3,
              4
            ],
            "example": 1
          },
          "consumidor_final": {
            "type": "integer",
            "description": "Indica se a operação é com consumidor final:\n- 0: Normal\n- 1: Consumidor final\n",
            "enum": [
              0,
              1
            ],
            "example": 0
          },
          "presenca_comprador": {
            "type": "integer",
            "description": "Presença do comprador:\n- 0: Não se aplica\n- 1: Operação presencial\n- 2: Operação não presencial, pela Internet\n- 3: Operação não presencial, Teleatendimento\n- 4: NFC-e em operação com entrega em domicílio\n- 9: Operação não presencial, outros\n",
            "enum": [
              0,
              1,
              2,
              3,
              4,
              9
            ],
            "example": 1
          },
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente (usar este ou cpf_emitente)",
            "example": "12345678000123"
          },
          "cpf_emitente": {
            "type": "string",
            "description": "CPF do emitente (usar este ou cnpj_emitente)"
          },
          "nome_emitente": {
            "type": "string",
            "description": "Razão social do emitente",
            "example": "ACME LTDA"
          },
          "nome_fantasia_emitente": {
            "type": "string",
            "description": "Nome fantasia do emitente"
          },
          "logradouro_emitente": {
            "type": "string",
            "description": "Logradouro do emitente"
          },
          "numero_emitente": {
            "type": "string",
            "description": "Número do logradouro do emitente"
          },
          "bairro_emitente": {
            "type": "string",
            "description": "Bairro do emitente"
          },
          "municipio_emitente": {
            "type": "string",
            "description": "Município do emitente"
          },
          "uf_emitente": {
            "type": "string",
            "description": "UF do emitente",
            "example": "SP"
          },
          "cep_emitente": {
            "type": "string",
            "description": "CEP do emitente"
          },
          "inscricao_estadual_emitente": {
            "type": "string",
            "description": "Inscrição Estadual do emitente"
          },
          "regime_tributario_emitente": {
            "type": "integer",
            "description": "Regime tributário do emitente:\n- 1: Simples Nacional\n- 2: Simples Nacional – excesso de sublimite de receita bruta\n- 3: Regime Normal\n",
            "enum": [
              1,
              2,
              3
            ]
          },
          "nome_destinatario": {
            "type": "string",
            "description": "Nome completo do destinatário",
            "example": "NF-E EMITIDA EM AMBIENTE DE HOMOLOGACAO - SEM VALOR FISCAL"
          },
          "cnpj_destinatario": {
            "type": "string",
            "description": "CNPJ do destinatário (usar este ou cpf_destinatario)"
          },
          "cpf_destinatario": {
            "type": "string",
            "description": "CPF do destinatário (usar este ou cnpj_destinatario)"
          },
          "inscricao_estadual_destinatario": {
            "type": "string",
            "description": "Inscrição Estadual do destinatário"
          },
          "indicador_inscricao_estadual_destinatario": {
            "type": "integer",
            "description": "Indicador da IE do destinatário:\n- 1: Contribuinte ICMS\n- 2: Contribuinte isento\n- 9: Não Contribuinte\n",
            "enum": [
              1,
              2,
              9
            ]
          },
          "logradouro_destinatario": {
            "type": "string",
            "description": "Logradouro do destinatário"
          },
          "numero_destinatario": {
            "type": "string",
            "description": "Número do logradouro do destinatário"
          },
          "bairro_destinatario": {
            "type": "string",
            "description": "Bairro do destinatário"
          },
          "municipio_destinatario": {
            "type": "string",
            "description": "Município do destinatário"
          },
          "uf_destinatario": {
            "type": "string",
            "description": "UF do destinatário"
          },
          "cep_destinatario": {
            "type": "string",
            "description": "CEP do destinatário"
          },
          "pais_destinatario": {
            "type": "string",
            "description": "País do destinatário",
            "example": "Brasil"
          },
          "telefone_destinatario": {
            "type": "string",
            "description": "Telefone do destinatário"
          },
          "valor_frete": {
            "type": "number",
            "format": "float",
            "description": "Valor total do frete",
            "example": 0
          },
          "valor_seguro": {
            "type": "number",
            "format": "float",
            "description": "Valor total do seguro",
            "example": 0
          },
          "valor_desconto": {
            "type": "number",
            "format": "float",
            "description": "Valor total do desconto",
            "example": 0
          },
          "valor_outras_despesas": {
            "type": "number",
            "format": "float",
            "description": "Valor das despesas acessórias",
            "example": 0
          },
          "valor_total": {
            "type": "number",
            "format": "float",
            "description": "Valor total da nota fiscal",
            "example": 47.23
          },
          "valor_produtos": {
            "type": "number",
            "format": "float",
            "description": "Valor total dos produtos",
            "example": 47.23
          },
          "modalidade_frete": {
            "type": "integer",
            "description": "Modalidade do frete:\n- 0: Por conta do emitente\n- 1: Por conta do destinatário\n- 2: Por conta de terceiros\n- 9: Sem frete\n",
            "enum": [
              0,
              1,
              2,
              9
            ],
            "example": 0
          },
          "items": {
            "type": "array",
            "description": "Lista de itens da NFe",
            "items": {
              "$ref": "#/components/schemas/ItemNFe"
            }
          }
        }
      },
      "ItemNFe": {
        "title": "Item da NFe",
        "type": "object",
        "required": [
          "numero_item",
          "codigo_produto",
          "descricao",
          "cfop",
          "quantidade_comercial",
          "valor_unitario_comercial",
          "valor_bruto",
          "codigo_ncm"
        ],
        "properties": {
          "numero_item": {
            "type": "integer",
            "description": "Numeração sequencial do item (começando em 1)",
            "example": 1
          },
          "codigo_produto": {
            "type": "string",
            "description": "Código do produto",
            "example": "1232"
          },
          "descricao": {
            "type": "string",
            "description": "Descrição do produto",
            "example": "Cartões de Visita"
          },
          "cfop": {
            "type": "string",
            "description": "Código Fiscal da Operação",
            "example": "5923"
          },
          "quantidade_comercial": {
            "type": "number",
            "format": "float",
            "description": "Quantidade da mercadoria",
            "example": 100
          },
          "quantidade_tributavel": {
            "type": "number",
            "format": "float",
            "description": "Quantidade tributável da mercadoria",
            "example": 100
          },
          "valor_unitario_comercial": {
            "type": "number",
            "format": "float",
            "description": "Valor unitário da mercadoria",
            "example": 0.4723
          },
          "valor_unitario_tributavel": {
            "type": "number",
            "format": "float",
            "description": "Valor unitário tributável da mercadoria",
            "example": 0.4723
          },
          "unidade_comercial": {
            "type": "string",
            "description": "Unidade comercial do produto",
            "example": "UN"
          },
          "unidade_tributavel": {
            "type": "string",
            "description": "Unidade tributável do produto",
            "example": "UN"
          },
          "valor_bruto": {
            "type": "number",
            "format": "float",
            "description": "Valor bruto do produto",
            "example": 47.23
          },
          "codigo_ncm": {
            "type": "string",
            "description": "Código NCM do produto (8 dígitos)",
            "example": "49111090"
          },
          "inclui_no_total": {
            "type": "integer",
            "description": "Valor do item compõe valor total da NFe:\n- 0: Não\n- 1: Sim\n",
            "enum": [
              0,
              1
            ],
            "example": 1
          },
          "icms_origem": {
            "type": "integer",
            "description": "Origem do ICMS:\n- 0: Nacional\n- 1: Estrangeira (importação direta)\n- 2: Estrangeira (adquirida no mercado interno)\n- 3: Nacional com mais de 40% de conteúdo estrangeiro\n- 4: Nacional produzida através de processos produtivos básicos\n- 5: Nacional com menos de 40% de conteúdo estrangeiro\n- 6: Estrangeira (importação direta) sem produto nacional similar\n- 7: Estrangeira (adquirida no mercado interno) sem produto nacional similar\n",
            "example": 0
          },
          "icms_situacao_tributaria": {
            "type": "string",
            "description": "Situação tributária do ICMS",
            "example": "41"
          },
          "pis_situacao_tributaria": {
            "type": "string",
            "description": "Situação tributária do PIS",
            "example": "07"
          },
          "cofins_situacao_tributaria": {
            "type": "string",
            "description": "Situação tributária do COFINS",
            "example": "07"
          }
        }
      }
    }
  }
}
```