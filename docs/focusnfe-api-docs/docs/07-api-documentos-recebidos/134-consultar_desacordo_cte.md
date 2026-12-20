<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_desacordo_cte -->

---
updatedAt: 2026-09-29T19:12:47.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Consultar desacordo

Consulta o último desacordo válido para o CT-e informado. Retorna os mesmos dados da operação de desacordo.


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
    "/ctes_recebidas/{chave}/desacordo": {
      "get": {
        "tags": [
          "CTe Recebidas"
        ],
        "summary": "Consultar desacordo",
        "description": "Consulta o último desacordo válido para o CT-e informado. Retorna os mesmos dados da operação de desacordo.\n",
        "operationId": "consultar_desacordo_cte",
        "parameters": [
          {
            "name": "chave",
            "in": "path",
            "required": true,
            "description": "Chave de acesso do CT-e",
            "schema": {
              "type": "string",
              "example": "35191008165642000152570020004201831004201839"
            }
          }
        ],
        "responses": {
          "200": {
            "$ref": "#/components/responses/XmlDesacordo"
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
      "XmlDesacordo": {
        "description": "Requisição processada com sucesso",
        "content": {
          "application/xml": {
            "schema": {
              "type": "object",
              "xml": {
                "name": "procEventoCTe"
              },
              "description": "XML de desacordo do CT-e no formato padrão da SEFAZ"
            },
            "example": "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<procEventoCTe xmlns=\"http://www.portalfiscal.inf.br/cte\" versao=\"4.00\">\n    <eventoCTe xmlns=\"http://www.portalfiscal.inf.br/cte\" versao=\"4.00\">\n        <infEvento Id=\"ID61011035250846968905000150570010000281751000784013001\">\n            <cOrgao>35</cOrgao>\n            <tpAmb>1</tpAmb>\n            <CNPJ>12345678000123</CNPJ>\n            <chCTe>35250846968905000150570010000281751000784013</chCTe>\n            <dhEvento>2025-10-02T08:57:03-03:00</dhEvento>\n            <tpEvento>610110</tpEvento>\n            <nSeqEvento>1</nSeqEvento>\n            <detEvento versaoEvento=\"4.00\">\n                <evPrestDesacordo>\n                    <descEvento>Prestação do Serviço em Desacordo</descEvento>\n                    <indDesacordoOper>1</indDesacordoOper>\n                    <xObs>CTE EM DESACORDO</xObs>\n                </evPrestDesacordo>\n            </detEvento>\n        </infEvento>\n        <Signature xmlns=\"http://www.w3.org/2000/09/xmldsig#\">\n            <SignedInfo>\n                <CanonicalizationMethod Algorithm=\"http://www.w3.org/TR/2001/REC-xml-c14n-20010315\"/>\n                <SignatureMethod Algorithm=\"http://www.w3.org/2000/09/xmldsig#rsa-sha1\"/>\n                <Reference URI=\"#ID61011035250846968905000150570010000281751000784013001\">\n                    <Transforms>\n                        <Transform Algorithm=\"http://www.w3.org/2000/09/xmldsig#enveloped-signature\"/>\n                        <Transform Algorithm=\"http://www.w3.org/TR/2001/REC-xml-c14n-20010315\"/>\n                    </Transforms>\n                    <DigestMethod Algorithm=\"http://www.w3.org/2000/09/xmldsig#sha1\"/>\n                    <DigestValue>GeFf1KpbGKt1sZzzXVdkPn2OpMU=</DigestValue>\n                </Reference>\n            </SignedInfo>\n            <SignatureValue>dInNi7sIZKXB1bkJoVLHplw9NerbC4IqT0cwVOj/RN28/+UKRkdbaWCyROSoIuUMvWpHG+4jaqgE\nZU7g5z0aHmwP1PbfN610PBaIYP8V/e0ToJEH7i22jY3J/sTf7ylNjFhSAJXQtSBK1pzzQ4D9GPjF\neToWhMoEasepwVrgetML6L6E7DEQ25LBvP8FVhgun1r4A+pm693uaHjBa5hvDJw8xL4UsPfxvC2Q\nA6QKz69uc1L17/1csCuuVWScc3vdxArErarNGgJHLPIsuRcIuTxGGsyDjGLdsFvun0rVhf7nWZN3\nGQkPBJYlWz7WFubZ0u/oSe+IbrROFrxDWwfbZA==</SignatureValue>\n            <KeyInfo>\n                <X509Data>\n                    <X509Certificate>MIIIHDCCBgSgAwIBAgIIKCkn9Xzn0HwwDQYJKoZIhvcNAQELBQAwdzELMAkGA1UEBhMCQlIxEzAR\nBgNVBAoTCklDUC1CcmFzaWwxNjA0BgNVBAsTLVNlY3JldGFyaWEgZGEgUmVjZWl0YSBGZWRlcmFs\nIGRvIEJyYXNpbCAtIFJGQjEbMBkGA1UEAxMSQUMgQSBESUdJRk9SVEUgUkZCMB4XDTI1MDcyOTIw\nNTQ0M1oXDTI2MDcyOTIwNTQ0M1owggEOMQswCQYDVQQGEwJCUjELMAkGA1UECBMCU1AxEjAQBgNV\nBAcTCUdVQVJVTEhPUzETMBEGA1UEChMKSUNQLUJyYXNpbDE2MDQGA1UECxMtU2VjcmV0YXJpYSBk\nYSBSZWNlaXRhIEZlZGVyYWwgZG8gQnJhc2lsIC0gUkZCMRYwFAYDVQQLEw1SRkIgZS1DTlBKIEEx\nMRcwFQYDVQQLEw5BUiBBIERJR0lGT1JURTETMBEGA1UECxMKUHJlc2VuY2lhbDEXMBUGA1UECxMO\nMTY0NjQ3NTUwMDAxODcxMjAwBgNVBAMTKUhJVEFDSEkgRU5FUkdZIEJSQVNJTCBMVERBOjYxMDc0\nODI5MDAwMTIzMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAy9QipBoi0M9VFF++zhbD\nqL5pGnGC2MwwS/owPJG1waPRFU9IselC/eX+NCy3ig8P9dM6IHDhNKsg0r8oRJ2UhCBdW8xcjnuy\niWRs11u4a7wUfXNftRGSsnPAjogzO/f8Cx/HSI8CA5g22u3qyLyz8xfF3asGMpR+3POhW+FUotWY\nDyxQqBdcOsBrUIPnhw4/+xGK3LLeFaih5g13D0jZRC6F5N18O4yPJyF9402v97+nEsW/WsH9qsbT\n7tD3ccPXfE/Mbbwx5fR4oL5OJBu3gztQjZYh1KqJUf5OVqVKI9wZCGYZJVtLlZuwXPoxfPALdFsB\nA2m2xVXpw6yCydqChwIDAQABo4IDETCCAw0wgaYGCCsGAQUFBwEBBIGZMIGWMF8GCCsGAQUFBzAC\nhlNodHRwOi8vaWNwLWJyYXNpbC52YWxpZGNlcnRpZmljYWRvcmEuY29tLmJyL2FjLWFkaWdpZm9y\ndGVyZmIvYWMtYWRpZ2lmb3J0ZXJmYnY1LnA3YjAzBggrBgEFBQcwAYYnaHR0cDovL29jc3B2NS52\nYWxpZGNlcnRpZmljYWRvcmEuY29tLmJyMAkGA1UdEwQCMAAwHwYDVR0jBBgwFoAUxPe0WwbvO5J8\nMB9l9Po/ukAZOPcwegYDVR0gBHMwcTBvBgZgTAECAUIwZTBjBggrBgEFBQcCARZXaHR0cDovL2lj\ncC1icmFzaWwudmFsaWRjZXJ0aWZpY2Fkb3JhLmNvbS5ici9hYy1hZGlnaWZvcnRlcmZiL2RwYy1h\nYy1hZGlnaWZvcnRlcmZidjUucGRmMIHKBgNVHR8EgcIwgb8wXaBboFmGV2h0dHA6Ly9pY3AtYnJh\nc2lsLnZhbGlkY2VydGlmaWNhZG9yYS5jb20uYnIvYWMtYWRpZ2lmb3J0ZXJmYi9sY3ItYWMtYWRp\nZ2lmb3J0ZXJmYnY1LmNybDBeoFygWoZYaHR0cDovL2ljcC1icmFzaWwyLnZhbGlkY2VydGlmaWNh\nZG9yYS5jb20uYnIvYWMtYWRpZ2lmb3J0ZXJmYi9sY3ItYWMtYWRpZ2lmb3J0ZXJmYnY1LmNybDAO\nBgNVHQ8BAf8EBAMCBeAwHQYDVR0lBBYwFAYIKwYBBQUHAwIGCCsGAQUFBwMEMIG9BgNVHREEgbUw\ngbKBIWFsZXhhbmRyZS5rb25kb0BoaXRhY2hpZW5lcmd5LmNvbaA4BgVgTAEDBKAvBC0yODEwMTk3\nNzI2NjY5Mjg5ODU1MDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDCgHwYFYEwBAwKgFgQUQUxFWEFO\nRFJFIExVSVMgS09ORE+gGQYFYEwBAwOgEAQONjEwNzQ4MjkwMDAxMjOgFwYFYEwBAwegDgQMMDAw\nMDAwMDAwMDAwMA0GCSqGSIb3DQEBCwUAA4ICAQAkFYJpRqIhFWaqSl6m2Lqkzelx2LbziwafGwAj\nSB/0hrNduYgzG97v4geyA2HdWNulZqlwPu2A9DdwaDph7OITbOVe8nz2YhJgqPv+vwVREaOQqETR\nvrzJdtvnw61aK02ZUd9Ch5f6w521lQZn/ETsHfX4sHYpG7BHhs/z6FPrsUajxU8W/NIJT3NZeza/\n3Qv0El+DQ+UHhx6iD+2nK5u9Kcx9wFCbFkI27YgsDi7Z+zozEodKDy9iKH0WMSn83h2QCrOY48mu\n2FLLvVVnoFWHvHM7xH/m+Myk9nu8HjozE9woaoMt5RDqIBay3vRnXMCmpIX1g6txFuknP+sCXtb3\nqBd3LBK7GNnfRbeJ82eSacwib1VxTy3KWhrOMS2h2/IeIXiAazQqSzMC6eA+j5Oj6MMX3TEmovFu\nc52Kn63pdnMHbLh57wRWt5qvLLLhbb9Cd05ds1Wb3m/pHgZRXS49fr9ubd8cWfxN28bIwJCzrxBh\nAOhMmSWRQWctwC0zswzNjZ29uguoKpSIlxhTXrbmGNA0Ao03n5zSEOKPERWFlHjfhbgdxuCMARUd\ncHOpXVTLJw2ZG9jiCNR/CnRHWYKhuiWPDU+ojpCnLjAo2GsxOX1ETJNeCoJA4yIwInD3yQzwA7CH\n19EnCARXvAd3LfUPkc0ZhdpIMcmHLzsdx5D4bA==</X509Certificate>\n                </X509Data>\n            </KeyInfo>\n        </Signature>\n    </eventoCTe>\n    <retEventoCTe versao=\"4.00\">\n        <infEvento>\n            <tpAmb>1</tpAmb>\n            <verAplic>SP-CTe-2025-09-30-1</verAplic>\n            <cOrgao>35</cOrgao>\n            <cStat>135</cStat>\n            <xMotivo>Evento registrado e vinculado a CT-e.</xMotivo>\n            <chCTe>35250846968905000150570010000281751000784013</chCTe>\n            <tpEvento>610110</tpEvento>\n            <xEvento>Prestação do Serviço em Desacordo</xEvento>\n            <nSeqEvento>1</nSeqEvento>\n            <dhRegEvento>2025-10-02T08:57:04-03:00</dhRegEvento>\n            <nProt>135253113929292</nProt>\n        </infEvento>\n    </retEventoCTe>\n</procEventoCTe>\n"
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