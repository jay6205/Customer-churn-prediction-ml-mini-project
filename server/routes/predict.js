const express = require("express");
const axios = require("axios");
const router = express.Router();

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || "http://localhost:8000";

// POST /api/predict — forward customer data to FastAPI and return predictions
router.post("/predict", async (req, res) => {
  try {
    const response = await axios.post(`${ML_SERVICE_URL}/predict`, req.body);
    res.json(response.data);
  } catch (error) {
    console.error("ML Service Error:", error.message);
    res.status(error.response?.status || 500).json({
      error: "Failed to get prediction from ML service",
      details: error.response?.data || error.message,
    });
  }
});

// GET /api/health — check if FastAPI is reachable
router.get("/ml-health", async (_req, res) => {
  try {
    const response = await axios.get(`${ML_SERVICE_URL}/health`);
    res.json(response.data);
  } catch (error) {
    res.status(503).json({ error: "ML service unreachable" });
  }
});

module.exports = router;
