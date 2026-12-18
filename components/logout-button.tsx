
"use client";

import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const logout = async () => {
    if (loading) return;

    setLoading(true);

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Logout failed.");
      }

      router.replace("/auth/login");
      router.refresh();
    } catch {
      setLoading(false);
    }
  };

  return (
    <Button onClick={logout} disabled={loading}>
      {loading ? "Logging out..." : "Logout"}
    </Button>
  );
}
