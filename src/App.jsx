import React, { useState } from 'react';
import PortfolioValueCard from './Components/Portfolio_Value/PortfolioValueCard';
import UnrealizedPnLCard from './Components/Unrealised PL/UnrealizedPnLCard';
import AvailableCashCard from './Components/Available Cash/AvailableCashCard';
import AssetWatch from './Components/AssetWatch/AssetWatch';
import OrderExecution from './Components/OrderExecution';
import PriceChartCard from './Components/PriceChartCard';
import { PortfolioProvider,usePortfolio } from './context/PortfolioContextProvider';
import TransactionLedger from './TransactionLedger';
import HoldingsCard from './Components/HoldingsCard';

function DashboardHeader() {
  const { resetPortfolio } = usePortfolio();

  const handleReset = () => {
    if (window.confirm('Reset portfolio to $25,000 cash and clear all trades?')) {
      resetPortfolio();
    }
  };

  return (
    <div className="flex items-center justify-between">
      <div>
        <h1 className="text-xl font-bold text-white tracking-tight">
          Paper Trading Terminal
        </h1>
        <p className="text-xs font-mono text-slate-400">
          Simulated multi-asset portfolio • 3s live feed
        </p>
      </div>
      <button
        onClick={handleReset}
        className="text-xs font-mono px-3 py-1.5 rounded-lg border border-rose-500/40 text-rose-400 hover:bg-rose-500/10 transition"
      >
        Reset Portfolio
      </button>
    </div>
  );
}

export default function App() {
  const [selectedSymbol, setSelectedSymbol] = useState('AAPL');
  
  return (
    <PortfolioProvider>
      <div className="min-h-screen bg-surface-950 text-slate-100 p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          <DashboardHeader/>
          {/* TOP ROW: Cards 1, 2, and 3 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <PortfolioValueCard />
            <UnrealizedPnLCard />
            <AvailableCashCard />
          </div>

          {/* MAIN WORKSPACE: Left (2/3) + Right Sidebar (1/3) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* LEFT COLUMN (2/3 Width) */}
            <div className="lg:col-span-2 space-y-6">
              <PriceChartCard selectedSymbol={selectedSymbol} />
              <HoldingsCard selectedSymbol={selectedSymbol} onSelectSymbol={setSelectedSymbol}/>
              <TransactionLedger/>
            </div>

            {/* RIGHT SIDEBAR (1/3 Width) */}
            <div className="space-y-6">
              {/* Card 5: Asset Watchlist */}
              <AssetWatch
                selectedSymbol={selectedSymbol}
                onSelectAsset={setSelectedSymbol}
              />

              <OrderExecution selectedSymbol={selectedSymbol} />
            </div>
          </div>
        </div>
      </div>
    </PortfolioProvider>
  );
}