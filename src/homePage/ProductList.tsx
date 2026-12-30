"use client";

import React from "react";
import Link from "next/link";
import { useProducts } from "@/context/ProductContext";
import ProductIcon from "@/components/ProductIcon";
import { bnNumber, getUnit } from "@/lib/format";

const ProductList = () => {
  const { products, loading, error, refreshProducts } = useProducts();

  return (
    <section
      id="সব-পণ্য"
      className="bg-[#f0f5f0] px-4 py-3 sm:px-5"
    >
      <div className="mx-auto max-w-6xl">
        <div className="mb-3">
          <h2 className="text-xl font-bold text-[#1D271F]">
            সব পণ্য
          </h2>

          <p className="mt-2 text-[10px] text-[#778078]">
            {loading
              ? "পণ্যের তথ্য লোড হচ্ছে..."
              : `মোট ${bnNumber(products.length)}টি পণ্য দেখানো হচ্ছে`}
          </p>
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

        {!loading && !error && products.length > 0 && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => {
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

                      <p className="text-xs text-[#1D271F]">
                        প্রতি {getUnit(product.unit)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-2 flex items-end justify-between gap-2">
                    <div>
                      <p className="text-xs leading-4 text-[#1D271F]">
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

        {!loading && !error && products.length === 0 && (
          <p className="py-8 text-center text-sm text-gray-500">
            কোনো পণ্য পাওয়া যায়নি।
          </p>
        )}
      </div>
    </section>
  );
};

export default ProductList;