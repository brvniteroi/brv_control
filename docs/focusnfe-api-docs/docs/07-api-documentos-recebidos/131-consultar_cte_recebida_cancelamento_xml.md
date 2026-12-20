<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_cte_recebida_cancelamento_xml -->

---
updatedAt: 2026-09-29T19:12:47.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Baixar o XML de cancelamento

Este endpoint o xml de cancelamento do conhecimento de transporte consultado. Como retorno você receberá os dados do cancelamento em formato xml.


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
    "/ctes_recebidas/{chave}/cancelamento.xml": {
      "get": {
        "tags": [
          "CTe Recebidas"
        ],
        "summary": "Baixar o XML de cancelamento",
        "description": "Este endpoint o xml de cancelamento do conhecimento de transporte consultado. Como retorno você receberá os dados do cancelamento em formato xml.\n",
        "operationId": "consultar_cte_recebida_cancelamento_xml",
        "parameters": [
          {
            "name": "chave",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "Chave de acesso do CT-e"
          }
        ],
        "responses": {
          "200": {
            "$ref": "#/components/responses/XmlCancelamento"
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
      },
      "XmlCancelamento": {
        "description": "Requisição processada com sucesso",
        "content": {
          "application/xml": {
            "schema": {
              "type": "object",
              "xml": {
                "name": "procEventoCTe"
              },
              "description": "XML de cancelamento do CT-e no formato padrão da SEFAZ"
            },
            "example": "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<procEventoCTe xmlns=\"http://www.portalfiscal.inf.br/cte\" versao=\"4.00\">\n    <eventoCTe xmlns=\"http://www.portalfiscal.inf.br/cte\" versao=\"4.00\">\n        <infEvento Id=\"ID11011135250912345678000123570010095276631427085660001\">\n            <cOrgao>35</cOrgao>\n            <tpAmb>1</tpAmb>\n            <CNPJ>12345678000123</CNPJ>\n            <chCTe>35250912345678000123570010095276631427085660</chCTe>\n            <dhEvento>2025-10-02T09:38:07-03:00</dhEvento>\n            <tpEvento>110111</tpEvento>\n            <nSeqEvento>1</nSeqEvento>\n            <detEvento versaoEvento=\"4.00\">\n                <evCancCTe>\n                    <descEvento>Cancelamento</descEvento>\n                    <nProt>135253035833841</nProt>\n                    <xJust>Produtos da entrega nao recebidos.</xJust>\n                </evCancCTe>\n            </detEvento>\n        </infEvento>\n        <Signature xmlns=\"http://www.w3.org/2000/09/xmldsig#\">\n            <SignedInfo>\n                <CanonicalizationMethod Algorithm=\"http://www.w3.org/TR/2001/REC-xml-c14n-20010315\"/>\n                <SignatureMethod Algorithm=\"http://www.w3.org/2000/09/xmldsig#rsa-sha1\"/>\n                <Reference URI=\"#ID11011135250912345678000123570010095276631427085660001\">\n                    <Transforms>\n                        <Transform Algorithm=\"http://www.w3.org/2000/09/xmldsig#enveloped-signature\"/>\n                        <Transform Algorithm=\"http://www.w3.org/TR/2001/REC-xml-c14n-20010315\"/>\n                    </Transforms>\n                    <DigestMethod Algorithm=\"http://www.w3.org/2000/09/xmldsig#sha1\"/>\n                    <DigestValue>8agcl0vawtWpVmOuXucx3nR6oeY=</DigestValue>\n                </Reference>\n            </SignedInfo>\n            <SignatureValue>AZgdWziHcPizuYctlNJp35W28VcuTQfBKvLBDKmoj0NryTkOqfdSPQxHqXeq13xUyx4nAFJNbhTVriBFdvyUED2+6bA+tMEhpwTO0DjhhyCyBofI0YwWuYx8Ugk0/5sC9ktpYD1zAKBrehAAUAjzW143h16CkJK5MopKuNBvX7ghCQwtiTpHouucBmVBFpNOvc5EI6UEuiQ238Ox1FsZZnzQMq0QKJWi3dBnJ983odhOgMT5HERJNtIKF9nCFgAeZRJkJoa2bP2PrDRzkEcU4ck6BUkmg4Oil2Klrw82blJIiRAiYeM/makwQacibfGSEoL8eb8yYcIzM2k0Tcr2BQ==</SignatureValue>\n            <KeyInfo>\n                <X509Data>\n                    <X509Certificate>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</X509Certificate>\n                </X509Data>\n            </KeyInfo>\n        </Signature>\n    </eventoCTe>\n    <retEventoCTe versao=\"4.00\">\n        <infEvento>\n            <tpAmb>1</tpAmb>\n            <verAplic>SP-CTe-2025-09-30-1</verAplic>\n            <cOrgao>35</cOrgao>\n            <cStat>135</cStat>\n            <xMotivo>Evento registrado e vinculado a CT-e</xMotivo>\n            <chCTe>35250912345678000123570010095276631427085660</chCTe>\n            <tpEvento>110111</tpEvento>\n            <xEvento>Cancelamento</xEvento>\n            <nSeqEvento>1</nSeqEvento>\n            <dhRegEvento>2025-10-02T09:38:08-03:00</dhRegEvento>\n            <nProt>135253114633025</nProt>\n        </infEvento>\n    </retEventoCTe>\n</procEventoCTe>\n"
          }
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