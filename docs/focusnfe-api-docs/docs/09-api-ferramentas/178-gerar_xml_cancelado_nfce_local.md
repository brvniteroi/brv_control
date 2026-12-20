<!-- Fonte: https://doc.focusnfe.com.br/reference/gerar_xml_cancelado_nfce_local -->

---
updatedAt: 2026-07-13T12:58:35.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Gerar XML cancelado da NFCe

Retorna o XML de cancelamento da NFCe.

# OpenAPI definition

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "Comunicador Offline",
    "version": "3.4.0-beta",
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
      "url": "http://localhost:{porta}",
      "description": "API Local do Comunicador Offline",
      "variables": {
        "porta": {
          "default": "55555",
          "description": "Porta configurada no Comunicador Offline. Se nenhuma porta válida for atribuída, o aplicativo escolhe uma porta disponível automaticamente."
        }
      }
    }
  ],
  "tags": [
    {
      "name": "API Local NFCe",
      "description": "Operações locais para emissão, consulta e contingência de NFCe"
    }
  ],
  "paths": {
    "/v2/fiscal/nfce/{chave_nfe}-canc.xml": {
      "get": {
        "tags": [
          "API Local NFCe"
        ],
        "summary": "Gerar XML cancelado da NFCe",
        "description": "Retorna o XML de cancelamento da NFCe.",
        "operationId": "gerar_xml_cancelado_nfce_local",
        "parameters": [
          {
            "name": "chave_nfe",
            "in": "path",
            "required": true,
            "description": "Chave da NFCe.",
            "schema": {
              "type": "string",
              "example": "12345678901234567890123456789012345678901234"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "XML de cancelamento gerado com sucesso",
            "content": {
              "application/xml": {
                "schema": {
                  "type": "object",
                  "xml": {
                    "name": "nfeProc"
                  },
                  "description": "XML de cancelamento da NFe no formato padrão da SEFAZ"
                },
                "example": "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<procEventoNFe xmlns=\"http://www.portalfiscal.inf.br/nfe\" versao=\"1.00\">\n  <evento versao=\"1.00\">\n    <infEvento Id=\"ID1101113526074684433800268965011000118677113984199501\">\n      <cOrgao>35</cOrgao>\n      <tpAmb>1</tpAmb>\n      <CNPJ>12345678900123</CNPJ>\n      <chNFe>35260712345678900123650110001186771139841995</chNFe>\n      <dhEvento>2026-07-13T10:33:37-03:00</dhEvento>\n      <tpEvento>110111</tpEvento>\n      <nSeqEvento>1</nSeqEvento>\n      <verEvento>1.00</verEvento>\n      <detEvento versao=\"1.00\">\n        <descEvento>Cancelamento</descEvento>\n        <nProt>135264727619488</nProt>\n        <xJust>Falha sistemica</xJust>\n      </detEvento>\n    </infEvento>\n    <Signature xmlns=\"http://www.w3.org/2000/09/xmldsig#\">\n      <SignedInfo>\n        <CanonicalizationMethod Algorithm=\"http://www.w3.org/TR/2001/REC-xml-c14n-20010315\"/>\n        <SignatureMethod Algorithm=\"http://www.w3.org/2000/09/xmldsig#rsa-sha1\"/>\n        <Reference URI=\"#ID1101113526074684433800268965011000118677113984199501\">\n          <Transforms>\n            <Transform Algorithm=\"http://www.w3.org/2000/09/xmldsig#enveloped-signature\"/>\n            <Transform Algorithm=\"http://www.w3.org/TR/2001/REC-xml-c14n-20010315\"/>\n          </Transforms>\n          <DigestMethod Algorithm=\"http://www.w3.org/2000/09/xmldsig#sha1\"/>\n          <DigestValue>HpTka...</DigestValue>\n        </Reference>\n      </SignedInfo>\n      <SignatureValue>FHY08...</SignatureValue>\n      <KeyInfo>\n        <X509Data>\n          <X509Certificate>MIIH...</X509Certificate>\n        </X509Data>\n      </KeyInfo>\n    </Signature>\n  </evento>\n  <retEvento versao=\"1.00\">\n    <infEvento>\n      <tpAmb>1</tpAmb>\n      <verAplic>SP_EVENTOS_PL_101</verAplic>\n      <cOrgao>35</cOrgao>\n      <cStat>135</cStat>\n      <xMotivo>Evento registrado e vinculado a NF-e</xMotivo>\n      <chNFe>35260746844338002689650110001186771139841995</chNFe>\n      <tpEvento>110111</tpEvento>\n      <xEvento>Cancelamento registrado</xEvento>\n      <dhRegEvento>2026-07-13T10:33:38-03:00</dhRegEvento>\n      <nProt>135264727626234</nProt>\n    </infEvento>\n  </retEvento>\n</procEventoNFe>\n"
              }
            }
          }
        }
      }
    }
  }
}
```