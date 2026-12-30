import { useEffect, useState } from "react";
import PayoutHistory from "../../../components/PayoutHistory";
import { API } from "./shared";

export default function PayoutHistoryTab({ token }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API}/appointments/doctor/payouts`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.detail || "Couldn't load payout history.");
        setItems(json.payouts || []);
      } catch (err) {
        setError(err.message || "Couldn't load payout history.");
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  return <PayoutHistory items={items} loading={loading} error={error} />;
}
