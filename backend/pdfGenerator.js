const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');

const SAMPLE_QUESTIONS = {
  'Practice_Set_1_CatA.pdf': [
    '1. Multiply 97 × 96 using Nikhilam Navatashcaramam Dashatah.',
    '2. Find the square of 75 using Ekadhikena Purvena.',
    '3. Multiply 994 × 989 using Base 1000 Nikhilam Sutra.',
    '4. Compute 108 × 107 mentally using Base 100 method.',
    '5. Find the square of 115 using Ekadhikena Purvena.',
    '6. Evaluate 998 × 995 using Nikhilam Sutra.',
    '7. Multiply 88 × 92 using Base 100 method.',
    '8. Find the square of 95 using Ekadhikena Purvena.',
    '9. Compute 1012 × 1006 using Base 1000 Nikhilam.',
    '10. Multiply 43 × 47 using Antyayordashake\'pi (Ekadhikena).'
  ],
  'Practice_Set_2_CatA.pdf': [
    '1. Multiply 23 × 41 using Urdhva Tiryagbhyam (Vertically & Crosswise).',
    '2. Compute 56 × 34 using Urdhva Tiryagbhyam.',
    '3. Multiply 123 × 214 using 3-digit Urdhva Tiryagbhyam.',
    '4. Evaluate 78 × 65 using Vertically and Crosswise method.',
    '5. Compute 312 × 123 using Urdhva Tiryagbhyam.',
    '6. Multiply 89 × 47 using Urdhva Tiryagbhyam.',
    '7. Evaluate 405 × 213 using Vertically and Crosswise.',
    '8. Compute 64 × 93 using Urdhva Tiryagbhyam.',
    '9. Multiply 231 × 321 using 3-digit crosswise steps.',
    '10. Evaluate 92 × 86 using Urdhva Tiryagbhyam.'
  ],
  'Final_2027_CatA.pdf': [
    '1. Evaluate 996 × 993 using Nikhilam Sutra.',
    '2. Compute 347 × 258 using Urdhva Tiryagbhyam.',
    '3. Find the square of 1025 using Ekadhikena Purvena.',
    '4. Divide 12345 by 9 using Nikhilam Division.',
    '5. Find the square root of 5625 using Vilokanam.',
    '6. Multiply 1045 × 996 using Base 1000.',
    '7. Find the cube of 104 using Yavadunam.',
    '8. Evaluate 74 × 76 using Ekadhikena Purvena.',
    '9. Solve 1/19 up to 6 decimal places using Ekadhikena.',
    '10. Compute 612 × 489 using Urdhva Tiryagbhyam.'
  ],
  'Practice_Set_1_CatB.pdf': [
    '1. Find the square of 35 using Ekadhikena Purvena.',
    '2. Find the square of 65 using Ekadhikena Purvena.',
    '3. Add 487 + 396 + 218 using Shuddha (Dot) Addition.',
    '4. Find the square of 103 using Yavadunam.',
    '5. Add 1245 + 3789 + 4512 using Left-to-Right Addition.',
    '6. Find the square of 98 using Base 100 Yavadunam.',
    '7. Add 79 + 86 + 64 + 93 using Ekadhika dot method.',
    '8. Find the square of 49 using Duplex (Dvandva Yoga).',
    '9. Add 567 + 849 + 324 mentally.',
    '10. Find the square of 112 using Base 100 method.'
  ]
};

function generateSamplePdf(filePath, { title, category, mode, fileName }) {
  return new Promise((resolve, reject) => {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    // Header banner
    doc.rect(0, 0, doc.page.width, 110).fill('#0d172a');
    doc.fillColor('#facc15')
      .fontSize(18)
      .font('Helvetica-Bold')
      .text('Vedic Mathematics National Level Online Competition 2027', 50, 28, { align: 'center' });

    doc.fillColor('#ffffff')
      .fontSize(13)
      .font('Helvetica-Bold')
      .text(title, 50, 58, { align: 'center' });

    doc.fillColor('#cbd5e1')
      .fontSize(10)
      .font('Helvetica')
      .text(`Category: ${category}   |   Mode: ${String(mode).toUpperCase()}   |   Official Question Paper`, 50, 82, { align: 'center' });

    doc.moveDown(3);
    doc.fillColor('#0f172a');

    // Instructions box
    doc.roundedRect(50, 130, doc.page.width - 100, 72, 6).fillAndStroke('#f8fafc', '#cbd5e1');
    doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(11).text('General Instructions:', 64, 142);
    doc.font('Helvetica').fontSize(9.5).fillColor('#334155')
      .text('• Solve all questions mentally or on rough paper using Vedic Mathematics Sutras.', 64, 159)
      .text('• Manage your time carefully according to the session timer displayed on screen.', 64, 173)
      .text('• Click "Finish Session" once you complete the paper to record your attendance.', 64, 187);

    // Questions
    doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(13).text('Questions', 50, 224);
    doc.moveTo(50, 242).lineTo(doc.page.width - 50, 242).strokeColor('#e2e8f0').stroke();

    const questions = SAMPLE_QUESTIONS[fileName] || [
      `1. Solve using Nikhilam Sutra: 98 × 97`,
      `2. Find the square of 85 using Ekadhikena Purvena.`,
      `3. Multiply 43 × 21 using Urdhva Tiryagbhyam.`,
      `4. Evaluate 109 × 106 using Base 100 method.`,
      `5. Find the square of 96 using Yavadunam.`,
      `6. Multiply 124 × 112 using Base 100 method.`,
      `7. Compute 54 × 56 using Ekadhikena Purvena.`,
      `8. Divide 1023 by 9 using Nikhilam Division.`
    ];

    let y = 260;
    doc.font('Helvetica').fontSize(11.5).fillColor('#1e293b');
    for (const q of questions) {
      doc.text(q, 56, y, { width: doc.page.width - 112 });
      y += 38;
      if (y > doc.page.height - 90) {
        doc.addPage();
        y = 60;
      }
    }

    // Footer
    doc.fontSize(9).fillColor('#64748b').text(
      'Vedic Mathematics National Level Online Competition 2027 — Confidential Examination Material',
      50,
      doc.page.height - 45,
      { align: 'center' }
    );

    doc.end();
    stream.on('finish', () => resolve(filePath));
    stream.on('error', reject);
  });
}

module.exports = { generateSamplePdf };
