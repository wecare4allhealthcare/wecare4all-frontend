import { useEffect, useState } from "react";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

// Whether the signed-in account already has a password. Until the server
// answers (or if it can't), the caller's guess is used; the backend
// enforces the rule either way.
export function usePasswordStatus(initial = { hasPassword: true, temporary: false }) {
  const [status, setStatus] = useState(initial);
  useEffect(() => {
    let active = true;
    fetch(`${API}/company/password-status`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("wc4a_token")}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json && typeof json.has_password === "boolean") {
          setStatus({ hasPassword: json.has_password, temporary: !!json.must_change_password });
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);
  return status;
}
