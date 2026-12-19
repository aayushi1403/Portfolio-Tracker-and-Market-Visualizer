import React from "react";
import { useContext } from "react";
import PortfolioContext from "../context/PortfolioContext";
import {ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip} from 'recharts';

import { useState } from "react";
function PriceChartCard({selectedSymbol}) {
  const {priceHistory,marketPrices,connectionStatus}=useContext(PortfolioContext)
  let data=priceHistory[selectedSymbol]||[];
let firstPrice=data[0]?.price?? 0;
let lastPrice=data[data.length-1]?.price??0;
  const livePrice = marketPrices?.[selectedSymbol] ?? lastPrice;

const priceChange = lastPrice - firstPrice;
const isPositive = priceChange >= 0;
const chartColor = isPositive ? '#10b981' : '#f43f5e';
  return (
    <div className="bg-slate-900 border border-slate-700 rounded-xl p-5 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-white tracking-wide">
            {selectedSymbol} Live Price
          </h3>
          <p className="text-xs font-mono text-slate-400">
            Last {data.length} ticks ({connectionStatus === 'connected' ? '1.5s throttled live feed' : '3s interval'})
          </p>
        </div>

        <div className="text-right font-mono">
          <div className="text-lg font-bold text-white">
            ${livePrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
          <div
            className={`text-xs font-semibold ${
              isPositive ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {isPositive ? '+' : ''}
            {priceChange.toFixed(2)}
          </div>
        </div>
      </div>

      {/* Chart Wrapper (fixed height is required for ResponsiveContainer) */}
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <XAxis
              dataKey="time"
              stroke="#64748b"
              tick={{ fontSize: 11 }}
              minTickGap={25}
            />
            <YAxis
              domain={['auto', 'auto']}
              stroke="#64748b"
              tick={{ fontSize: 11 }}
              width={65}
              tickFormatter={(value) => `$${value.toLocaleString()}`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#0f172a',
                borderColor: '#334155',
                borderRadius: '0.5rem',
                fontSize: '12px',
                fontFamily: 'monospace',
              }}
              formatter={(value) => [
                `$${Number(value).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
                selectedSymbol,
              ]}
            />
            <Area
              type="monotone"
              dataKey="price"
              stroke={chartColor}
              strokeWidth={2}
              fill={chartColor}
              fillOpacity={0.15}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export default PriceChartCard

