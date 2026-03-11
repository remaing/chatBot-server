require("dotenv").config();
// const { ProxyAgent, setGlobalDispatcher } = require("undici");
// setGlobalDispatcher(new ProxyAgent("http://127.0.0.1:7890"));
const express = require("express");
const cors = require("cors");
const path = require("path");

const db = require("./db/init");
const sessionRoutes = require("./routes/sessions");
const messageRoutes = require("./routes/messages");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// API 路由
app.use("/api/sessions", sessionRoutes(db));
app.use("/api/sessions", messageRoutes(db));

// 健康检查
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
