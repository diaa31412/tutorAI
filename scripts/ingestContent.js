/**
 * سكربت تعبئة المحتوى بالجملة (Batch Ingestion)
 * ==================================================
 * الاستخدام:
 *   1. جهّز ملف JSON فيه كل القطع (شوف مثال content-template.json)
 *   2. شغّل: node scripts/ingestContent.js path/to/your-content.json
 *
 * كل قطعة بتنعمل لها embedding تلقائياً عبر Gemini وتنخزن بقاعدة البيانات.
 * السكربت بينتظر قليلاً بين كل طلب وطلب لتجنب تجاوز حد الطلبات (rate limit) عند Gemini.
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const ragService = require('../src/services/ragService');
const pool = require('../src/config/db');

const DELAY_MS = 300; // فاصل بسيط بين كل طلب وطلب

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  const filePath = process.argv[2];
  if (!filePath) {
    console.error('استخدم: node scripts/ingestContent.js path/to/content.json');
    process.exit(1);
  }

  const fullPath = path.resolve(filePath);
  const chunks = JSON.parse(fs.readFileSync(fullPath, 'utf-8'));

  console.log(`لقيت ${chunks.length} قطعة بالملف. بلشنا التعبئة...\n`);

  let success = 0;
  let failed = 0;

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    try {
      await ragService.ingestChunk(chunk);
      success++;
      console.log(`[${i + 1}/${chunks.length}] ✓ تم — ${chunk.content.slice(0, 40)}...`);
    } catch (err) {
      failed++;
      console.error(`[${i + 1}/${chunks.length}] ✗ فشل — ${err.message}`);
    }
    await sleep(DELAY_MS);
  }

  console.log(`\nخلص. نجح: ${success} — فشل: ${failed}`);
  await pool.end();
}

main().catch((err) => {
  console.error('خطأ عام بالسكربت:', err.message);
  process.exit(1);
});
