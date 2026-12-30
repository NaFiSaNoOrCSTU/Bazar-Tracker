"use client";

import React, { Suspense, useEffect, useState, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { FaChevronDown } from "react-icons/fa6";
import toast from "react-hot-toast";
import UserAvatar from "@/components/UserAvatar";
import { CATEGORIES } from "@/lib/constants";
import { formatBanglaDate } from "@/lib/utils";

const NavbarContent = () => {
  const pathname = usePathname();
  const router = useRouter();
  const [currentDate, setCurrentDate] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    setCurrentDate(formatBanglaDate());
  }, []);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const handleLogout = async () => {
    try {
      await authClient.signOut();
      setMenuOpen(false);
      toast.success("সফলভাবে সাইন আউট হয়েছে!");
      router.push("/signin");
      router.refresh();
    } catch {
      toast.error("সাইন আউট ব্যর্থ হয়েছে");
    }
  };

  return (
    <header className="sticky top-0 z-50 border-b border-gray-200 bg-[#F3FBF4]">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#058241] shadow-sm">
            <Image
              src="/assets/logo-icon.png"
              alt="লোগো"
              width={26}
              height={26}
              priority
              className="object-contain brightness-0 invert"
            />
          </div>

          <div className="leading-tight">
            <h1 className="text-xl font-bold tracking-tight text-[#1a2a22]">
              বাজার ট্রেকার
            </h1>
            <p className="text-xs text-[#1D271F]">{currentDate}</p>
          </div>
        </Link>

        <div className="flex items-center">
          {isPending ? (
            <div className="h-9 w-24 animate-pulse rounded-lg bg-gray-100" />
          ) : session?.user ? (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 rounded-full p-1 transition hover:bg-gray-100 focus:outline-none"
              >
                <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-gray-100 text-xs font-semibold text-white">
                  <UserAvatar
                    src={session.user.image}
                    name={session.user.name}
                    size={36}
                    fallbackClassName="flex h-full w-full items-center justify-center bg-emerald-700"
                  />
                </div>

                <span className="text-sm font-semibold text-[#1D271F]">
                  {session.user.name}
                </span>

                <FaChevronDown className="h-2.5 w-2.5 text-gray-500" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 z-50 mt-2 w-48 rounded-xl border border-gray-100 bg-white py-1.5 shadow-lg">
                  <div className="border-b border-gray-100 px-4 py-2">
                    <p className="truncate text-xs font-semibold text-[#1D271F]">
                      {session.user.name}
                    </p>
                    <p className="truncate text-xs text-[#1D271F]">
                      {session.user.email}
                    </p>
                  </div>

                  {(session.user as { role?: string }).role
                    ?.split(",")
                    .map((r) => r.trim())
                    .includes("admin") && (
                    <Link
                      href="/admin"
                      onClick={() => setMenuOpen(false)}
                      className="block px-4 py-2 text-xs font-semibold text-[#058241] transition hover:bg-emerald-50"
                    >
                      🛠️ অ্যাডমিন প্যানেল
                    </Link>
                  )}

                  <Link
                    href="/profile"
                    onClick={() => setMenuOpen(false)}
                    className="block px-4 py-2 text-xs font-medium text-[#1D271F] transition hover:bg-gray-50"
                  >
                    👤 প্রোফাইল
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full px-4 py-2 text-left text-xs font-medium text-[#D03739] transition hover:bg-red-50"
                  >
                    ↩ সাইন আউট
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                href="/signin"
                className="px-2 py-2 text-sm font-semibold text-[#1D271F] transition hover:text-green-700"
              >
                সাইন ইন
              </Link>

              <Link
                href="/signup"
                className="rounded-lg border-[#047F39] bg-[#05893E] px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-[#046e37]"
              >
                সাইন আপ
              </Link>
            </div>
          )}
        </div>
      </div>

      <nav
        aria-label="পণ্যের ক্যাটাগরি"
        className="border-t border-[#E1E8E1] bg-[#FAFCFA]"
      >
        <ul className="mx-auto flex max-w-6xl items-center gap-5 overflow-x-auto px-4 py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-6">
          {CATEGORIES.map((item) => {
            const href = `/category/${item.slug}`;
            const active = pathname === href;

            return (
              <li key={item.slug} className="shrink-0">
                <Link
                  href={href}
                  className={`flex items-center gap-1.5 text-xs transition sm:text-sm ${
                    active
                      ? "font-bold text-green-700"
                      : "text-gray-700 hover:text-green-700"
                  }`}
                >
                  <span className="text-base leading-none">{item.icon}</span>
                  <span>{item.nameBn}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
};

const Navbar = () => {
  return (
    <Suspense fallback={<header className="min-h-[110px] border-b border-gray-200 bg-white" />}>
      <NavbarContent />
    </Suspense>
  );
};

export default Navbar;