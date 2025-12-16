
'use client';

import React from 'react';
import { AnalyticsData } from '../types';
import { formatBytes } from '../services/utils';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { motion, Variants } from 'framer-motion';

const itemVariants: Variants = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0, transition: { type: "tween", ease: [0.25, 0.1, 0.25, 1.0], duration: 0.3 } }
};

const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-black border border-neutral-800 p-2 rounded-none shadow-none">
                <p className="text-neutral-500 text-xs mb-1 font-mono">{label}</p>
                {payload.map((p: any, index: number) => (
                    <p key={index} className="text-xs font-mono" style={{ color: p.color }}>
                        {p.name}: {p.value}
                    </p>
                ))}
            </div>
        );
    }
    return null;
};

export default function AnalyticsChart({ analytics }: { analytics: AnalyticsData }) {
  return (
    <>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <motion.div variants={itemVariants} className="bg-black border border-neutral-800 p-4">
                <h3 className="text-neutral-500 text-xs font-mono uppercase mb-1">Bandwidth (30d)</h3>
                <p className="text-2xl font-mono text-white">{analytics ? formatBytes(analytics.totals.bandwidth) : '0 B'}</p>
            </motion.div>
            <motion.div variants={itemVariants} className="bg-black border border-neutral-800 p-4">
                <h3 className="text-neutral-500 text-xs font-mono uppercase mb-1">Requests (30d)</h3>
                <p className="text-2xl font-mono text-white">{analytics ? analytics.totals.requests.toLocaleString() : '0'}</p>
            </motion.div>
            <motion.div variants={itemVariants} className="bg-black border border-neutral-800 p-4">
                <h3 className="text-neutral-500 text-xs font-mono uppercase mb-1">Storage Used</h3>
                <p className="text-2xl font-mono text-white">{analytics ? formatBytes(analytics.totals.storage) : '0 B'}</p>
            </motion.div>
        </div>

        <motion.div variants={itemVariants} className="mb-8 border border-neutral-800 p-4 bg-black">
            <h2 className="text-sm font-bold text-white mb-4">Traffic Overview</h2>
            <div className="h-64">
                {analytics && analytics.chartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={analytics.chartData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                            <XAxis dataKey="date" stroke="#444" fontSize={10} tickLine={false} axisLine={false} />
                            <YAxis stroke="#444" fontSize={10} tickLine={false} axisLine={false} />
                            <Tooltip content={<CustomTooltip />} />
                            <Line type="monotone" dataKey="bandwidth" name="Bandwidth (MB)" stroke="#3b82f6" strokeWidth={2} dot={false} animationDuration={1500} />
                            <Line type="monotone" dataKey="requests" name="Requests" stroke="#10b981" strokeWidth={2} dot={false} animationDuration={1500} />
                        </LineChart>
                    </ResponsiveContainer>
                ) : (
                    <div className="h-full flex items-center justify-center text-neutral-600 font-mono text-xs">
                        NO DATA
                    </div>
                )}
            </div>
        </motion.div>
    </>
  );
}
