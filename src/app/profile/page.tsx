"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { API_BASE_URL } from "@/lib/api";
import { getAuthToken } from "@/lib/auth-token";
import { bnNumber, getUnit } from "@/lib/format";
import ProductIcon from "@/components/ProductIcon";
import UserAvatar from "@/components/UserAvatar";
import toast from "react-hot-toast";

type FavouriteItem = {
  productSlug: string;
  savedAt: string;
  product: {
    id: number;
    slug: string;
    nameBn: string;
    categoryNameBn: string;
    categoryIcon: string;
    unit: string;
    image?: string;
    today: number;
    change?: {
      dir: "up" | "down" | "flat";
      pct: number;
    };
  };
};

type PriceAlertItem = {
  id: string;
  productSlug: string;
  condition: "below" | "above";
  targetPrice: number;
  triggered: boolean;
  createdAt: string;
  product: {
    id: number;
    slug: string;
    nameBn: string;
    categoryIcon: string;
    unit: string;
    image?: string;
    today: number;
  };
};

const ProfilePage = () => {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [name, setName] = useState("");
  const [updating, setUpdating] = useState(false);

  const [favourites, setFavourites] = useState<FavouriteItem[]>([]);
  const [loadingFavs, setLoadingFavs] = useState(true);
  const [removingSlug, setRemovingSlug] = useState<string | null>(null);

  const [alerts, setAlerts] = useState<PriceAlertItem[]>([]);
  const [loadingAlerts, setLoadingAlerts] = useState(true);
  const [deletingAlertId, setDeletingAlertId] = useState<string | null>(null);

  useEffect(() => {
    if (!isPending && !session?.user) {
      toast.error("প্রোফাইল দেখতে অনুগ্রহ করে আগে সাইন ইন করুন!");
      router.push("/signin?callbackUrl=/profile");
    }
    if (session?.user?.name) {
      setName(session.user.name);
    }
  }, [session, isPending, router]);

  const fetchFavourites = useCallback(async () => {
    setLoadingFavs(true);
    try {
      const token = await getAuthToken();
      const res = await fetch(`${API_BASE_URL}/api/favourites`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (!res.ok) {
        setFavourites([]);
        return;
      }
      const data = (await res.json()) as FavouriteItem[];
      setFavourites(Array.isArray(data) ? data : []);
    } catch {
      setFavourites([]);
    } finally {
      setLoadingFavs(false);
    }
  }, []);

  const fetchAlerts = useCallback(async () => {
    setLoadingAlerts(true);
    try {
      const token = await getAuthToken();
      const res = await fetch(`${API_BASE_URL}/api/alerts`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (!res.ok) {
        setAlerts([]);
        return;
      }
      const data = (await res.json()) as PriceAlertItem[];
      setAlerts(Array.isArray(data) ? data : []);
    } catch {
      setAlerts([]);
    } finally {
      setLoadingAlerts(false);
    }
  }, []);

  useEffect(() => {
    if (!isPending && session?.user) {
      void fetchFavourites();
      void fetchAlerts();
    }
  }, [isPending, session, fetchFavourites, fetchAlerts]);

  const handleDeleteAlert = async (id: string, nameBn: string) => {
    setDeletingAlertId(id);
    try {
      const token = await getAuthToken();
      const res = await fetch(`${API_BASE_URL}/api/alerts/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        throw new Error("অ্যালার্ট মুছে ফেলা যায়নি।");
      }
      setAlerts((prev) => prev.filter((item) => item.id !== id));
      toast.success(`"${nameBn}" এর অ্যালার্ট মুছে ফেলা হয়েছে।`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "সমস্যা হয়েছে!");
    } finally {
      setDeletingAlertId(null);
    }
  };

  const handleRemoveFavourite = async (slug: string, nameBn: string) => {
    setRemovingSlug(slug);
    try {
      const token = await getAuthToken();
      const res = await fetch(
        `${API_BASE_URL}/api/favourites/${encodeURIComponent(slug)}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (!res.ok) {
        throw new Error("সংরক্ষিত পণ্য সরানো যায়নি।");
      }
      setFavourites((prev) => prev.filter((item) => item.productSlug !== slug));
      toast.success(`"${nameBn}" সরানো হয়েছে।`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "সমস্যা হয়েছে!");
    } finally {
      setRemovingSlug(null);
    }
  };

  const handleLogout = async () => {
    try {
      const { error } = await authClient.signOut();
      if (error) {
        toast.error(error.message || "সাইন আউট সম্পন্ন করা যায়নি!");
        return;
      }
      toast.success("সফলভাবে সাইন আউট হয়েছে!");
      router.push("/signin");
      router.refresh();
    } catch {
      toast.error("সাইন আউট সম্পন্ন করা যায়নি!");
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();

    if (!trimmedName) {
      toast.error("নামের ঘরটি খালি রাখা যাবে না!");
      return;
    }

    setUpdating(true);
    try {
      const { error } = await authClient.updateUser({
        name: trimmedName,
      });
      if (error) {
        toast.error(error.message || "প্রোফাইল আপডেট করতে সমস্যা হয়েছে!");
        return;
      }
      toast.success("প্রোফাইল সফলভাবে আপডেট করা হয়েছে!");
      router.refresh();
    } catch {
      toast.error("প্রোফাইল আপডেট করতে সমস্যা হয়েছে!");
    } finally {
      setUpdating(false);
    }
  };

  if (isPending) {
    return (
      <main className="min-h-screen bg-[#f0f5f0] px-4 py-10">
        <div className="mx-auto max-w-2xl animate-pulse space-y-5">
          <div className="space-y-2">
            <div className="h-7 w-44 rounded-lg bg-gray-200" />
            <div className="h-4 w-60 rounded bg-gray-200" />
          </div>

          <div className="rounded-3xl border border-[#e2ece3] bg-white p-7 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="h-20 w-20 rounded-2xl bg-gray-200" />
                <div className="space-y-2">
                  <div className="h-6 w-36 rounded bg-gray-200" />
                  <div className="h-4 w-48 rounded bg-gray-200" />
                </div>
              </div>
              <div className="h-10 w-28 rounded-xl bg-gray-200" />
            </div>
          </div>

          <div className="rounded-3xl border border-[#e2ece3] bg-white p-7 shadow-sm">
            <div className="h-5 w-16 rounded bg-gray-200" />
            <div className="mt-5 h-11 w-full rounded-xl bg-gray-200" />
            <div className="mt-5 h-11 w-full rounded-xl bg-gray-200" />
          </div>
        </div>
      </main>
    );
  }

  if (!session?.user) {
    return null;
  }

  const user = session.user;

  return (
    <main className="min-h-screen bg-[#f0f5f0] px-4 py-10 text-[#222e25]">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6">
          <h1 className="text-2xl font-black tracking-tight text-[#222e25]">
            আমার প্রোফাইল
          </h1>
          <p className="mt-1 text-xs text-[#6e7b71]">
            আপনার অ্যাকাউন্টের তথ্য ও সংরক্ষিত পণ্য এখানে দেখুন।
          </p>
        </div>

        {/* User Card */}
        <div className="flex flex-col gap-4 rounded-3xl border border-[#e2ece3] bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-7">
          <div className="flex items-center gap-4">
            <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#f0f5f0] shadow-sm">
              <UserAvatar
                src={user.image}
                name={user.name}
                size={80}
                fallbackClassName="text-2xl font-bold text-[#058241]"
              />
            </div>

            <div className="min-w-0">
              <h2 className="truncate text-xl font-bold text-[#1D271F]">
                {user.name}
              </h2>
              <p className="truncate text-base text-[#7d8b80]">{user.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center justify-center gap-1.5 self-start rounded-xl border border-[#e7807d] px-4 py-2 text-xs font-semibold text-[#dc4843] transition hover:bg-[#fdf2f2] sm:self-center"
          >
            <span className="text-sm">↩</span> সাইন আউট
          </button>
        </div>

        {/* Edit Profile */}
        <div className="mt-5 rounded-3xl border border-[#e2ece3] bg-white p-6 shadow-sm sm:p-7">
          <h3 className="mb-4 text-base font-bold text-[#222e25]">তথ্য</h3>

          <form onSubmit={handleUpdate} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-lg font-semibold text-[#1D271F]">
                নাম
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="আপনার নাম"
                disabled={updating}
                className="w-full rounded-xl border border-[#e4ebe4] bg-white px-4 py-2.5 text-sm text-[#222e25] outline-none transition focus:border-[#058241] focus:ring-1 focus:ring-[#058241] disabled:bg-gray-50"
                required
              />
            </div>

            <button
              type="submit"
              disabled={updating}
              className="flex w-full items-center justify-center rounded-xl bg-[#058241] py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#046e37] disabled:opacity-70"
            >
              {updating ? (
                <span className="inline-flex items-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  আপডেট হচ্ছে...
                </span>
              ) : (
                "আপডেট"
              )}
            </button>
          </form>
        </div>

        {/* Favourites */}
        <div className="mt-5 rounded-3xl border border-[#e2ece3] bg-white p-6 shadow-sm sm:p-7">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[#222e25]">
              ♥ সংরক্ষিত পণ্য ({bnNumber(favourites.length)})
            </h3>
            <Link
              href="/#সব-পণ্য"
              className="text-xs font-semibold text-[#058241] hover:underline"
            >
              আরও পণ্য দেখুন →
            </Link>
          </div>

          {loadingFavs ? (
            <div className="space-y-2.5">
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="h-16 animate-pulse rounded-2xl bg-[#f0f5f0]"
                />
              ))}
            </div>
          ) : favourites.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#cfdcd1] bg-[#fbfdfb] px-4 py-8 text-center">
              <p className="text-sm font-semibold text-[#1D271F]">
                এখনো কোনো পণ্য সংরক্ষণ করেননি
              </p>
              <p className="mt-1 text-xs text-[#6e7b71]">
                যেকোনো পণ্যের বিস্তারিত পাতা থেকে &quot;পছন্দে সংরক্ষণ করুন&quot; বাটনে ক্লিক করুন।
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {favourites.map(({ productSlug, product }) => {
                const trend = product.change?.dir ?? "flat";
                const pct = Math.abs(product.change?.pct ?? 0);

                return (
                  <div
                    key={productSlug}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#e2eae3] bg-[#fbfdfb] p-3"
                  >
                    <Link
                      href={`/product/${product.slug}`}
                      className="flex min-w-0 flex-1 items-center gap-3"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#f0f5f0] text-xl">
                        <ProductIcon
                          image={product.image}
                          categoryIcon={product.categoryIcon}
                          size={24}
                          imgClassName="h-6 w-6 object-contain"
                        />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#1D271F] hover:text-[#058241]">
                          {product.nameBn}
                        </p>
                        <p className="text-xs text-[#5C695F]">
                          ৳ {bnNumber(product.today)} / {getUnit(product.unit)} ·{" "}
                          <span
                            className={`font-semibold ${
                              trend === "up"
                                ? "text-[#D03739]"
                                : trend === "down"
                                  ? "text-[#1A9951]"
                                  : "text-[#5C695F]"
                            }`}
                          >
                            {trend === "up" ? "▲" : trend === "down" ? "▼" : "—"}{" "}
                            {bnNumber(pct)}%
                          </span>
                        </p>
                      </div>
                    </Link>

                    <button
                      type="button"
                      disabled={removingSlug === productSlug}
                      onClick={() =>
                        void handleRemoveFavourite(productSlug, product.nameBn)
                      }
                      className="shrink-0 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-60"
                    >
                      {removingSlug === productSlug ? "..." : "সরান"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        {/* Price Alerts */}
        <div className="mt-5 rounded-3xl border border-[#e2ece3] bg-white p-6 shadow-sm sm:p-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[#222e25]">
              🔔 প্রাইস অ্যালার্ট ({bnNumber(alerts.length)})
            </h3>
            {alerts.some((a) => a.triggered) && (
              <span className="rounded-full bg-[#edf6ef] px-2.5 py-0.5 text-xs font-bold text-[#058241]">
                {bnNumber(alerts.filter((a) => a.triggered).length)}টি টার্গেট পূরণ!
              </span>
            )}
          </div>

          {loadingAlerts ? (
            <div className="space-y-2.5">
              {Array.from({ length: 2 }).map((_, i) => (
                <div
                  key={i}
                  className="h-16 animate-pulse rounded-2xl bg-[#f0f5f0]"
                />
              ))}
            </div>
          ) : alerts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#cfdcd1] bg-[#fbfdfb] px-4 py-8 text-center">
              <p className="text-sm font-semibold text-[#1D271F]">
                কোনো প্রাইস অ্যালার্ট সেট করা নেই
              </p>
              <p className="mt-1 text-xs text-[#6e7b71]">
                যেকোনো পণ্যের বিস্তারিত পাতা থেকে &quot;🔔 প্রাইস অ্যালার্ট&quot; বাটনে ক্লিক করে টার্গেট দাম সেট করুন।
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {alerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`flex items-center justify-between gap-3 rounded-2xl border p-3 ${
                    alert.triggered
                      ? "border-[#9ce2b8] bg-[#f3fbf4]"
                      : "border-[#e2eae3] bg-[#fbfdfb]"
                  }`}
                >
                  <Link
                    href={`/product/${alert.product.slug}`}
                    className="flex min-w-0 flex-1 items-center gap-3"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white text-xl shadow-xs">
                      <ProductIcon
                        image={alert.product.image}
                        categoryIcon={alert.product.categoryIcon}
                        size={24}
                        imgClassName="h-6 w-6 object-contain"
                      />
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-bold text-[#1D271F] hover:text-[#058241]">
                          {alert.product.nameBn}
                        </p>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            alert.triggered
                              ? "bg-[#058241] text-white"
                              : "bg-[#eef4ef] text-[#5C695F]"
                          }`}
                        >
                          {alert.triggered ? "✓ টার্গেট পূরণ" : "অপেক্ষমাণ"}
                        </span>
                      </div>
                      <p className="text-xs text-[#5C695F]">
                        বর্তমান: ৳ {bnNumber(alert.product.today)} /{" "}
                        {getUnit(alert.product.unit)} · টার্গেট:{" "}
                        <span className="font-semibold text-[#1D271F]">
                          ৳ {bnNumber(alert.targetPrice)}{" "}
                          {alert.condition === "above" ? "বা বেশি" : "বা কম"}
                        </span>
                      </p>
                    </div>
                  </Link>

                  <button
                    type="button"
                    disabled={deletingAlertId === alert.id}
                    onClick={() =>
                      void handleDeleteAlert(alert.id, alert.product.nameBn)
                    }
                    className="shrink-0 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-60"
                  >
                    {deletingAlertId === alert.id ? "..." : "মুছুন"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
};

export default ProfilePage;
