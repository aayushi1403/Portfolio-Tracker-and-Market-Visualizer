import React, { useState } from 'react';
import PortfolioValueCard from './Components/Portfolio_Value/PortfolioValueCard';
import UnrealizedPnLCard from './Components/Unrealised PL/UnrealizedPnLCard';
import AvailableCashCard from './Components/Available Cash/AvailableCashCard';
import AssetWatch from './Components/AssetWatch/AssetWatch';
import OrderExecution from './Components/OrderExecution';
import PriceChartCard from './Components/PriceChartCard';
import { PortfolioProvider } from './context/PortfolioContextProvider';
import TransactionLedger from './TransactionLedger';
import HoldingsCard from './Components/HoldingsCard';

export default function App() {
  const [selectedSymbol, setSelectedSymbol] = useState('AAPL');

  return (
    <PortfolioProvider>
      <div className="min-h-screen bg-surface-950 text-slate-100 p-6">
        <div className="max-w-7xl mx-auto space-y-6">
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