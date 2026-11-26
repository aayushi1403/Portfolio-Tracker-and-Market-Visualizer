import React from 'react';
import PortfolioValueCard from './components/PortfolioValueCard';
import UnrealizedPnLCard from './components/UnrealizedPnLCard';
import AvailableCashCard from './components/AvailableCashCard';

export default function App() {
  return (
    <div className="min-h-screen bg-surface-950 text-slate-100 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* TOP ROW: Cards 1, 2, and 3 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <PortfolioValueCard totalValue={54210.50} changePercent={8.42} />
          <UnrealizedPnLCard pnlAmount={4210.50} pnlPercent={7.25} />
          <AvailableCashCard cashBalance={12450.00} />
        </div>
      </div>
    </div>
  );
}