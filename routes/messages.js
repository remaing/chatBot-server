const express = require("express");
const { streamChat } = require("../services/gemini");

module.exports = function (db) {
  const router = express.Router();

  // 获取会话历史消息
  router.get("/:id/messages", (req, res) => {
    const { id } = req.params;
    try {
      const stmt = db.prepare(
        "SELECT id, session_id, role, content, created_at FROM messages WHERE session_id = ? ORDER BY id ASC",
      );
      const messages = stmt.all(id);
      res.json(messages);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  // 聊天（流式输出 SSE）
  router.post("/:id/chat", async (req, res) => {
    const { id } = req.params;
    const { content, model = "gemini-2.5-flash" } = req.body || {};

    if (!content) {
      return res.status(400).json({ error: "content is required" });
    }

    // 设置 SSE 头
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const sendEvent = (data) => {
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    };

    try {
      // 读取历史消息作为上下文
      const getHistoryStmt = db.prepare(
        "SELECT role, content FROM messages WHERE session_id = ? ORDER BY id ASC",
      );
      const history = getHistoryStmt.all(id);

      // 先把用户消息写入数据库
      const insertMsg = db.prepare(
        "INSERT INTO messages (session_id, role, content) VALUES (?, ?, ?)",
      );
      insertMsg.run(id, "user", content);

      // 更新会话的 updated_at
      db.prepare(
        "UPDATE sessions SET updated_at = datetime('now','localtime') WHERE id = ?",
      ).run(id);

      let fullText = "";

      // 调用 Gemini 流式输出
      fullText = await streamChat({
        model,
        history,
        userMessage: content,
        onChunk: (chunk) => {
          sendEvent({ text: chunk });
        },
      });

      // 将 AI 消息写入数据库
      insertMsg.run(id, "model", fullText);

      // 结束标记
      sendEvent("[DONE]");
      res.end();
    } catch (err) {
      console.error(err);
      try {
        sendEvent({ error: err.message || "AI chat failed" });
        res.end();
      } catch (e) {
        // ignore
      }
    }
  });

  return router;
};
