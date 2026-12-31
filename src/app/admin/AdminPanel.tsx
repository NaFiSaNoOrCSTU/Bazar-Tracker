"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { API_BASE_URL } from "@/lib/api";
import { getAuthToken } from "@/lib/auth-token";
import { useProducts } from "@/context/ProductContext";
import ProductIcon from "@/components/ProductIcon";
import {
  CATEGORIES,
  DISTRICTS_BY_DIVISION,
  DIVISIONS,
  UNITS,
} from "@/lib/constants";
import {
  bnNumber as formatBnNumber,
  formatUpdatedAt,
  getLatestUpdatedAt,
} from "@/lib/format";
import toast from "react-hot-toast";

type MarketRow = {
  market: string;
  division: string;
  district: string;
  min: string;
  max: string;
};

type MarketData = {
  market: string;
  division: string;
  district?: string;
  min: number;
  max: number;
};

type AdminProduct = {
  id: number;
  slug: string;
  nameBn: string;
  category: string;
  categoryNameBn: string;
  categoryIcon: string;
  unit: string;
  image: string;
  today: number;
  yesterday: number;
  lastWeek?: number;
  lastMonth?: number;
  change?: {
    dir: "up" | "down" | "flat";
    pct: number;
  };
  markets?: MarketData[];
  updatedAt?: string;
};

type FormState = {
  nameBn: string;
  slug: string;
  category: string;
  unit: string;
  image: string;
  today: string;
  yesterday: string;
  lastWeek: string;
  lastMonth: string;
  markets: MarketRow[];
};

type ActiveTab = "list" | "form" | "import" | "reports";

type PriceReport = {
  id: string;
  userName: string;
  userEmail: string;
  productSlug: string;
  productNameBn: string;
  currentPrice: number;
  unit: string;
  market?: string;
  suggestedPrice?: number | null;
  note?: string;
  status: "pending" | "resolved" | "dismissed";
  createdAt: string;
  updatedAt?: string;
  resolvedBy?: string;
};

const API_BASE = API_BASE_URL;

const SAMPLE_JSON = JSON.stringify(
  [
    {
      slug: "miniket-chal",
      nameBn: "মিনিকেট চাল",
      category: "chal",
      categoryNameBn: "চাল",
      categoryIcon: "🍚",
      unit: "kg",
      image: "🍚",
      today: 78,
      yesterday: 75,
      lastWeek: 74,
      lastMonth: 72,
      markets: [
        { market: "কারওয়ান বাজার", division: "ঢাকা", district: "ঢাকা", min: 76, max: 80 },
        { market: "ওয়ারলেস বাজার", division: "চট্টগ্রাম", district: "চাঁদপুর", min: 75, max: 79 },
      ],
    },
  ],
  null,
  2
);

const createEmptyForm = (): FormState => ({
  nameBn: "",
  slug: "",
  category: "chal",
  unit: "kg",
  image: "🍚",
  today: "",
  yesterday: "",
  lastWeek: "",
  lastMonth: "",
  markets: [{ market: "", division: "ঢাকা", district: "ঢাকা", min: "", max: "" }],
});

const bnNumber = (value: number) => formatBnNumber(value, 2);

const getUnitLabel = (unit: string) =>
  UNITS.find((u) => u.value === unit)?.label || unit;

const calcChange = (today: number, yesterday: number) => {
  if (!Number.isFinite(today) || !Number.isFinite(yesterday) || yesterday <= 0) {
    return { dir: "flat" as const, pct: 0 };
  }
  const diff = today - yesterday;
  const pct = Number(((Math.abs(diff) / yesterday) * 100).toFixed(2));
  const dir = diff > 0 ? ("up" as const) : diff < 0 ? ("down" as const) : ("flat" as const);
  return { dir, pct };
};

const isAdminRole = (role: unknown) => {
  if (typeof role !== "string") return false;
  return role
    .split(",")
    .map((r) => r.trim())
    .includes("admin");
};

const AdminPanel = () => {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const { refreshProducts } = useProducts();

  const [activeTab, setActiveTab] = useState<ActiveTab>("list");
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [apiError, setApiError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(createEmptyForm);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AdminProduct | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [jsonText, setJsonText] = useState("");
  const [importing, setImporting] = useState(false);

  const [autoRefresh, setAutoRefresh] = useState(false);
  const [quickEditSlug, setQuickEditSlug] = useState<string | null>(null);
  const [quickPrice, setQuickPrice] = useState("");
  const [quickSaving, setQuickSaving] = useState(false);

  const [reports, setReports] = useState<PriceReport[]>([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [reportFilter, setReportFilter] = useState<"all" | "pending" | "resolved" | "dismissed">("all");
  const [updatingReportId, setUpdatingReportId] = useState<string | null>(null);

  const userRole = (session?.user as { role?: string } | undefined)?.role;
  const userIsAdmin = isAdminRole(userRole);

  useEffect(() => {
    if (!isPending && !session?.user) {
      toast.error("অ্যাডমিন প্যানেলে যেতে আগে সাইন ইন করুন।");
      router.push("/signin?callbackUrl=/admin");
    }
  }, [isPending, session, router]);

  const fetchProducts = useCallback(async (silent = false) => {
    if (!silent) {
      setLoadingList(true);
    }
    setApiError("");
    try {
      const res = await fetch(`${API_BASE}/api/products`, {
        cache: "no-store",
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody?.message || `API error (${res.status})`);
      }
      const data = (await res.json()) as AdminProduct[];
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "সার্ভার থেকে পণ্য লোড করা যায়নি।";
      setApiError(message);
      if (!silent) {
        setProducts([]);
      }
    } finally {
      if (!silent) {
        setLoadingList(false);
      }
    }
  }, []);

  const fetchReports = useCallback(async (silent = false) => {
    if (!silent) {
      setLoadingReports(true);
    }
    try {
      const token = await getAuthToken();
      const res = await fetch(`${API_BASE}/api/reports`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as PriceReport[];
      setReports(Array.isArray(data) ? data : []);
    } catch {
      // Non-fatal in background fetch
    } finally {
      if (!silent) {
        setLoadingReports(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!isPending && session?.user && userIsAdmin) {
      fetchProducts();
      void fetchReports();
    }
  }, [isPending, session, userIsAdmin, fetchProducts, fetchReports]);

  useEffect(() => {
    if (!autoRefresh || isPending || !session?.user || !userIsAdmin || quickEditSlug) {
      return;
    }

    const timer = setInterval(() => {
      void fetchProducts(true);
      void fetchReports(true);
    }, 30000);

    return () => clearInterval(timer);
  }, [autoRefresh, isPending, session, userIsAdmin, quickEditSlug, fetchProducts, fetchReports]);

  const pendingReportsCount = useMemo(
    () => reports.filter((r) => r.status === "pending").length,
    [reports]
  );

  const filteredReports = useMemo(() => {
    if (reportFilter === "all") return reports;
    return reports.filter((r) => r.status === reportFilter);
  }, [reports, reportFilter]);

  const handleUpdateReportStatus = async (
    id: string,
    status: "pending" | "resolved" | "dismissed"
  ) => {
    setUpdatingReportId(id);
    try {
      const token = await getAuthToken();
      const res = await fetch(`${API_BASE}/api/reports/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body?.message || "স্ট্যাটাস আপডেট করা যায়নি।");
      }
      setReports((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status } : r))
      );
      toast.success(
        status === "resolved"
          ? "রিপোর্ট সমাধান হয়েছে হিসেবে চিহ্নিত।"
          : status === "dismissed"
            ? "রিপোর্ট বাতিল করা হয়েছে।"
            : "রিপোর্ট আবার অপেক্ষমাণে রাখা হয়েছে।"
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "সমস্যা হয়েছে!");
    } finally {
      setUpdatingReportId(null);
    }
  };

  const handleDeleteReport = async (id: string) => {
    setUpdatingReportId(id);
    try {
      const token = await getAuthToken();
      const res = await fetch(`${API_BASE}/api/reports/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        throw new Error("রিপোর্ট মুছে ফেলা যায়নি।");
      }
      setReports((prev) => prev.filter((r) => r.id !== id));
      toast.success("রিপোর্ট মুছে ফেলা হয়েছে।");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "সমস্যা হয়েছে!");
    } finally {
      setUpdatingReportId(null);
    }
  };

  const handleStartQuickEdit = (product: AdminProduct) => {
    setQuickEditSlug(product.slug);
    setQuickPrice(String(product.today));
  };

  const handleCancelQuickEdit = () => {
    setQuickEditSlug(null);
    setQuickPrice("");
  };

  const handleSaveQuickPrice = async (product: AdminProduct) => {
    const trimmed = quickPrice.trim();
    const newPrice = Number(trimmed);

    if (!trimmed || !Number.isFinite(newPrice) || newPrice < 0) {
      toast.error("সঠিক আজকের দাম দিন।");
      return;
    }

    if (newPrice === product.today) {
      handleCancelQuickEdit();
      return;
    }

    setQuickSaving(true);
    try {
      const token = await getAuthToken();
      const res = await fetch(
        `${API_BASE}/api/products/${encodeURIComponent(product.slug)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ today: newPrice }),
        }
      );

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body?.message || "দাম আপডেট করা যায়নি।");
      }

      toast.success(`"${product.nameBn}" এর দাম আপডেট হয়েছে!`);
      handleCancelQuickEdit();
      await Promise.all([fetchProducts(true), refreshProducts()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "আপডেট ব্যর্থ!");
    } finally {
      setQuickSaving(false);
    }
  };

  const latestUpdatedAt = useMemo(
    () => getLatestUpdatedAt(products),
    [products]
  );

  const stats = useMemo(() => {
    let up = 0;
    let down = 0;
    let flat = 0;
    for (const p of products) {
      const dir = p.change?.dir ?? "flat";
      if (dir === "up") up++;
      else if (dir === "down") down++;
      else flat++;
    }
    return { total: products.length, up, down, flat };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat =
        categoryFilter === "all" ||
        p.category.toLowerCase() === categoryFilter.toLowerCase();
      const matchSearch =
        !q ||
        p.nameBn.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.categoryNameBn.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [products, searchTerm, categoryFilter]);

  const liveChange = useMemo(() => {
    const t = Number(form.today);
    const y = Number(form.yesterday);
    if (!form.today || !form.yesterday) return null;
    return calcChange(t, y);
  }, [form.today, form.yesterday]);

  const jsonValidation = useMemo(() => {
    const trimmed = jsonText.trim();
    if (!trimmed) return { valid: false, count: 0, error: "" };
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (!Array.isArray(parsed)) {
        return {
          valid: false,
          count: 0,
          error: "JSON অবশ্যই একটি array ([ ... ]) হতে হবে।",
        };
      }
      if (parsed.length === 0) {
        return {
          valid: false,
          count: 0,
          error: "অন্তত ১টি পণ্য থাকতে হবে।",
        };
      }
      return { valid: true, count: parsed.length, error: "" };
    } catch {
      return {
        valid: false,
        count: 0,
        error: "সঠিক JSON ফরম্যাট নয়।",
      };
    }
  }, [jsonText]);

  const handleOpenCreate = () => {
    setEditingSlug(null);
    setForm(createEmptyForm());
    setActiveTab("form");
  };

  const handleOpenEdit = (product: AdminProduct) => {
    setEditingSlug(product.slug);
    setForm({
      nameBn: product.nameBn,
      slug: product.slug,
      category: product.category,
      unit: product.unit,
      image: product.image || product.categoryIcon || "🛒",
      today: String(product.today),
      yesterday: String(product.yesterday),
      lastWeek: product.lastWeek !== undefined ? String(product.lastWeek) : "",
      lastMonth:
        product.lastMonth !== undefined ? String(product.lastMonth) : "",
      markets:
        product.markets && product.markets.length > 0
          ? product.markets.map((m) => ({
              market: m.market,
              division: m.division,
              district: m.district || "",
              min: String(m.min),
              max: String(m.max),
            }))
          : [{ market: "", division: "ঢাকা", district: "ঢাকা", min: "", max: "" }],
    });
    setActiveTab("form");
  };

  const handleCategoryChange = (slug: string) => {
    const selected = CATEGORIES.find((c) => c.slug === slug);
    setForm((prev) => ({
      ...prev,
      category: slug,
      image:
        !prev.image || CATEGORIES.some((c) => c.icon === prev.image)
          ? selected?.icon || prev.image
          : prev.image,
    }));
  };

  const updateMarketRow = (
    index: number,
    field: keyof MarketRow,
    value: string
  ) => {
    setForm((prev) => ({
      ...prev,
      markets: prev.markets.map((row, idx) => {
        if (idx !== index) return row;
        if (field === "division") {
          const defaultDistrict = DISTRICTS_BY_DIVISION[value]?.[0] || "";
          return { ...row, division: value, district: defaultDistrict };
        }
        return { ...row, [field]: value };
      }),
    }));
  };

  const addMarketRow = () => {
    setForm((prev) => ({
      ...prev,
      markets: [
        ...prev.markets,
        { market: "", division: "ঢাকা", district: "ঢাকা", min: "", max: "" },
      ],
    }));
  };

  const removeMarketRow = (index: number) => {
    setForm((prev) => ({
      ...prev,
      markets:
        prev.markets.length > 1
          ? prev.markets.filter((_, idx) => idx !== index)
          : [{ market: "", division: "ঢাকা", district: "ঢাকা", min: "", max: "" }],
    }));
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();

    const nameBn = form.nameBn.trim();
    const slug = form.slug.trim().toLowerCase();
    const today = Number(form.today);
    const yesterday =
      form.yesterday.trim() !== "" ? Number(form.yesterday) : today;

    if (!nameBn || !slug) {
      toast.error("পণ্যের বাংলা নাম এবং slug আবশ্যক।");
      return;
    }

    if (!Number.isFinite(today) || today < 0) {
      toast.error("সঠিক আজকের দাম দিন।");
      return;
    }

    if (!Number.isFinite(yesterday) || yesterday < 0) {
      toast.error("সঠিক গতকালের দাম দিন।");
      return;
    }

    const catObj = CATEGORIES.find((c) => c.slug === form.category);
    const markets = form.markets
      .filter((m) => m.market.trim())
      .map((m) => ({
        market: m.market.trim(),
        division: m.division,
        district: m.district.trim(),
        min: Number(m.min) || 0,
        max: Number(m.max) || Number(m.min) || 0,
      }));

    const payload: Record<string, unknown> = {
      nameBn,
      slug,
      category: form.category,
      categoryNameBn: catObj?.nameBn || form.category,
      categoryIcon: catObj?.icon || "🛒",
      unit: form.unit,
      image: form.image.trim() || catObj?.icon || "🛒",
      today,
      yesterday,
      markets,
    };

    if (form.lastWeek.trim() !== "") {
      payload.lastWeek = Number(form.lastWeek);
    } else if (editingSlug) {
      payload.lastWeek = null;
    }
    if (form.lastMonth.trim() !== "") {
      payload.lastMonth = Number(form.lastMonth);
    } else if (editingSlug) {
      payload.lastMonth = null;
    }

    setSubmitting(true);
    try {
      const token = await getAuthToken();
      const url = editingSlug
        ? `${API_BASE}/api/products/${encodeURIComponent(editingSlug)}`
        : `${API_BASE}/api/products`;
      const method = editingSlug ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body?.message || "পণ্য সংরক্ষণ করা যায়নি।");
      }

      toast.success(
        editingSlug
          ? "পণ্য সফলভাবে আপডেট হয়েছে!"
          : "নতুন পণ্য সফলভাবে যোগ হয়েছে!"
      );
      setEditingSlug(null);
      setForm(createEmptyForm());
      setActiveTab("list");
      await Promise.all([fetchProducts(), refreshProducts()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "সমস্যা হয়েছে!");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const token = await getAuthToken();
      const res = await fetch(
        `${API_BASE}/api/products/${encodeURIComponent(deleteTarget.slug)}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body?.message || "পণ্য মুছে ফেলা যায়নি।");
      }

      toast.success(`"${deleteTarget.nameBn}" মুছে ফেলা হয়েছে।`);
      setDeleteTarget(null);
      await Promise.all([fetchProducts(), refreshProducts()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "মুছে ফেলতে ব্যর্থ!");
    } finally {
      setDeleting(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setJsonText(text);
    } catch {
      toast.error("ফাইল পড়া যায়নি।");
    }
  };

  const handleBulkImport = async () => {
    if (!jsonValidation.valid) {
      toast.error(jsonValidation.error || "সঠিক JSON দিন।");
      return;
    }

    setImporting(true);
    try {
      const token = await getAuthToken();
      const parsed = JSON.parse(jsonText);

      const res = await fetch(`${API_BASE}/api/products/bulk`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(parsed),
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body?.message || "JSON ইমপোর্ট ব্যর্থ হয়েছে।");
      }

      toast.success(
        `ইমপোর্ট সম্পন্ন! নতুন: ${bnNumber(body.inserted ?? 0)}, আপডেট: ${bnNumber(
          body.updated ?? 0
        )}`
      );
      setJsonText("");
      setActiveTab("list");
      await Promise.all([fetchProducts(), refreshProducts()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "ইমপোর্ট ব্যর্থ!");
    } finally {
      setImporting(false);
    }
  };

  if (isPending) {
    return (
      <main className="min-h-screen bg-[#f0f5f0] px-4 py-8">
        <div className="mx-auto max-w-6xl animate-pulse space-y-4">
          <div className="h-16 rounded-2xl bg-white" />
          <div className="h-80 rounded-2xl bg-white" />
        </div>
      </main>
    );
  }

  if (!session?.user) {
    return null;
  }

  if (!userIsAdmin) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#f0f5f0] px-4 py-12">
        <div className="w-full max-w-lg rounded-2xl border border-[#e2eae3] bg-[#fbfdfb] p-6 text-center shadow-sm sm:p-8">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-2xl">
            🔒
          </div>
          <h1 className="text-xl font-bold text-[#1D271F]">
            অ্যাডমিন অ্যাক্সেস প্রয়োজন
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            আপনার অ্যাকাউন্ট (<span className="font-semibold">{session.user.email}</span>) এখনো অ্যাডমিন নয়।
          </p>
          <div className="mt-4 rounded-xl border border-[#e2eae3] bg-[#f3f8f4] p-4 text-left text-xs text-[#1D271F]">
            <p className="font-semibold">নিজেকে অ্যাডমিন করতে:</p>
            <p className="mt-1 text-gray-600">
              MongoDB-র <code className="rounded bg-white px-1 py-0.5">bazar-tracker</code> →{" "}
              <code className="rounded bg-white px-1 py-0.5">user</code> collection-এ আপনার ডকুমেন্টে{" "}
              <code className="rounded bg-white px-1 py-0.5">role: &quot;admin&quot;</code> সেট করে পুনরায় সাইন ইন করুন।
            </p>
          </div>
          <Link
            href="/"
            className="mt-6 inline-flex rounded-xl bg-[#058241] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#046e37]"
          >
            হোম পেজে ফিরে যান
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f0f5f0] px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Header */}
        <section className="flex flex-col justify-between gap-4 rounded-2xl border border-[#e2eae3] bg-[#fbfdfb] p-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold text-[#058241]">
              বাজার ট্রেকার · ম্যানেজমেন্ট
            </p>
            <h1 className="mt-0.5 text-2xl font-bold text-[#1D271F]">
              অ্যাডমিন প্যানেল
            </h1>
            <p className="mt-1 text-xs text-[#778078]">
              API সার্ভার: <code className="rounded bg-[#eef4ef] px-1.5 py-0.5">{API_BASE}</code>
              {latestUpdatedAt && formatUpdatedAt(latestUpdatedAt) && (
                <span className="ml-2 inline-block font-medium text-[#058241]">
                  · সর্বশেষ আপডেট: {formatUpdatedAt(latestUpdatedAt)}
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoRefresh((prev) => !prev)}
              aria-pressed={autoRefresh}
              className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                autoRefresh
                  ? "border-[#058241] bg-[#edf6ef] text-[#058241]"
                  : "border-[#d6e2d8] bg-white text-[#1D271F] hover:bg-[#f3f8f4]"
              }`}
            >
              {autoRefresh ? "● অটো-রিফ্রেশ চালু (৩০ সে.)" : "অটো-রিফ্রেশ বন্ধ"}
            </button>
            <button
              type="button"
              onClick={() => void fetchProducts()}
              className="rounded-xl border border-[#d6e2d8] bg-white px-4 py-2 text-xs font-semibold text-[#1D271F] transition hover:bg-[#f3f8f4]"
            >
              রিফ্রেশ
            </button>
            <button
              type="button"
              onClick={handleOpenCreate}
              className="rounded-xl bg-[#058241] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#046e37]"
            >
              + নতুন পণ্য যোগ করুন
            </button>
          </div>
        </section>

        {/* Stats */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-[#e2eae3] bg-[#fbfdfb] p-4">
            <p className="text-xs text-[#778078]">মোট পণ্য</p>
            <p className="mt-1 text-2xl font-bold text-[#1D271F]">
              {bnNumber(stats.total)}
            </p>
          </div>
          <div className="rounded-xl border border-[#e2eae3] bg-[#fbfdfb] p-4">
            <p className="text-xs text-[#778078]">দাম বেড়েছে</p>
            <p className="mt-1 text-2xl font-bold text-[#D03739]">
              ▲ {bnNumber(stats.up)}
            </p>
          </div>
          <div className="rounded-xl border border-[#e2eae3] bg-[#fbfdfb] p-4">
            <p className="text-xs text-[#778078]">দাম কমেছে</p>
            <p className="mt-1 text-2xl font-bold text-[#199653]">
              ▼ {bnNumber(stats.down)}
            </p>
          </div>
          <div className="rounded-xl border border-[#e2eae3] bg-[#fbfdfb] p-4">
            <p className="text-xs text-[#778078]">অপরিবর্তিত</p>
            <p className="mt-1 text-2xl font-bold text-[#68736a]">
              — {bnNumber(stats.flat)}
            </p>
          </div>
        </section>

        {/* API warning */}
        {apiError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            <span className="font-semibold">সার্ভার সংযোগ সমস্যা:</span> {apiError} —{" "}
            <code className="rounded bg-white px-1 py-0.5">BTT-S</code> চালু এবং{" "}
            <code className="rounded bg-white px-1 py-0.5">MONGODB_URL</code> সেট করা আছে কি না চেক করুন।
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("list")}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === "list"
                ? "bg-[#058241] text-white"
                : "border border-[#e2eae3] bg-[#fbfdfb] text-[#1D271F] hover:bg-white"
            }`}
          >
            পণ্য তালিকা ({bnNumber(products.length)})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("form")}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === "form"
                ? "bg-[#058241] text-white"
                : "border border-[#e2eae3] bg-[#fbfdfb] text-[#1D271F] hover:bg-white"
            }`}
          >
            {editingSlug ? "পণ্য এডিট" : "নতুন পণ্য যোগ"}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("import")}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === "import"
                ? "bg-[#058241] text-white"
                : "border border-[#e2eae3] bg-[#fbfdfb] text-[#1D271F] hover:bg-white"
            }`}
          >
            JSON ইমপোর্ট
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("reports");
              void fetchReports(true);
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === "reports"
                ? "bg-[#058241] text-white"
                : "border border-[#e2eae3] bg-[#fbfdfb] text-[#1D271F] hover:bg-white"
            }`}
          >
            রিপোর্টসমূহ ({bnNumber(reports.length)})
            {pendingReportsCount > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  activeTab === "reports"
                    ? "bg-white text-[#D03739]"
                    : "bg-[#D03739] text-white"
                }`}
              >
                {bnNumber(pendingReportsCount)}
              </span>
            )}
          </button>
        </div>

        {/* LIST TAB */}
        {activeTab === "list" && (
          <section className="rounded-2xl border border-[#e2eae3] bg-[#fbfdfb] p-4 sm:p-5">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="পণ্যের নাম বা slug লিখে খুঁজুন..."
                className="w-full rounded-xl border border-[#d6e2d8] bg-white px-3.5 py-2 text-sm text-[#1D271F] placeholder:text-gray-400 outline-none focus:border-[#058241] sm:max-w-xs"
              />

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-xl border border-[#d6e2d8] bg-white px-3.5 py-2 text-sm text-[#1D271F] outline-none focus:border-[#058241]"
              >
                <option value="all">সব ক্যাটাগরি</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat.slug} value={cat.slug}>
                    {cat.icon} {cat.nameBn}
                  </option>
                ))}
              </select>
            </div>

            {loadingList ? (
              <div className="space-y-2 py-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-12 animate-pulse rounded-xl bg-[#eef4ef]"
                  />
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#cfdcd1] py-12 text-center">
                <p className="text-3xl" aria-hidden="true">
                  📦
                </p>
                <p className="mt-2 text-sm font-semibold text-[#1D271F]">
                  কোনো পণ্য পাওয়া যায়নি
                </p>
                <p className="mt-1 text-xs text-[#778078]">
                  &quot;নতুন পণ্য যোগ&quot; অথবা &quot;JSON ইমপোর্ট&quot; ব্যবহার করে ডেটা যোগ করুন।
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#e2eae3] text-xs text-[#778078]">
                      <th className="py-2.5 pr-3 font-semibold">পণ্য</th>
                      <th className="px-3 py-2.5 font-semibold">ক্যাটাগরি</th>
                      <th className="px-3 py-2.5 font-semibold">আজকের দাম</th>
                      <th className="px-3 py-2.5 font-semibold">গতকাল</th>
                      <th className="px-3 py-2.5 font-semibold">পরিবর্তন</th>
                      <th className="px-3 py-2.5 font-semibold">বাজার</th>
                      <th className="px-3 py-2.5 font-semibold">আপডেট</th>
                      <th className="py-2.5 pl-3 text-right font-semibold">
                        অ্যাকশন
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef3ee]">
                    {filteredProducts.map((product) => {
                      const dir = product.change?.dir ?? "flat";
                      const pct = Math.abs(product.change?.pct ?? 0);
                      return (
                        <tr key={product.slug} className="hover:bg-[#f4f9f5]">
                          <td className="py-3 pr-3">
                            <div className="flex items-center gap-2.5">
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#eef4ef] text-lg">
                                <ProductIcon
                                  image={product.image}
                                  categoryIcon={product.categoryIcon}
                                  size={24}
                                  imgClassName="h-6 w-6 object-contain"
                                />
                              </span>
                              <div>
                                <p className="font-semibold text-[#1D271F]">
                                  {product.nameBn}
                                </p>
                                <p className="text-[11px] text-[#778078]">
                                  {product.slug}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3 text-xs text-[#1D271F]">
                            {product.categoryIcon} {product.categoryNameBn}
                          </td>
                          <td className="px-3 py-3">
                            {quickEditSlug === product.slug ? (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  step="any"
                                  min="0"
                                  autoFocus
                                  disabled={quickSaving}
                                  value={quickPrice}
                                  onChange={(e) => setQuickPrice(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      void handleSaveQuickPrice(product);
                                    } else if (e.key === "Escape") {
                                      handleCancelQuickEdit();
                                    }
                                  }}
                                  aria-label={`${product.nameBn} এর নতুন দাম`}
                                  className="w-20 rounded-lg border border-[#058241] bg-white px-2 py-1 text-xs font-bold text-[#1D271F] outline-none"
                                />
                                <button
                                  type="button"
                                  disabled={quickSaving}
                                  onClick={() => void handleSaveQuickPrice(product)}
                                  title="সংরক্ষণ করুন"
                                  className="rounded-md bg-[#058241] px-2 py-1 text-xs font-bold text-white hover:bg-[#046e37] disabled:opacity-60"
                                >
                                  {quickSaving ? "…" : "✓"}
                                </button>
                                <button
                                  type="button"
                                  disabled={quickSaving}
                                  onClick={handleCancelQuickEdit}
                                  title="বাতিল"
                                  className="rounded-md border border-[#d6e2d8] bg-white px-2 py-1 text-xs font-semibold text-[#5C695F] hover:bg-[#f3f8f4]"
                                >
                                  ×
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleStartQuickEdit(product)}
                                title="দ্রুত আজকের দাম পরিবর্তন করুন"
                                className="group inline-flex items-center gap-1.5 rounded-lg px-1.5 py-0.5 font-bold text-[#1D271F] transition hover:bg-[#e6f3ea]"
                              >
                                <span>
                                  ৳ {bnNumber(product.today)}{" "}
                                  <span className="text-[11px] font-normal text-[#778078]">
                                    /{getUnitLabel(product.unit)}
                                  </span>
                                </span>
                                <span
                                  className="text-[10px] text-[#058241] opacity-60 transition group-hover:opacity-100"
                                  aria-hidden="true"
                                >
                                  ✎
                                </span>
                              </button>
                            )}
                          </td>
                          <td className="px-3 py-3 text-xs text-[#778078]">
                            ৳ {bnNumber(product.yesterday)}
                          </td>
                          <td className="px-3 py-3">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                dir === "up"
                                  ? "bg-[#fdf0ef] text-[#dc4843]"
                                  : dir === "down"
                                    ? "bg-[#edf6ef] text-[#199653]"
                                    : "bg-[#edf2ed] text-[#68736a]"
                              }`}
                            >
                              {dir === "up" ? "▲" : dir === "down" ? "▼" : "—"}{" "}
                              {bnNumber(pct)}%
                            </span>
                          </td>
                          <td className="px-3 py-3 text-xs text-[#778078]">
                            {bnNumber(product.markets?.length ?? 0)}টি
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap text-[11px] text-[#5C695F]">
                            {formatUpdatedAt(product.updatedAt) || "—"}
                          </td>
                          <td className="py-3 pl-3 text-right">
                            <div className="inline-flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(product)}
                                className="rounded-lg border border-[#d6e2d8] bg-white px-2.5 py-1 text-xs font-semibold text-[#1D271F] transition hover:bg-[#eef4ef]"
                              >
                                এডিট
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(product)}
                                className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 transition hover:bg-red-100"
                              >
                                মুছুন
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* FORM TAB */}
        {activeTab === "form" && (
          <section className="rounded-2xl border border-[#e2eae3] bg-[#fbfdfb] p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#1D271F]">
                {editingSlug ? `পণ্য এডিট: ${editingSlug}` : "নতুন পণ্য যোগ করুন"}
              </h2>
              {editingSlug && (
                <button
                  type="button"
                  onClick={handleOpenCreate}
                  className="text-xs font-semibold text-[#058241] hover:underline"
                >
                  + নতুন ফর্ম খুলুন
                </button>
              )}
            </div>

            <form onSubmit={handleSubmitForm} className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1D271F]">
                    পণ্যের বাংলা নাম *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.nameBn}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, nameBn: e.target.value }))
                    }
                    placeholder="যেমন: মিনিকেট চাল"
                    className="w-full rounded-xl border border-[#d6e2d8] bg-white px-3.5 py-2.5 text-sm text-[#1D271F] placeholder:text-gray-400 outline-none focus:border-[#058241]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1D271F]">
                    Slug (ইংরেজি, ইউনিক) *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.slug}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, slug: e.target.value }))
                    }
                    placeholder="যেমন: miniket-chal"
                    className="w-full rounded-xl border border-[#d6e2d8] bg-white px-3.5 py-2.5 text-sm text-[#1D271F] placeholder:text-gray-400 outline-none focus:border-[#058241]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1D271F]">
                    ক্যাটাগরি *
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    className="w-full rounded-xl border border-[#d6e2d8] bg-white px-3.5 py-2.5 text-sm text-[#1D271F] placeholder:text-gray-400 outline-none focus:border-[#058241]"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat.slug} value={cat.slug}>
                        {cat.icon} {cat.nameBn}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#1D271F]">
                      একক (Unit) *
                    </label>
                    <select
                      value={form.unit}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, unit: e.target.value }))
                      }
                      className="w-full rounded-xl border border-[#d6e2d8] bg-white px-3 py-2.5 text-sm text-[#1D271F] placeholder:text-gray-400 outline-none focus:border-[#058241]"
                    >
                      {UNITS.map((u) => (
                        <option key={u.value} value={u.value}>
                          {u.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#1D271F]">
                      আইকন / ইমোজি
                    </label>
                    <input
                      type="text"
                      value={form.image}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, image: e.target.value }))
                      }
                      placeholder="🍚 বা image URL"
                      className="w-full rounded-xl border border-[#d6e2d8] bg-white px-3 py-2.5 text-sm text-[#1D271F] placeholder:text-gray-400 outline-none focus:border-[#058241]"
                    />
                  </div>
                </div>
              </div>

              {/* Prices */}
              <div className="rounded-xl border border-[#e2eae3] bg-[#f4f9f5] p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#1D271F]">
                    দামের তথ্য (টাকা)
                  </p>
                  {liveChange && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        liveChange.dir === "up"
                          ? "bg-[#fdf0ef] text-[#dc4843]"
                          : liveChange.dir === "down"
                            ? "bg-[#edf6ef] text-[#199653]"
                            : "bg-[#edf2ed] text-[#68736a]"
                      }`}
                    >
                      অটো হিসাব:{" "}
                      {liveChange.dir === "up"
                        ? "▲"
                        : liveChange.dir === "down"
                          ? "▼"
                          : "—"}{" "}
                      {bnNumber(liveChange.pct)}%
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#1D271F]">
                      আজকের দাম *
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      required
                      value={form.today}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, today: e.target.value }))
                      }
                      placeholder="78"
                      className="w-full rounded-xl border border-[#d6e2d8] bg-white px-3 py-2 text-sm text-[#1D271F] placeholder:text-gray-400 outline-none focus:border-[#058241]"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#1D271F]">
                      গতকালের দাম *
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      required
                      value={form.yesterday}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          yesterday: e.target.value,
                        }))
                      }
                      placeholder="75"
                      className="w-full rounded-xl border border-[#d6e2d8] bg-white px-3 py-2 text-sm text-[#1D271F] placeholder:text-gray-400 outline-none focus:border-[#058241]"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#778078]">
                      গত সপ্তাহ (ঐচ্ছিক)
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={form.lastWeek}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          lastWeek: e.target.value,
                        }))
                      }
                      placeholder="74"
                      className="w-full rounded-xl border border-[#d6e2d8] bg-white px-3 py-2 text-sm text-[#1D271F] placeholder:text-gray-400 outline-none focus:border-[#058241]"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#778078]">
                      গত মাস (ঐচ্ছিক)
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={form.lastMonth}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          lastMonth: e.target.value,
                        }))
                      }
                      placeholder="72"
                      className="w-full rounded-xl border border-[#d6e2d8] bg-white px-3 py-2 text-sm text-[#1D271F] placeholder:text-gray-400 outline-none focus:border-[#058241]"
                    />
                  </div>
                </div>
              </div>

              {/* Markets */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-[#1D271F]">
                    বাজারভিত্তিক দাম (Markets)
                  </p>
                  <button
                    type="button"
                    onClick={addMarketRow}
                    className="rounded-lg border border-[#058241] px-2.5 py-1 text-xs font-semibold text-[#058241] transition hover:bg-[#edf6ef]"
                  >
                    + বাজার যোগ করুন
                  </button>
                </div>

                {form.markets.map((row, idx) => {
                  const districts = DISTRICTS_BY_DIVISION[row.division] || [];
                  return (
                    <div
                      key={idx}
                      className="grid grid-cols-1 gap-2 rounded-xl border border-[#e2eae3] bg-white p-3 sm:grid-cols-12 sm:items-center"
                    >
                      <input
                        type="text"
                        value={row.market}
                        onChange={(e) =>
                          updateMarketRow(idx, "market", e.target.value)
                        }
                        placeholder="বাজারের নাম (যেমন: ওয়ারলেস বাজার)"
                        className="rounded-lg border border-[#d6e2d8] bg-white px-3 py-2 text-xs text-[#1D271F] placeholder:text-gray-400 outline-none focus:border-[#058241] sm:col-span-3"
                      />
                      <select
                        value={row.division}
                        onChange={(e) =>
                          updateMarketRow(idx, "division", e.target.value)
                        }
                        aria-label="বিভাগ"
                        className="rounded-lg border border-[#d6e2d8] bg-white px-2.5 py-2 text-xs text-[#1D271F] outline-none focus:border-[#058241] sm:col-span-2"
                      >
                        {DIVISIONS.map((div) => (
                          <option key={div} value={div}>
                            {div}
                          </option>
                        ))}
                      </select>
                      <select
                        value={row.district}
                        onChange={(e) =>
                          updateMarketRow(idx, "district", e.target.value)
                        }
                        aria-label="জেলা"
                        className="rounded-lg border border-[#d6e2d8] bg-white px-2.5 py-2 text-xs text-[#1D271F] outline-none focus:border-[#058241] sm:col-span-2"
                      >
                        <option value="">জেলা নির্বাচন</option>
                        {districts.map((dist) => (
                          <option key={dist} value={dist}>
                            {dist}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={row.min}
                        onChange={(e) =>
                          updateMarketRow(idx, "min", e.target.value)
                        }
                        placeholder="সর্বনিম্ন"
                        className="rounded-lg border border-[#d6e2d8] bg-white px-3 py-2 text-xs text-[#1D271F] placeholder:text-gray-400 outline-none focus:border-[#058241] sm:col-span-2"
                      />
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={row.max}
                        onChange={(e) =>
                          updateMarketRow(idx, "max", e.target.value)
                        }
                        placeholder="সর্বোচ্চ"
                        className="rounded-lg border border-[#d6e2d8] bg-white px-3 py-2 text-xs text-[#1D271F] placeholder:text-gray-400 outline-none focus:border-[#058241] sm:col-span-2"
                      />
                      <button
                        type="button"
                        onClick={() => removeMarketRow(idx)}
                        className="rounded-lg bg-red-50 px-2 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 sm:col-span-1"
                      >
                        ×
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-[#058241] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#046e37] disabled:opacity-60"
                >
                  {submitting
                    ? "সংরক্ষণ হচ্ছে..."
                    : editingSlug
                      ? "আপডেট সংরক্ষণ করুন"
                      : "পণ্য যোগ করুন"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingSlug(null);
                    setForm(createEmptyForm());
                    setActiveTab("list");
                  }}
                  className="rounded-xl border border-[#d6e2d8] bg-white px-5 py-2.5 text-sm font-semibold text-[#1D271F] hover:bg-[#f3f8f4]"
                >
                  বাতিল
                </button>
              </div>
            </form>
          </section>
        )}

        {/* JSON BULK IMPORT TAB */}
        {activeTab === "import" && (
          <section className="rounded-2xl border border-[#e2eae3] bg-[#fbfdfb] p-5 sm:p-6">
            <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-bold text-[#1D271F]">
                  JSON বাল্ক ইমপোর্ট
                </h2>
                <p className="text-xs text-[#778078]">
                  একসাথে অনেক পণ্য আপলোড করুন অথবা একই <code className="rounded bg-[#eef4ef] px-1">slug</code> দিয়ে দাম আপডেট করুন।
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setJsonText(SAMPLE_JSON)}
                  className="rounded-xl border border-[#d6e2d8] bg-white px-3 py-1.5 text-xs font-semibold text-[#1D271F] hover:bg-[#f3f8f4]"
                >
                  নমুনা JSON লোড করুন
                </button>
                <label className="cursor-pointer rounded-xl border border-[#058241] bg-[#edf6ef] px-3 py-1.5 text-xs font-semibold text-[#058241] hover:bg-[#e1f1e5]">
                  .json ফাইল বেছে নিন
                  <input
                    type="file"
                    accept="application/json,.json"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <textarea
              rows={12}
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              placeholder='[{"slug": "miniket-chal", "nameBn": "মিনিকেট চাল", "category": "chal", "unit": "kg", "today": 78, "yesterday": 75, "markets": []}]'
              className="w-full rounded-xl border border-[#d6e2d8] bg-white p-3.5 font-mono text-xs text-[#1D271F] placeholder:text-gray-400 outline-none focus:border-[#058241]"
            />

            <div className="mt-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="text-xs">
                {jsonValidation.error ? (
                  <span className="font-semibold text-red-600">
                    {jsonValidation.error}
                  </span>
                ) : jsonValidation.valid ? (
                  <span className="font-semibold text-[#058241]">
                    ✅ সঠিক JSON — {bnNumber(jsonValidation.count)}টি পণ্য ইমপোর্ট করার জন্য প্রস্তুত।
                  </span>
                ) : (
                  <span className="text-[#778078]">
                    উপরে JSON array পেস্ট করুন অথবা ফাইল আপলোড করুন।
                  </span>
                )}
              </div>

              <button
                type="button"
                disabled={!jsonValidation.valid || importing}
                onClick={handleBulkImport}
                className="rounded-xl bg-[#058241] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#046e37] disabled:opacity-50"
              >
                {importing ? "ইমপোর্ট হচ্ছে..." : "MongoDB-তে ইমপোর্ট করুন"}
              </button>
            </div>
          </section>
        )}

        {/* REPORTS TAB */}
        {activeTab === "reports" && (
          <section className="rounded-2xl border border-[#e2eae3] bg-[#fbfdfb] p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#1D271F]">
                  ভুল দামের রিপোর্টসমূহ
                </h2>
                <p className="text-xs text-[#778078]">
                  ব্যবহারকারীদের পাঠানো ভুল দামের রিপোর্ট যাচাই করে সমাধান বা বাতিল করুন।
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "all", label: "সব" },
                    { id: "pending", label: "অপেক্ষমাণ" },
                    { id: "resolved", label: "সমাধান" },
                    { id: "dismissed", label: "বাতিল" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setReportFilter(item.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      reportFilter === item.id
                        ? "bg-[#058241] text-white"
                        : "border border-[#d6e2d8] bg-white text-[#1D271F] hover:bg-[#eef4ef]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {loadingReports ? (
              <div className="space-y-2 py-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-20 animate-pulse rounded-xl bg-[#eef4ef]"
                  />
                ))}
              </div>
            ) : filteredReports.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#cfdcd1] py-12 text-center">
                <p className="text-3xl" aria-hidden="true">
                  ✅
                </p>
                <p className="mt-2 text-sm font-semibold text-[#1D271F]">
                  কোনো রিপোর্ট পাওয়া যায়নি
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredReports.map((report) => {
                  const busy = updatingReportId === report.id;
                  return (
                    <div
                      key={report.id}
                      className="rounded-xl border border-[#e2eae3] bg-white p-4"
                    >
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={`/product/${report.productSlug}`}
                              className="text-sm font-bold text-[#1D271F] hover:text-[#058241]"
                            >
                              {report.productNameBn}
                            </Link>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                report.status === "pending"
                                  ? "bg-[#fef6e7] text-[#b46b0a]"
                                  : report.status === "resolved"
                                    ? "bg-[#edf6ef] text-[#058241]"
                                    : "bg-[#f3f4f6] text-[#5C695F]"
                              }`}
                            >
                              {report.status === "pending"
                                ? "অপেক্ষমাণ"
                                : report.status === "resolved"
                                  ? "সমাধান হয়েছে"
                                  : "বাতিল"}
                            </span>
                          </div>

                          <p className="mt-1 text-xs text-[#5C695F]">
                            বর্তমান দাম:{" "}
                            <span className="font-semibold text-[#1D271F]">
                              ৳ {bnNumber(report.currentPrice)}
                            </span>
                            {report.suggestedPrice !== null &&
                              report.suggestedPrice !== undefined && (
                                <>
                                  {" "}
                                  → প্রস্তাবিত:{" "}
                                  <span className="font-bold text-[#D03739]">
                                    ৳ {bnNumber(report.suggestedPrice)}
                                  </span>
                                </>
                              )}
                            {report.market ? ` · বাজার: ${report.market}` : ""}
                          </p>

                          {report.note && (
                            <p className="mt-1.5 rounded-lg bg-[#f4f9f5] px-3 py-2 text-xs text-[#1D271F]">
                              &ldquo;{report.note}&rdquo;
                            </p>
                          )}

                          <p className="mt-1.5 text-[11px] text-[#778078]">
                            রিপোর্টার: {report.userName} ({report.userEmail || "N/A"}) ·{" "}
                            {formatUpdatedAt(report.createdAt)}
                          </p>
                        </div>

                        <div className="flex shrink-0 flex-wrap gap-1.5">
                          {report.status !== "resolved" && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                void handleUpdateReportStatus(report.id, "resolved")
                              }
                              className="rounded-lg bg-[#058241] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#046e37] disabled:opacity-50"
                            >
                              সমাধান
                            </button>
                          )}
                          {report.status !== "dismissed" && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                void handleUpdateReportStatus(report.id, "dismissed")
                              }
                              className="rounded-lg border border-[#d6e2d8] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1D271F] transition hover:bg-[#f3f8f4] disabled:opacity-50"
                            >
                              বাতিল
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleDeleteReport(report.id)}
                            className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                          >
                            মুছুন
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>

      {/* Delete confirmation modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[#e2eae3] bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-[#1D271F]">
              পণ্য মুছে ফেলবেন?
            </h3>
            <p className="mt-2 text-sm text-gray-600">
              আপনি কি নিশ্চিত যে{" "}
              <span className="font-semibold text-[#1D271F]">
                {deleteTarget.nameBn}
              </span>{" "}
              ({deleteTarget.slug}) মুছে ফেলতে চান?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                বাতিল
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? "মুছছে..." : "হ্যাঁ, মুছুন"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default AdminPanel;
