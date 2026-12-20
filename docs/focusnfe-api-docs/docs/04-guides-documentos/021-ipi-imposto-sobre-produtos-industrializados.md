<!-- Fonte: https://doc.focusnfe.com.br/docs/ipi-imposto-sobre-produtos-industrializados -->

---
updatedAt: 2026-10-28T18:05:07.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# IPI

O IPI incide sobre operações com produtos de origem industrial, bens transformados e processos de importação.

<Callout icon="📘" theme="info">
  ### Consulte sua contabilidade

  A inclusão do grupo de IPI varia conforme a NCM do item e o enquadramento fiscal da empresa (indústria, equiparada ou distribuidora). Quando a operação não gerar débito do imposto, utilize os códigos de imunidade, isenção ou não tributação correspondentes para evitar erros de schema ou rejeição na SEFAZ.
</Callout>

| Situação Tributária                                                                                                                                                                                                                                                         | Campo API                 | TAG XML |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | ------- |
| 01 - entrada tributada com alíquota zero; 02 - entrada isenta; 03 - entrada não-tributada; 04 - entrada imune; 05 - entrada com suspensão; 51 - saída tributada com alíquota zero; 52 - saída isenta; 53 - saída não-tributada; 54 - saída imune; 55 - saída com suspensão. | ipi\_situacao\_tributaria | CST     |
|                                                                                                                                                                                                                                                                             |                           |         |

| Situação Tributária                                                                                      | Campo API                                  | TAG XML |
| -------------------------------------------------------------------------------------------------------- | ------------------------------------------ | ------- |
| 00 – entrada com recuperação de crédito; 49 - outras entradas; 50 - saída tributada; 99 - outras saídas. | **Cálculo por alíquota**                   |         |
|                                                                                                          | ipi\_situacao\_tributaria                  | CST     |
|                                                                                                          | ipi\_base\_calculo                         | vBC     |
|                                                                                                          | ipi\_aliquota                              | pIPI    |
|                                                                                                          | ipi\_valor                                 | vIPI    |
|                                                                                                          | **Cálculo por unidade**                    |         |
|                                                                                                          | ipi\_situacao\_tributaria                  | CST     |
|                                                                                                          | ipi\_quantidade\_total                     | qUnid   |
|                                                                                                          | ipi\_valor\_por\_unidade\_tributavel       | vUnid   |
|                                                                                                          | ipi\_valor                                 | vIPI    |
|                                                                                                          | **Campo obrigatório quando informado IPI** |         |
|                                                                                                          | ipi\_codigo\_enquadramento\_legal          | cEnq    |

O campo da AP&#x49;**&#x20;ipi\_codigo\_enquadramento\_legal** pode receber o valor ‘999’ quando não aplicável na operação da nota fiscal.

Em certas operações os campos abaixo podem ser obrigatórios quando houver IPI na operação. Recomendamos que seja consultado a contabilidade para mais detalhes de como e quando utilizar essas informações.

<Callout icon="📘" theme="warn">
  Em certas operações os campos abaixo podem ser obrigatórios quando houver IPI na operação. Recomendamos que seja consultado a contabilidade para mais detalhes de como e quando utilizar essas informações.


</Callout>

| Campo API                         | TAG XML    |
| --------------------------------- | ---------- |
| ipi\_cnpj\_produtor               | *CNPJProd* |
| ipi\_codigo\_selo\_controle       | *cSelo*    |
| ipi\_quantidade\_selo\_controle   | *qSelo*    |
| ipi\_codigo\_enquadramento\_legal | *cEnq*     |