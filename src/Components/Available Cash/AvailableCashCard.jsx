import React, { useContext } from 'react';
import { DollarSign } from 'lucide-react';
import PortfolioContext from '../../context/PortfolioContext';

export default function AvailableCashCard() {
  let {cash}=useContext(PortfolioContext)
  return (
    <div className="bg-surface-900 border border-surface-700 rounded-xl p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
          Available Cash
        </span>
        <div className="p-2 bg-slate-800 text-slate-300 rounded-lg">
          <DollarSign className="w-4 h-4" />
        </div>
      </div>

      <div className="mt-4 flex items-baseline justify-between">
        <h2 className="text-2xl md:text-3xl font-bold font-mono text-white">
          ${cash.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </h2>
        <span className="text-xs font-mono text-slate-500">Ready to trade</span>
      </div>
    </div>
  );
}