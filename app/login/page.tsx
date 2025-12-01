"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import LoginModal from "@/components/LoginModal";

export default function LoginPage() {
  const router = useRouter();

  useEffect(() => {
    // Check if already authenticated
    const checkAuth = async () => {
      try {
        const res = await fetch("/api/verify");
        const data = await res.json();

        if (data.authenticated) {
          router.push("/");
        }
      } catch (error) {
        console.error("Error checking auth:", error);
      }
    };

    checkAuth();
  }, [router]);

  const handleSuccess = () => {
    router.push("/");
  };

  return (
    <LoginModal
      isOpen={true}
      onClose={() => {}}
      isPage={true}
      onSuccess={handleSuccess}
    />
  );
}
