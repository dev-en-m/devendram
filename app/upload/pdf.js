const COVER_WIDTH = 300;

export async function readPdf(file) {
  const { getDocument, GlobalWorkerOptions } = await import("pdfjs-dist");
  GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).href;
  const task = getDocument({ data: await file.arrayBuffer() });
  try {
    const pdf = await task.promise;
    const { info } = await pdf.getMetadata();
    const page = await pdf.getPage(1);
    const viewport = page.getViewport({ scale: COVER_WIDTH / page.getViewport({ scale: 1 }).width });
    const canvas = document.createElement("canvas");
    canvas.width = COVER_WIDTH;
    canvas.height = Math.round(viewport.height);
    await page.render({ canvas, viewport }).promise;
    return {
      title: info.Title ?? "",
      pages: pdf.numPages,
      preview: canvas.toDataURL("image/jpeg", 0.75),
      cover: await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.75)),
    };
  } finally {
    task.destroy();
  }
}
