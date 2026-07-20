-- ============================================================
-- منصة التعليم الذكية - بكالوريا سوريا
-- Schema (from scratch — drops any existing tables first)
-- DB: PostgreSQL + pgvector
-- Embeddings: Gemini gemini-embedding-001, truncated to 768 dims
--   (768 is Google's recommended truncation size — good quality/storage tradeoff)
-- ============================================================

CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

DROP TABLE IF EXISTS parent_reports CASCADE;
DROP TABLE IF EXISTS activation_codes CASCADE;
DROP TABLE IF EXISTS subscriptions CASCADE;
DROP TABLE IF EXISTS study_schedules CASCADE;
DROP TABLE IF EXISTS topic_mastery CASCADE;
DROP TABLE IF EXISTS student_answers CASCADE;
DROP TABLE IF EXISTS quiz_questions CASCADE;
DROP TABLE IF EXISTS messages CASCADE;
DROP TABLE IF EXISTS conversations CASCADE;
DROP TABLE IF EXISTS content_chunks CASCADE;
DROP TABLE IF EXISTS sources CASCADE;
DROP TABLE IF EXISTS lessons CASCADE;
DROP TABLE IF EXISTS chapters CASCADE;
DROP TABLE IF EXISTS subjects CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- ============================================================
-- المحتوى التعليمي (هرمية كاملة)
-- ============================================================

CREATE TABLE subjects (
  id   SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL
);

CREATE TABLE chapters (
  id          SERIAL PRIMARY KEY,
  subject_id  INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  title       VARCHAR(200) NOT NULL,
  order_index INTEGER DEFAULT 0
);

CREATE TABLE lessons (
  id          SERIAL PRIMARY KEY,
  chapter_id  INTEGER NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
  title       VARCHAR(200) NOT NULL,
  order_index INTEGER DEFAULT 0
);

-- يمثل الكتاب الرسمي أو أي أستاذ كمصدر منفصل
CREATE TABLE sources (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(150) NOT NULL,
  type        VARCHAR(15) NOT NULL CHECK (type IN ('curriculum','teacher')),
  description TEXT
);

CREATE TABLE content_chunks (
  id         SERIAL PRIMARY KEY,
  lesson_id  INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  source_id  INTEGER NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
  content    TEXT NOT NULL,
  chunk_type VARCHAR(20) NOT NULL CHECK (
    chunk_type IN ('explanation','verse_text','verse_explanation','grammar_note','solved_example')
  ),
  embedding  vector(768),
  media_url  TEXT,
  media_type VARCHAR(30),
  created_at TIMESTAMP DEFAULT now()
);
CREATE INDEX idx_content_chunks_embedding ON content_chunks USING ivfflat (embedding vector_cosine_ops);
CREATE INDEX idx_content_chunks_lesson ON content_chunks(lesson_id);
CREATE INDEX idx_content_chunks_source ON content_chunks(source_id);

-- ============================================================
-- المستخدمين والتفاعل
-- ============================================================

CREATE TABLE users (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        VARCHAR(150) NOT NULL,
  email       VARCHAR(150),
  role        VARCHAR(10) NOT NULL CHECK (role IN ('student','parent')),
  grade_level VARCHAR(20),
  parent_id   UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at  TIMESTAMP DEFAULT now()
);
CREATE INDEX idx_users_parent ON users(parent_id);

CREATE TABLE conversations (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  started_at TIMESTAMP DEFAULT now()
);
CREATE INDEX idx_conversations_user ON conversations(user_id);

CREATE TABLE messages (
  id              BIGSERIAL PRIMARY KEY,
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender          VARCHAR(10) NOT NULL CHECK (sender IN ('user','assistant')),
  content         TEXT NOT NULL,
  media_url       TEXT,
  created_at      TIMESTAMP DEFAULT now()
);
CREATE INDEX idx_messages_conversation ON messages(conversation_id);

-- ============================================================
-- التقييم والتتبع
-- ============================================================

CREATE TABLE quiz_questions (
  id             SERIAL PRIMARY KEY,
  lesson_id      INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  question       TEXT NOT NULL,
  correct_answer TEXT NOT NULL,
  question_type  VARCHAR(15) NOT NULL CHECK (question_type IN ('objective','open_ended'))
);

CREATE TABLE student_answers (
  id            BIGSERIAL PRIMARY KEY,
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id   INTEGER NOT NULL REFERENCES quiz_questions(id) ON DELETE CASCADE,
  answer        TEXT NOT NULL,
  is_correct    BOOLEAN,
  score         FLOAT,
  feedback      TEXT,
  answer_source VARCHAR(20) NOT NULL CHECK (answer_source IN ('rag_direct','model_generated')),
  answered_at   TIMESTAMP DEFAULT now()
);
CREATE INDEX idx_student_answers_user ON student_answers(user_id);

CREATE TABLE topic_mastery (
  id            SERIAL PRIMARY KEY,
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_id    INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  chapter_id    INTEGER REFERENCES chapters(id) ON DELETE SET NULL,
  mastery_score FLOAT DEFAULT 0.5,
  updated_at    TIMESTAMP DEFAULT now(),
  UNIQUE(user_id, subject_id, chapter_id)
);
CREATE INDEX idx_topic_mastery_user ON topic_mastery(user_id);

-- ============================================================
-- ميزات إضافية
-- ============================================================

CREATE TABLE study_schedules (
  id          SERIAL PRIMARY KEY,
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_id  INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  target_date DATE NOT NULL,
  is_active   BOOLEAN DEFAULT TRUE
);

CREATE TABLE subscriptions (
  id         SERIAL PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_type  VARCHAR(15) NOT NULL CHECK (plan_type IN ('monthly','multi_month')),
  start_date DATE NOT NULL,
  end_date   DATE NOT NULL,
  status     VARCHAR(15) NOT NULL DEFAULT 'active' CHECK (status IN ('active','expired','cancelled'))
);
CREATE INDEX idx_subscriptions_user ON subscriptions(user_id);

CREATE TABLE parent_reports (
  id           SERIAL PRIMARY KEY,
  parent_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  student_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  period_start DATE NOT NULL,
  period_end   DATE NOT NULL,
  summary      TEXT NOT NULL,
  sent_at      TIMESTAMP DEFAULT now()
);

CREATE TABLE activation_codes (
  id           SERIAL PRIMARY KEY,
  user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  phone_number VARCHAR(20) NOT NULL,
  code         VARCHAR(6) NOT NULL,
  channel      VARCHAR(10) NOT NULL DEFAULT 'whatsapp' CHECK (channel IN ('whatsapp')),
  status       VARCHAR(10) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','verified','expired')),
  created_at   TIMESTAMP DEFAULT now(),
  expires_at   TIMESTAMP NOT NULL
);
CREATE INDEX idx_activation_codes_phone ON activation_codes(phone_number);
