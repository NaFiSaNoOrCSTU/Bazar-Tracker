"use client";

import { useEffect } from "react";
import { Toaster, toast } from "react-hot-toast";
import { authClient } from "@/lib/auth-client";

const AuthToast = () => {
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (isPending) return;

    const pendingToast = sessionStorage.getItem("auth_toast_message");
    if (!pendingToast) return;

    sessionStorage.removeItem("auth_toast_message");

    // Only show the OAuth success toast if a session is actually active
    if (session?.user) {
      toast.success(pendingToast);
    }
  }, [isPending, session]);

  return (
    <Toaster
      position="top-right"
      reverseOrder={false}
      containerStyle={{
        top: 20,
        right: 20,
        zIndex: 999999,
      }}
      toastOptions={{
        duration: 3500,
        style: {
          background: "#1f2937",
          color: "#ffffff",
          fontSize: "14px",
          borderRadius: "12px",
          boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.2)",
          padding: "12px 16px",
        },
      }}
    />
  );
};

export default AuthToast;
