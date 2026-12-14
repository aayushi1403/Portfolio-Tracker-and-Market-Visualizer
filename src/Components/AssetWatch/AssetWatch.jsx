import React, { useContext, useState } from 'react';
import { Search } from 'lucide-react';
import PortfolioContext from '../../context/PortfolioContext';
// Static sample data just for building the UI
const SAMPLE_ASSETS = [
  { symbol: 'AAPL', name: 'Apple Inc.',  change: 1.25 },
  { symbol: 'NVDA', name: 'Nvidia Corp.', change: 3.84 },
  { symbol: 'MSFT', name: 'Microsoft',  change: -0.45 },
  { symbol: 'BTC', name: 'Bitcoin',  change: 4.12 },
  { symbol: 'ETH', name: 'Ethereum',  change: -1.35 },
  { symbol: 'SOL', name: 'Solana',  change: 5.67 },
];

export default function AssetWatch({ selectedSymbol, onSelectAsset }) {
  const [searchText, setSearchText] = useState('');
  
  const {marketPrices}=useContext(PortfolioContext)

  // Simple visual filter so you can test typing in the search bar
  const filteredAssets = SAMPLE_ASSETS.filter(
    (asset) =>
      asset.symbol.toLowerCase().includes(searchText.toLowerCase()) ||
      asset.name.toLowerCase().includes(searchText.toLowerCase())
  );

  return (
    <div className="bg-surface-900 border border-surface-700 rounded-xl p-5 flex flex-col gap-4">
      {/* Card Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-white tracking-wide">Watchlist</h3>
        <span className="text-xs font-mono text-slate-500">{filteredAssets.length} assets</span>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
        <input
          type="text"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="Search ticker or name..."
          className="w-full bg-surface-950 border border-surface-700 rounded-lg pl-9 pr-3 py-2 text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-trade-accent transition"
        />
      </div>

      {/* Scrollable Asset Rows */}
      <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
        {filteredAssets.map((asset) => {
          const livePrice = marketPrices[asset.symbol] ?? 0;
          const isSelected = asset.symbol === selectedSymbol;
          const isPositive = asset.change >= 0;

          return (
            <button
              key={asset.symbol}
              onClick={() => onSelectAsset(asset.symbol)}
              className={`w-full flex items-center justify-between p-2.5 rounded-lg border text-left transition ${
                isSelected
                  ? 'bg-trade-accent/15 border-trade-accent/60'
                  : 'bg-surface-850/50 border-transparent hover:bg-surface-800'
              }`}
            >
              {/* Left: Symbol & Company Name */}
              <div>
                <div className="text-xs font-bold font-mono text-white">{asset.symbol}</div>
                <div className="text-[11px] text-slate-400">{asset.name}</div>
              </div>

              {/* Right: Price & 24h % */}
              <div className="text-right font-mono">
                <div className="text-xs font-semibold text-white">
                  ${asset.price.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </div>
                <div
                  className={`text-[11px] ${
                    isPositive ? 'text-trade-buy' : 'text-trade-sell'
                  }`}
                >
                  {isPositive ? '+' : ''}
                  {asset.change.toFixed(2)}%
                </div>
              </div>
            </button>
          );
        })}

        {filteredAssets.length === 0 && (
          <div className="text-center py-6 text-xs font-mono text-slate-500">
            No matching assets
          </div>
        )}
      </div>
    </div>
  );
}