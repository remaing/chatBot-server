const express = require("express");

module.exports = function (db) {
  const router = express.Router();

  // 获取所有会话
  router.get("/", (req, res) => {
    try {
      const stmt = db.prepare(
        "SELECT id, title, model, created_at, updated_at FROM sessions ORDER BY updated_at DESC",
      );
      const sessions = stmt.all();
      res.json(sessions);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to fetch sessions" });
    }
  });

  // 新建会话
  router.post("/", (req, res) => {
    const { title = "新对话", model = "gemini-2.5-flash" } = req.body || {};
    try {
      const stmt = db.prepare(
        "INSERT INTO sessions (title, model) VALUES (?, ?)",
      );
      const info = stmt.run(title, model);
      const session = db
        .prepare(
          "SELECT id, title, model, created_at, updated_at FROM sessions WHERE id = ?",
        )
        .get(info.lastInsertRowid);
      res.status(201).json(session);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to create session" });
    }
  });

  // 更新会话标题
  router.put("/:id", (req, res) => {
    const { id } = req.params;
    const { title } = req.body || {};
    if (!title) {
      return res.status(400).json({ error: "Title is required" });
    }
    try {
      const stmt = db.prepare(
        "UPDATE sessions SET title = ?, updated_at = datetime('now', 'localtime') WHERE id = ?",
      );
      const info = stmt.run(title, id);
      if (info.changes === 0) {
        return res.status(404).json({ error: "Session not found" });
      }
      const session = db
        .prepare(
          "SELECT id, title, model, created_at, updated_at FROM sessions WHERE id = ?",
        )
        .get(id);
      res.json(session);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to update session" });
    }
  });

  // 删除会话及其消息
  router.delete("/:id", (req, res) => {
    const { id } = req.params;
    try {
      const deleteMessages = db.prepare(
        "DELETE FROM messages WHERE session_id = ?",
      );
      const deleteSession = db.prepare("DELETE FROM sessions WHERE id = ?");
      const txn = db.transaction((sid) => {
        deleteMessages.run(sid);
        deleteSession.run(sid);
      });
      txn(id);
      res.status(204).send();
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to delete session" });
    }
  });

  return router;
};
