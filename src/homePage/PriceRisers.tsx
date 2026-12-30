"use client";

import React from "react";
import Link from "next/link";
import { useProducts } from "@/context/ProductContext";
import ProductIcon from "@/components/ProductIcon";
import { bnNumber, getUnit } from "@/lib/format";

const PriceRisers = () => {
  const { products, loading, error } = useProducts();

  const risingProducts = products
    .filter((product) => product.change?.dir === "up")
    .sort(
      (a, b) =>
        Math.abs(b.change?.pct ?? 0) -
        Math.abs(a.change?.pct ?? 0)
    )
    .slice(0, 6);

  return (
    <section className="bg-[#f0f5f0] px-4 py-5 sm:px-5">
      <div className="mx-auto max-w-6xl">
        <h2 className="mb-3 flex items-center gap-2 text-xl font-bold text-[#1D271F]">
          <span
            className="text-base leading-none text-[#D03739]"
            aria-hidden="true"
          >
            ▲
          </span>
          আজ দাম বেড়েছে
        </h2>

        {loading ? (
          <p className="py-4 text-sm text-[#778078]">
            পণ্যের তথ্য লোড হচ্ছে...
          </p>
        ) : error ? (
          <p className="py-4 text-sm text-[#778078]">
            পণ্যের তথ্য লোড করা যায়নি।
          </p>
        ) : risingProducts.length === 0 ? (
          <p className="py-4 text-sm text-[#778078]">
            আজ দাম বেড়েছে এমন কোনো পণ্যের তথ্য নেই।
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {risingProducts.map((product) => (
              <Link
                key={product.id}
                href={`/product/${product.slug}`}
                aria-label={`${product.nameBn} এর বিস্তারিত দেখুন`}
                className="block rounded-[16px] border border-[#E1E8E1] bg-[#FAFCFA] p-3 transition-shadow hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-green-700 sm:p-3"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-[#F0F5F0] text-xl">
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

                  <span className="mb-0.5 inline-flex shrink-0 items-center gap-1 rounded-full bg-[#F0F5F0] px-2 py-1 text-xs font-semibold text-[#D03739]">
                    <span
                      className="text-xs leading-none"
                      aria-hidden="true"
                    >
                      ▲
                    </span>

                    {bnNumber(Math.abs(product.change?.pct ?? 0))}%
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default PriceRisers;