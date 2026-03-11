const Database = require("better-sqlite3");
const path = require("path");

const dbPath = path.join(__dirname, "chat.db");
const db = new Database(dbPath);

// 创建 sessions 表
const createSessionsTable = `
CREATE TABLE IF NOT EXISTS sessions (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  title      TEXT    NOT NULL DEFAULT '新对话',
  model      TEXT    NOT NULL DEFAULT 'gemini-2.5-flash',
  created_at DATETIME DEFAULT (datetime('now','localtime')),
  updated_at DATETIME DEFAULT (datetime('now','localtime'))
);
`;

// 创建 messages 表
const createMessagesTable = `
CREATE TABLE IF NOT EXISTS messages (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  role       TEXT    NOT NULL CHECK(role IN ('user','model')),
  content    TEXT    NOT NULL,
  created_at DATETIME DEFAULT (datetime('now','localtime'))
);
`;

db.exec(createSessionsTable);
db.exec(createMessagesTable);

console.log("SQLite 数据库初始化完成，位置:", dbPath);

module.exports = db;
