"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { inr } from "@/lib/utils";

const axis = { fontSize: 12, fill: "#6b6f66" };

export function AreaTrend({ data, money = true, height = 240 }: { data: { label: string; value: number }[]; money?: boolean; height?: number }) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="swk-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#173D32" stopOpacity={0.22} />
              <stop offset="100%" stopColor="#173D32" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#e7e2d8" vertical={false} />
          <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} />
          <YAxis tick={axis} tickLine={false} axisLine={false} width={money ? 64 : 32} tickFormatter={(v) => (money ? inr(v) : String(v))} allowDecimals={false} />
          <Tooltip
            formatter={(v) => [money ? inr(Number(v)) : String(v), money ? "Sales" : "Count"]}
            contentStyle={{ borderRadius: 6, border: "1px solid #e2ddd2", fontSize: 13 }}
          />
          <Area type="monotone" dataKey="value" stroke="#173D32" strokeWidth={2} fill="url(#swk-area)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function Bars({ data, money = false, height = 220, color = "#B85C38" }: { data: { label: string; value: number }[]; money?: boolean; height?: number; color?: string }) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#e7e2d8" vertical={false} />
          <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} interval={0} />
          <YAxis tick={axis} tickLine={false} axisLine={false} width={money ? 64 : 32} tickFormatter={(v) => (money ? inr(v) : String(v))} allowDecimals={false} />
          <Tooltip formatter={(v) => [money ? inr(Number(v)) : String(v), ""]} contentStyle={{ borderRadius: 6, border: "1px solid #e2ddd2", fontSize: 13 }} />
          <Bar dataKey="value" fill={color} radius={[3, 3, 0, 0]} maxBarSize={42} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const splitColors = ["#173D32", "#C6A46A", "#B85C38"];

export function SplitDonut({ maker, pod, platform }: { maker: number; pod: number; platform: number }) {
  const data = [
    { name: "Makers", value: maker },
    { name: "Pods", value: pod },
    { name: "Swakriti", value: platform },
  ];
  const total = maker + pod + platform;
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="h-[170px] w-[170px] shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" innerRadius={52} outerRadius={80} paddingAngle={2} stroke="none">
              {data.map((d, i) => (
                <Cell key={d.name} fill={splitColors[i]} />
              ))}
            </Pie>
            <Tooltip formatter={(v) => inr(Number(v))} contentStyle={{ borderRadius: 6, border: "1px solid #e2ddd2", fontSize: 13 }} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="w-full space-y-2 text-sm">
        {data.map((d, i) => (
          <li key={d.name} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: splitColors[i] }} />
              {d.name}
            </span>
            <span className="tabular-nums">
              {inr(d.value)} <span className="text-muted">· {total ? Math.round((d.value / total) * 100) : 0}%</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
