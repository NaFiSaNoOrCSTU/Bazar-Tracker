"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { FaMagnifyingGlass, FaXmark } from "react-icons/fa6";
import { useProducts } from "@/context/ProductContext";
import ProductIcon from "@/components/ProductIcon";
import { bnNumber, formatUpdatedAt, getUnit } from "@/lib/format";

type TrendFilter = "all" | "up" | "down";
type SortOption = "default" | "low" | "high";

const ProductList = () => {
  const { products, loading, error, lastUpdated, refreshProducts } = useProducts();
  const [searchTerm, setSearchTerm] = useState("");
  const [trendFilter, setTrendFilter] = useState<TrendFilter>("all");
  const [sortBy, setSortBy] = useState<SortOption>("default");

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();

    const list = products.filter((product) => {
      const matchesTrend =
        trendFilter === "all" || (product.change?.dir ?? "flat") === trendFilter;

      if (!matchesTrend) return false;
      if (!q) return true;

      return (
        product.nameBn.toLowerCase().includes(q) ||
        product.slug.toLowerCase().includes(q) ||
        product.categoryNameBn.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q)
      );
    });

    if (sortBy === "low") {
      return [...list].sort((a, b) => a.today - b.today);
    }
    if (sortBy === "high") {
      return [...list].sort((a, b) => b.today - a.today);
    }

    return list;
  }, [products, searchTerm, trendFilter, sortBy]);

  const hasActiveFilter =
    searchTerm.trim() !== "" || trendFilter !== "all" || sortBy !== "default";

  const clearFilters = () => {
    setSearchTerm("");
    setTrendFilter("all");
    setSortBy("default");
  };

  return (
    <section
      id="সব-পণ্য"
      className="bg-[#f0f5f0] px-4 pb-10 pt-4 sm:px-5"
    >
      <div className="mx-auto max-w-6xl">
        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#1D271F]">
              সব পণ্য
            </h2>

            <p className="mt-1 text-xs text-[#5C695F]">
              {loading
                ? "পণ্যের তথ্য লোড হচ্ছে..."
                : `মোট ${bnNumber(products.length)}টির মধ্যে ${bnNumber(
                    filteredProducts.length
                  )}টি পণ্য দেখানো হচ্ছে`}
            </p>
            {!loading && lastUpdated && (
              <p className="mt-1 text-[11px] font-medium text-[#058241]">
                সর্বশেষ আপডেট: {formatUpdatedAt(lastUpdated)}
              </p>
            )}
          </div>

          {!loading && !error && hasActiveFilter && (
            <button
              type="button"
              onClick={clearFilters}
              className="self-start text-xs font-semibold text-[#058241] hover:underline sm:self-auto"
            >
              ফিল্টার রিসেট করুন
            </button>
          )}
        </div>

        {/* Search, Trend Filter & Sort */}
        <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-[#e2eae3] bg-[#fbfdfb] p-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <FaMagnifyingGlass
              className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C695F]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="পণ্যের নাম বা ক্যাটাগরি লিখে খুঁজুন..."
              aria-label="পণ্য খুঁজুন"
              className="w-full rounded-xl border border-[#d6e2d8] bg-white py-2 pl-9 pr-9 text-sm text-[#1D271F] placeholder:text-gray-400 outline-none transition focus:border-[#058241] focus:ring-1 focus:ring-[#058241]"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                aria-label="সার্চ মুছুন"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#5C695F] transition hover:bg-[#eef4ef] hover:text-[#1D271F]"
              >
                <FaXmark className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: "সব" },
                  { id: "up", label: "▲ দাম বেড়েছে" },
                  { id: "down", label: "▼ দাম কমেছে" },
                ] as const
              ).map((item) => {
                const active = trendFilter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTrendFilter(item.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-[#058241] text-white"
                        : "border border-[#d6e2d8] bg-white text-[#1D271F] hover:bg-[#eef4ef]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <select
              aria-label="দাম অনুযায়ী সাজান"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="rounded-lg border border-[#d6e2d8] bg-white px-3 py-1.5 text-xs font-medium text-[#1D271F] outline-none focus:border-[#058241]"
            >
              <option value="default">সাজান: ডিফল্ট</option>
              <option value="low">দাম: কম থেকে বেশি</option>
              <option value="high">দাম: বেশি থেকে কম</option>
            </select>
          </div>
        </div>

        {loading && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="h-[105px] animate-pulse rounded-[14px] border border-[#e2eae3] bg-[#fbfdfb] p-3"
              >
                <div className="flex gap-3">
                  <div className="h-9 w-9 rounded-[10px] bg-gray-200" />

                  <div className="flex-1">
                    <div className="h-3 w-28 rounded bg-gray-200" />
                    <div className="mt-2 h-2 w-16 rounded bg-gray-200" />
                  </div>
                </div>

                <div className="mt-4 h-3 w-20 rounded bg-gray-200" />
              </div>
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="py-8 text-center">
            <p className="text-sm text-red-600">{error}</p>

            <button
              type="button"
              onClick={() => void refreshProducts()}
              className="mt-3 rounded-lg bg-green-700 px-4 py-2 text-sm text-white hover:bg-green-800"
            >
              আবার চেষ্টা করো
            </button>
          </div>
        )}

        {!loading && !error && filteredProducts.length > 0 && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.map((product) => {
              const trend = product.change?.dir ?? "flat";
              const percentage = Math.abs(product.change?.pct ?? 0);

              return (
                <Link
                  key={product.id}
                  href={`/product/${product.slug}`}
                  aria-label={`${product.nameBn} এর বিস্তারিত দেখুন`}
                  className="block rounded-[14px] border border-[#e2eae3] bg-[#fbfdfb] p-3 transition-shadow hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-green-700"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-[#f0f5f0] text-xl">
                      <ProductIcon
                        image={product.image}
                        categoryIcon={product.categoryIcon}
                        size={24}
                        imgClassName="h-6 w-6 object-contain"
                      />
                    </div>

                    <div className="min-w-0">
                      <h3 className="truncate text-base font-semibold leading-5 text-[#1D271F]">
                        {product.nameBn}
                      </h3>

                      <p className="text-xs text-[#5C695F]">
                        প্রতি {getUnit(product.unit)} · {product.categoryNameBn}
                      </p>
                    </div>
                  </div>

                  <div className="mt-2 flex items-end justify-between gap-2">
                    <div>
                      <p className="text-xs leading-4 text-[#5C695F]">
                        আজকের দাম
                      </p>

                      <p className="text-xl font-bold leading-5 text-[#1D271F]">
                        {bnNumber(product.today)}{" "}
                        <span className="text-sm font-medium">
                          টাকা
                        </span>
                      </p>
                    </div>

                    <span
                      className={`mb-0.5 inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold ${
                        trend === "up"
                          ? "bg-[#fdf0ef] text-[#D03739]"
                          : trend === "down"
                            ? "bg-[#edf6ef] text-[#1A9951]"
                            : "bg-[#edf2ed] text-[#1D271F]"
                      }`}
                    >
                      {trend === "up" ? (
                        <span aria-hidden="true">▲</span>
                      ) : trend === "down" ? (
                        <span aria-hidden="true">▼</span>
                      ) : (
                        <span aria-hidden="true">−</span>
                      )}

                      {bnNumber(percentage)}%
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {!loading && !error && filteredProducts.length === 0 && (
          <div className="rounded-2xl border border-dashed border-[#cfdcd1] bg-[#fbfdfb] py-10 text-center">
            <p className="text-sm font-semibold text-[#1D271F]">
              {products.length === 0
                ? "কোনো পণ্য পাওয়া যায়নি।"
                : "আপনার সার্চ বা ফিল্টারের সাথে মিলছে এমন কোনো পণ্য নেই।"}
            </p>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-3 rounded-lg bg-[#058241] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#046e37]"
              >
                সব পণ্য দেখুন
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

export default ProductList;
