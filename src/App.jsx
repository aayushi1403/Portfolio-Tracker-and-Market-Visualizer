import React, { useState } from 'react';
import PortfolioValueCard from './Components/Portfolio_Value/PortfolioValueCard';
import UnrealizedPnLCard from './Components/Unrealised PL/UnrealizedPnLCard';
import AvailableCashCard from './Components/Available Cash/AvailableCashCard';
import AssetWatch from './Components/AssetWatch/AssetWatch';
import OrderExecution from './Components/OrderExecution';
import { PortfolioProvider } from './context/PortfolioContextProvider';

export default function App() {
  // Tracks which asset you clicked in the Watchlist
  const [selectedAsset, setSelectedAsset] = useState({
    symbol: 'AAPL',
    name: 'Apple Inc.',
    price: 224.50,
    change: 1.25,
  });

  return (
    <PortfolioProvider>
    <div className="min-h-screen bg-surface-950 text-slate-100 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* TOP ROW: Cards 1, 2, and 3 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          

          <PortfolioValueCard totalValue={54210.50} changePercent={8.42} />
          <UnrealizedPnLCard pnlAmount={4210.50} pnlPercent={7.25} />
          <AvailableCashCard cashBalance={12450.00} />
        </div>

        {/* MAIN WORKSPACE: Left (2/3) + Right Sidebar (1/3) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* LEFT COLUMN (2/3 Width) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Temporary placeholder for Card 4 (Chart) */}
            <div className="bg-surface-900 border border-dashed border-surface-700 rounded-xl p-8 h-80 flex flex-col items-center justify-center text-center">
              <p className="text-sm font-mono text-slate-400">
                Card 4 (Interactive Chart) will go here
              </p>
              <p className="text-xs font-mono text-trade-accent mt-2">
                Currently selected: {selectedAsset.symbol} (${selectedAsset.price})
              </p>
            </div>
          </div>

          {/* RIGHT SIDEBAR (1/3 Width) */}
          <div className="space-y-6">
            {/* Card 5: Asset Watchlist */}
            <AssetWatch
              selectedSymbol={selectedAsset.symbol}
              onSelectAsset={(asset) => setSelectedAsset(asset)}
            />

            <OrderExecution selectedAsset={selectedAsset} />
          </div>
        </div>
      </div>
    </div>
    </PortfolioProvider>
  );
}