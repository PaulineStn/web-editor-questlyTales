"use client";

import { useState } from "react";

export function useLogin() {
  const [error, setError] = useState<string | null>(null);

  async function login(email: string, password: string) {
    setError(null);

    // Simulation API — remplacer par un appel réel (fetch, axios…)
    await new Promise((resolve) => setTimeout(resolve, 800));

    if (email !== "test@example.com" || password !== "1234") {
      setError("Identifiants incorrects.");
      return;
    }

    // Succès : on peut stocker le token, rediriger, etc.
    console.log("✅ Connecté !");
  }

  return { login, error };
}
