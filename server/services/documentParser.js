const mammoth = require('mammoth');
const pdfParse = require('pdf-parse');
const fs = require('fs/promises');

async function parseDocument(filePath) {
  const ext = filePath.split('.').pop().toLowerCase();

  if (ext === 'docx') {
    const result = await mammoth.extractRawText({ path: filePath });
    const text = result.value.trim();

    if (text.length === 0) {
      throw new Error('Document contains no extractable text');
    }

    return {
      text,
      characterCount: text.length,
      tokenEstimate: Math.ceil(text.length / 4),
    };
  }

  if (ext === 'pdf') {
    const buffer = await fs.readFile(filePath);
    const data = await pdfParse(buffer);
    const text = data.text.trim();

    if (text.length === 0) {
      throw new Error('PDF contains no extractable text (may be a scanned image)');
    }

    return {
      text,
      characterCount: text.length,
      tokenEstimate: Math.ceil(text.length / 4),
    };
  }

  throw new Error(`Unsupported file type: ${ext}`);
}

module.exports = { parseDocument };
