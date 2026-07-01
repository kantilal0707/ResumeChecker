const pdfParse = require("pdf-parse");
const ApiError = require("../utils/ApiError");

async function parsePdfBuffer(buffer) {
  if (!buffer || !Buffer.isBuffer(buffer)) {
    throw ApiError.badRequest("Invalid PDF buffer provided");
  }

  try {
    const data = await pdfParse(buffer);
    return {
      text: String(data.text || "").trim(),
      numpages: data.numpages,
      numrender: data.numrender,
      info: data.info,
      metadata: data.metadata,
      version: data.version,
    };
  } catch (error) {
    throw ApiError.internal("Failed to parse PDF document");
  }
}

module.exports = {
  parsePdfBuffer,
};