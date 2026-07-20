const jwt = require('jsonwebtoken');
const userModel = require('../models/userModel');
const whatsappService = require('../services/whatsappService');

const CODE_TTL_MINUTES = 10;

function generateOtp() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Step 1: register (name, role, grade_level, phone) -> creates user + sends code.
 * If parent_id is provided, links a student account to a parent account.
 */
async function requestActivationCode(req, res) {
  try {
    const { name, email, role, grade_level, parent_id, phone_number } = req.body;

    if (!phone_number) return res.status(400).json({ error: 'رقم الهاتف مطلوب' });
    if (!['student', 'parent'].includes(role)) {
      return res.status(400).json({ error: 'الدور يجب أن يكون student أو parent' });
    }

    let user = await userModel.findUserByPhone(phone_number);
    if (!user) {
      user = await userModel.createUser({ name, email, role, grade_level, parent_id });
    }

    const attempts = await userModel.countRecentAttempts(user.id, 60);
    if (attempts >= 5) {
      return res.status(429).json({ error: 'وصلت للحد الأقصى من طلبات الكود، حاول لاحقاً' });
    }

    const code = generateOtp();
    const expires_at = new Date(Date.now() + CODE_TTL_MINUTES * 60 * 1000);

    await userModel.createActivationCode({
      user_id: user.id,
      phone_number,
      code,
      expires_at,
    });

    const sendResult = await whatsappService.sendActivationCode(phone_number, code);
    if (!sendResult.success) {
      return res.status(502).json({
        error: 'تعذر إرسال رمز التفعيل عبر واتساب',
        details: sendResult.error,
      });
    }

    return res.status(201).json({ message: 'تم إرسال رمز التفعيل', userId: user.id });
  } catch (err) {
    return res.status(500).json({ error: 'حدث خطأ أثناء طلب الكود', details: err.message });
  }
}

/**
 * Step 2: verify code -> issues JWT (passwordless session).
 */
async function verifyActivationCode(req, res) {
  try {
    const { userId, code } = req.body;

    const record = await userModel.findLatestActivationCode(userId);
    if (!record) return res.status(404).json({ error: 'لا يوجد طلب تفعيل لهذا المستخدم' });

    if (record.status === 'verified') {
      return res.status(400).json({ error: 'تم التفعيل مسبقاً' });
    }

    if (new Date(record.expires_at) < new Date()) {
      await userModel.expireActivationCode(record.id);
      return res.status(400).json({ error: 'انتهت صلاحية الرمز، اطلب رمزاً جديداً' });
    }

    if (record.code !== code) {
      return res.status(400).json({ error: 'رمز التفعيل غير صحيح' });
    }

    await userModel.markActivationVerified(record.id);

    const token = jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '30d' });
    const user = await userModel.findUserById(userId);

    return res.json({ token, user });
  } catch (err) {
    return res.status(500).json({ error: 'حدث خطأ أثناء التحقق', details: err.message });
  }
}

module.exports = { requestActivationCode, verifyActivationCode };
