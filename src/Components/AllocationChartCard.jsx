import React, { useMemo } from 'react';
import { PieChart, Pie, Tooltip, ResponsiveContainer } from 'recharts';
import { usePortfolio } from '../context/PortfolioContextProvider';

const ASSET_COLORS = {
  CASH: '#64748b',
  AAPL: '#38bdf8',
  NVDA: '#10b981',
  MSFT: '#6366f1',
  BTC: '#f59e0b',
  ETH: '#a855f7',
  SOL: '#ec4899',
};

const FALLBACK_COLORS = ['#14b8a6', '#f43f5e', '#84cc16', '#eab308', '#06b6d4'];

export default function AllocationChartCard() {
  const { cash, holdings, marketPrices, totalPortfolioValue } = usePortfolio();

  const slices = useMemo(() => {
    const items = [];

    if (cash > 0) {
      items.push({
        symbol: 'CASH',
        label: 'Available Cash',
        value: cash,
        fill: ASSET_COLORS.CASH,
      });
    }

    holdings.forEach((h, idx) => {
      const livePrice = marketPrices[h.symbol] ?? h.avgCost;
      const value = h.shares * livePrice;
      if (value > 0) {
        items.push({
          symbol: h.symbol,
          label: h.symbol,
          value,
          fill:
            ASSET_COLORS[h.symbol] ??
            FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
        });
      }
    });

    const denom = totalPortfolioValue > 0 ? totalPortfolioValue : 0;
    return items
      .map((item) => ({
        ...item,
        percent: denom > 0 ? (item.value / denom) * 100 : 0,
      }))
      .sort((a, b) => b.value - a.value);
  }, [cash, holdings, marketPrices, totalPortfolioValue]);

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-xl p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-white tracking-wide">
          Portfolio Allocation
        </h3>
        <span className="text-xs font-mono text-slate-400">
          {slices.length} {slices.length === 1 ? 'slice' : 'slices'}
        </span>
      </div>

      {slices.length === 0 ? (
        <div className="h-44 flex items-center justify-center border border-dashed border-slate-700 rounded-lg text-xs font-mono text-slate-500">
          No portfolio balance to allocate.
        </div>
      ) : (
        <>
          <div className="relative h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={slices}
                  dataKey="value"
                  nameKey="symbol"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={80}
                  paddingAngle={slices.length > 1 ? 2 : 0}
                  stroke="none"
                  isAnimationActive={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '0.5rem',
                    fontSize: '12px',
                    fontFamily: 'monospace',
                    color: '#f8fafc',
                  }}
                  itemStyle={{ color: '#e2e8f0' }}
                  formatter={(value, _name, item) => {
                    const numeric = Number(value) || 0;
                    const pct = item?.payload?.percent ?? 0;
                    return [
                      `$${numeric.toLocaleString('en-US', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })} (${pct.toFixed(1)}%)`,
                      item?.payload?.label ?? _name,
                    ];
                  }}
                />
              </PieChart>
            </ResponsiveContainer>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Total
              </span>
              <span className="text-sm font-mono font-bold text-white">
                $
                {totalPortfolioValue.toLocaleString('en-US', {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })}
              </span>
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-800 pt-3">
            {slices.map((slice) => (
              <div
                key={slice.symbol}
                className="flex items-center justify-between text-xs font-mono"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: slice.fill }}
                  />
                  <span className="text-slate-200 font-semibold truncate">
                    {slice.symbol === 'CASH' ? 'Cash' : slice.symbol}
                  </span>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-slate-300">
                    $
                    {slice.value.toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                  <span className="w-12 text-right text-slate-400">
                    {slice.percent.toFixed(1)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
