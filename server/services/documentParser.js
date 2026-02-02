const mammoth = require('mammoth');
const pdfParse = require('pdf-parse');
const fs = require('fs');

async function parseDocument(filePath) {
  const ext = filePath.split('.').pop().toLowerCase();

  if (ext === 'docx') {
    const result = await mammoth.extractRawText({ path: filePath });
    const htmlResult = await mammoth.convertToHtml({ path: filePath });
    return {
      text: result.value,
      html: htmlResult.value,
      characterCount: result.value.length,
      tokenEstimate: Math.ceil(result.value.length / 4),
    };
  }

  if (ext === 'pdf') {
    const buffer = fs.readFileSync(filePath);
    const data = await pdfParse(buffer);
    return {
      text: data.text,
      characterCount: data.text.length,
      tokenEstimate: Math.ceil(data.text.length / 4),
    };
  }

  throw new Error(`Unsupported file type: ${ext}`);
}

module.exports = { parseDocument };
