import React, { useContext, useState } from 'react';
import PortfolioContext from '../context/PortfolioContext';

export default function OrderExecutionCard({ selectedSymbol }) {
  const {holdings,executeOrder,marketPrices}=useContext(PortfolioContext)
  const currentPrice = marketPrices[selectedSymbol] ?? 0;
  const ownedAsset=holdings.find((item)=>item.symbol===selectedSymbol)
  const ownedShares = ownedAsset ? ownedAsset.shares : 0;
  const [orderSide, setOrderSide] = useState('BUY'); // 'BUY' or 'SELL'
  const [quantity, setQuantity] = useState(1);
  const [statusMessage, setStatusMessage] = useState('');

  const estimatedTotal = (Number(quantity) || 0) * currentPrice;

   const handleSubmit = (e) => {
  e.preventDefault();
  const result = executeOrder({ 
    symbol: selectedSymbol, price: currentPrice },
     orderSide, quantity);
  setStatusMessage(result.message);
  setTimeout(() => setStatusMessage(''), 3000);
};

  return (
    <div className="bg-surface-900 border border-surface-700 rounded-xl p-5 flex flex-col gap-4">
      {/* Header showing active asset */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-white tracking-wide">Order Execution</h3>
        <span className="text-xs font-mono text-trade-accent font-semibold">
          {selectedSymbol} @ ${currentPrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}
        </span>
      </div>

      {/* Buy / Sell Mode Tabs */}
      <div className="grid grid-cols-2 gap-1.5 bg-surface-950 p-1 rounded-lg border border-surface-700">
        <button
          type="button"
          onClick={() => setOrderSide('BUY')}
          className={`py-1.5 rounded-md text-xs font-mono font-bold transition ${
            orderSide === 'BUY'
              ? 'bg-trade-buy text-white'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          BUY
        </button>
        <button
          type="button"
          onClick={() => setOrderSide('SELL')}
          className={`py-1.5 rounded-md text-xs font-mono font-bold transition ${
            orderSide === 'SELL'
              ? 'bg-trade-sell text-white'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          SELL
        </button>
      </div>

      {/* Order Form */}
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="block text-xs font-mono text-slate-400 mb-1">
            Quantity ({selectedSymbol})
          </label>
          <input
            type="number"
            min="0.01"
            step="any"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="w-full bg-surface-950 border border-surface-700 rounded-lg px-3 py-2 text-sm font-mono text-white focus:outline-none focus:border-trade-accent transition"
          />
        </div>

        {/* Estimated Cost Breakdown */}
        <div className="bg-surface-950/70 border border-surface-700/60 rounded-lg p-3 space-y-1.5 text-xs font-mono">
          <div className="flex justify-between text-slate-400">
            <span>Market Price</span>
            <span className="text-slate-200">
              ${currentPrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
          </div>
          <div className="flex justify-between text-slate-400 border-t border-surface-700/60 pt-1.5">
            <span>Estimated Total</span>
            <span className="text-white font-bold">
              ${estimatedTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          className={`w-full py-2.5 rounded-lg text-xs font-mono font-bold text-white transition ${
            orderSide === 'BUY'
              ? 'bg-trade-buy hover:bg-emerald-600'
              : 'bg-trade-sell hover:bg-rose-600'
          }`}
        >
          {orderSide === 'BUY' ? `Buy ${selectedSymbol}` : `Sell ${selectedSymbol}`}
        </button>
      </form>

      {/* Feedback Banner */}
      {statusMessage && (
        <div className="text-center text-xs font-mono text-amber-400 bg-amber-500/10 border border-amber-500/30 rounded-lg p-2">
          {statusMessage}
        </div>
      )}
    </div>
  );
}