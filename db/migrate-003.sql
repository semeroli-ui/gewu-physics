-- 迁移 003：题目来源标注
-- 适用于已执行过旧版 schema.sql / migrate-002.sql 的数据库（本地或线上），只需执行一次。
-- 全新部署可直接执行本文件；新增题目默认来源为「原创」，旧题统一标为「题库整理」。

ALTER TABLE questions ADD COLUMN source TEXT NOT NULL DEFAULT '原创';

UPDATE questions SET source = '题库整理' WHERE id <= 28 AND source = '原创';
