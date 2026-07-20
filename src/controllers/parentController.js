const parentModel = require('../models/parentModel');
const userModel = require('../models/userModel');

/**
 * Builds a summary report for a student over a period, aggregating
 * topic_mastery + student_answers (not a raw data dump — per the prompt's design note).
 */
async function generateReport(req, res) {
  try {
    const { student_id, period_start, period_end } = req.body;

    const student = await userModel.findUserById(student_id);
    if (!student || student.parent_id !== req.userId) {
      return res.status(403).json({ error: 'غير مصرح لك بالوصول لتقرير هذا الطالب' });
    }

    const { masteryRows, answerStats } = await parentModel.buildReportData(
      student_id, period_start, period_end
    );

    const accuracy = answerStats.total_answers > 0
      ? Math.round((answerStats.correct_answers / answerStats.total_answers) * 100)
      : null;

    const weakSubjects = masteryRows.filter((m) => m.mastery_score < 0.5).map((m) => m.subject_name);

    const summary = [
      `عدد الأسئلة المجابة: ${answerStats.total_answers}`,
      accuracy !== null ? `نسبة الإجابات الصحيحة: ${accuracy}%` : null,
      weakSubjects.length > 0 ? `مواد تحتاج تركيز أكبر: ${weakSubjects.join('، ')}` : 'لا توجد مواد ضعيفة بشكل ملحوظ هذه الفترة',
    ].filter(Boolean).join('\n');

    const report = await parentModel.saveReport({
      parent_id: req.userId,
      student_id,
      period_start,
      period_end,
      summary,
    });

    return res.status(201).json(report);
  } catch (err) {
    return res.status(500).json({ error: 'تعذر إنشاء التقرير', details: err.message });
  }
}

async function listReports(req, res) {
  const reports = await parentModel.getReportsForParent(req.userId);
  return res.json(reports);
}

module.exports = { generateReport, listReports };
