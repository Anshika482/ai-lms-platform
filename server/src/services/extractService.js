import mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { readFile } from './storageService.js';

const normalizeText = (text) =>
  text
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

export const extractPdfText = async (storedFileName) => {
  const buffer = await readFile(storedFileName);
  let pdfDoc;

  try {
    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(buffer),
      verbosity: 0,
    });
    pdfDoc = await loadingTask.promise;
  } catch {
    throw new Error('Failed to extract text from PDF document');
  }

  const pages = [];
  for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum += 1) {
    const page = await pdfDoc.getPage(pageNum);
    const content = await page.getTextContent();
    const rawText = content.items.map((item) => item.str || '').join(' ');
    const cleaned = normalizeText(rawText);

    if (cleaned.length > 0) {
      pages.push({ pageNumber: pageNum, text: cleaned });
    }
  }

  if (pages.length === 0) {
    throw new Error('No extractable text found in PDF document');
  }

  return {
    sourceType: 'pdf',
    pages,
  };
};

export const extractDocxText = async (storedFileName) => {
  const buffer = await readFile(storedFileName);
  let result;

  try {
    result = await mammoth.extractRawText({ buffer });
  } catch {
    throw new Error('Failed to extract text from DOCX document');
  }

  const cleaned = normalizeText(result?.value || '');
  if (!cleaned) {
    throw new Error('No extractable text found in DOCX document');
  }

  return {
    sourceType: 'docx',
    pages: [{ pageNumber: undefined, text: cleaned }],
  };
};

export const extractTextFromMaterial = async (material) => {
  if (material.mimeType === 'application/pdf') {
    return extractPdfText(material.storedFileName);
  }
  if (
    material.mimeType ===
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return extractDocxText(material.storedFileName);
  }
  throw new Error('Unsupported material file type');
};
