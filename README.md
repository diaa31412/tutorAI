# منصة التعليم الذكية — Backend v2 (Express + Raw SQL + Gemini + WhatsApp Meta Cloud API)

مبني بالكامل من الصفر حسب البرومبت المرفق. القرارات المحسومة:
- **الـ ORM:** استعلامات SQL خام عبر `pg` مباشرة (لا Sequelize، لا Prisma) — تحكم كامل
- **واتساب:** Meta Cloud API مباشرة (بدون وسيط Twilio/360dialog) — أرخص، بس يحتاج قالب "Authentication" معتمد مسبقاً من Meta Business Manager
- **الدخول:** بدون كلمة سر (passwordless) — الجلسة تُفعّل عبر كود واتساب فقط، لأن البرومبت ما ذكر حقل password

## هيكلية المشروع

```
tutor-backend-v2/
├── database/schema.sql       # من الصفر بالكامل (DROP ثم CREATE)
├── src/
│   ├── config/db.js          # pg Pool (بدون ORM)
│   ├── models/                # كل ملف = مجموعة استعلامات SQL لمجال معين
│   │   ├── userModel.js       # users, activation_codes, subscriptions
│   │   ├── contentModel.js    # subjects, chapters, lessons, sources, content_chunks
│   │   ├── conversationModel.js
│   │   ├── quizModel.js       # quiz_questions, student_answers, topic_mastery
│   │   ├── scheduleModel.js   # study_schedules
│   │   └── parentModel.js     # parent_reports (مبني من تجميع، مو dump خام)
│   ├── services/
│   │   ├── geminiService.js   # نص + رؤية + embeddings
│   │   ├── ragService.js      # pipeline الاسترجاع والتوليد الكامل
│   │   └── whatsappService.js # Meta Cloud API مباشرة
│   ├── middleware/
│   │   ├── auth.js            # JWT + requireActiveSubscription
│   │   └── rateLimiter.js
│   ├── controllers/            # authController, contentController, chatController,
│   │                            # quizController, scheduleController, parentController
│   ├── routes/                 # مطابقة للـ controllers
│   └── server.js
```

## Endpoints الأساسية

**Auth**
- `POST /api/auth/request-code` — تسجيل + إرسال كود واتساب
- `POST /api/auth/verify-code` — تحقق من الكود → JWT

**المحتوى**
- `GET /api/subjects`
- `GET /api/subjects/:subjectId/chapters`
- `GET /api/chapters/:chapterId/lessons`
- `GET /api/sources`
- `POST /api/sources` — إضافة مصدر (كتاب/أستاذ)
- `POST /api/content-chunks` — إضافة محتوى مع embedding

**المحادثة (RAG)**
- `POST /api/chat/start`
- `POST /api/chat/message` — نص أو صورة (image_base64)، مع دعم preferred_source_id

**التقييم**
- `GET /api/quiz/lesson/:lessonId`
- `POST /api/quiz/answer`
- `GET /api/quiz/mastery`

**الجدولة والاشتراك**
- `POST /api/schedules`, `GET /api/schedules`, `DELETE /api/schedules/:id`
- `POST /api/subscriptions`, `GET /api/subscriptions/status`

**الأهل**
- `POST /api/parent/reports` — يبني تقرير من topic_mastery + student_answers
- `GET /api/parent/reports`

## دالة RAG pipeline

الموجودة بـ `src/services/ragService.js` → `answerStudentQuestion()`:
1. لو فيه صورة مرفقة → مباشرة لـ Gemini vision، بدون RAG
2. غير هيك → embedding للسؤال → استرجاع أقرب 4 chunks (بـ pgvector، بفلترة اختيارية حسب المصدر المفضل) → توليد جواب مبني على المحتوى المسترجع فقط

## نقطة تحتاج قرارك لاحقاً

**استراتيجية تقطيع المحتوى (chunking)** — الكود الحالي يستقبل chunk جاهز عبر `POST /api/content-chunks` (نص + نوعه)، بس التقطيع الفعلي (فقرة-فقرة للتاريخ، بيت-بيت للشعر...) لسا قرار يدوي وقت إدخال المحتوى، مش آلي بالكامل. لو حابب نبني أداة تساعد بالتقطيع الآلي حسب نوع المادة، هاي خطوة تالية منطقية.

## التشغيل
1. `npm install`
2. انسخ `.env.example` لـ `.env` واملأ القيم (Gemini + Meta WhatsApp credentials)
3. نفّذ `database/schema.sql` على قاعدة بياناتك (يحتاج إضافة pgvector)
4. سجّل قالب "Authentication" بـ Meta Business Manager قبل ما تختبر إرسال الكود
5. `npm run dev`
