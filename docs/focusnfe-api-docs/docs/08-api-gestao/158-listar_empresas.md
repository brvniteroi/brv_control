<!-- Fonte: https://doc.focusnfe.com.br/reference/listar_empresas -->

---
updatedAt: 2026-12-03T21:56:39.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Listar

Lista empresas com suporte a filtros e paginação. Cada página retorna até 50 registros.


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "Empresas",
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
    }
  ],
  "security": [
    {
      "BasicAuth": []
    }
  ],
  "tags": [
    {
      "name": "Empresas",
      "description": "Operações relacionadas à gestão de empresas"
    }
  ],
  "paths": {
    "/empresas": {
      "get": {
        "tags": [
          "Empresas"
        ],
        "summary": "Listar",
        "description": "Lista empresas com suporte a filtros e paginação. Cada página retorna até 50 registros.\n",
        "operationId": "listar_empresas",
        "parameters": [
          {
            "name": "cnpj",
            "in": "query",
            "required": false,
            "description": "CNPJ da empresa, sem pontuação. Aceita o CNPJ alfanumérico: 12 posições com letras maiúsculas ou números, seguidas de 2 dígitos verificadores numéricos.",
            "schema": {
              "type": "string",
              "pattern": "^[A-Z0-9]{12}[0-9]{2}$",
              "example": "12345678000123"
            }
          },
          {
            "name": "cpf",
            "in": "query",
            "required": false,
            "description": "Número do CPF da empresa (somente números)",
            "schema": {
              "type": "string",
              "pattern": "^[0-9]{11}$",
              "example": "12345678909"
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
                    "$ref": "#/components/schemas/EmpresaResponse"
                  }
                },
                "examples": {
                  "Lista de empresas": {
                    "$ref": "#/components/examples/ListaEmpresaResponse"
                  }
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
              "type": "string"
            },
            "example": "HTTP Basic: Access denied"
          }
        }
      }
    },
    "schemas": {
      "EmpresaResponse": {
        "title": "Empresa",
        "type": "object",
        "properties": {
          "id": {
            "type": "integer"
          },
          "nome": {
            "type": "string"
          },
          "nome_fantasia": {
            "type": "string"
          },
          "inscricao_estadual": {
            "type": "string"
          },
          "inscricao_municipal": {
            "type": "string"
          },
          "bairro": {
            "type": "string"
          },
          "cargo_responsavel": {
            "type": "string"
          },
          "cep": {
            "type": "string"
          },
          "cnpj": {
            "type": "string"
          },
          "cpf": {
            "type": "string"
          },
          "codigo_municipio": {
            "type": "string"
          },
          "codigo_pais": {
            "type": "string"
          },
          "codigo_uf": {
            "type": "string"
          },
          "complemento": {
            "type": "string"
          },
          "cpf_cnpj_contabilidade": {
            "type": "string"
          },
          "cpf_responsavel": {
            "type": "string"
          },
          "discrimina_impostos": {
            "type": "boolean"
          },
          "email": {
            "type": "string"
          },
          "enviar_email_destinatario": {
            "type": "boolean"
          },
          "enviar_email_homologacao": {
            "type": "boolean"
          },
          "habilita_nfce": {
            "type": "boolean"
          },
          "habilita_nfe": {
            "type": "boolean"
          },
          "habilita_nfse": {
            "type": "boolean"
          },
          "habilita_nfcom": {
            "type": "boolean"
          },
          "habilita_dce": {
            "type": "boolean"
          },
          "habilita_nfsen_producao": {
            "type": "boolean"
          },
          "habilita_nfsen_homologacao": {
            "type": "boolean"
          },
          "habilita_cte": {
            "type": "boolean"
          },
          "habilita_mdfe": {
            "type": "boolean"
          },
          "habilita_manifestacao": {
            "type": "boolean"
          },
          "habilita_manifestacao_homologacao": {
            "type": "boolean"
          },
          "habilita_manifestacao_cte": {
            "type": "boolean"
          },
          "habilita_manifestacao_cte_homologacao": {
            "type": "boolean"
          },
          "logradouro": {
            "type": "string"
          },
          "municipio": {
            "type": "string"
          },
          "nome_responsavel": {
            "type": "string"
          },
          "numero": {
            "type": "string"
          },
          "pais": {
            "type": "string"
          },
          "regime_tributario": {
            "type": "string"
          },
          "telefone": {
            "type": "string"
          },
          "uf": {
            "type": "string"
          },
          "habilita_contingencia_offline_nfce": {
            "type": "boolean"
          },
          "habilita_contingencia_epec_nfce": {
            "type": "boolean"
          },
          "reaproveita_numero_nfce_contingencia": {
            "type": "boolean"
          },
          "habilita_consulta_automatica_nfce": {
            "type": "boolean"
          },
          "mostrar_danfse_badge": {
            "type": "boolean"
          },
          "csc_nfce_producao": {
            "type": "string"
          },
          "id_token_nfce_producao": {
            "type": "string"
          },
          "csc_nfce_homologacao": {
            "type": "string"
          },
          "id_token_nfce_homologacao": {
            "type": "string"
          },
          "proximo_numero_nfe_producao": {
            "type": "string"
          },
          "proximo_numero_nfe_homologacao": {
            "type": "string"
          },
          "serie_nfe_producao": {
            "type": "string"
          },
          "serie_nfe_homologacao": {
            "type": "string"
          },
          "proximo_numero_nfse_producao": {
            "type": "string"
          },
          "proximo_numero_nfse_homologacao": {
            "type": "string"
          },
          "proximo_numero_nfsen_producao": {
            "type": "string"
          },
          "proximo_numero_nfsen_homologacao": {
            "type": "string"
          },
          "serie_nfse_producao": {
            "type": "string"
          },
          "serie_nfse_homologacao": {
            "type": "string"
          },
          "serie_nfsen_producao": {
            "type": "string"
          },
          "serie_nfsen_homologacao": {
            "type": "string"
          },
          "proximo_numero_nfcom_producao": {
            "type": "string"
          },
          "proximo_numero_nfcom_homologacao": {
            "type": "string"
          },
          "serie_nfcom_producao": {
            "type": "string"
          },
          "serie_nfcom_homologacao": {
            "type": "string"
          },
          "proximo_numero_dce_producao": {
            "type": "string"
          },
          "proximo_numero_dce_homologacao": {
            "type": "string"
          },
          "serie_dce_producao": {
            "type": "string"
          },
          "serie_dce_homologacao": {
            "type": "string"
          },
          "proximo_numero_nfce_producao": {
            "type": "string"
          },
          "proximo_numero_nfce_homologacao": {
            "type": "string"
          },
          "serie_nfce_producao": {
            "type": "string"
          },
          "serie_nfce_homologacao": {
            "type": "string"
          },
          "proximo_numero_cte_producao": {
            "type": "string"
          },
          "proximo_numero_cte_homologacao": {
            "type": "string"
          },
          "serie_cte_producao": {
            "type": "string"
          },
          "serie_cte_homologacao": {
            "type": "string"
          },
          "proximo_numero_cte_os_producao": {
            "type": "string"
          },
          "proximo_numero_cte_os_homologacao": {
            "type": "string"
          },
          "serie_cte_os_producao": {
            "type": "string"
          },
          "serie_cte_os_homologacao": {
            "type": "string"
          },
          "proximo_numero_mdfe_producao": {
            "type": "string"
          },
          "proximo_numero_mdfe_homologacao": {
            "type": "string"
          },
          "serie_mdfe_producao": {
            "type": "string"
          },
          "serie_mdfe_homologacao": {
            "type": "string"
          },
          "certificado_valido_ate": {
            "type": "string"
          },
          "certificado_valido_de": {
            "type": "string"
          },
          "certificado_cnpj": {
            "type": "string"
          },
          "certificado_especifico": {
            "type": "boolean"
          },
          "data_ultima_emissao": {
            "type": "string"
          },
          "caminho_logo": {
            "type": "string"
          },
          "login_responsavel": {
            "type": "string"
          },
          "senha_responsavel_preenchida": {
            "type": "boolean"
          },
          "orientacao_danfe": {
            "type": "string"
          },
          "recibo_danfe": {
            "type": "boolean"
          },
          "exibe_sempre_ipi_danfe": {
            "type": "boolean"
          },
          "exibe_issqn_danfe": {
            "type": "boolean"
          },
          "exibe_impostos_adicionais_danfe": {
            "type": "boolean"
          },
          "exibe_fatura_danfe": {
            "type": "boolean"
          },
          "exibe_rastro_danfe": {
            "type": "boolean"
          },
          "exibe_unidade_tributaria_danfe": {
            "type": "boolean"
          },
          "exibe_desconto_itens": {
            "type": "boolean"
          },
          "exibe_sempre_volumes_danfe": {
            "type": "boolean"
          },
          "exibe_composicao_carga_mdfe": {
            "type": "boolean"
          },
          "exibe_itens_danfe_etiqueta": {
            "type": "boolean"
          },
          "exibe_valores_danfe_etiqueta": {
            "type": "boolean"
          },
          "exibe_canhoto_danfsen": {
            "type": "boolean"
          },
          "data_inicio_recebimento_nfe": {
            "type": "string"
          },
          "data_inicio_recebimento_cte": {
            "type": "string"
          },
          "data_inicio_recebimento_nfsen": {
            "type": "string"
          },
          "habilita_filtro_mde_destinatario_empresa": {
            "type": "boolean"
          },
          "habilita_csrt_nfe": {
            "type": "boolean"
          },
          "nfe_sincrono": {
            "type": "boolean"
          },
          "nfe_sincrono_homologacao": {
            "type": "boolean"
          },
          "mdfe_sincrono": {
            "type": "boolean"
          },
          "mdfe_sincrono_homologacao": {
            "type": "boolean"
          },
          "smtp_endereco": {
            "type": "string"
          },
          "smtp_dominio": {
            "type": "string"
          },
          "smtp_autenticacao": {
            "type": "string"
          },
          "smtp_porta": {
            "type": "string"
          },
          "smtp_login": {
            "type": "string"
          },
          "smtp_remetente": {
            "type": "string"
          },
          "smtp_responder_para": {
            "type": "string"
          },
          "smtp_modo_verificacao_openssl": {
            "type": "string"
          },
          "smtp_habilita_starttlls": {
            "type": "boolean"
          },
          "smtp_ssl": {
            "type": "boolean"
          },
          "smtp_tls": {
            "type": "boolean"
          },
          "token_producao": {
            "type": "string"
          },
          "token_homologacao": {
            "type": "string"
          }
        }
      }
    },
    "examples": {
      "ListaEmpresaResponse": {
        "value": [
          {
            "id": 123,
            "nome": "Razão social da empresa",
            "nome_fantasia": "Nome fantasia da empresa",
            "inscricao_estadual": "123456",
            "inscricao_municipal": "123456",
            "bairro": "Bairro",
            "cargo_responsavel": null,
            "cep": "12345-678",
            "cnpj": "12345678000123",
            "cpf": "",
            "codigo_municipio": "12345678",
            "codigo_pais": "1058",
            "codigo_uf": "26",
            "complemento": "",
            "cpf_cnpj_contabilidade": "",
            "cpf_responsavel": "",
            "discrimina_impostos": false,
            "email": "",
            "enviar_email_destinatario": false,
            "enviar_email_homologacao": false,
            "habilita_nfce": false,
            "habilita_nfe": false,
            "habilita_nfse": false,
            "habilita_nfcom": false,
            "habilita_dce": false,
            "habilita_nfsen_producao": false,
            "habilita_nfsen_homologacao": false,
            "habilita_cte": false,
            "habilita_mdfe": false,
            "habilita_manifestacao": false,
            "habilita_manifestacao_homologacao": false,
            "habilita_manifestacao_cte": false,
            "habilita_manifestacao_cte_homologacao": false,
            "logradouro": "Logradouro",
            "municipio": "Municipio",
            "nome_responsavel": "",
            "numero": "1234",
            "pais": "Pais",
            "regime_tributario": "3",
            "telefone": "",
            "uf": "UF",
            "habilita_contingencia_offline_nfce": false,
            "habilita_contingencia_epec_nfce": false,
            "reaproveita_numero_nfce_contingencia": false,
            "habilita_consulta_automatica_nfce": false,
            "mostrar_danfse_badge": true,
            "csc_nfce_producao": null,
            "id_token_nfce_producao": null,
            "csc_nfce_homologacao": null,
            "id_token_nfce_homologacao": null,
            "proximo_numero_nfe_producao": null,
            "proximo_numero_nfe_homologacao": null,
            "serie_nfe_producao": null,
            "serie_nfe_homologacao": null,
            "proximo_numero_nfse_producao": null,
            "proximo_numero_nfse_homologacao": null,
            "proximo_numero_nfsen_producao": null,
            "proximo_numero_nfsen_homologacao": null,
            "serie_nfse_producao": null,
            "serie_nfse_homologacao": null,
            "serie_nfsen_producao": null,
            "serie_nfsen_homologacao": null,
            "proximo_numero_nfcom_producao": null,
            "proximo_numero_nfcom_homologacao": null,
            "serie_nfcom_producao": null,
            "serie_nfcom_homologacao": null,
            "proximo_numero_dce_producao": null,
            "proximo_numero_dce_homologacao": null,
            "serie_dce_producao": null,
            "serie_dce_homologacao": null,
            "proximo_numero_nfce_producao": null,
            "proximo_numero_nfce_homologacao": null,
            "serie_nfce_producao": null,
            "serie_nfce_homologacao": null,
            "proximo_numero_cte_producao": null,
            "proximo_numero_cte_homologacao": null,
            "serie_cte_producao": null,
            "serie_cte_homologacao": null,
            "proximo_numero_cte_os_producao": null,
            "proximo_numero_cte_os_homologacao": null,
            "serie_cte_os_producao": null,
            "serie_cte_os_homologacao": null,
            "proximo_numero_mdfe_producao": null,
            "proximo_numero_mdfe_homologacao": null,
            "serie_mdfe_producao": null,
            "serie_mdfe_homologacao": null,
            "certificado_valido_ate": "2025-04-01T15:03:25-03:00",
            "certificado_valido_de": "2024-04-01T15:03:25-03:00",
            "certificado_cnpj": "12345678000123",
            "certificado_especifico": false,
            "data_ultima_emissao": null,
            "caminho_logo": null,
            "login_responsavel": "",
            "senha_responsavel_preenchida": false,
            "orientacao_danfe": "portrait",
            "recibo_danfe": true,
            "exibe_sempre_ipi_danfe": false,
            "exibe_issqn_danfe": false,
            "exibe_impostos_adicionais_danfe": false,
            "exibe_fatura_danfe": false,
            "exibe_rastro_danfe": false,
            "exibe_unidade_tributaria_danfe": false,
            "exibe_desconto_itens": false,
            "exibe_sempre_volumes_danfe": false,
            "exibe_composicao_carga_mdfe": false,
            "exibe_itens_danfe_etiqueta": true,
            "exibe_valores_danfe_etiqueta": true,
            "exibe_canhoto_danfsen": false,
            "data_inicio_recebimento_nfe": null,
            "data_inicio_recebimento_cte": null,
            "data_inicio_recebimento_nfsen": null,
            "habilita_filtro_mde_destinatario_empresa": false,
            "habilita_csrt_nfe": true,
            "nfe_sincrono": false,
            "nfe_sincrono_homologacao": false,
            "mdfe_sincrono": false,
            "mdfe_sincrono_homologacao": false,
            "smtp_endereco": null,
            "smtp_dominio": null,
            "smtp_autenticacao": null,
            "smtp_porta": null,
            "smtp_login": null,
            "smtp_remetente": null,
            "smtp_responder_para": null,
            "smtp_modo_verificacao_openssl": null,
            "smtp_habilita_starttlls": true,
            "smtp_ssl": false,
            "smtp_tls": false,
            "token_producao": "",
            "token_homologacao": ""
          }
        ]
      }
    }
  }
}
```