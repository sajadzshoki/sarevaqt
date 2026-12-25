import { useNavigate } from "react-router";

/** Return to the previous in-app page, or home for a direct entry. */
export function useBackOrHome() {
  const navigate = useNavigate();
  return () => {
    const historyIndex = (window.history.state as { idx?: number } | null)?.idx;
    if (typeof historyIndex === "number" && historyIndex > 0) navigate(-1);
    else navigate("/");
  };
}
