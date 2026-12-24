
import re
import html
import joblib
import pandas as pd
from fastapi.middleware.cors import CORSMiddleware

from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI(title="Fake Job Posting Detector")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://verity-fake-job-predictor2.onrender.com"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

artifact = joblib.load("fake_job_classifier.joblib")

model = artifact["pipeline"]
threshold = artifact["threshold"]

text_columns = [
    "title",
    "company_profile",
    "description",
    "requirements",
    "benefits"
]

numeric_features = [
    "title_length",
    "company_profile_length",
    "description_length",
    "requirements_length",
    "benefits_length",
    "title_missing",
    "company_profile_missing",
    "description_missing",
    "requirements_missing",
    "benefits_missing",
    "title_has_url",
    "title_has_email",
    "company_profile_has_url",
    "company_profile_has_email",
    "description_has_url",
    "description_has_email",
    "requirements_has_url",
    "requirements_has_email",
    "benefits_has_url",
    "benefits_has_email"
]

categorical_features = [
    "telecommuting",
    "has_company_logo",
    "has_questions",
    "employment_type",
    "required_experience",
    "required_education",
    "industry",
    "function"
]

url_pattern = r"https?://\S+|www\.\S+"

email_pattern = (
    r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b"
)


class JobPosting(BaseModel):
    title: str = ""
    company_profile: str = ""
    description: str = ""
    requirements: str = ""
    benefits: str = ""

    telecommuting: int = 0
    has_company_logo: int = 0
    has_questions: int = 0

    employment_type: str | None = None
    required_experience: str | None = None
    required_education: str | None = None
    industry: str | None = None
    function: str | None = None


def preprocess_job(job):

    data = job.model_dump()

    raw_text = {
        col: data.get(col) or ""
        for col in text_columns
    }

    features = {}

    for col in text_columns:

        text = raw_text[col]

        features[col + "_length"] = len(text)

        features[col + "_missing"] = int(
            text.strip() == ""
        )

        cleaned = html.unescape(text)
        cleaned = html.unescape(cleaned)
        cleaned = html.unescape(cleaned)

        features[col + "_has_url"] = int(
            bool(re.search(url_pattern, cleaned))
        )

        features[col + "_has_email"] = int(
            bool(re.search(email_pattern, cleaned))
        )

        cleaned = re.sub(url_pattern, " ", cleaned)
        cleaned = re.sub(email_pattern, " ", cleaned)

        cleaned = re.sub(
            r"(?<=[a-z])(?=[A-Z])",
            " ",
            cleaned
        )

        cleaned = cleaned.lower()

        cleaned = re.sub(
            r"[^\w\s]",
            " ",
            cleaned
        )

        cleaned = re.sub(
            r"\s+",
            " ",
            cleaned
        ).strip()

        raw_text[col] = cleaned

    features["combined_text"] = " ".join(
        raw_text[col] for col in text_columns
    )

    for col in categorical_features:
        features[col] = data.get(col)

    return pd.DataFrame([features])


@app.get("/")
def home():
    return {
        "message": "Fake Job Posting Detector API is running"
    }


@app.post("/predict")
def predict(job: JobPosting):

    input_df = preprocess_job(job)

    score = model.decision_function(input_df)[0]

    prediction = int(score >= threshold)

    if prediction == 1:
        result = "Potentially Fraudulent Job Posting"
    else:
        result = "Genuine Job Posting"

    return {
        "prediction": prediction,
        "result": result,
        "decision_score": float(score),
        "threshold": float(threshold)
    }
