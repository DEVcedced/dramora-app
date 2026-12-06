"use client";

import { useSearchParams } from "next/navigation";

export default function AuthErrorNote() {
  const params = useSearchParams();
  return params.get("error") === "callback"
    ? <p className="auth-error" role="alert">The sign-in link could not be verified or has expired. Request a new link.</p>
    : null;
}
