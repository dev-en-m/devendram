module.exports.pdfFile = (title = "My PDF title", pages = 2) => {
  const kids = Array.from({ length: pages }, (_, n) => `${n + 10} 0 R`).join(" ");
  const leaves = Array.from({ length: pages }, (_, n) => `${n + 10} 0 obj\n<</Type/Page/Parent 2 0 R/MediaBox[0 0 360 576]/Contents 4 0 R>>\nendobj\n`).join("");
  const draw = "0.1 0.5 0.2 rg 0 0 360 576 re f";
  return {
    name: "book.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(
      `%PDF-1.4\n1 0 obj\n<</Type/Catalog/Pages 2 0 R>>\nendobj\n2 0 obj\n<</Type/Pages/Kids[${kids}]/Count ${pages}>>\nendobj\n3 0 obj\n<</Title(${title})>>\nendobj\n4 0 obj\n<</Length ${draw.length}>>\nstream\n${draw}\nendstream\nendobj\n${leaves}trailer\n<</Root 1 0 R/Info 3 0 R>>\n%%EOF\n`
    ),
  };
};
