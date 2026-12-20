// Captures the invoice element and saves it as an A4 PDF (the browser draws the text, so Gujarati looks correct)
export async function downloadPdf(el: HTMLElement, filename: string) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import("html2canvas"),
    import("jspdf"),
  ]);
  await document.fonts.ready;
  const canvas = await html2canvas(el, {
    scale: 2,
    useCORS: true,
    backgroundColor: "#ffffff",
    scrollX: 0,
    scrollY: -window.scrollY,
  });
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const pageW = 210,
    pageH = 297;
  const pxPerPage = Math.floor((canvas.width * pageH) / pageW);
  for (
    let y = 0, first = true;
    y < canvas.height;
    y += pxPerPage, first = false
  ) {
    const h = Math.min(pxPerPage, canvas.height - y);
    const slice = document.createElement("canvas");
    slice.width = canvas.width;
    slice.height = h;
    slice
      .getContext("2d")!
      .drawImage(canvas, 0, y, canvas.width, h, 0, 0, canvas.width, h);
    if (!first) pdf.addPage();
    pdf.addImage(
      slice.toDataURL("image/jpeg", 0.92),
      "JPEG",
      0,
      0,
      pageW,
      (h * pageW) / canvas.width,
    );
  }
  pdf.save(filename);
}
