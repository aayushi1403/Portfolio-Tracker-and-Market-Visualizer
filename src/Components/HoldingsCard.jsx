import React from "react";
import React, { useContext } from 'react';
import PortfolioContext from '../context/PortfolioContext';

export default function HoldingsCard({ selectedSymbol, onSelectSymbol }) {
  const { holdings, marketPrices } = useContext(PortfolioContext);

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-xl p-5 flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-white tracking-wide">
          Current Holdings
        </h3>
        <span className="text-xs font-mono text-slate-400">
          {holdings.length} {holdings.length === 1 ? 'position' : 'positions'}
        </span>
      </div>

      {holdings.length === 0 ? (
        <div className="h-32 flex items-center justify-center border border-dashed border-slate-700 rounded-lg text-xs font-mono text-slate-500">
          No open positions yet. Buy an asset to track it here.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs font-mono">
            <thead>
              <tr className="text-[11px] text-slate-400 border-b border-slate-700/70">
                <th className="text-left pb-2 font-normal">Asset</th>
                <th className="text-right pb-2 font-normal">Shares</th>
                <th className="text-right pb-2 font-normal">Avg Cost</th>
                <th className="text-right pb-2 font-normal">Value</th>
                <th className="text-right pb-2 font-normal">Unrealized P&L</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {holdings.map((h) => {
                const livePrice = marketPrices[h.symbol] ?? h.avgCost;
                const costBasis = h.shares * h.avgCost;
                const currentValue = h.shares * livePrice;
                const pnl = currentValue - costBasis;
                const pnlPercent = costBasis > 0 ? (pnl / costBasis) * 100 : 0;
                const isPositive = pnl >= 0;
                const isSelected = h.symbol === selectedSymbol;

                return (
                  <tr
                    key={h.symbol}
                    onClick={() => onSelectSymbol?.(h.symbol)}
                    className={`cursor-pointer transition ${
                      isSelected
                        ? 'bg-sky-500/10'
                        : 'hover:bg-slate-800/50'
                    }`}
                  >
                    <td className="py-2.5 font-bold text-white">{h.symbol}</td>
                    <td className="py-2.5 text-right text-slate-300">
                      {h.shares}
                    </td>
                    <td className="py-2.5 text-right text-slate-400">
                      ${h.avgCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-2.5 text-right font-semibold text-white">
                      ${currentValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td
                      className={`py-2.5 text-right font-semibold ${
                        isPositive ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {isPositive ? '+' : '-'}$
                      {Math.abs(pnl).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{' '}
                      <span className="text-[11px] opacity-85">
                        ({isPositive ? '+' : ''}
                        {pnlPercent.toFixed(2)}%)
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}