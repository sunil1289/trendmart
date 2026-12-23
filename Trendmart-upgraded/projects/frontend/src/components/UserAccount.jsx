
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useFeedback } from "../hooks/useFeedback";
import useCartStore from "../stores/cartStore";
import "../css/userAccount.css";

export default function UserAccount({ onClose = () => {} }) {
  const { user, logout } = useAuth();
  const { showError, showSuccess } = useFeedback();
  const resetCart = useCartStore((state) => state.reset);

  const initial = user?.username?.charAt(0)?.toUpperCase() || "U";

  const handleLogout = async () => {
    try {
      await logout();
      resetCart();
      onClose();
      showSuccess("You have been logged out");
    } catch (error) {
      showError(error.message);
    }
  };

  return (
    <div className="ua-menu" role="menu">
      <div className="ua-head">
        <span className="ua-avatar">{initial}</span>
        <div className="ua-identity">
          <span className="ua-greeting">Hello,</span>
          <strong className="ua-name">{user?.username}</strong>
          {user?.email && <span className="ua-email">{user.email}</span>}
        </div>
      </div>

      <div className="ua-list">
        <Link
          to="/Profile"
          className="ua-item"
          role="menuitem"
          onClick={onClose}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
          </svg>
          My profile
        </Link>

        <button
          type="button"
          className="ua-item ua-logout"
          role="menuitem"
          onClick={handleLogout}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15M12 9l-3 3m0 0 3 3m-3-3h12.75" />
          </svg>
          Log out
        </button>
      </div>
    </div>
  );
}
