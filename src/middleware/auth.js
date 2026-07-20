const jwt = require('jsonwebtoken');
const userModel = require('../models/userModel');

function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'رمز الدخول مفقود' });
  }
  try {
    const decoded = jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'رمز الدخول غير صالح أو منتهي' });
  }
}

/**
 * Per the prompt: "الاشتراك يجب التحقق من حالته (active) قبل السماح بأي تفاعل جديد
 * في conversations" — applied as middleware on conversation/message routes.
 */
async function requireActiveSubscription(req, res, next) {
  const subscription = await userModel.getActiveSubscription(req.userId);
  if (!subscription) {
    return res.status(403).json({ error: 'الاشتراك غير فعّال، يرجى التجديد للمتابعة' });
  }
  next();
}

module.exports = { requireAuth, requireActiveSubscription };
