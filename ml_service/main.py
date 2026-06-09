from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import pickle
import numpy as np
import pandas as pd
import time
import os

app = FastAPI(title="Customer Churn Prediction API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Feature schema (order-sensitive, 30 features) ──────────────────────────
FEATURE_ORDER = [
    "gender", "SeniorCitizen", "Partner", "Dependents", "tenure",
    "PhoneService", "PaperlessBilling", "MonthlyCharges", "TotalCharges",
    "MultipleLines_No phone service", "MultipleLines_Yes",
    "InternetService_Fiber optic", "InternetService_No",
    "OnlineSecurity_No internet service", "OnlineSecurity_Yes",
    "OnlineBackup_No internet service", "OnlineBackup_Yes",
    "DeviceProtection_No internet service", "DeviceProtection_Yes",
    "TechSupport_No internet service", "TechSupport_Yes",
    "StreamingTV_No internet service", "StreamingTV_Yes",
    "StreamingMovies_No internet service", "StreamingMovies_Yes",
    "Contract_One year", "Contract_Two year",
    "PaymentMethod_Credit card (automatic)",
    "PaymentMethod_Electronic check",
    "PaymentMethod_Mailed check",
]

NUMERICAL_FEATURES = ["tenure", "MonthlyCharges", "TotalCharges"]

# ── Load models on startup ─────────────────────────────────────────────────
MODEL_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "models")

with open(os.path.join(MODEL_DIR, "customer_churn_scaler.pkl"), "rb") as f:
    scaler = pickle.load(f)

MODEL_FILES = {
    "Gradient Boosting (Champion)": "champion_churn_model.pkl",
    "LightGBM": "lightgbm_model.pkl",
    "XGBoost": "xgboost_model.pkl",
    "Random Forest": "random_forest_model.pkl",
    "Logistic Regression": "logistic_regression_model.pkl",
    "SVM": "svm_model.pkl",
}

models = {}
for name, filename in MODEL_FILES.items():
    filepath = os.path.join(MODEL_DIR, filename)
    if os.path.exists(filepath):
        with open(filepath, "rb") as f:
            models[name] = pickle.load(f)
        print(f"[OK] Loaded {name} from {filename}")
    else:
        print(f"[SKIP] Missing {filename}, skipping {name}")


# ── Pydantic input schema ──────────────────────────────────────────────────
class CustomerData(BaseModel):
    gender: str                # Male / Female
    SeniorCitizen: int         # 0 / 1
    Partner: str               # Yes / No
    Dependents: str            # Yes / No
    tenure: float
    PhoneService: str          # Yes / No
    MultipleLines: str         # No / No phone service / Yes
    InternetService: str       # DSL / Fiber optic / No
    OnlineSecurity: str        # No / No internet service / Yes
    OnlineBackup: str          # No / No internet service / Yes
    DeviceProtection: str      # No / No internet service / Yes
    TechSupport: str           # No / No internet service / Yes
    StreamingTV: str           # No / No internet service / Yes
    StreamingMovies: str       # No / No internet service / Yes
    Contract: str              # Month-to-month / One year / Two year
    PaperlessBilling: str      # Yes / No
    PaymentMethod: str         # Bank transfer (automatic) / Credit card (automatic) / Electronic check / Mailed check
    MonthlyCharges: float
    TotalCharges: float


# ── Preprocessing ───────────────────────────────────────────────────────────
def preprocess(data: CustomerData) -> np.ndarray:
    """Convert raw customer input to a 30-feature model-ready vector."""
    binary = {"Yes": 1, "No": 0}
    gender_map = {"Male": 1, "Female": 0}

    f = {}

    # Binary-mapped features
    f["gender"] = gender_map[data.gender]
    f["SeniorCitizen"] = data.SeniorCitizen
    f["Partner"] = binary[data.Partner]
    f["Dependents"] = binary[data.Dependents]
    f["tenure"] = data.tenure
    f["PhoneService"] = binary[data.PhoneService]
    f["PaperlessBilling"] = binary[data.PaperlessBilling]
    f["MonthlyCharges"] = data.MonthlyCharges
    f["TotalCharges"] = data.TotalCharges

    # One-hot: MultipleLines  (drop_first = "No")
    f["MultipleLines_No phone service"] = int(data.MultipleLines == "No phone service")
    f["MultipleLines_Yes"] = int(data.MultipleLines == "Yes")

    # One-hot: InternetService  (drop_first = "DSL")
    f["InternetService_Fiber optic"] = int(data.InternetService == "Fiber optic")
    f["InternetService_No"] = int(data.InternetService == "No")

    # One-hot: services that depend on internet (drop_first = "No")
    for svc in ["OnlineSecurity", "OnlineBackup", "DeviceProtection",
                "TechSupport", "StreamingTV", "StreamingMovies"]:
        val = getattr(data, svc)
        f[f"{svc}_No internet service"] = int(val == "No internet service")
        f[f"{svc}_Yes"] = int(val == "Yes")

    # One-hot: Contract  (drop_first = "Month-to-month")
    f["Contract_One year"] = int(data.Contract == "One year")
    f["Contract_Two year"] = int(data.Contract == "Two year")

    # One-hot: PaymentMethod  (drop_first = "Bank transfer (automatic)")
    f["PaymentMethod_Credit card (automatic)"] = int(
        data.PaymentMethod == "Credit card (automatic)"
    )
    f["PaymentMethod_Electronic check"] = int(
        data.PaymentMethod == "Electronic check"
    )
    f["PaymentMethod_Mailed check"] = int(
        data.PaymentMethod == "Mailed check"
    )

    # Build DataFrame in correct column order & scale numericals
    df = pd.DataFrame([[f[col] for col in FEATURE_ORDER]], columns=FEATURE_ORDER)
    df[NUMERICAL_FEATURES] = scaler.transform(df[NUMERICAL_FEATURES])
    return df.values


# ── Endpoints ───────────────────────────────────────────────────────────────
@app.get("/health")
def health():
    return {"status": "ok", "models_loaded": list(models.keys())}


@app.post("/predict")
def predict(data: CustomerData):
    feature_vector = preprocess(data)

    results = {}
    for name, model in models.items():
        start = time.perf_counter()
        prediction = int(model.predict(feature_vector)[0])

        try:
            proba = model.predict_proba(feature_vector)[0]
            churn_prob = float(proba[1])
            no_churn_prob = float(proba[0])
        except AttributeError:
            # Fallback for models without predict_proba (e.g. SVM)
            decision = float(model.decision_function(feature_vector)[0])
            churn_prob = float(1 / (1 + np.exp(-decision)))
            no_churn_prob = 1 - churn_prob

        elapsed = (time.perf_counter() - start) * 1000

        results[name] = {
            "prediction": prediction,
            "churn_probability": round(churn_prob, 4),
            "no_churn_probability": round(no_churn_prob, 4),
            "inference_time_ms": round(elapsed, 2),
            "label": "Churn" if prediction == 1 else "No Churn",
        }

    # Consensus across all models
    preds = [r["prediction"] for r in results.values()]
    churn_count = sum(preds)
    total = len(preds)
    champion = results.get("Gradient Boosting (Champion)", list(results.values())[0])

    return {
        "champion": {"model": "Gradient Boosting (Champion)", **champion},
        "all_models": results,
        "consensus": {
            "churn_count": churn_count,
            "no_churn_count": total - churn_count,
            "total_models": total,
            "agreement_percentage": round(
                (max(churn_count, total - churn_count) / total) * 100, 1
            ),
            "verdict": "Likely to Churn" if churn_count > total / 2 else "Unlikely to Churn",
        },
    }
