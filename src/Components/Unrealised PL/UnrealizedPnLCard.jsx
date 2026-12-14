import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import PortfolioContext from '../../context/PortfolioContext';
import { useContext } from 'react';

export default function UnrealizedPnLCard() {
  
  let {unrealizedPnL,pnlPercent}=useContext(PortfolioContext)
  
 const isProfit = unrealizedPnL >= 0;
  return (
    <div className="bg-surface-900 border border-surface-700 rounded-xl p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
          Unrealized P&L
        </span>
        <div
          className={`p-2 rounded-lg ${
            isProfit
              ? 'bg-trade-buy/10 text-trade-buy'
              : 'bg-trade-sell/10 text-trade-sell'
          }`}
        >
          {isProfit ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
        </div>
      </div>

      <div className="mt-4 flex items-baseline gap-3">
        <h2
          className={`text-2xl md:text-3xl font-bold font-mono ${
            isProfit ? 'text-trade-buy' : 'text-trade-sell'
          }`}
        >
          {isProfit ? '+' : '-'}${Math.abs(unrealizedPnL).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </h2>

        <span className="text-xs font-mono text-slate-400">
          ({isProfit ? '+' : ''}{pnlPercent.toFixed(2)}%)
        </span>
      </div>
    </div>
  );
}