import React, { useContext, useEffect, useRef, useState } from 'react';
import PortfolioContext from '../context/PortfolioContext';

export default function OrderExecutionCard({ selectedSymbol }) {
  const {
    holdings,
    executeOrder,
    placeLimitOrder,
    cancelLimitOrder,
    limitOrders,
    marketPrices,
  } = useContext(PortfolioContext);

  const currentPrice = marketPrices[selectedSymbol] ?? 0;
  const ownedAsset = holdings.find((item) => item.symbol === selectedSymbol);
  const ownedShares = ownedAsset ? ownedAsset.shares : 0;

  const [orderSide, setOrderSide] = useState('BUY'); // 'BUY' or 'SELL'
  const [orderType, setOrderType] = useState('MARKET'); // 'MARKET' or 'LIMIT'
  const [quantity, setQuantity] = useState(1);
  const [targetPrice, setTargetPrice] = useState(() =>
    currentPrice > 0 ? currentPrice.toFixed(2) : ''
  );
  const [statusMessage, setStatusMessage] = useState('');

  const marketPricesRef = useRef(marketPrices);
  const messageTimeoutRef = useRef(null);

  useEffect(() => {
    marketPricesRef.current = marketPrices;
  }, [marketPrices]);

  // Seed target price when switching the selected asset without overwriting user typing on ticks
  useEffect(() => {
    const price = marketPricesRef.current[selectedSymbol];
    if (Number.isFinite(price) && price > 0) {
      setTargetPrice(price.toFixed(2));
    } else {
      setTargetPrice('');
    }
  }, [selectedSymbol]);

  useEffect(() => {
    return () => {
      if (messageTimeoutRef.current) {
        clearTimeout(messageTimeoutRef.current);
      }
    };
  }, []);

  const showStatus = (message) => {
    setStatusMessage(message);
    if (messageTimeoutRef.current) {
      clearTimeout(messageTimeoutRef.current);
    }
    messageTimeoutRef.current = setTimeout(() => {
      setStatusMessage('');
    }, 3000);
  };

  const executionPrice =
    orderType === 'LIMIT' ? Number(targetPrice) || 0 : currentPrice;
  const estimatedTotal = (Number(quantity) || 0) * executionPrice;

  const handleSelectOrderType = (nextType) => {
    setOrderType(nextType);
    if (nextType === 'LIMIT' && !targetPrice && currentPrice > 0) {
      setTargetPrice(currentPrice.toFixed(2));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const result =
      orderType === 'LIMIT'
        ? placeLimitOrder(
            { symbol: selectedSymbol, price: currentPrice },
            orderSide,
            quantity,
            targetPrice
          )
        : executeOrder(
            { symbol: selectedSymbol, price: currentPrice },
            orderSide,
            quantity
          );
    showStatus(result.message);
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

      {/* Market / Limit Order Type Tabs */}
      <div className="grid grid-cols-2 gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-700">
        <button
          type="button"
          onClick={() => handleSelectOrderType('MARKET')}
          className={`py-1 rounded-md text-[11px] font-mono font-semibold transition ${
            orderType === 'MARKET'
              ? 'bg-slate-800 text-white'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          Market
        </button>
        <button
          type="button"
          onClick={() => handleSelectOrderType('LIMIT')}
          className={`py-1 rounded-md text-[11px] font-mono font-semibold transition ${
            orderType === 'LIMIT'
              ? 'bg-slate-800 text-white'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          Limit
        </button>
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
          <label className="flex items-center justify-between text-xs font-mono text-slate-400 mb-1">
            <span>Quantity ({selectedSymbol})</span>
            {orderSide === 'SELL' && (
              <span className="text-[11px] text-slate-500">
                Owned: {ownedShares}
              </span>
            )}
          </label>
          <input
            type="number"
            min="0.01"
            step="any"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-white focus:outline-none focus:border-trade-accent transition"
          />
        </div>

        {orderType === 'LIMIT' && (
          <div>
            <label className="block text-xs font-mono text-slate-400 mb-1">
              Target Price (USD)
            </label>
            <input
              type="number"
              min="0.01"
              step="any"
              value={targetPrice}
              onChange={(e) => setTargetPrice(e.target.value)}
              placeholder={currentPrice > 0 ? currentPrice.toFixed(2) : '0.00'}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-white placeholder-slate-500 focus:outline-none focus:border-trade-accent transition"
            />
            <p className="mt-1 text-[10px] font-mono text-slate-500">
              {orderSide === 'BUY'
                ? 'Triggers when live price drops to or below target'
                : 'Triggers when live price rises to or above target'}
            </p>
          </div>
        )}

        {/* Estimated Cost Breakdown */}
        <div className="bg-surface-950/70 border border-surface-700/60 rounded-lg p-3 space-y-1.5 text-xs font-mono">
          <div className="flex justify-between text-slate-400">
            <span>{orderType === 'LIMIT' ? 'Target Price' : 'Market Price'}</span>
            <span className="text-slate-200">
              ${executionPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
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
          {orderType === 'LIMIT'
            ? `Place ${orderSide === 'BUY' ? 'Buy' : 'Sell'} Limit`
            : orderSide === 'BUY'
              ? `Buy ${selectedSymbol}`
              : `Sell ${selectedSymbol}`}
        </button>
      </form>

      {/* Feedback Banner */}
      {statusMessage && (
        <div className="text-center text-xs font-mono text-amber-400 bg-amber-500/10 border border-amber-500/30 rounded-lg p-2">
          {statusMessage}
        </div>
      )}

      {/* Pending Limit Orders Queue */}
      {(limitOrders.length > 0 || orderType === 'LIMIT') && (
        <div className="border-t border-slate-700 pt-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Pending Orders
            </span>
            <span className="text-[11px] font-mono text-slate-500">
              {limitOrders.length}
            </span>
          </div>

          {limitOrders.length === 0 ? (
            <div className="text-center py-2 text-[11px] font-mono text-slate-500 border border-dashed border-slate-700 rounded-lg">
              No pending limit orders
            </div>
          ) : (
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {limitOrders.map((order) => {
                const isBuy = order.side === 'BUY';
                return (
                  <div
                    key={order.id}
                    className="flex items-center justify-between gap-2 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs font-mono"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-[10px] font-bold ${
                            isBuy ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {order.side}
                        </span>
                        <span className="font-bold text-white">{order.symbol}</span>
                        <span className="text-slate-400">×{order.quantity}</span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Target $
                        {Number(order.targetPrice).toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => cancelLimitOrder(order.id)}
                      className="shrink-0 text-[11px] px-2 py-1 rounded border border-rose-500/40 text-rose-400 hover:bg-rose-500/10 transition"
                    >
                      Cancel
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
