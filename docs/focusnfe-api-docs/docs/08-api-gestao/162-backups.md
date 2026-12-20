<!-- Fonte: https://doc.focusnfe.com.br/reference/backups -->

---
updatedAt: 2026-04-08T19:36:29.000Z
agentTools:
  projectIndex: https://doc.focusnfe.com.br/llms.txt
---

# Backups

Esta API permite consultar os arquivos de backup mensais dos documentos fiscais emitidos (NFe, NFCe, NFCom, CTe e MDFe). Os XMLs possuem validade legal e devem ser armazenados pelos emitentes por, no mínimo, 5 anos após a emissão.

Mensalmente, é gerado um arquivo compactado (ZIP) com todos os arquivos do período para cada empresa. Os backups são mantidos por pelo menos 6 meses em nossos servidores.

Momentos de geração e cuidados:

* O backup é gerado no primeiro dia de cada mês e uma parcial é gerada todo sábado com as notas emitidas até então.
* Podem ocorrer emissões de notas com datas retroativas mas posteriores ao download do XML. Neste caso o arquivo será atualizado semanalmente aos sábados.
* É possível que notas tenham sido emitidas usando outros sistemas, então não podemos garantir que todas as notas da empresa estejam presentes.
* Dependendo do volume de notas, o arquivo pode ficar disponível apenas ao final do dia 1º. Recomendamos efetuar o download a partir do dia 2 de cada mês.