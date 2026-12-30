-- 迁移 002：错题本 / 收藏 / 作答选择记录
-- 适用于已经执行过旧版 schema.sql 的数据库（本地或线上），只需执行一次。
-- 全新部署直接执行 schema.sql 即可，无需本文件。

ALTER TABLE practice_logs ADD COLUMN selected TEXT NOT NULL DEFAULT '[]';

CREATE TABLE IF NOT EXISTS wrong_book (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  question_id INTEGER NOT NULL,
  wrong_count INTEGER NOT NULL DEFAULT 1,
  resolved INTEGER NOT NULL DEFAULT 0,
  last_wrong_at TEXT NOT NULL,
  UNIQUE(user_id, question_id)
);

CREATE TABLE IF NOT EXISTS favorites (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  question_id INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(user_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_wrong_user ON wrong_book(user_id);
CREATE INDEX IF NOT EXISTS idx_fav_user ON favorites(user_id);
