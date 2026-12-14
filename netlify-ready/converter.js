(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.UzbekConverter = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const apostrophes = new Set(["'", "’", "ʻ", "ʼ", "‘", "`", "´"]);
  const latinPairs = {
    sh: "ш", ch: "ч", ng: "нг", yo: "ё", yu: "ю", ya: "я", ye: "е", ts: "ц"
  };
  const latinSingles = {
    a: "а", b: "б", d: "д", e: "е", f: "ф", g: "г", h: "ҳ", i: "и",
    j: "ж", k: "к", l: "л", m: "м", n: "н", o: "о", p: "п", q: "қ",
    r: "р", s: "с", t: "т", u: "у", v: "в", x: "х", y: "й", z: "з",
    ö: "ў", ğ: "ғ", ş: "ш", ç: "ч"
  };
  const cyrillicPairs = { нг: "ng" };
  const cyrillicSingles = {
    а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "j",
    з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o",
    п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "x", ц: "ts",
    ч: "ç", ш: "ş", щ: "şç", ъ: "ʼ", ы: "i", ь: "", э: "e", ю: "yu",
    я: "ya", қ: "q", ғ: "ğ", ҳ: "h", ў: "ö"
  };

  function applyCase(value, source) {
    if (source === source.toUpperCase()) return value.toUpperCase();
    if (source[0] === source[0].toUpperCase()) {
      return value.charAt(0).toUpperCase() + value.slice(1);
    }
    return value;
  }

  function applyWordCase(value, text, index) {
    const wordCharacter = /[A-Za-zА-Яа-яЁёЎўҒғҚқҲҳÖöĞğŞşÇç]/;
    let start = index;
    let end = index + 1;
    while (start > 0 && wordCharacter.test(text[start - 1])) start -= 1;
    while (end < text.length && wordCharacter.test(text[end])) end += 1;
    const word = text.slice(start, end);
    if (word === word.toUpperCase()) return value.toUpperCase();
    if (index === start && word[0] === word[0].toUpperCase()) {
      return value.charAt(0).toUpperCase() + value.slice(1);
    }
    return value;
  }

  function toCyrillic(text) {
    let result = "";
    for (let index = 0; index < text.length;) {
      const current = text[index];
      const next = text[index + 1] || "";
      const lower = current.toLowerCase();
      const lowerNext = next.toLowerCase();

      if ((lower === "o" || lower === "g") && apostrophes.has(next)) {
        result += applyCase(lower === "o" ? "ў" : "ғ", current + next);
        index += 2;
        continue;
      }

      const pair = lower + lowerNext;
      if (latinPairs[pair]) {
        result += applyCase(latinPairs[pair], current + next);
        index += 2;
        continue;
      }

      if (latinSingles[lower]) result += applyCase(latinSingles[lower], current);
      else result += current;
      index += 1;
    }
    return result;
  }

  function toNewLatin(text) {
    let result = "";
    for (let index = 0; index < text.length;) {
      const current = text[index];
      const next = text[index + 1] || "";
      const pair = current.toLowerCase() + next.toLowerCase();
      if (cyrillicPairs[pair]) {
        result += applyWordCase(cyrillicPairs[pair], text, index);
        index += 2;
        continue;
      }

      const lower = current.toLowerCase();
      if (cyrillicSingles[lower] !== undefined) {
        result += applyWordCase(cyrillicSingles[lower], text, index);
      } else {
        result += current;
      }
      index += 1;
    }
    return result;
  }

  function newLatinToOld(text) {
    const replacements = { ö: "o‘", ğ: "g‘", ş: "sh", ç: "ch" };
    const words = text.match(/[A-Za-zÖĞŞÇöğşç]+|[^A-Za-zÖĞŞÇöğşç]+/g) || [];
    return words.map((word) => {
      if (!/^[A-Za-zÖĞŞÇöğşç]+$/.test(word)) return word;
      const upper = word === word.toUpperCase();
      const title = !upper && word[0] === word[0].toUpperCase();
      return Array.from(word, (character, index) => {
        const replacement = replacements[character.toLowerCase()];
        if (replacement === undefined) return character;
        if (upper) return replacement.toUpperCase();
        return title && index === 0
          ? replacement.charAt(0).toUpperCase() + replacement.slice(1)
          : replacement;
      }).join("");
    }).join("");
  }

  function preserveEstablishedSpelling(text) {
    // Keep the user's explicitly listed spelling of "o‘qituvchi".
    return text.replace(/öqituvçi/gi, (word) => {
      if (word === word.toUpperCase()) return "ÖQITUVCHI";
      if (word[0] === word[0].toUpperCase()) return "Öqituvchi";
      return "öqituvchi";
    });
  }

  function oldLatinToNew(text) {
    return preserveEstablishedSpelling(toNewLatin(toCyrillic(text)));
  }

  function detectScript(text) {
    const cyrillicCount = (text.match(/[А-Яа-яЁёЎўҒғҚқҲҳ]/g) || []).length;
    if (cyrillicCount > 0) return "cyrillic";
    if (/[ÖöĞğŞşÇç]/.test(text)) return "newLatin";
    return "oldLatin";
  }

  function convert(text, source, target) {
    const detectedSource = source === "auto" ? detectScript(text) : source;
    if (detectedSource === target) return text;
    const cyrillic = detectedSource === "cyrillic" ? text : toCyrillic(text);
    if (target === "cyrillic") return cyrillic;
    const newLatin = toNewLatin(cyrillic);
    if (target === "oldLatin") return newLatinToOld(newLatin);
    return preserveEstablishedSpelling(newLatin);
  }

  return {
    detectScript,
    convert,
    oldLatinToNew,
    newLatinToCyrillic: (text) => convert(text, "newLatin", "cyrillic"),
    cyrillicToNewLatin: (text) => convert(text, "cyrillic", "newLatin"),
    newLatinToOld,
    toCyrillic,
    toLatin: toNewLatin
  };
});
