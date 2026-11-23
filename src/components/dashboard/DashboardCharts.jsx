'use client';

import React, { useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  Cell,
} from 'recharts';
import { MOCK_TREND_DATA, MOCK_CATEGORY_DATA } from '@/lib/constants/mockData';

export function ComplaintTrendChart({ data }) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return <div className="h-64 flex items-center justify-center text-xs text-slate-400">Loading trend visualization...</div>;
  }

  const chartData = (data && data.length > 0) ? data : MOCK_TREND_DATA;

  const totalPoints = chartData.reduce((acc, curr) => acc + (curr.complaints || 0) + (curr.resolved || 0), 0);
  if (data && totalPoints === 0) {
    return (
      <div className="h-72 w-full flex flex-col items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg">
        <p className="font-medium text-slate-600">No activity recorded in the past 7 days</p>
        <p className="text-[11px] text-slate-400 mt-1">Trend lines will render as complaints are lodged and resolved.</p>
      </div>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="colorComplaints" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#134074" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#134074" stopOpacity={0.0} />
            </linearGradient>
            <linearGradient id="colorResolved" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10B981" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
          <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748B' }} tickLine={false} axisLine={false} />
          <YAxis tick={{ fontSize: 12, fill: '#64748B' }} tickLine={false} axisLine={false} />
          <Tooltip
            contentStyle={{ backgroundColor: '#0F172A', borderColor: '#1E293B', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
          />
          <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
          <Area
            type="monotone"
            dataKey="complaints"
            name="Reported Issues"
            stroke="#134074"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#colorComplaints)"
          />
          <Area
            type="monotone"
            dataKey="resolved"
            name="Resolved Cases"
            stroke="#10B981"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#colorResolved)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryDistributionChart({ data }) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return <div className="h-64 flex items-center justify-center text-xs text-slate-400">Loading category visualization...</div>;
  }

  const chartData = (data && data.length > 0) ? data : MOCK_CATEGORY_DATA;
  const totalVolume = chartData.reduce((acc, curr) => acc + (curr.count || 0), 0);

  if (data && totalVolume === 0) {
    return (
      <div className="h-72 w-full flex flex-col items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg">
        <p className="font-medium text-slate-600">No categorized grievances logged yet</p>
        <p className="text-[11px] text-slate-400 mt-1">Grievances will appear by category once reported.</p>
      </div>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 10, right: 20, left: 20, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
          <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} axisLine={false} />
          <YAxis
            type="category"
            dataKey="name"
            width={120}
            tick={{ fontSize: 11, fill: '#334155' }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            formatter={(value) => [`${value} Cases`, 'Volume']}
            contentStyle={{ backgroundColor: '#0F172A', borderColor: '#1E293B', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
          />
          <Bar dataKey="count" radius={[0, 4, 4, 0]}>
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color || '#134074'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

