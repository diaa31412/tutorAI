const { GoogleGenAI } = require('@google/genai');

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const TEXT_MODEL = process.env.GEMINI_TEXT_MODEL || 'gemini-2.5-flash';
const EMBEDDING_MODEL = process.env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-001';

/**
 * Generates a tutor response grounded strictly in retrieved curriculum context.
 * @param {string} studentQuestion
 * @param {string} curriculumContext - concatenated retrieved chunks
 * @param {Array} history - [{sender:'user'|'assistant', content:string}]
 */
async function generateTextResponse(studentQuestion, curriculumContext, history = []) {
  const systemInstruction = `أنت معلم مساعد للمنهاج السوري. أجب فقط بناءً على المحتوى المرفق أدناه.
إذا كان السؤال خارج نطاق هذا المحتوى، أخبر الطالب بلطف أن هذا خارج نطاق الدرس الحالي ولا تجب من معرفتك العامة.

محتوى ذو صلة:
"""
${curriculumContext}
"""`;

  const contents = [
    ...history.map((m) => ({
      role: m.sender === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    })),
    { role: 'user', parts: [{ text: studentQuestion }] },
  ];

  const response = await ai.models.generateContent({
    model: TEXT_MODEL,
    contents,
    config: { systemInstruction },
  });

  return response.text;
}

/**
 * Multimodal path: student attached an image (e.g. a geometry problem).
 * Sent directly to Gemini vision, not routed through RAG per the spec.
 */
async function generateVisionResponse(studentQuestion, imageBase64, mimeType) {
  const response = await ai.models.generateContent({
    model: TEXT_MODEL,
    contents: [
      {
        role: 'user',
        parts: [
          { text: studentQuestion },
          { inlineData: { data: imageBase64, mimeType } },
        ],
      },
    ],
    config: {
      systemInstruction: 'أنت معلم مساعد للمنهاج السوري. حلل الصورة المرفقة (مسألة أو رسم) وساعد الطالب بحلها خطوة بخطوة.',
    },
  });
  return response.text;
}

/**
 * Generates an embedding, truncated to 768 dims to match the schema.
 */
async function generateEmbedding(text) {
  const response = await ai.models.embedContent({
    model: EMBEDDING_MODEL,
    contents: text,
    config: { outputDimensionality: 768 },
  });
  return response.embeddings[0].values;
}

module.exports = { generateTextResponse, generateVisionResponse, generateEmbedding };
