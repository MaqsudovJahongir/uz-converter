# UZ CONVERTER

Eski o‘zbek lotin yozuvi, yangi ÖĞŞÇ alifbosi va kirill yozuvi o‘rtasida matn hamda hujjat konvertori.

## Ishga tushirish

### Windows — to‘liq offline va tavsiya etilgan usul

1. Loyiha papkasida `START-OFFLINE.bat` fayliga ikki marta bosing.
2. Server fon rejimida ishga tushadi va brauzerda `http://127.0.0.1:3847/?offline=1` avtomatik ochiladi.
3. Server allaqachon ishlayotgan bo‘lsa, `START-OFFLINE.bat` uni qayta ishga tushirmaydi.
4. To‘xtatish uchun `STOP-SERVER.bat` fayliga bosing.

Bu usul Node.js, npm, brauzer terminali yoki qo‘shimcha o‘rnatish talab qilmaydi. Server PowerShell yordamida ishlaydi va qora terminal oynasi ko‘rinmaydi.

Telefon va kompyuter bir xil Wi-Fi tarmog‘ida bo‘lishi kerak. Telefon brauzerida `http://<kompyuter-IP-manzili>:3847/?offline=1` formatidagi manzilni oching. Lokal IP manzilni server ishlab turganda PowerShell konsolini vaqtincha ochish yoki Windows “ipconfig” buyrug‘i orqali topish mumkin.

### Node.js serveri (ixtiyoriy)

Node.js 18 yoki undan keyingi versiyasini o‘rnating va loyiha papkasida:

```powershell
npm install
npm start
```

`http://localhost:3000` sahifasini oching. Kerakli PDF, Word va OCR kutubxonalari `libs/` ichida joylashgan.

Sinovlar: `npm test`.

## Internetda joylashtirish va Chrome ilovasiga o‘rnatish

GitHub kerak emas. Netlify Drop orqali bepul HTTPS havola olish uchun PowerShell’da:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\prepare-netlify-site.ps1
```

So‘ng `public-site` papkasini `https://app.netlify.com/drop` sahifasiga tashlang. Netlify bergan HTTPS havolani boshqalarga yuboring. Chrome’da havolani ochgach, manzil satridagi o‘rnatish belgisini yoki Chrome menyusidagi **Ilovani o‘rnatish** bandini tanlang.

Statik hosting PDF va DOCX fayllarini qo‘llaydi. Eski `.DOC` fayllari uchun Node.js serveri kerak; avval DOCX formatiga aylantiring. Bepul hosting va havola muddatsiz ishlashiga kafolat yo‘q.

## Konvertatsiya

- Manba va natija yozuvini alohida tanlash yoki manbani avtomatik aniqlatish mumkin. Avtomatik holatda oddiy lotin eski lotin sifatida qabul qilinib, yangi lotinga o‘giriladi.
- OCR yoqilganida matnsiz PDF sahifalari Tesseract.js va paketdagi o‘zbekcha `uzb` modeli yordamida brauzerning o‘zida o‘qiladi.
- PDF matni PDF.js, DOCX Mammoth.js bilan o‘qiladi; DOC fayllari lokal Express serveridagi `word-extractor` yordamida vaqtincha qayta ishlanadi.
- DOCX chiqishi `docx` bilan yaratiladi; sarlavha, abzats, jadval va asosiy matn formatlari imkon qadar saqlanadi. PDF chiqishi jsPDF va html2canvas bilan yaratiladi, shuning uchun sahifadagi yozuv aniq ko‘rinsa-da, PDF ichidagi matn qidirib tanlanadigan matn bo‘lmaydi.
- Har bir fayl uchun 20 MB, matn uchun 200 000 belgi cheklovi mavjud.

## Yangi alifbo

`Ö ö` — `O‘ o‘`, `Ğ ğ` — `G‘ g‘`, `Ş ş` — `Sh sh`, `Ç ç` — `Ch ch`.
