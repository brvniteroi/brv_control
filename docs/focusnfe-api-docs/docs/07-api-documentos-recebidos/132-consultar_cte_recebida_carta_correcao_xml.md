<!-- Fonte: https://doc.focusnfe.com.br/reference/consultar_cte_recebida_carta_correcao_xml -->

---
updatedAt: 2026-09-29T19:12:47.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Baixar o XML de carta de correção

Este endpoint o xml da última carta de correção recebida para conhecimento de transporte consultado. Como retorno você receberá os dados da carta de correção em formato xml.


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
    "/ctes_recebidas/{chave}/carta_correcao.xml": {
      "get": {
        "tags": [
          "CTe Recebidas"
        ],
        "summary": "Baixar o XML de carta de correção",
        "description": "Este endpoint o xml da última carta de correção recebida para conhecimento de transporte consultado. Como retorno você receberá os dados da carta de correção em formato xml.\n",
        "operationId": "consultar_cte_recebida_carta_correcao_xml",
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
            "$ref": "#/components/responses/XmlCartaCorrecao"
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
      "XmlCartaCorrecao": {
        "description": "Requisição processada com sucesso",
        "content": {
          "application/xml": {
            "schema": {
              "type": "object",
              "xml": {
                "name": "procEventoCTe"
              },
              "description": "XML de carta de correçao do CT-e no formato padrão da SEFAZ"
            },
            "example": "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<procEventoCTe xmlns=\"http://www.portalfiscal.inf.br/cte\" versao=\"4.00\">\n    <eventoCTe xmlns=\"http://www.portalfiscal.inf.br/cte\" versao=\"4.00\">\n        <infEvento Id=\"ID11011051250912345678000123570010004183601009574552001\">\n            <cOrgao>51</cOrgao>\n            <tpAmb>1</tpAmb>\n            <CNPJ>12345678000123</CNPJ>\n            <chCTe>51250912345678000123570010004183601009574552</chCTe>\n            <dhEvento>2025-10-01T20:51:00-03:00</dhEvento>\n            <tpEvento>110110</tpEvento>\n            <nSeqEvento>1</nSeqEvento>\n            <detEvento versaoEvento=\"4.00\">\n                <evCCeCTe>\n                    <descEvento>Carta de Correcao</descEvento>\n                    <infCorrecao>\n                        <grupoAlterado>compl</grupoAlterado>\n                        <campoAlterado>xObs</campoAlterado>\n                        <valorAlterado>CONSIDERAR MOTORISTA CLAYTON HENRIQUE DOS SANTOS CPF 94157391187</valorAlterado>\n                    </infCorrecao>\n                    <xCondUso>A Carta de Correcao e disciplinada pelo Art. 58-B do CONVENIO/SINIEF 06/89: Fica permitida a utilizacao de carta de correcao, para regularizacao de erro ocorrido na emissao de documentos fiscais relativos a prestacao de servico de transporte, desde que o erro nao esteja relacionado com: I - as variaveis que determinam o valor do imposto tais como: base de calculo, aliquota, diferenca de preco, quantidade, valor da prestacao;II - a correcao de dados cadastrais que implique mudanca do emitente, tomador, remetente ou do destinatario;III - a data de emissao ou de saida.</xCondUso>\n                </evCCeCTe>\n            </detEvento>\n        </infEvento>\n        <Signature xmlns=\"http://www.w3.org/2000/09/xmldsig#\">\n            <SignedInfo>\n                <CanonicalizationMethod Algorithm=\"http://www.w3.org/TR/2001/REC-xml-c14n-20010315\"/>\n                <SignatureMethod Algorithm=\"http://www.w3.org/2000/09/xmldsig#rsa-sha1\"/>\n                <Reference URI=\"#ID11011051250912345678000123570010004183601009574552001\">\n                    <Transforms>\n                        <Transform Algorithm=\"http://www.w3.org/2000/09/xmldsig#enveloped-signature\"/>\n                        <Transform Algorithm=\"http://www.w3.org/TR/2001/REC-xml-c14n-20010315\"/>\n                    </Transforms>\n                    <DigestMethod Algorithm=\"http://www.w3.org/2000/09/xmldsig#sha1\"/>\n                    <DigestValue>ISDiaIYkiZOi7kJTWDhyeoJrLGI=</DigestValue>\n                </Reference>\n            </SignedInfo>\n            <SignatureValue>SsTgCjeh917UKa2RCxYHQ6f5hinpUFK0DMg0oR0APAElVJ8YkKAqBZAp4cz/dujm3q1u5MF1Wq3p\n/s5TuUWFCC7wCvWJ1W8iXNygpquvdPCWCXQaR8izlLUfBfpM9SSIdzZ3hj3WmTO24TzguqQgbgYe\nz8/Ag9hP41J21fwX0fgigEYCmuI1XU1yeM39wWzl9jy4OQME2va/kFO0rdeY5fdc5swVunoTkoFp\nBH3Ri90lbFGfOHVF+ozH1H/9fwm1CLtAwBYJS4SoZFPPIhPP3YxaL07qnJNbPvu6y6VVKpNrZYRi\n0ngREa+PLNu+JEmbQKoBtQtKcgMXvfRBB7tz2g==</SignatureValue>\n            <KeyInfo>\n                <X509Data>\n                    <X509Certificate>MIIHWjCCBUKgAwIBAgIIYgElCRk/VyYwDQYJKoZIhvcNAQELBQAwWTELMAkGA1UEBhMCQlIxEzAR\nBgNVBAoTCklDUC1CcmFzaWwxFTATBgNVBAsTDEFDIFNPTFVUSSB2NTEeMBwGA1UEAxMVQUMgU09M\nVVRJIE11bHRpcGxhIHY1MB4XDTI1MDkxOTEzMTUwMFoXDTI2MDkxOTEzMTUwMFowgfcxCzAJBgNV\nBAYTAkJSMRMwEQYDVQQKEwpJQ1AtQnJhc2lsMQswCQYDVQQIEwJNVDEVMBMGA1UEBxMMUm9uZG9u\nb3BvbGlzMR4wHAYDVQQLExVBQyBTT0xVVEkgTXVsdGlwbGEgdjUxFzAVBgNVBAsTDjI0MjA5ODM4\nMDAwMTU4MRwwGgYDVQQLExNDZXJ0aWZpY2FkbyBEaWdpdGFsMRowGAYDVQQLExFDZXJ0aWZpY2Fk\nbyBQSiBBMTE8MDoGA1UEAxMzQkVMTFVOTyBMT0dJU1RJQ0EgRSBUUkFOU1BPUlRFUyBMVERBOjE1\nMjIyNTY3MDAwMTgwMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAuFdvmiwE7nV+w5PH\npkS9kpHYm5eKKNWi66CntBHFia9RC4P4fjqO+8xO1hGMV7UlcwX0NjpGH/DOQ6E6eQmiP7PWL37g\nfe38+8mx+CUcJXNc9KCu39d2NpmVElspY7tiJmfWdsKJmYirmlLT1yI4LIpJ6+ZRbfJdFdmmumdP\n/6JkIn2lng4xHR6roMklH2TfwizPO1hskbhiAbl5zXUE/RejNHbnDXNkDUedNHIbIEcgSAhiWadE\nHeXmUbBu8/yu/bWmIGSBIacCEbz+09v2lzyrsUoUEf8bfUKgUOlj0mULGvBeYvFs7L9s0PnEB+Br\npK3lNaMsTDVLV3oc2bu2QQIDAQABo4IChTCCAoEwCQYDVR0TBAIwADAfBgNVHSMEGDAWgBTFUu0l\ngAnfnILIn0fG3bRfMd25sTBUBggrBgEFBQcBAQRIMEYwRAYIKwYBBQUHMAKGOGh0dHA6Ly9jY2Qu\nYWNzb2x1dGkuY29tLmJyL2xjci9hYy1zb2x1dGktbXVsdGlwbGEtdjUucDdiMIHABgNVHREEgbgw\ngbWBHmZpc2NhbEBiZWxsdW5vbG9naXN0aWNhLmNvbS5icqAlBgVgTAEDAqAcExpWSUxNQVJJIFRF\nUkVaSU5IQSBST1NTQVRUT6AZBgVgTAEDA6AQEw4xNTIyMjU2NzAwMDE4MKA4BgVgTAEDBKAvEy0x\nMzA1MTk2NjY5MTQwNjUwMTIwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDCgFwYFYEwBAwegDhMM\nMDAwMDAwMDAwMDAwMF0GA1UdIARWMFQwUgYGYEwBAgEmMEgwRgYIKwYBBQUHAgEWOmh0dHA6Ly9j\nY2QuYWNzb2x1dGkuY29tLmJyL2RvY3MvZHBjLWFjLXNvbHV0aS1tdWx0aXBsYS5wZGYwHQYDVR0l\nBBYwFAYIKwYBBQUHAwIGCCsGAQUFBwMEMIGMBgNVHR8EgYQwgYEwPqA8oDqGOGh0dHA6Ly9jY2Qu\nYWNzb2x1dGkuY29tLmJyL2xjci9hYy1zb2x1dGktbXVsdGlwbGEtdjUuY3JsMD+gPaA7hjlodHRw\nOi8vY2NkMi5hY3NvbHV0aS5jb20uYnIvbGNyL2FjLXNvbHV0aS1tdWx0aXBsYS12NS5jcmwwHQYD\nVR0OBBYEFHfIV5v/pQ0JBy8Kqm/I34fFGbRcMA4GA1UdDwEB/wQEAwIF4DANBgkqhkiG9w0BAQsF\nAAOCAgEAqDZF3F2HPP1M9ikyLPuxTJNOTxxv6sSsgcAHz4HGdPUmDhwf1ZJQrjaoloUxnElOjfLd\nP3tIQtgpvy/aF7QtknK+AOAl29ndnQSIG62QfV6rTsS/t/ckLBYPqh+lgSHe4L7okYrKiqe6/QCF\nRHeyXfrI43dolPYjss6XgT9dr/6nm+GUQzNVeEimr+cJtJ2PnWb8wwo8UtR5GcfUQHTwCQ2v5KWc\nUKiMTb69RC1SYmxYGKS0XbBBwSL57fajJ/jDH6FLVntByN+BFwnxKA+Z4+6BACoJs8GaRrUBErWA\nfamTIKY6uHpWnujvcuykRRXr3ScBgR+PdGH2dl8GmA3jpy6TziQCGvJOkzIKxK1SzOXEI/8zdBfO\nkwOcoQWNMC/9QxwV5hsV6CWZc2FLxCGytkmZ53YKAxc/Uo2MUvMGpyRfJT59xGdvWW6I2hhJLISM\nr19WC8SjSDGmbQaYE80bz/kFCQ1m9ctazHrQOIHhSm9obRSYRLnsztI+0bEQxj0aXXgMPH15iqIA\n4kFxsFVsvrVkwLMQYDkxG0DwpfpIkCqIyx0q52EH74odGKiYltqaIPMmJpPKms3nnBs27jIChoA7\nIx6nhHh++sXCLK9zoQPalVtqZgNtGP65BzPdIMYI9+EJTPiUk6ADGnWaSYcXNgDRrP24ZpcYp9OV\nC+9W7aY=</X509Certificate>\n                </X509Data>\n            </KeyInfo>\n        </Signature>\n    </eventoCTe>\n    <retEventoCTe xmlns=\"http://www.portalfiscal.inf.br/cte\" versao=\"4.00\">\n        <infEvento>\n            <tpAmb>1</tpAmb>\n            <verAplic>MT150423003</verAplic>\n            <cOrgao>51</cOrgao>\n            <cStat>135</cStat>\n            <xMotivo>135 - Evento registrado e vinculado a CT-e.</xMotivo>\n            <chCTe>51250912345678000123570010004183601009574552</chCTe>\n            <tpEvento>110110</tpEvento>\n            <xEvento>Carta de Correcao</xEvento>\n            <nSeqEvento>001</nSeqEvento>\n            <dhRegEvento>2025-10-01T19:55:28-04:00</dhRegEvento>\n            <nProt>151250848758302</nProt>\n        </infEvento>\n    </retEventoCTe>\n</procEventoCTe>\n"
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