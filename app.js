(function () {
  "use strict";

  const MAX_FILE_SIZE = 20 * 1024 * 1024;
  const MAX_TEXT_LENGTH = 200000;
  const legacyDocApi = document.querySelector('meta[name="legacy-doc-api"]');
  const legacyDocApiEnabled = !legacyDocApi || legacyDocApi.content !== "disabled";
  const $ = (selector) => document.querySelector(selector);
  const sourceText = $("#sourceText");
  const resultText = $("#resultText");
  const dropZone = $("#dropZone");
  const fileInput = $("#fileInput");
  const convertButton = $("#convertFile");
  const statusMessage = $("#statusMessage");
  const progressWrap = $("#progressWrap");
  const progressBar = $("#progressBar");
  const progressLabel = $("#progressLabel");
  const progressValue = $("#progressValue");
  const downloadButton = $("#downloadFile");
  let selectedFile = null;
  let currentObjectUrl = null;

  if (window.pdfjsLib) {
    pdfjsLib.GlobalWorkerOptions.workerSrc =
      new URL("libs/pdf.worker.min.js", document.baseURI).href;
  }
  if (!legacyDocApiEnabled) {
    fileInput.accept = ".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    document.querySelectorAll(".file-types span").forEach((item) => {
      if (item.textContent === "DOC") item.hidden = true;
    });
    document.querySelector(".privacy-card p").textContent =
      "PDF va DOCX fayllar brauzeringizda qayta ishlanadi. Eski .DOC fayllarini avval DOCX formatiga aylantiring.";
  }

  function countLabel(length) {
    return `${length.toLocaleString("uz-UZ")} ta belgi`;
  }

  function updateTextCounts() {
    $("#sourceCount").textContent = countLabel(sourceText.value.length);
    $("#resultCount").textContent = countLabel(resultText.value.length);
  }

  function convertPlainText() {
    const source = $("#textSource").value;
    const detected = source === "auto" ? UzbekConverter.detectScript(sourceText.value) : source;
    const labels = { oldLatin: "Eski lotin", newLatin: "Yangi lotin", cyrillic: "Kirill" };
    resultText.value = UzbekConverter.convert(sourceText.value, source, $("#textTarget").value);
    $("#detectedScript").textContent = source === "auto"
      ? (sourceText.value.trim() ? `Aniqlandi: ${labels[detected]}` : "Avtomatik aniqlash")
      : `Tanlandi: ${labels[detected]}`;
    $("#resultLanguage").textContent = labels[$("#textTarget").value];
    updateTextCounts();
  }

  sourceText.addEventListener("input", convertPlainText);
  $("#textSource").addEventListener("change", convertPlainText);
  $("#textTarget").addEventListener("change", convertPlainText);
  $("#clearText").addEventListener("click", () => {
    sourceText.value = "";
    resultText.value = "";
    convertPlainText();
    sourceText.focus();
  });
  $("#copyText").addEventListener("click", async () => {
    if (!resultText.value) return;
    try {
      await navigator.clipboard.writeText(resultText.value);
      $("#copyText").innerHTML = "Nusxalandi <span aria-hidden=\"true\">✓</span>";
      window.setTimeout(() => {
        $("#copyText").innerHTML = "Nusxalash <span aria-hidden=\"true\">▢</span>";
      }, 1500);
    } catch (error) {
      resultText.focus();
      resultText.select();
      setStatus("Matnni nusxalash uchun Ctrl+C tugmalaridan foydalaning.", true);
    }
  });

  function setStatus(message, isError) {
    statusMessage.textContent = message;
    statusMessage.classList.toggle("error", Boolean(isError));
  }

  function updateProgress(percent, label) {
    const value = Math.max(0, Math.min(100, Math.round(percent)));
    progressWrap.hidden = false;
    progressBar.style.width = `${value}%`;
    progressValue.textContent = `${value}%`;
    progressLabel.textContent = label;
  }

  function clearDownload() {
    downloadButton.hidden = true;
    downloadButton.removeAttribute("href");
    if (currentObjectUrl) {
      URL.revokeObjectURL(currentObjectUrl);
      currentObjectUrl = null;
    }
  }

  function resetProgress() {
    progressWrap.hidden = true;
    progressBar.style.width = "0%";
  }

  function getExtension(file) {
    return file.name.split(".").pop().toLowerCase();
  }

  function formatBytes(bytes) {
    return bytes < 1024 * 1024
      ? `${(bytes / 1024).toFixed(0)} KB`
      : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function acceptFile(file) {
    clearDownload();
    setStatus("");
    resetProgress();
    if (!file) return;
    const extension = getExtension(file);
    const supportedExtensions = legacyDocApiEnabled ? ["pdf", "docx", "doc"] : ["pdf", "docx"];
    if (!supportedExtensions.includes(extension)) {
      selectedFile = null;
      $("#fileDetails").hidden = true;
      convertButton.disabled = true;
      fileInput.value = "";
      setStatus(
        legacyDocApiEnabled
          ? "Faqat PDF, DOCX yoki DOC formatidagi fayllar qabul qilinadi."
          : "Faqat PDF yoki DOCX formatidagi fayllar qabul qilinadi.",
        true
      );
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      selectedFile = null;
      $("#fileDetails").hidden = true;
      convertButton.disabled = true;
      fileInput.value = "";
      setStatus("Fayl hajmi 20 MB dan oshmasligi kerak.", true);
      return;
    }
    selectedFile = file;
    $("#fileDetails").hidden = false;
    $("#fileName").textContent = file.name;
    $("#fileSize").textContent = formatBytes(file.size);
    $("#fileIcon").textContent = extension.toUpperCase();
    $("#fileIcon").classList.toggle("word", extension !== "pdf");
    convertButton.disabled = false;
    $("#downloadFile").hidden = true;
    fileInput.value = "";
  }

  $("#chooseFile").addEventListener("click", (event) => {
    event.stopPropagation();
    fileInput.click();
  });
  dropZone.addEventListener("click", (event) => {
    if (event.target !== $("#chooseFile")) fileInput.click();
  });
  dropZone.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      fileInput.click();
    }
  });
  fileInput.addEventListener("change", () => acceptFile(fileInput.files[0]));
  $("#removeFile").addEventListener("click", () => {
    selectedFile = null;
    $("#fileDetails").hidden = true;
    convertButton.disabled = true;
    clearDownload();
    resetProgress();
    setStatus("");
  });
  ["dragenter", "dragover"].forEach((eventName) => dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropZone.classList.add("dragover");
  }));
  ["dragleave", "drop"].forEach((eventName) => dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropZone.classList.remove("dragover");
  }));
  dropZone.addEventListener("drop", (event) => {
    const [file] = event.dataTransfer.files;
    acceptFile(file);
  });
  $("#fileSource").addEventListener("change", clearDownload);
  $("#fileTarget").addEventListener("change", clearDownload);
  $("#outputFormat").addEventListener("change", clearDownload);

  function readFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onprogress = (event) => {
        if (event.lengthComputable) {
          updateProgress((event.loaded / event.total) * 55, "Fayl brauzerda o‘qilmoqda...");
        }
      };
      reader.onerror = () => reject(new Error("Faylni o‘qib bo‘lmadi. Qaytadan urinib ko‘ring."));
      reader.onload = () => {
        updateProgress(58, "Hujjat tarkibi tekshirilmoqda...");
        resolve(reader.result);
      };
      reader.readAsArrayBuffer(file);
    });
  }

  async function extractPdf(buffer) {
    if (!window.pdfjsLib) throw new Error("PDF.js kutubxonasi yuklanmadi. Internet aloqasini tekshiring.");
    const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buffer) }).promise;
    const pages = [];
    let ocrWorker = null;
    try {
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
        const page = await pdf.getPage(pageNumber);
        const content = await page.getTextContent();
        let previousY = null;
        const lines = [];
        let line = "";
        for (const item of content.items) {
          if (!item.str) continue;
          const y = Math.round(item.transform[5]);
          if (previousY !== null && Math.abs(y - previousY) > 3) {
            if (line.trim()) lines.push(line.trim());
            line = "";
          }
          line += `${line && !line.endsWith(" ") ? " " : ""}${item.str}`;
          previousY = y;
        }
        if (line.trim()) lines.push(line.trim());
        let pageText = lines.join("\n");
        if (pageText.trim().length < 20 && $("#ocrEnabled").checked) {
          if (!window.Tesseract) {
            throw new Error("OCR kutubxonasi yuklanmadi. Internet aloqasini tekshirib qayta urinib ko‘ring.");
          }
          if (!ocrWorker) {
            updateProgress(72, "OCR tili yuklanmoqda...");
            try {
              const tesseractPaths = {
                workerPath: new URL("libs/tesseract/worker.min.js", document.baseURI).href,
                corePath: new URL("libs/tesseract/", document.baseURI).href,
                langPath: new URL("libs/tessdata", document.baseURI).href,
                gzip: true
              };
              ocrWorker = await Tesseract.createWorker("uzb", 1, {
                ...tesseractPaths,
                logger: (event) => {
                  if (event.progress) {
                    updateProgress(72 + event.progress * 5, "O‘zbekcha OCR tili yuklanmoqda...");
                  }
                }
              });
            } catch {
              throw new Error("O‘zbekcha OCR tilini yuklab bo‘lmadi. Internet aloqasini tekshiring.");
            }
          }
          const viewport = page.getViewport({ scale: 2 });
          const canvas = document.createElement("canvas");
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);
          await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
          updateProgress(78, `Skanerlangan sahifa OCR qilinmoqda (${pageNumber}/${pdf.numPages})...`);
          let recognition;
          try {
            recognition = await ocrWorker.recognize(canvas);
          } catch {
            throw new Error("Skanerlangan sahifani OCR orqali o‘qib bo‘lmadi.");
          }
          pageText = recognition.data.text.trim();
          canvas.width = 0;
          canvas.height = 0;
        }
        if (pageText.trim()) {
          pages.push(`<h2>Sahifa ${pageNumber}</h2>${pageText.split(/\r?\n/).map((text) => `<p>${escapeHtml(text)}</p>`).join("")}`);
        }
        updateProgress(58 + (pageNumber / pdf.numPages) * 20, `PDF sahifalari o‘qilmoqda (${pageNumber}/${pdf.numPages})...`);
      }
    } finally {
      if (ocrWorker) await ocrWorker.terminate();
    }
    if (!pages.length) {
      throw new Error($("#ocrEnabled").checked
        ? "PDF matni topilmadi. Hujjatni OCR qilishning imkoni bo‘lmadi."
        : "PDF ichida matn topilmadi. Skanerlangan fayl uchun OCRni yoqing.");
    }
    return sanitizeHtml(pages.join("<hr>"));
  }

  async function extractDocx(buffer) {
    if (!window.mammoth) throw new Error("Mammoth.js kutubxonasi yuklanmadi. Internet aloqasini tekshiring.");
    const result = await mammoth.convertToHtml({ arrayBuffer: buffer });
    const html = sanitizeHtml(result.value);
    if (!html.replace(/<[^>]*>/g, "").trim()) throw new Error("DOCX hujjatida o‘qiladigan matn topilmadi.");
    return html;
  }

  function extractLegacyDoc(file) {
    return new Promise((resolve, reject) => {
      const request = new XMLHttpRequest();
      request.open("POST", "/api/extract-doc");
      request.upload.addEventListener("progress", (event) => {
        if (event.lengthComputable) {
          updateProgress(55 + (event.loaded / event.total) * 25, "Eski DOC fayli xavfsiz o‘qilmoqda...");
        }
      });
      request.onerror = () => reject(new Error("Lokal serverga ulanib bo‘lmadi. npm start buyrug‘i bilan ishga tushiring."));
      request.onload = () => {
        let response;
        try {
          response = JSON.parse(request.responseText);
        } catch (error) {
          reject(new Error("Serverdan kutilmagan javob olindi."));
          return;
        }
        if (request.status < 200 || request.status >= 300) {
          reject(new Error(response.error || "DOC faylini o‘qib bo‘lmadi."));
          return;
        }
        if (!response.text || !response.text.trim()) {
          reject(new Error("DOC hujjatida o‘qiladigan matn topilmadi."));
          return;
        }
        resolve(textToHtml(response.text));
      };
      const formData = new FormData();
      formData.append("file", file);
      request.send(formData);
    });
  }

  function escapeHtml(text) {
    return text.replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function textToHtml(text) {
    return text.split(/\r?\n/).map((line) => `<p>${escapeHtml(line) || "<br>"}</p>`).join("");
  }

  function sanitizeHtml(html) {
    const parsed = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
    const allowed = new Set(["P", "BR", "H1", "H2", "H3", "H4", "H5", "H6", "STRONG", "B", "EM", "I", "U", "UL", "OL", "LI", "TABLE", "THEAD", "TBODY", "TFOOT", "TR", "TD", "TH", "DIV", "SPAN", "HR"]);
    function clean(node) {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType !== Node.ELEMENT_NODE) {
          if (child.nodeType !== Node.TEXT_NODE) child.remove();
          return;
        }
        clean(child);
        if (!allowed.has(child.tagName)) {
          child.replaceWith(...Array.from(child.childNodes));
          return;
        }
        Array.from(child.attributes).forEach((attribute) => child.removeAttribute(attribute.name));
      });
    }
    clean(parsed.body);
    return parsed.body.innerHTML;
  }

  function transliterateHtml(html) {
    const parsed = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
    const selectedSource = $("#fileSource").value;
    const source = selectedSource === "auto"
      ? UzbekConverter.detectScript(parsed.body.textContent || "")
      : selectedSource;
    const target = $("#fileTarget").value;
    const walker = document.createTreeWalker(parsed.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      node.nodeValue = UzbekConverter.convert(node.nodeValue, source, target);
    }
    return parsed.body.innerHTML;
  }

  function collectRuns(node, inherited) {
    const style = {
      bold: inherited.bold || node.nodeName === "STRONG" || node.nodeName === "B",
      italics: inherited.italics || node.nodeName === "EM" || node.nodeName === "I",
      underline: inherited.underline || node.nodeName === "U"
    };
    if (node.nodeType === Node.TEXT_NODE) {
      return node.nodeValue ? [new docx.TextRun({ text: node.nodeValue, ...inherited })] : [];
    }
    if (node.nodeName === "BR") return [new docx.TextRun({ break: 1, ...inherited })];
    return Array.from(node.childNodes).flatMap((child) => collectRuns(child, style));
  }

  function paragraphFromElement(element) {
    const headingLevels = { H1: 1, H2: 2, H3: 3, H4: 4, H5: 5, H6: 6 };
    const heading = headingLevels[element.tagName];
    const options = {
      children: collectRuns(element, {}),
      spacing: { after: 160 }
    };
    if (heading) options.heading = docx.HeadingLevel[`HEADING_${heading}`];
    if (element.tagName === "LI") options.bullet = { level: 0 };
    return new docx.Paragraph(options);
  }

  function htmlBlocks(parent) {
    const blocks = [];
    Array.from(parent.childNodes).forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        if (node.nodeValue.trim()) blocks.push(new docx.Paragraph({ children: [new docx.TextRun(node.nodeValue)] }));
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      if (/^H[1-6]$/.test(node.tagName) || node.tagName === "P") {
        blocks.push(paragraphFromElement(node));
      } else if (node.tagName === "TABLE") {
        const rows = Array.from(node.rows).map((row) => new docx.TableRow({
          children: Array.from(row.cells).map((cell) => {
            const cellBlocks = htmlBlocks(cell);
            return new docx.TableCell({
              children: cellBlocks.length ? cellBlocks : [new docx.Paragraph({ children: [new docx.TextRun("")] })],
              margins: { top: 80, bottom: 80, left: 100, right: 100 }
            });
          })
        }));
        if (rows.length) blocks.push(new docx.Table({ rows, width: { size: 100, type: docx.WidthType.PERCENTAGE } }));
      } else if (node.tagName === "UL" || node.tagName === "OL") {
        Array.from(node.children).filter((child) => child.tagName === "LI").forEach((item) => blocks.push(paragraphFromElement(item)));
      } else if (node.tagName === "DIV" || node.tagName === "THEAD" || node.tagName === "TBODY" || node.tagName === "TFOOT" || node.tagName === "TR") {
        blocks.push(...htmlBlocks(node));
      } else if (node.tagName === "HR") {
        blocks.push(new docx.Paragraph({ children: [new docx.TextRun({ text: " " })], spacing: { after: 200 } }));
      } else if (["STRONG", "B", "EM", "I", "U", "SPAN"].includes(node.tagName)) {
        blocks.push(paragraphFromElement(node));
      }
    });
    return blocks;
  }

  async function createDocx(html) {
    if (!window.docx) throw new Error("DOCX yaratish kutubxonasi yuklanmadi. Internet aloqasini tekshiring.");
    const parsed = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
    const blocks = htmlBlocks(parsed.body);
    if (!blocks.length) throw new Error("Hujjat yaratish uchun matn topilmadi.");
    const documentFile = new docx.Document({
      sections: [{ properties: {}, children: blocks }]
    });
    return docx.Packer.toBlob(documentFile);
  }

  async function createPdf(html) {
    if (!window.jspdf || !window.html2canvas) {
      throw new Error("PDF yaratish kutubxonasi yuklanmadi. Internet aloqasini tekshiring.");
    }
    const stage = $("#exportStage");
    stage.innerHTML = html;
    await document.fonts.ready;
    updateProgress(82, "PDF sahifalari tayyorlanmoqda...");
    const canvas = await html2canvas(stage, {
      scale: 1.35,
      backgroundColor: "#ffffff",
      logging: false,
      useCORS: false,
      windowWidth: 794
    });
    stage.innerHTML = "";
    if (canvas.height > 30000) throw new Error("Hujjat juda uzun. Uni kichikroq qismlarga ajratib konvertatsiya qiling.");
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4", compress: true });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const pixelsPerPage = Math.floor(canvas.width * pageHeight / pageWidth);
    const pageCanvas = document.createElement("canvas");
    pageCanvas.width = canvas.width;
    const context = pageCanvas.getContext("2d");
    const pageCount = Math.ceil(canvas.height / pixelsPerPage);
    for (let page = 0; page < pageCount; page += 1) {
      const sourceY = page * pixelsPerPage;
      const sliceHeight = Math.min(pixelsPerPage, canvas.height - sourceY);
      pageCanvas.height = sliceHeight;
      context.clearRect(0, 0, pageCanvas.width, pageCanvas.height);
      context.drawImage(canvas, 0, sourceY, canvas.width, sliceHeight, 0, 0, canvas.width, sliceHeight);
      if (page) pdf.addPage();
      pdf.addImage(pageCanvas.toDataURL("image/jpeg", 0.88), "JPEG", 0, 0, pageWidth, pageHeight, undefined, "FAST");
      updateProgress(84 + ((page + 1) / pageCount) * 14, `PDF sahifalari tayyorlanmoqda (${page + 1}/${pageCount})...`);
    }
    canvas.width = 0;
    canvas.height = 0;
    pageCanvas.width = 0;
    pageCanvas.height = 0;
    return pdf.output("blob");
  }

  function outputExtension() {
    const requested = $("#outputFormat").value;
    if (requested !== "same") return requested;
    return getExtension(selectedFile) === "doc" ? "docx" : getExtension(selectedFile);
  }

  function makeOutputName(extension) {
    const baseName = selectedFile.name.replace(/\.[^.]+$/, "");
    return `${baseName}-konvertatsiya.${extension}`;
  }

  async function processDocument() {
    if (!selectedFile) return;
    const file = selectedFile;
    const extension = getExtension(file);
    const output = outputExtension();
    convertButton.disabled = true;
    clearDownload();
    setStatus("");
    try {
      let html;
      if (extension === "doc") {
        html = await extractLegacyDoc(file);
      } else {
        const buffer = await readFile(file);
        html = extension === "pdf" ? await extractPdf(buffer) : await extractDocx(buffer);
      }
      const extractedText = new DOMParser().parseFromString(html, "text/html").body.textContent || "";
      if (extractedText.length > MAX_TEXT_LENGTH) {
        throw new Error("Hujjatdagi matn 200 000 belgidan oshdi. Iltimos, hujjatni kichikroq qismlarga ajrating.");
      }
      updateProgress(80, "Matn yozuvga moslashtirilmoqda...");
      const convertedHtml = transliterateHtml(html);
      let blob;
      if (output === "docx") {
        updateProgress(82, "Word hujjati yaratilmoqda...");
        blob = await createDocx(convertedHtml);
      } else if (output === "pdf") {
        blob = await createPdf(convertedHtml);
      } else {
        throw new Error("Tanlangan fayl formatida yuklab olish imkoni yo‘q.");
      }
      const outputName = makeOutputName(output);
      currentObjectUrl = URL.createObjectURL(blob);
      downloadButton.href = currentObjectUrl;
      downloadButton.download = outputName;
      $("#downloadName").textContent = outputName;
      downloadButton.hidden = false;
      updateProgress(100, "Konvertatsiya tayyor!");
      setStatus("Hujjat muvaffaqiyatli konvertatsiya qilindi.");
    } catch (error) {
      resetProgress();
      setStatus(error instanceof Error ? error.message : "Konvertatsiya amalga oshmadi. Faylni tekshirib qayta urinib ko‘ring.", true);
    } finally {
      convertButton.disabled = !selectedFile;
    }
  }

  convertButton.addEventListener("click", processDocument);

  const installButton = $("#installApp");
  let installPromptEvent = null;
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPromptEvent = event;
    installButton.hidden = false;
  });
  installButton.addEventListener("click", async () => {
    if (!installPromptEvent) return;
    await installPromptEvent.prompt();
    const { outcome } = await installPromptEvent.userChoice;
    if (outcome === "accepted") installButton.hidden = true;
    installPromptEvent = null;
  });
  window.addEventListener("appinstalled", () => {
    installButton.hidden = true;
  });

  if ("serviceWorker" in navigator &&
      (location.protocol === "https:" || ["localhost", "127.0.0.1"].includes(location.hostname))) {
    navigator.serviceWorker.register("sw.js")
      .catch((error) => console.error("Service worker registration failed:", error));
  }

  updateTextCounts();
})();
