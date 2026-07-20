const rateLimit = require('express-rate-limit');

// Prevents brute-forcing the 6-digit activation code
const verifyAttemptLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  message: { error: 'محاولات كثيرة، حاول بعد قليل' },
});

// Prevents OTP spam (requesting new codes repeatedly)
const requestCodeLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: { error: 'وصلت للحد الأقصى من طلبات الكود لهذه الساعة' },
});

// Protects Gemini API cost from runaway usage per student
const chatRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 60,
  message: { error: 'وصلت للحد الأقصى من الأسئلة لهذه الساعة، حاول لاحقاً' },
  keyGenerator: (req) => req.userId || req.ip,
});

module.exports = { verifyAttemptLimiter, requestCodeLimiter, chatRateLimiter };
