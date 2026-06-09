# Customer Churn Prediction Project

A full-stack machine learning application for predicting customer churn using a modern web interface. The project combines a React frontend, Node.js backend, and Python ML service for real-time predictions.

## Table of Contents

- [Overview](#overview)
- [Project Architecture](#project-architecture)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Running the Application](#running-the-application)
- [Project Structure](#project-structure)
- [Features](#features)
- [API Documentation](#api-documentation)
- [Contributing](#contributing)

## Overview

This project predicts whether a customer will churn (leave) based on various features and historical patterns. It provides:

- **Interactive Dashboard** — Visualize churn predictions, feature importance, and model performance metrics
- **Real-time Predictions** — Make predictions on new customers instantly
- **Model Leaderboard** — Track model performance and compare different approaches
- **Feature Analysis** — Understand which features most influence churn predictions

## Project Architecture

The application follows a microservices architecture with three main components:

```
┌─────────────────────────────────────────────────────────┐
│         Client (React + Vite)                           │
│  - Interactive Dashboard                                │
│  - Prediction Interface                                 │
│  - Real-time Visualizations                             │
└────────────────────┬────────────────────────────────────┘
                     │ HTTP/REST
                     ↓
┌─────────────────────────────────────────────────────────┐
│         Server (Node.js + Express)                      │
│  - API Routes & Endpoints                               │
│  - Request Validation                                   │
│  - Response Formatting                                  │
└────────────────────┬────────────────────────────────────┘
                     │ HTTP
                     ↓
┌─────────────────────────────────────────────────────────┐
│         ML Service (Python + Flask/FastAPI)             │
│  - Model Loading & Inference                            │
│  - Feature Engineering                                  │
│  - Prediction Generation                                │
└─────────────────────────────────────────────────────────┘
```

## Prerequisites

Ensure you have the following installed:

- **Node.js** (v14 or higher) — [Download](https://nodejs.org/)
- **Python** (v3.8 or higher) — [Download](https://www.python.org/)
- **Docker** & **Docker Compose** (optional, for containerized deployment) — [Download](https://www.docker.com/)
- **Git** — [Download](https://git-scm.com/)

## Installation

### 1. Clone the Repository

```bash
git clone <repository-url>
cd customer-churn-project
```

### 2. Install Client Dependencies

```bash
cd client
npm install
cd ..
```

### 3. Install Server Dependencies

```bash
cd server
npm install
cd ..
```

### 4. Install ML Service Dependencies

```bash
cd ml_service
pip install -r requirements.txt
# Or use a virtual environment (recommended)
python -m venv venv
# On Windows
venv\Scripts\activate
# On macOS/Linux
source venv/bin/activate
pip install -r requirements.txt
cd ..
```

### 5. Environment Configuration

Create a `.env` file in the root directory (already in .gitignore):

```env
# Server Configuration
NODE_ENV=development
SERVER_PORT=3000

# ML Service Configuration
ML_SERVICE_URL=http://localhost:5000
ML_SERVICE_PORT=5000

# Database (if applicable)
DATABASE_URL=

# API Keys (if applicable)
API_KEY=
```

Create individual `.env` files in `server/` and `ml_service/` if needed for service-specific configuration.

## Running the Application

### Option 1: Local Development (Recommended for Development)

**Terminal 1 - Start the ML Service:**
```bash
cd ml_service
python main.py
# Service will run on http://localhost:5000
```

**Terminal 2 - Start the Server:**
```bash
cd server
npm start
# Server will run on http://localhost:3000
```

**Terminal 3 - Start the Client:**
```bash
cd client
npm run dev
# Client will run on http://localhost:5173 (or next available port)
```

### Option 2: Docker Compose (Recommended for Production)

Start all services with a single command:

```bash
docker-compose up --build
```

Access the application at:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3000/api
- **ML Service**: http://localhost:5000

To stop the services:
```bash
docker-compose down
```

## Project Structure

```
customer-churn-project/
├── client/                          # React Vite Frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── Dashboard.jsx       # Main dashboard component
│   │   │   └── Predictor.jsx       # Prediction interface
│   │   ├── App.jsx                 # Root app component
│   │   ├── main.jsx                # Entry point
│   │   └── index.css               # Global styles
│   ├── public/
│   │   └── data/
│   │       ├── feature_importance.json
│   │       └── leaderboard.json
│   ├── package.json
│   ├── vite.config.js
│   └── Dockerfile
│
├── server/                          # Node.js Express Backend
│   ├── routes/
│   │   └── predict.js              # Prediction endpoint
│   ├── models/                      # Database models (if applicable)
│   ├── index.js                     # Express app setup
│   ├── package.json
│   └── Dockerfile
│
├── ml_service/                      # Python ML Service
│   ├── models/                      # Trained ML models
│   ├── main.py                      # Flask/FastAPI app
│   ├── requirements.txt             # Python dependencies
│   └── Dockerfile
│
├── docker-compose.yml               # Multi-container orchestration
├── .gitignore                       # Git ignore configuration
└── README.md                        # This file
```

## Features

### Dashboard
- **Churn Prediction Overview** — Summary statistics and key metrics
- **Feature Importance Visualization** — Bar charts showing which features drive predictions
- **Model Leaderboard** — Performance comparison across different models
- **Interactive Charts** — Explore prediction distributions and trends

### Predictor
- **Single Prediction** — Input customer data and get real-time churn predictions
- **Batch Predictions** — Upload CSV files for bulk predictions
- **Confidence Scores** — Understand prediction certainty
- **Feature Explanation** — See which factors influenced the prediction

## API Documentation

### Base URL
```
http://localhost:3000/api
```

### Predict Endpoint

**POST** `/predict`

Request:
```json
{
  "feature1": value,
  "feature2": value,
  ...
}
```

Response:
```json
{
  "prediction": 0 | 1,
  "confidence": 0.95,
  "probability": {
    "no_churn": 0.95,
    "churn": 0.05
  },
  "explanation": {
    "top_features": [...]
  }
}
```

### Health Check

**GET** `/health`

Response:
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T12:00:00Z"
}
```

## Development Workflow

### Making Changes

1. **Frontend Changes** — Edit files in `client/src/`, changes auto-reload via Vite
2. **Backend Changes** — Edit files in `server/`, restart the server for changes to take effect
3. **ML Model Changes** — Update models in `ml_service/models/`, restart the ML service

### Testing

```bash
# Test client
cd client
npm run test

# Test server
cd server
npm run test

# Test ML service
cd ml_service
pytest
```

### Building for Production

```bash
# Build client
cd client
npm run build

# Build server (if needed)
cd server
npm run build

# Build Docker images
docker-compose build
```

## Troubleshooting

### Port Already in Use
If ports 3000, 5000, or 5173 are already in use:
- Change ports in `.env` files
- Or kill the process using the port:
  ```bash
  # On Windows
  netstat -ano | findstr :PORT_NUMBER
  taskkill /PID <PID> /F
  ```

### ML Service Connection Error
- Ensure ML service is running on the correct port
- Check `ML_SERVICE_URL` in server configuration
- Verify firewall settings allow inter-service communication

### Missing Dependencies
```bash
# Reinstall all dependencies
cd client && npm install && cd ..
cd server && npm install && cd ..
cd ml_service && pip install -r requirements.txt && cd ..
```

### Docker Issues
```bash
# Clear Docker cache and rebuild
docker-compose down -v
docker-compose up --build --no-cache
```

## Contributing

1. Create a feature branch: `git checkout -b feature/your-feature-name`
2. Make your changes and commit: `git commit -m "Add feature description"`
3. Push to the branch: `git push origin feature/your-feature-name`
4. Open a Pull Request

## License

This project is part of a college mini-project assignment.

## Support

For issues, questions, or suggestions, please open an issue in the repository.

---

**Last Updated:** June 2026  
**Version:** 1.0.0
