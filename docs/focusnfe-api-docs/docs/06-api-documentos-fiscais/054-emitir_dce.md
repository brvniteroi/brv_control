<!-- Fonte: https://doc.focusnfe.com.br/reference/emitir_dce -->

---
updatedAt: 2026-12-03T21:56:39.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Emitir

Cria uma DCe e a envia para processamento.

O envio é **síncrono**: a DCe é autorizada ou rejeitada na mesma requisição. A resposta contém o mesmo formato da operação de consulta.

Abaixo você poderá verificar uma listagem dos principais campos disponíveis. Para verificar a listagem completa de campos veja o link a seguir.

[Documentação completa de campos da DCe](https://campos.focusnfe.com.br/dce/DeclaracaoConteudoXML.html)


# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "DCe",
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
      "name": "DCe",
      "description": "Operações relacionadas à Declaração de Conteúdo Eletrônica (DCe), modelo 99, utilizada para acompanhar o transporte de mercadorias por não contribuintes do ICMS."
    }
  ],
  "paths": {
    "/dce": {
      "post": {
        "tags": [
          "DCe"
        ],
        "summary": "Emitir",
        "description": "Cria uma DCe e a envia para processamento.\n\nO envio é **síncrono**: a DCe é autorizada ou rejeitada na mesma requisição. A resposta contém o mesmo formato da operação de consulta.\n\nAbaixo você poderá verificar uma listagem dos principais campos disponíveis. Para verificar a listagem completa de campos veja o link a seguir.\n\n[Documentação completa de campos da DCe](https://campos.focusnfe.com.br/dce/DeclaracaoConteudoXML.html)\n",
        "operationId": "emitir_dce",
        "parameters": [
          {
            "name": "ref",
            "in": "query",
            "required": true,
            "description": "Referência única da DCe",
            "schema": {
              "type": "string",
              "example": "123456"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/DceRequest"
              },
              "examples": {
                "DCe": {
                  "$ref": "#/components/examples/DceRequest"
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Recurso criado com sucesso",
            "content": {
              "application/json": {
                "schema": {
                  "oneOf": [
                    {
                      "$ref": "#/components/schemas/DceResponseAutorizada"
                    },
                    {
                      "$ref": "#/components/schemas/DceErroAutorizacaoResponse"
                    }
                  ]
                },
                "examples": {
                  "Autorizada": {
                    "$ref": "#/components/examples/DceResponseAutorizada"
                  },
                  "Erro autorização": {
                    "$ref": "#/components/examples/DceErroAutorizacaoResponse"
                  }
                }
              }
            }
          },
          "401": {
            "$ref": "#/components/responses/AccessDenied"
          },
          "403": {
            "description": "Ação não permitida",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ErrorResponse"
                },
                "example": {
                  "codigo": "permissao_negada",
                  "mensagem": "CNPJ do emitente não autorizado."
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
      "DceRequest": {
        "title": "Campos de envio",
        "type": "object",
        "required": [
          "cnpj_emitente",
          "tipo_emitente",
          "nome_destinatario",
          "itens",
          "modalidade_transporte"
        ],
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente (sem pontuação; aceita CNPJ alfanumérico).",
            "example": "12345678000123"
          },
          "nome_emitente": {
            "type": "string",
            "description": "Razão social ou nome do emitente.",
            "example": "EMPRESA LTDA"
          },
          "tipo_emitente": {
            "type": "string",
            "description": "Tipo do Emitente da DCe.\n  1: Marketplace<br>\n  2: Emissor próprio<br>\n  3: Transportadora<br>\n  4: ECT",
            "enum": [
              "1",
              "2",
              "3",
              "4"
            ],
            "example": "2"
          },
          "cnpj_remetente": {
            "type": "string",
            "description": "CNPJ do remetente (sem pontuação; aceita CNPJ alfanumérico).",
            "example": "12345678000123"
          },
          "cpf_remetente": {
            "type": "string",
            "description": "CPF do remetente (somente números). Informar quando não houver CNPJ.",
            "example": "12345678901"
          },
          "nome_remetente": {
            "type": "string",
            "description": "Razão social ou nome do remetente.",
            "example": "EMPRESA LTDA"
          },
          "logradouro_remetente": {
            "type": "string",
            "description": "Logradouro do endereço do remetente.",
            "example": "Rua das Flores"
          },
          "numero_remetente": {
            "type": "string",
            "description": "Número do endereço do remetente.",
            "example": "123"
          },
          "complemento_remetente": {
            "type": "string",
            "description": "Complemento do endereço do remetente.",
            "example": "Sala 1"
          },
          "bairro_remetente": {
            "type": "string",
            "description": "Bairro do endereço do remetente.",
            "example": "Centro"
          },
          "codigo_municipio_remetente": {
            "type": "string",
            "description": "Código IBGE do município do remetente (7 dígitos).",
            "example": "4106902"
          },
          "municipio_remetente": {
            "type": "string",
            "description": "Nome do município do remetente.",
            "example": "Curitiba"
          },
          "uf_remetente": {
            "type": "string",
            "description": "Sigla da UF do remetente.",
            "example": "PR"
          },
          "cep_remetente": {
            "type": "string",
            "description": "CEP do endereço do remetente (8 dígitos).",
            "example": "80010000"
          },
          "telefone_remetente": {
            "type": "string",
            "description": "Telefone do emitente (7 a 12 dígitos).",
            "example": "11999999999"
          },
          "cnpj_destinatario": {
            "type": "string",
            "description": "CNPJ do destinatário (sem pontuação; aceita CNPJ alfanumérico).",
            "example": "98765432000188"
          },
          "cpf_destinatario": {
            "type": "string",
            "description": "CPF do destinatário (somente números). Informar quando não houver CNPJ.",
            "example": "12345678901"
          },
          "nome_destinatario": {
            "type": "string",
            "description": "Razão social ou nome do destinatário.",
            "example": "CLIENTE EXEMPLO"
          },
          "logradouro_destinatario": {
            "type": "string",
            "description": "Logradouro do endereço do destinatário.",
            "example": "Rua das Flores"
          },
          "numero_destinatario": {
            "type": "string",
            "description": "Número do endereço do destinatário.",
            "example": "456"
          },
          "complemento_destinatario": {
            "type": "string",
            "description": "Complemento do endereço do destinatário.",
            "example": "Apto 12"
          },
          "bairro_destinatario": {
            "type": "string",
            "description": "Bairro do endereço do destinatário.",
            "example": "Centro"
          },
          "codigo_municipio_destinatario": {
            "type": "string",
            "description": "Código IBGE do município do destinatário (7 dígitos).",
            "example": "4106902"
          },
          "municipio_destinatario": {
            "type": "string",
            "description": "Nome do município do destinatário.",
            "example": "Curitiba"
          },
          "uf_destinatario": {
            "type": "string",
            "description": "Sigla da UF do destinatário.",
            "example": "PR"
          },
          "cep_destinatario": {
            "type": "string",
            "description": "CEP do endereço do destinatário (8 dígitos).",
            "example": "80010000"
          },
          "codigo_pais_destinatario": {
            "type": "string",
            "description": "Código do país do destinatário (tabela BACEN). Fixo 1058 para Brasil.",
            "example": "1058"
          },
          "nome_pais_destinatario": {
            "type": "string",
            "description": "Nome do país do destinatário.",
            "example": "Brasil"
          },
          "telefone_destinatario": {
            "type": "string",
            "description": "Telefone do destinatário (7 a 12 dígitos).",
            "example": "11988888888"
          },
          "email_destinatario": {
            "type": "string",
            "description": "E-mail do destinatário.",
            "example": "destinatario@exemplo.com.br"
          },
          "cnpj_marketplace": {
            "type": "string",
            "description": "CNPJ do Marketplace. Obrigatório quando tipo_emitente=1 (Marketplace).",
            "example": "12345678000199"
          },
          "nome_marketplace": {
            "type": "string",
            "description": "Razão Social ou Nome do Marketplace.",
            "example": "Marketplace Brasil LTDA"
          },
          "site_marketplace": {
            "type": "string",
            "description": "Endereço ou site do Marketplace.",
            "example": "https://www.marketplace.com.br"
          },
          "cnpj_transportadora": {
            "type": "string",
            "description": "CNPJ da Transportadora contratada. Obrigatório quando tipo_emitente=3 (Transportadora).",
            "example": "98765432000100"
          },
          "nome_transportadora": {
            "type": "string",
            "description": "Razão Social ou Nome da Transportadora contratada.",
            "example": "Transportadora Rápida LTDA"
          },
          "cnpj_ect": {
            "type": "string",
            "description": "CNPJ dos Correios. Obrigatório quando tipo_emitente=4 (ECT).",
            "example": "11222333000144"
          },
          "nome_ect": {
            "type": "string",
            "description": "Razão Social ou Nome dos Correios.",
            "example": "Empresa Brasileira de Correios e Telégrafos"
          },
          "itens": {
            "type": "array",
            "description": "Lista de itens da DCe (1 a 999 itens).",
            "items": {
              "$ref": "#/components/schemas/ItemDce"
            }
          },
          "valor_total": {
            "type": "string",
            "description": "Valor total da DCe. Se não informado, será calculado automaticamente pela soma dos itens.",
            "example": "229.70"
          },
          "modalidade_transporte": {
            "type": "string",
            "description": "Modalidade do transporte. 0=Correios, 1=Conta própria, 2=Empresa transportadora.",
            "enum": [
              "0",
              "1",
              "2"
            ],
            "example": "0"
          },
          "cnpj_transporte": {
            "type": "string",
            "description": "CNPJ da empresa responsável pelo transporte físico da mercadoria. Pode diferir da Transportadora contratada.",
            "example": "12345678000123"
          },
          "informacoes_complementares": {
            "type": "string",
            "description": "Informações complementares de interesse do emitente (até 5000 caracteres).",
            "example": "Pedido #98765 - Loja Virtual Exemplo"
          },
          "informacoes_adicionais_fisco": {
            "type": "string",
            "description": "Informações adicionais de interesse do Fisco (até 2000 caracteres)."
          },
          "informacoes_adicionais_marketplace": {
            "type": "string",
            "description": "Informações adicionais do Marketplace (até 5000 caracteres)."
          },
          "informacoes_adicionais_ect": {
            "type": "string",
            "description": "Informações adicionais dos Correios (até 5000 caracteres)."
          },
          "observacoes_emitente": {
            "type": "array",
            "description": "Campos de uso livre do emitente (até 10).",
            "items": {
              "$ref": "#/components/schemas/Observacao"
            }
          },
          "observacoes_fisco": {
            "type": "array",
            "description": "Campos de uso livre do Fisco (até 10).",
            "items": {
              "$ref": "#/components/schemas/Observacao"
            }
          },
          "observacoes_marketplace": {
            "type": "array",
            "description": "Campos de uso livre do Marketplace (até 10).",
            "items": {
              "$ref": "#/components/schemas/Observacao"
            }
          },
          "observacoes_ect": {
            "type": "array",
            "description": "Campos de uso livre dos Correios (até 10).",
            "items": {
              "$ref": "#/components/schemas/Observacao"
            }
          },
          "autorizados_download_xml": {
            "type": "array",
            "description": "Autorizados para acessar o XML da DCe (até 10).",
            "items": {
              "$ref": "#/components/schemas/AutorizadoDownloadXml"
            }
          }
        }
      },
      "ItemDce": {
        "title": "Item DCe",
        "type": "object",
        "required": [
          "descricao_produto",
          "codigo_ncm",
          "valor_unitario",
          "valor_produto"
        ],
        "properties": {
          "numero": {
            "type": "string",
            "description": "Número do item da DCe, começando por 1. Se não informado, será atribuído automaticamente.",
            "example": "1"
          },
          "descricao_produto": {
            "type": "string",
            "description": "Descrição do produto, bem ou mercadoria (1 a 120 caracteres).",
            "example": "Camiseta algodao tamanho M"
          },
          "codigo_ncm": {
            "type": "string",
            "description": "Código NCM (capítulo com 2 dígitos ou código completo com 8 dígitos).",
            "example": "61091000"
          },
          "quantidade": {
            "type": "string",
            "description": "Quantidade do produto.",
            "example": "2.0000"
          },
          "valor_unitario": {
            "type": "string",
            "description": "Valor unitário do item.",
            "example": "49.90000000"
          },
          "valor_produto": {
            "type": "string",
            "description": "Valor total bruto do item.",
            "example": "99.80000000"
          },
          "informacoes_adicionais": {
            "type": "string",
            "description": "Informações adicionais do item (até 500 caracteres)."
          }
        }
      },
      "Observacao": {
        "title": "Observação",
        "type": "object",
        "properties": {
          "campo": {
            "type": "string",
            "description": "Nome do campo.",
            "example": "pedido"
          },
          "texto": {
            "type": "string",
            "description": "Conteúdo do campo (até 60 caracteres).",
            "example": "98765"
          }
        }
      },
      "AutorizadoDownloadXml": {
        "title": "Autorizado para download XML",
        "type": "object",
        "properties": {
          "cnpj": {
            "type": "string",
            "description": "CNPJ do autorizado (sem pontuação; aceita CNPJ alfanumérico).",
            "example": "12345678000199"
          },
          "cpf": {
            "type": "string",
            "description": "CPF do autorizado (somente números).",
            "example": "12345678901"
          }
        }
      },
      "DceResponseAutorizada": {
        "title": "Autorizada",
        "type": "object",
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente"
          },
          "ref": {
            "type": "string",
            "description": "Referência única da DCe."
          },
          "status": {
            "type": "string",
            "description": "Status da DCe"
          },
          "status_sefaz": {
            "type": "string",
            "description": "Código de status retornado pelo autorizador"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem retornada pelo autorizador"
          },
          "chave": {
            "type": "string",
            "description": "Chave de acesso da DCe (44 dígitos)"
          },
          "numero": {
            "type": "string",
            "description": "Número da DCe"
          },
          "serie": {
            "type": "string",
            "description": "Série da DCe"
          },
          "modelo": {
            "type": "string",
            "description": "Modelo da DCe (99)"
          },
          "caminho_xml": {
            "type": "string",
            "description": "URL para download do XML da DCe autorizada"
          },
          "caminho_dace": {
            "type": "string",
            "description": "URL para download da DACE (Declaração Auxiliar de Conteúdo Eletrônica)"
          },
          "caminho_dace_resumido": {
            "type": "string",
            "description": "URL para download da DACE (Declaração Auxiliar de Conteúdo Eletrônica) resumida"
          }
        }
      },
      "DceErroAutorizacaoResponse": {
        "title": "Erro autorização",
        "type": "object",
        "properties": {
          "cnpj_emitente": {
            "type": "string",
            "description": "CNPJ do emitente"
          },
          "ref": {
            "type": "string",
            "description": "Referência única da DCe."
          },
          "status": {
            "type": "string",
            "description": "Status da DCe",
            "enum": [
              "erro_autorizacao"
            ]
          },
          "status_sefaz": {
            "type": "string",
            "description": "Código de status retornado pelo autorizador"
          },
          "mensagem_sefaz": {
            "type": "string",
            "description": "Mensagem retornada pelo autorizador"
          },
          "erros": {
            "type": "array",
            "description": "Lista de erros de validação ou rejeição",
            "items": {
              "$ref": "#/components/schemas/ErrorResponse"
            }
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
          }
        }
      }
    },
    "examples": {
      "DceRequest": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "tipo_emitente": "2",
          "nome_destinatario": "CLIENTE EXEMPLO",
          "cnpj_destinatario": "98765432000188",
          "logradouro_destinatario": "Rua das Flores",
          "numero_destinatario": "456",
          "complemento_destinatario": "Apto 12",
          "bairro_destinatario": "Centro",
          "codigo_municipio_destinatario": "4106902",
          "municipio_destinatario": "Curitiba",
          "uf_destinatario": "PR",
          "cep_destinatario": "80010000",
          "codigo_pais_destinatario": "1058",
          "nome_pais_destinatario": "Brasil",
          "telefone_destinatario": "11988888888",
          "email_destinatario": "destinatario@exemplo.com.br",
          "itens": [
            {
              "numero": "1",
              "descricao_produto": "Camiseta algodao tamanho M",
              "codigo_ncm": "61091000",
              "quantidade": "2.0000",
              "valor_unitario": "49.90000000",
              "valor_produto": "99.80000000"
            },
            {
              "numero": "2",
              "descricao_produto": "Calca jeans tamanho 42",
              "codigo_ncm": "62034200",
              "quantidade": "1.0000",
              "valor_unitario": "129.90000000",
              "valor_produto": "129.90000000"
            }
          ],
          "modalidade_transporte": "0",
          "cnpj_transporte": "12345678000123",
          "informacoes_complementares": "Pedido #98765 - Loja Virtual Exemplo"
        }
      },
      "DceResponseAutorizada": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "123456",
          "status": "autorizado",
          "status_sefaz": "100",
          "mensagem_sefaz": "Autorizado o uso da DCe",
          "chave": "DCe41260312345678000123990010000000011921015277",
          "numero": "1",
          "serie": "1",
          "modelo": "99",
          "caminho_xml": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202603/XMLs/DCe41260312345678000123990010000000011921015277-dce.xml",
          "caminho_dace": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202603/XMLs/DCe41260312345678000123990010000000011921015277-dace.pdf",
          "caminho_dace_resumida": "https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/12345678000123_001/202603/XMLs/DCe41260312345678000123990010000000011921015277-dace-resumida.pdf"
        }
      },
      "DceErroAutorizacaoResponse": {
        "value": {
          "cnpj_emitente": "12345678000123",
          "ref": "123456",
          "status": "erro_autorizacao",
          "status_sefaz": "598",
          "mensagem_sefaz": "Rejeição: Total da DCe difere do somatório dos valores dos itens",
          "erros": [
            {
              "codigo": "",
              "mensagem": "Total da DCe difere do somatório dos valores dos itens"
            }
          ]
        }
      }
    }
  }
}
```