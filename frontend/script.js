
/* VERITY CONFIGURATION
   If frontend and backend are deployed separately, replace this URL
   with your deployed FastAPI backend URL.
*/
const API_BASE_URL = "https://verity-fake-job-predictor-4.onrender.com";
const API_ENDPOINT = `${API_BASE_URL.replace(/\/$/, "")}/predict`;

/* MOBILE NAVIGATION */
const menuToggle = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");

if (menuToggle && navLinks) {
  menuToggle.addEventListener("click", () => {
    navLinks.classList.toggle("open");
  });
}

/* SCROLL REVEAL ANIMATION */
const revealElements = document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  revealElements.forEach((element) => observer.observe(element));
} else {
  revealElements.forEach((element) => element.classList.add("visible"));
}

/* JOB SCANNER */
const jobForm = document.getElementById("jobForm");

if (jobForm) {
  const resultCard = document.getElementById("resultCard");
  const resultIcon = document.getElementById("resultIcon");
  const resultLabel = document.getElementById("resultLabel");
  const resultTitle = document.getElementById("resultTitle");
  const resultDescription = document.getElementById("resultDescription");
  const decisionScore = document.getElementById("decisionScore");
  const threshold = document.getElementById("threshold");
  const resultFoot = document.getElementById("resultFoot");
  const analyseBtn = document.getElementById("analyseBtn");
  const buttonText = document.getElementById("buttonText");

  const getValue = (id) => {
    const element = document.getElementById(id);
    return element ? element.value.trim() : "";
  };

  const getChecked = (id) => {
    return document.getElementById(id).checked ? 1 : 0;
  };

  function showLoading() {
    resultCard.className = "result-card loading";
    resultIcon.textContent = "◌";
    resultLabel.textContent = "Processing";
    resultTitle.innerHTML = "Analysing your<br>job posting...";
    resultDescription.textContent =
      "The information is being processed by the machine learning pipeline.";
    decisionScore.textContent = "—";
    threshold.textContent = "—";
    resultFoot.textContent = "Please wait...";
  }

  function showError(message) {
    resultCard.className = "result-card error";
    resultIcon.textContent = "!";
    resultLabel.textContent = "Analysis unavailable";
    resultTitle.textContent = "Something went wrong.";
    resultDescription.textContent = message;
    decisionScore.textContent = "—";
    threshold.textContent = "—";
    resultFoot.textContent = "Check the backend connection and try again.";
  }

  function showResult(data) {
    const isFraud = Number(data.prediction) === 1;

    resultCard.className = `result-card ${isFraud ? "warning" : "success"}`;
    resultIcon.textContent = isFraud ? "⚠" : "✓";
    resultLabel.textContent = isFraud
      ? "Potentially fraudulent"
      : "Predicted genuine";

    resultTitle.textContent = isFraud
      ? "Suspicious signals detected."
      : "No fraud detected by the model.";

    resultDescription.textContent = isFraud
      ? "The model classified this posting as potentially fraudulent. Review the employer and listing carefully before taking action."
      : "The model classified this posting as genuine. This is not a guarantee of legitimacy; independently verify the employer.";

    decisionScore.textContent =
      data.decision_score !== undefined
        ? Number(data.decision_score).toFixed(4)
        : "Not provided";

    threshold.textContent =
      data.threshold !== undefined
        ? Number(data.threshold).toFixed(4)
        : "Not provided";

    resultFoot.textContent = data.result || "Prediction completed.";
  }

  jobForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const payload = {
      title: getValue("title"),
      company_profile: getValue("company_profile"),
      description: getValue("description"),
      requirements: getValue("requirements"),
      benefits: getValue("benefits"),
      telecommuting: getChecked("telecommuting"),
      has_company_logo: getChecked("has_company_logo"),
      has_questions: getChecked("has_questions"),
      employment_type: getValue("employment_type") || null,
      required_experience: getValue("required_experience") || null,
      required_education: getValue("required_education") || null,
      industry: getValue("industry") || null,
      function: getValue("function") || null
    };

    analyseBtn.disabled = true;
    buttonText.textContent = "Analysing...";
    showLoading();

    try {
      const response = await fetch(API_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      let data;
      try {
        data = await response.json();
      } catch {
        throw new Error("The backend returned an invalid response.");
      }

      if (!response.ok) {
        throw new Error(data.detail || `Server error: ${response.status}`);
      }

      if (data.prediction === undefined) {
        throw new Error("The API response does not contain a prediction.");
      }

      showResult(data);

    } catch (error) {
      console.error("VERITY API error:", error);

      if (error instanceof TypeError) {
        showError(
          "Cannot connect to the backend. Check that FastAPI is running and that API_BASE_URL is correct."
        );
      } else {
        showError(error.message || "An unexpected error occurred.");
      }

    } finally {
      analyseBtn.disabled = false;
      buttonText.textContent = "Analyse job posting";
    }
  });
}
