"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { API_BASE_URL } from "@/lib/api";
import { getLatestUpdatedAt } from "@/lib/format";

export type Product = {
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
  change: {
    dir: "up" | "down" | "flat";
    pct: number;
  };
  updatedAt?: string;
};

type ProductContextType = {
  products: Product[];
  loading: boolean;
  error: string;
  lastUpdated: string;
  refreshProducts: () => Promise<void>;
};

const ProductContext = createContext<ProductContextType | undefined>(undefined);

const API_URL = `${API_BASE_URL}/api/products`;

export const ProductProvider = ({ children }: { children: ReactNode }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refreshProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(API_URL, {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("API request failed");
      }

      const data: unknown = await response.json();

      if (!Array.isArray(data)) {
        throw new Error("Invalid API response");
      }

      const validProducts = data.filter(
        (item): item is Product =>
          item !== null &&
          typeof item === "object" &&
          typeof item.id === "number" &&
          typeof item.nameBn === "string" &&
          typeof item.today === "number"
      );

      setProducts(validProducts);
    } catch {
      setError("পণ্যের তথ্য লোড করা যায়নি।");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProducts();
  }, [refreshProducts]);

  const lastUpdated = useMemo(
    () => getLatestUpdatedAt(products),
    [products]
  );

  return (
    <ProductContext.Provider
      value={{
        products,
        loading,
        error,
        lastUpdated,
        refreshProducts,
      }}
    >
      {children}
    </ProductContext.Provider>
  );
};

export const useProducts = () => {
  const context = useContext(ProductContext);

  if (!context) {
    throw new Error("useProducts must be used inside ProductProvider");
  }

  return context;
};