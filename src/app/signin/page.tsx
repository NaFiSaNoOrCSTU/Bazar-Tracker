"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { getSafeCallbackUrl } from "@/lib/format";
import toast from "react-hot-toast";

const SigninForm = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = getSafeCallbackUrl(searchParams.get("callbackUrl"));

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const formData = new FormData(e.currentTarget);
    const email = (formData.get("email") as string)?.trim();
    const password = formData.get("password") as string;

    if (!email) {
      toast.error("অনুগ্রহ করে আপনার ইমেইল দিন।");
      return;
    }

    if (!password) {
      toast.error("পাসওয়ার্ড প্রদান করুন!");
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await authClient.signIn.email({
        email,
        password,
      });

      if (error) {
        toast.error(error.message || "ইমেইল বা পাসওয়ার্ড ভুল হয়েছে।");
        return;
      }

      if (data) {
        toast.success("সফলভাবে সাইন ইন হয়েছে!");
        router.push(callbackUrl);
        router.refresh();
      }
    } catch {
      toast.error("সাইন ইন করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);

    try {
      sessionStorage.setItem(
        "auth_toast_message",
        "Google দিয়ে সফলভাবে লগইন হয়েছে!"
      );

      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: callbackUrl,
      });

      if (error) {
        sessionStorage.removeItem("auth_toast_message");
        toast.error(error.message || "Google সাইন ইন ব্যর্থ হয়েছে!");
        setGoogleLoading(false);
      }
    } catch {
      sessionStorage.removeItem("auth_toast_message");
      toast.error("Google সাইন ইন ব্যর্থ হয়েছে!");
      setGoogleLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f3f6f4] px-4 py-10">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-[#1D271F]">
          সাইন ইন
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          বিস্তারিত দাম, বাজার তুলনা ও প্রোফাইল দেখতে অ্যাকাউন্টে ঢুকুন।
        </p>
      </div>

      <div className="w-full max-w-sm rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#1D271F]">
              ইমেইল
            </label>
            <input
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              disabled={loading || googleLoading}
              className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 text-sm text-[#1D271F] placeholder-gray-400 outline-none transition focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 disabled:bg-gray-50"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#1D271F]">
              পাসওয়ার্ড
            </label>
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="কমপক্ষে ৮ অক্ষর"
              disabled={loading || googleLoading}
              className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 text-sm text-[#1D271F] placeholder-gray-400 outline-none transition focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 disabled:bg-gray-50"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="mt-2 flex w-full items-center justify-center rounded-lg bg-[#05893E] py-2.5 text-sm font-semibold text-[#F3FBF4] shadow-sm transition hover:bg-[#046e37] disabled:opacity-70"
          >
            {loading ? (
              <span className="inline-flex items-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                সাইন ইন হচ্ছে...
              </span>
            ) : (
              "সাইন ইন"
            )}
          </button>
        </form>

        <div className="relative my-6 text-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-200" />
          </div>
          <span className="relative bg-white px-2 text-xs text-[#1D271F]">
            অথবা
          </span>
        </div>

        <button
          type="button"
          disabled={loading || googleLoading}
          onClick={handleGoogleSignIn}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-gray-200 py-2.5 px-3 text-sm font-semibold text-[#1D271F] transition hover:bg-gray-50 disabled:opacity-70"
        >
          <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span>
            {googleLoading ? "লোডিং..." : "Google দিয়ে চালিয়ে যান"}
          </span>
        </button>

        <p className="mt-5 text-center text-sm text-[#1D271F]">
          অ্যাকাউন্ট নেই?{" "}
          <Link
            href={`/signup${callbackUrl !== "/" ? `?callbackUrl=${encodeURIComponent(callbackUrl)}` : ""}`}
            className="font-semibold text-[#05893E] hover:underline"
          >
            সাইন আপ করুন
          </Link>
        </p>
      </div>

      <Link
        href="/"
        className="mt-6 flex items-center gap-1 text-xs text-gray-400 transition hover:text-gray-600"
      >
        <span>←</span> হোম পেজে ফিরে যান
      </Link>
    </div>
  );
};

const SigninPage = () => {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f3f6f4]" />}>
      <SigninForm />
    </Suspense>
  );
};

export default SigninPage;
