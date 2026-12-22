"use client";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export default function MonthChart({ data, currency }: { data: { label: string; revenue: number; expenses: number }[]; currency: string }) {
  return (
    <div className="mt-3 h-56 w-full" role="img" aria-label={`Revenue and expenses by month in ${currency}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "var(--mut)", fontSize: 12 }} />
          <YAxis tickLine={false} axisLine={false} tick={{ fill: "var(--mut)", fontSize: 12 }} tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))} />
          <Tooltip cursor={{ fill: "var(--bg)" }} contentStyle={{ background: "var(--sf)", border: "1px solid var(--line)", borderRadius: 10, fontSize: 12, color: "var(--ink)" }} formatter={(v: any) => Number(v).toLocaleString()} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="revenue" name="Revenue" fill="var(--ac)" radius={[6, 6, 0, 0]} />
          <Bar dataKey="expenses" name="Expenses" fill="var(--wn)" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
