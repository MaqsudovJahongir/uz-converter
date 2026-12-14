"use strict";

const express = require("express");
const multer = require("multer");
const path = require("node:path");
const WordExtractor = require("word-extractor");

const app = express();
const port = Number(process.env.PORT) || 3000;
const maxFileSize = 20 * 1024 * 1024;
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxFileSize, files: 1 }
});

const publicFiles = {
  "/": "index.html",
  "/index.html": "index.html",
  "/styles.css": "styles.css",
  "/converter.js": "converter.js",
  "/app.js": "app.js"
};
app.get(Object.keys(publicFiles), (request, response, next) => {
  response.sendFile(path.join(__dirname, publicFiles[request.path]), next);
});
app.use("/libs", express.static(path.join(__dirname, "libs"), {
  dotfiles: "deny",
  index: false,
  fallthrough: false,
  immutable: true,
  maxAge: "1y"
}));

app.post("/api/extract-doc", upload.single("file"), async (request, response, next) => {
  if (!request.file) {
    response.status(400).json({ error: "DOC fayl tanlanmadi." });
    return;
  }
  if (path.extname(request.file.originalname).toLowerCase() !== ".doc") {
    response.status(400).json({ error: "Bu xizmat faqat eski .doc formatidagi fayllarni o‘qiydi." });
    return;
  }
  try {
    const document = await new WordExtractor().extract(request.file.buffer);
    const text = document.getBody();
    if (text.length > 200000) {
      response.status(413).json({ error: "Hujjatdagi matn 200 000 belgidan oshdi." });
      return;
    }
    response.json({ text });
  } catch (error) {
    next(error);
  }
});

app.use((error, request, response, next) => {
  if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
    response.status(413).json({ error: "Fayl hajmi 20 MB dan oshmasligi kerak." });
    return;
  }
  if (error instanceof multer.MulterError) {
    response.status(400).json({ error: "Fayl yuklanmadi. Bitta DOC fayl tanlab qayta urinib ko‘ring." });
    return;
  }
  console.error("Hujjatni o‘qishda xatolik:", error.message);
  response.status(422).json({ error: "DOC fayli buzilgan yoki o‘qib bo‘lmaydigan formatda." });
});

app.listen(port, () => {
  console.log(`Yozuv konvertori http://localhost:${port} manzilida ishga tushdi.`);
});
