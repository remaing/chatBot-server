const { GoogleGenerativeAI } = require("@google/generative-ai");

if (!process.env.GEMINI_API_KEY) {
  console.warn("[WARN] GEMINI_API_KEY 未配置，AI 聊天接口将不可用");
}

const genAI = process.env.GEMINI_API_KEY
  ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
  : null;

/**
 * history: [{ role: 'user' | 'model', content: '...' }, ...]
 */
function toGeminiHistory(history = []) {
  return history.map((m) => ({
    role: m.role === "user" ? "user" : "model",
    parts: [{ text: m.content }],
  }));
}

async function streamChat({
  model = "gemini-2.5-flash",
  history = [],
  userMessage,
  onChunk,
}) {
  if (!genAI) {
    throw new Error("GEMINI_API_KEY 未配置");
  }

  const genModel = genAI.getGenerativeModel({ model });
  const chat = genModel.startChat({
    history: toGeminiHistory(history),
  });

  const result = await chat.sendMessageStream(userMessage);
  let fullText = "";

  for await (const chunk of result.stream) {
    const text = chunk.text();
    if (!text) continue;
    fullText += text;
    if (typeof onChunk === "function") {
      onChunk(text);
    }
  }

  return fullText;
}

module.exports = {
  streamChat,
};
