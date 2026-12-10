import { useState } from "react";
import { newsletterAPI } from "../services/api";

// Shared newsletter sign-up state for the home section and the footer.
// status: "idle" | "sending" | "done" | "error"
export default function useNewsletter() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (!email.trim() || status === "sending") return;
    setStatus("sending");
    try {
      const res = await newsletterAPI.subscribe(email.trim());
      setMessage(res.data?.message || "You're subscribed!");
      setStatus("done");
      setEmail("");
    } catch (err) {
      const errors = err.response?.data?.errors;
      setMessage(
        (errors && Object.values(errors)[0]?.[0]) ||
          err.response?.data?.message ||
          "Couldn't subscribe right now. Please try again."
      );
      setStatus("error");
    }
  };

  return { email, setEmail, status, message, submit };
}
