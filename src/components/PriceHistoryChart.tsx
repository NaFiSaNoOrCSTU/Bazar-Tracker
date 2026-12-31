"use client";

import React, { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { bnNumber, getUnit } from "@/lib/format";

export type PriceHistoryPoint = {
  date: string;
  price: number;
};

type PriceHistoryChartProps = {
  unit: string;
  today: number;
  yesterday: number;
  lastWeek?: number;
  lastMonth?: number;
  priceHistory?: PriceHistoryPoint[];
};

type ChartDatum = {
  label: string;
  price: number;
};

type ChartMode = "summary" | "daily";

function formatShortDate(dateKey: string): string {
  const parsed = new Date(`${dateKey}T00:00:00+06:00`);
  if (Number.isNaN(parsed.getTime())) return dateKey;
  return new Intl.DateTimeFormat("bn-BD", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Dhaka",
  }).format(parsed);
}

const PriceHistoryChart = ({
  unit,
  today,
  yesterday,
  lastWeek,
  lastMonth,
  priceHistory,
}: PriceHistoryChartProps) => {
  const dailyData = useMemo<ChartDatum[]>(() => {
    if (!Array.isArray(priceHistory) || priceHistory.length < 2) return [];
    return [...priceHistory]
      .filter(
        (entry) =>
          entry &&
          typeof entry.date === "string" &&
          typeof entry.price === "number" &&
          Number.isFinite(entry.price)
      )
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((entry) => ({
        label: formatShortDate(entry.date),
        price: entry.price,
      }));
  }, [priceHistory]);

  const summaryData = useMemo<ChartDatum[]>(() => {
    const points: ChartDatum[] = [];
    if (lastMonth !== undefined && Number.isFinite(lastMonth)) {
      points.push({ label: "গত মাস", price: lastMonth });
    }
    if (lastWeek !== undefined && Number.isFinite(lastWeek)) {
      points.push({ label: "গত সপ্তাহ", price: lastWeek });
    }
    if (Number.isFinite(yesterday)) {
      points.push({ label: "গতকাল", price: yesterday });
    }
    if (Number.isFinite(today)) {
      points.push({ label: "আজ", price: today });
    }
    return points;
  }, [lastMonth, lastWeek, yesterday, today]);

  const hasBoth = dailyData.length >= 2 && summaryData.length >= 2;
  const defaultMode: ChartMode = dailyData.length >= 2 ? "daily" : "summary";
  const [selectedMode, setSelectedMode] = useState<ChartMode | null>(null);
  const mode: ChartMode = hasBoth ? (selectedMode ?? defaultMode) : defaultMode;

  const data = mode === "daily" ? dailyData : summaryData;

  if (data.length < 2) {
    return null;
  }

  const prices = data.map((d) => d.price);
  const minVal = Math.min(...prices);
  const maxVal = Math.max(...prices);
  const padding = Math.max(2, Math.ceil((maxVal - minVal) * 0.25));
  const yMin = Math.max(0, minVal - padding);
  const yMax = maxVal + padding;
  const unitLabel = getUnit(unit);

  return (
    <div className="mt-4 rounded-2xl border border-[#e2eae3] bg-[#ffffff] p-3.5 sm:p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-[#1D271F]">
            দামের ইতিহাস (চার্ট)
          </h3>
          <p className="text-xs text-[#5C695F]">
            {mode === "daily"
              ? `শেষ ${bnNumber(data.length)} দিনের রেকর্ডকৃত দাম (প্রতি ${unitLabel})`
              : `তুলনামূলক দামের পরিবর্তন (প্রতি ${unitLabel})`}
          </p>
        </div>

        {hasBoth && (
          <div className="inline-flex rounded-lg border border-[#d6e2d8] bg-[#f4f9f5] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setSelectedMode("daily")}
              className={`rounded-md px-2.5 py-1 font-semibold transition ${
                mode === "daily"
                  ? "bg-[#058241] text-white"
                  : "text-[#1D271F] hover:text-[#058241]"
              }`}
            >
              দৈনিক
            </button>
            <button
              type="button"
              onClick={() => setSelectedMode("summary")}
              className={`rounded-md px-2.5 py-1 font-semibold transition ${
                mode === "summary"
                  ? "bg-[#058241] text-white"
                  : "text-[#1D271F] hover:text-[#058241]"
              }`}
            >
              সংক্ষিপ্ত
            </button>
          </div>
        )}
      </div>

      <div className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 10, right: 16, left: -8, bottom: 0 }}
          >
            <defs>
              <linearGradient id="btPriceFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#058241" stopOpacity={0.22} />
                <stop offset="95%" stopColor="#058241" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#e2eae3"
              vertical={false}
            />
            <XAxis
              dataKey="label"
              tick={{ fill: "#5C695F", fontSize: 12 }}
              axisLine={{ stroke: "#dce5dd" }}
              tickLine={false}
            />
            <YAxis
              domain={[yMin, yMax]}
              tickFormatter={(value: number) => bnNumber(value, 0)}
              tick={{ fill: "#5C695F", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              width={48}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#1D271F",
                border: "none",
                borderRadius: "10px",
                color: "#ffffff",
                fontSize: "12px",
                padding: "8px 12px",
              }}
              labelStyle={{ color: "#9CE2B8", marginBottom: "2px" }}
              itemStyle={{ color: "#ffffff", fontWeight: 600 }}
              formatter={(value) => {
                const numeric = typeof value === "number" ? value : Number(value);
                return [
                  `৳ ${bnNumber(numeric, 2)} / ${unitLabel}`,
                  "দাম",
                ];
              }}
            />
            <Area
              type="monotone"
              dataKey="price"
              stroke="#058241"
              strokeWidth={2.5}
              fill="url(#btPriceFill)"
              dot={{ r: 4, fill: "#058241", stroke: "#ffffff", strokeWidth: 2 }}
              activeDot={{ r: 6, fill: "#046e37", stroke: "#ffffff", strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default PriceHistoryChart;
