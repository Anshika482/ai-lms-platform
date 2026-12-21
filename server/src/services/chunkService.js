const DEFAULT_CHUNK_SIZE = 1000;
const DEFAULT_OVERLAP = 150;

const splitTextIntoSegments = (text, chunkSize, overlap) => {
  const segments = [];
  let start = 0;

  while (start < text.length) {
    let end = Math.min(start + chunkSize, text.length);

    // Avoid splitting words when not at the end of the text
    if (end < text.length) {
      const lastSpace = text.lastIndexOf(' ', end);
      if (lastSpace > start + Math.floor(chunkSize * 0.5)) {
        end = lastSpace;
      }
    }

    const segment = text.slice(start, end).trim();
    if (segment.length > 0) {
      segments.push(segment);
    }

    if (end >= text.length) {
      break;
    }

    const nextStart = end - overlap;
    start = nextStart > start ? nextStart : end;
  }

  return segments;
};

export const generateChunks = (
  extracted,
  {
    materialId,
    courseId,
    chunkSize = DEFAULT_CHUNK_SIZE,
    overlap = DEFAULT_OVERLAP,
  }
) => {
  const chunks = [];
  let chunkIndex = 0;

  for (const page of extracted.pages) {
    const segments = splitTextIntoSegments(page.text, chunkSize, overlap);
    for (const text of segments) {
      chunks.push({
        material: materialId,
        course: courseId,
        chunkIndex,
        text,
        sourceType: extracted.sourceType,
        ...(page.pageNumber !== undefined ? { pageNumber: page.pageNumber } : {}),
      });
      chunkIndex += 1;
    }
  }

  return chunks;
};
