import React from "react";
import Image from "next/image";
import Link from "next/link";
import { CATEGORIES } from "@/lib/constants";

const Footer = () => {
  return (
    <footer className="border-t border-[#DCE6DD] bg-[#F3FBF4] text-[#1D271F]">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:gap-10">
          {/* Brand */}
          <div className="md:col-span-5">
            <Link href="/" className="inline-flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#058241] shadow-sm">
                <Image
                  src="/assets/logo-icon.png"
                  alt="বাজার ট্রেকার লোগো"
                  width={24}
                  height={24}
                  className="object-contain brightness-0 invert"
                />
              </div>
              <div className="leading-tight">
                <p className="text-lg font-bold tracking-tight text-[#1a2a22]">
                  বাজার ট্রেকার
                </p>
                <p className="text-xs font-medium text-[#058241]">
                  দৈনন্দিন বাজারদর এক নজরে
                </p>
              </div>
            </Link>

            <p className="mt-3 max-w-sm text-sm leading-6 text-[#5C695F]">
              চাল, ডাল, তেল, সবজি, মাছ, মাংস, ডিম ও মসলার প্রতিদিনের দাম, বাজারভিত্তিক তুলনা এবং পরিবর্তনের তথ্য সহজেই জানুন।
            </p>
          </div>

          {/* Categories */}
          <div className="md:col-span-4">
            <h3 className="text-sm font-bold text-[#1a2a22]">
              পণ্যের ক্যাটাগরি
            </h3>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
              {CATEGORIES.map((category) => (
                <li key={category.slug}>
                  <Link
                    href={`/category/${category.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm text-[#4A574D] transition hover:text-[#058241]"
                  >
                    <span className="text-sm leading-none" aria-hidden="true">
                      {category.icon}
                    </span>
                    <span>{category.nameBn}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Quick links */}
          <div className="md:col-span-3">
            <h3 className="text-sm font-bold text-[#1a2a22]">
              দ্রুত লিংক
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#4A574D]">
              <li>
                <Link href="/" className="transition hover:text-[#058241]">
                  হোম পেজ
                </Link>
              </li>
              <li>
                <Link
                  href="/#সব-পণ্য"
                  className="transition hover:text-[#058241]"
                >
                  সব পণ্য দেখুন
                </Link>
              </li>
              <li>
                <Link
                  href="/profile"
                  className="transition hover:text-[#058241]"
                >
                  আমার প্রোফাইল
                </Link>
              </li>
              <li>
                <Link
                  href="/signin"
                  className="transition hover:text-[#058241]"
                >
                  সাইন ইন
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-[#DCE6DD] bg-[#FAFCFA]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-4 text-center text-xs text-[#5C695F] sm:flex-row sm:px-6 sm:text-left">
          <p>© ২০২৬ বাজার ট্রেকার। সর্বস্বত্ব সংরক্ষিত।</p>
          <p>সকল দাম আনুমানিক; বাজার অবস্থার ওপর নির্ভর করে পরিবর্তিত হতে পারে।</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
