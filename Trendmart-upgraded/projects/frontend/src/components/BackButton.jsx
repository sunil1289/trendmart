import { useNavigate } from "react-router-dom";
import "../css/backButton.css";

export default function BackButton({ fallback = "/", className = "" }) {
  const navigate = useNavigate();

  const goBack = () => {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate(fallback);
  };

  return (
    <div className={`back-row ${className}`}>
      <button
        type="button"
        className="back-btn"
        onClick={goBack}
        aria-label="Go back"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
        </svg>
        <span className="back-btn-label">Back</span>
      </button>
    </div>
  );
}
