"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const converter = require("./converter");

test("old Latin converts to the new Uzbek Latin alphabet", () => {
  assert.equal(
    converter.convert("O‘zbekiston | O‘qituvchi | G‘alaba | Shahar | Chiroyli", "oldLatin", "newLatin"),
    "Özbekiston | Öqituvchi | Ğalaba | Şahar | Çiroyli"
  );
});

test("new Latin converts to Cyrillic and back", () => {
  const latin = "Özbekiston | Öqituvchi | Ğalaba | Şahar | Çiroyli";
  const cyrillic = "Ўзбекистон | Ўқитувчи | Ғалаба | Шаҳар | Чиройли";
  assert.equal(converter.convert(latin, "newLatin", "cyrillic"), cyrillic);
  assert.equal(converter.convert(cyrillic, "cyrillic", "newLatin"), latin);
});

test("new Latin converts to old Latin without changing word case", () => {
  assert.equal(
    converter.convert("Özbekiston, Öqituvchi, Ğalaba, Şahar, Çiroyli!", "newLatin", "oldLatin"),
    "O‘zbekiston, O‘qituvchi, G‘alaba, Shahar, Chiroyli!"
  );
  assert.equal(converter.convert("ŞAHAR, ÇIROYLI!", "newLatin", "oldLatin"), "SHAHAR, CHIROYLI!");
});

test("automatic detection recognizes Cyrillic and new Latin, defaulting plain Latin to old Latin", () => {
  assert.equal(converter.detectScript("Ўзбекистон"), "cyrillic");
  assert.equal(converter.detectScript("Özbekiston"), "newLatin");
  assert.equal(converter.detectScript("O‘zbekiston"), "oldLatin");
  assert.equal(converter.convert("O‘zbekiston", "auto", "newLatin"), "Özbekiston");
});

test("punctuation, numbers, paragraphs and already-target text remain unchanged", () => {
  assert.equal(converter.convert("ÖĞŞÇ öğşç\n123?!", "newLatin", "newLatin"), "ÖĞŞÇ öğşç\n123?!");
  assert.equal(converter.convert("123?!\nO‘zbekiston", "oldLatin", "newLatin"), "123?!\nÖzbekiston");
});

test("Cyrillic expansions preserve title case", () => {
  assert.equal(converter.toLatin("Юлдуз, Ёл"), "Yulduz, Yol");
});
