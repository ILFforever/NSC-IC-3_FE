"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Session } from "@/lib/types";

const SLICE_COLORS: Record<string, string> = {
  "On-pace": "var(--ok)",
  Slower: "var(--notice)",
  Faster: "var(--notice)",
  "Slow (flagged)": "var(--caution)",
  "Fast (flagged)": "var(--alert)",
};

export default function RrBreakdown({ session }: { session: Session }) {
  const data = [
    { name: "On-pace", value: session.normal_RR_interval_percent ?? 0 },
    { name: "Slower", value: session.slower_RR_interval_percent ?? 0 },
    { name: "Faster", value: session.faster_RR_interval_percent ?? 0 },
    { name: "Slow (flagged)", value: session.dangerous_slow_RR_percent ?? 0 },
    { name: "Fast (flagged)", value: session.dangerous_fast_RR_percent ?? 0 },
  ].filter((d) => d.value > 0);

  if (data.length === 0) {
    return <div className="text-sm text-[color:var(--muted)]">No interval data available.</div>;
  }

  return (
    <div className="w-full h-56">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={42}
            outerRadius={78}
            paddingAngle={2}
            stroke="var(--card)"
            strokeWidth={2}
          >
            {data.map((entry) => (
              <Cell key={entry.name} fill={SLICE_COLORS[entry.name]} />
            ))}
          </Pie>
          <Tooltip
            formatter={(v) => `${Number(v).toFixed(1)}%`}
            contentStyle={{
              backgroundColor: "var(--card)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              fontSize: 12,
            }}
          />
          <Legend
            verticalAlign="bottom"
            iconSize={8}
            iconType="circle"
            wrapperStyle={{ fontSize: 11, paddingTop: 8 }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
