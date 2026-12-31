"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { API_BASE_URL } from "@/lib/api";
import { getAuthToken } from "@/lib/auth-token";
import ProductIcon from "@/components/ProductIcon";
import PriceHistoryChart, {
  type PriceHistoryPoint,
} from "@/components/PriceHistoryChart";
import { bnNumber as formatBnNumber, formatUpdatedAt, getUnit } from "@/lib/format";
import toast from "react-hot-toast";

type ProductDetailContentProps = {
  slug?: string;
};

type Market = {
  market: string;
  division: string;
  min: number;
  max: number;
};

type ProductDetails = {
  id: number;
  slug?: string;
  nameBn: string;
  category: string;
  categoryNameBn: string;
  categoryIcon: string;
  unit: string;
  image?: string;
  today: number;
  yesterday: number;
  lastWeek?: number;
  lastMonth?: number;
  change?: {
    dir: "up" | "down" | "flat";
    pct: number;
  };
  markets?: Market[];
  priceHistory?: PriceHistoryPoint[];
  updatedAt?: string;
};

const bnNumber = (value: number) => formatBnNumber(value, 2);

const LoadingSkeleton = () => {
  return (
    <main className="min-h-screen bg-[#f0f5f0] px-3 py-4 sm:px-5">
      <div className="mx-auto max-w-5xl animate-pulse space-y-3">
        <div className="h-4 w-48 rounded bg-gray-200" />
        <div className="h-32 rounded-2xl bg-white" />
        <div className="h-80 rounded-2xl bg-white" />
      </div>
    </main>
  );
};

const ProductDetailContent = ({ slug }: ProductDetailContentProps) => {
  const router = useRouter();
  const routeParams = useParams();
  const currentSlug = String(slug || routeParams?.slug || "");

  const { data: session, isPending: authPending } = authClient.useSession();
  const [details, setDetails] = useState<ProductDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [favBusy, setFavBusy] = useState(false);

  useEffect(() => {
    if (!authPending && !session?.user) {
      toast.error("বিস্তারিত দেখতে অনুগ্রহ করে আগে সাইন ইন করুন");
      router.push(`/signin?callbackUrl=${encodeURIComponent(`/product/${currentSlug}`)}`);
    }
  }, [authPending, session, router, currentSlug]);

  useEffect(() => {
    let isMounted = true;

    const loadProductData = async () => {
      if (!currentSlug) return;
      setLoading(true);

      const targetSlug = decodeURIComponent(currentSlug).trim();

      try {
        const res = await fetch(
          `${API_BASE_URL}/api/products/${encodeURIComponent(targetSlug)}`,
          { cache: "no-store" }
        );

        if (res.status === 404) {
          if (isMounted) {
            setDetails(null);
            setLoading(false);
          }
          return;
        }

        if (!res.ok) {
          throw new Error("Failed to load product details");
        }

        const payload = (await res.json()) as ProductDetails;

        if (isMounted) {
          setDetails(
            payload && typeof payload === "object"
              ? { ...payload, markets: Array.isArray(payload.markets) ? payload.markets : [] }
              : null
          );
          setLoading(false);
        }
      } catch {
        if (isMounted) {
          setDetails(null);
          setLoading(false);
        }
      }
    };

    if (!authPending && session?.user) {
      loadProductData();
    }

    return () => {
      isMounted = false;
    };
  }, [currentSlug, authPending, session]);

  useEffect(() => {
    let active = true;

    const loadFavouriteState = async () => {
      if (!details?.slug || !session?.user) return;
      try {
        const token = await getAuthToken();
        const res = await fetch(`${API_BASE_URL}/api/favourites`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        if (!res.ok) return;
        const list = (await res.json()) as Array<{ productSlug: string }>;
        if (active && Array.isArray(list)) {
          setIsSaved(list.some((item) => item.productSlug === details.slug));
        }
      } catch {
        // Non-fatal: keep default button state
      }
    };

    void loadFavouriteState();

    return () => {
      active = false;
    };
  }, [details?.slug, session?.user]);

  const handleToggleFavourite = async () => {
    if (!details?.slug || favBusy) return;
    setFavBusy(true);
    try {
      const token = await getAuthToken();
      if (isSaved) {
        const res = await fetch(
          `${API_BASE_URL}/api/favourites/${encodeURIComponent(details.slug)}`,
          {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        if (!res.ok) {
          throw new Error("সংরক্ষিত তালিকা থেকে সরানো যায়নি।");
        }
        setIsSaved(false);
        toast.success("সংরক্ষিত তালিকা থেকে সরানো হয়েছে।");
      } else {
        const res = await fetch(`${API_BASE_URL}/api/favourites`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ productSlug: details.slug }),
        });
        if (!res.ok) {
          throw new Error("সংরক্ষণ করা যায়নি।");
        }
        setIsSaved(true);
        toast.success("পণ্যটি সংরক্ষিত তালিকায় যোগ হয়েছে!");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "সমস্যা হয়েছে!");
    } finally {
      setFavBusy(false);
    }
  };

  const markets = useMemo(() => details?.markets ?? [], [details?.markets]);

  const marketSummary = useMemo(() => {
    if (!markets || markets.length === 0) {
      return null;
    }

    const lowest = Math.min(...markets.map((m) => m.min));
    const highest = Math.max(...markets.map((m) => m.max));
    const average =
      markets.reduce((total, m) => total + (m.min + m.max) / 2, 0) /
      markets.length;

    return { lowest, highest, average };
  }, [markets]);

  if (authPending || loading) {
    return <LoadingSkeleton />;
  }

  if (!session?.user) {
    return null;
  }

  if (!details) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center bg-[#f0f5f0] px-4">
        <div className="text-center">
          <div className="text-4xl" aria-hidden="true">
            🛒
          </div>

          <h1 className="mt-3 text-lg font-bold text-[#303a32]">
            পণ্য পাওয়া যায়নি
          </h1>

          <p className="mt-2 text-sm text-[#778078]">
            পণ্যের লিংকটি সঠিক কি না পরীক্ষা করুন।
          </p>

          <Link
            href="/"
            className="mt-4 inline-flex rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800"
          >
            হোম পেজে ফিরে যান
          </Link>
        </div>
      </main>
    );
  }

  const trend = details.change?.dir ?? "flat";
  const percentage = Math.abs(details.change?.pct ?? 0);

  return (
    <main className="min-h-screen bg-[#f0f5f0] px-3 py-3 sm:px-5 sm:py-4">
      <div className="mx-auto max-w-5xl">
        <nav
          aria-label="Breadcrumb"
          className="mb-3 flex flex-wrap items-center gap-2 text-sm text-[#1D271F]"
        >
          <Link href="/" className="hover:text-green-700">
            হোম
          </Link>

          <span aria-hidden="true">›</span>

          <Link
            href={`/category/${details.category}`}
            className="hover:text-green-700"
          >
            {details.categoryNameBn}
          </Link>

          <span aria-hidden="true">›</span>

          <span className="font-medium text-[#1D271F]">{details.nameBn}</span>
        </nav>

        <section className="flex flex-col justify-between gap-3 rounded-2xl border border-[#e0e8e1] bg-[#fbfdfb] p-4 sm:flex-row sm:items-center sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#f0f5f0] text-3xl sm:h-[60px] sm:w-[60px]">
              <ProductIcon
                image={details.image}
                categoryIcon={details.categoryIcon}
                size={40}
                imgClassName="h-10 w-10 object-contain"
              />
            </div>

            <div className="min-w-0">
              <h1 className="text-lg font-bold leading-7 text-[#1D271F] sm:text-xl">
                {details.nameBn}
              </h1>

              <p className="text-sm text-[#778078]">
                প্রতি {getUnit(details.unit)} · {details.categoryNameBn}
              </p>

              <p className="mt-1 text-sm text-[#1D271F]">
                {details.yesterday < details.today
                  ? `গতকালের তুলনায় আজ দাম বেড়েছে ${bnNumber(
                      details.today - details.yesterday
                    )} টাকা`
                  : details.yesterday > details.today
                    ? `গতকালের তুলনায় আজ দাম কমেছে ${bnNumber(
                        details.yesterday - details.today
                      )} টাকা`
                    : "গতকালের তুলনায় আজ দামের পরিবর্তন নেই"}
              </p>

              {details.updatedAt && formatUpdatedAt(details.updatedAt) && (
                <p className="mt-1 text-xs font-medium text-[#058241]">
                  সর্বশেষ আপডেট: {formatUpdatedAt(details.updatedAt)}
                </p>
              )}

              <button
                type="button"
                disabled={favBusy}
                onClick={() => void handleToggleFavourite()}
                className={`mt-2.5 inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition disabled:opacity-60 ${
                  isSaved
                    ? "border-[#e7807d] bg-[#fdf0ef] text-[#D03739] hover:bg-[#fbe3e1]"
                    : "border-[#d6e2d8] bg-white text-[#1D271F] hover:border-[#058241] hover:text-[#058241]"
                }`}
              >
                <span aria-hidden="true">{isSaved ? "♥" : "♡"}</span>
                {favBusy
                  ? "অপেক্ষা করুন..."
                  : isSaved
                    ? "সংরক্ষিত"
                    : "পছন্দে সংরক্ষণ করুন"}
              </button>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-between gap-4 rounded-xl bg-[#f0f5f0] px-4 py-3 sm:min-w-[105px] sm:flex-col sm:gap-0 sm:text-center">
            <div>
              <p className="text-sm text-[#778078]">আজকের দাম</p>

              <p className="text-3xl font-bold leading-8 text-[#1D271F]">
                {bnNumber(details.today)}
              </p>

              <p className="text-sm text-[#778078]">
                টাকা / {getUnit(details.unit)}
              </p>
            </div>

            <p
              className={`text-[11px] font-bold ${
                trend === "up"
                  ? "text-[#D03739]"
                  : trend === "down"
                    ? "text-[#1A9951]"
                    : "text-[#1D271F]"
              }`}
            >
              {trend === "up" ? "▲" : trend === "down" ? "▼" : "−"}{" "}
              {bnNumber(percentage)}%
            </p>
          </div>
        </section>

        <section className="mt-3 rounded-2xl border border-[#e0e8e1] bg-[#fbfdfb] p-3 sm:p-4">
          <h2 className="mb-3 text-lg font-semibold text-[#1D271F]">
            দামের সারসংক্ষেপ
          </h2>

          {marketSummary ? (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <div className="rounded-xl border border-[#E1E8E1] px-3 py-3">
                <p className="text-xs text-[#1D271F]">সর্বনিম্ন দাম</p>

                <p className="mt-1 text-2xl font-bold text-[#1A9951]">
                  {bnNumber(marketSummary.lowest)}{" "}
                  <span className="text-sm font-medium">টাকা</span>
                </p>

                <p className="mt-1 text-xs text-[#1D271F]">
                  সবচেয়ে কম দামের বাজার
                </p>
              </div>

              <div className="rounded-xl border border-[#e2eae3] px-3 py-3">
                <p className="text-xs text-[#1D271F]">সর্বোচ্চ দাম</p>

                <p className="mt-1 text-2xl font-bold text-[#D03739]">
                  {bnNumber(marketSummary.highest)}{" "}
                  <span className="text-sm font-medium">টাকা</span>
                </p>

                <p className="mt-1 text-[10px] text-[#778078]">
                  সবচেয়ে বেশি দামের বাজার
                </p>
              </div>

              <div className="rounded-xl border border-[#e2eae3] px-3 py-3">
                <p className="text-xs text-[#1D271F]">গড় দাম</p>

                <p className="mt-1 text-2xl font-bold text-[#05893E]">
                  {bnNumber(marketSummary.average)}{" "}
                  <span className="text-sm font-medium">টাকা</span>
                </p>

                <p className="mt-1 text-xs text-[#1D271F]">
                  প্রতি {getUnit(details.unit)}-এর হিসাবে
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-[#e2eae3] p-4 text-center text-xs text-[#778078]">
              দামের সারসংক্ষেপের তথ্য পাওয়া যায়নি
            </div>
          )}

          {(details.lastWeek !== undefined || details.lastMonth !== undefined) && (
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {details.lastWeek !== undefined && (
                <div className="flex items-center justify-between rounded-xl border border-[#e2eae3] bg-[#f4f9f5] px-3 py-2.5 text-sm">
                  <span className="text-[#778078]">গত সপ্তাহের দাম</span>
                  <span className="font-bold text-[#1D271F]">
                    {bnNumber(details.lastWeek)} টাকা
                  </span>
                </div>
              )}
              {details.lastMonth !== undefined && (
                <div className="flex items-center justify-between rounded-xl border border-[#e2eae3] bg-[#f4f9f5] px-3 py-2.5 text-sm">
                  <span className="text-[#778078]">গত মাসের দাম</span>
                  <span className="font-bold text-[#1D271F]">
                    {bnNumber(details.lastMonth)} টাকা
                  </span>
                </div>
              )}
            </div>
          )}

          <PriceHistoryChart
            unit={details.unit}
            today={details.today}
            yesterday={details.yesterday}
            lastWeek={details.lastWeek}
            lastMonth={details.lastMonth}
            priceHistory={details.priceHistory}
          />

          <h2 className="mb-3 mt-4 text-lg font-semibold text-[#1D271F]">
            বাজারভিত্তিক আজকের দাম
          </h2>

          {markets && markets.length > 0 ? (
            <div className="overflow-x-auto rounded-xl border border-[#e0e8e1]">
              <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                <thead className="bg-[#fbfdfb] text-[#778078]">
                  <tr>
                    <th className="px-3 py-3 font-bold">বাজার</th>
                    <th className="px-3 py-3 font-bold">বিভাগ</th>
                    <th className="px-3 py-3 text-right font-bold">
                      সর্বনিম্ন
                    </th>
                    <th className="px-3 py-3 text-right font-bold">
                      সর্বোচ্চ
                    </th>
                    <th className="px-3 py-3 text-right font-bold">গড়</th>
                  </tr>
                </thead>

                <tbody>
                  {markets.map((market, index) => (
                    <tr
                      key={`${market.market}-${market.division}-${index}`}
                      className={
                        index % 2 === 0
                          ? "border-t border-[#dce5dd] bg-[#f0f5f0]"
                          : "border-t border-[#dce5dd] bg-[#fbfdfb]"
                      }
                    >
                      <td className="px-3 py-2.5 font-medium text-[#1D271F]">
                        {market.market}
                      </td>

                      <td className="px-3 py-2.5 text-[#1D271F]">
                        {market.division}
                      </td>

                      <td className="px-3 py-2.5 text-right text-[#1D271F]">
                        {bnNumber(market.min)} টাকা
                      </td>

                      <td className="px-3 py-2.5 text-right text-[#1D271F]">
                        {bnNumber(market.max)} টাকা
                      </td>

                      <td className="px-3 py-2.5 text-right font-semibold text-[#1D271F]">
                        {bnNumber((market.min + market.max) / 2)} টাকা
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="py-3 text-xs text-[#778078]">
              এই পণ্যের কোনো বাজারভিত্তিক তথ্য পাওয়া যায়নি।
            </p>
          )}
        </section>
      </div>
    </main>
  );
};

export default ProductDetailContent;