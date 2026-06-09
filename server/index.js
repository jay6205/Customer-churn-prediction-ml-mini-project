const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const predictRoutes = require("./routes/predict");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: ["http://localhost:5173", "http://127.0.0.1:5173"] }));
app.use(express.json());

// Routes
app.use("/api", predictRoutes);

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "Express Proxy Server" });
});

app.listen(PORT, () => {
  console.log(`🚀 Express proxy server running on http://localhost:${PORT}`);
});
