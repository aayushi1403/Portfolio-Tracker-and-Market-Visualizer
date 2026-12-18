import React, { useContext, useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import PortfolioContext from './context/PortfolioContext';

export default function TransactionLedger() {
  const { transactions } = useContext(PortfolioContext);
  const parentRef = useRef(null);

  const rowVirtualizer = useVirtualizer({
    count: transactions.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 44, // estimated height of one row in px
    overscan: 5, // extra rows rendered above/below for smooth scrolling
  });

  const handleExportCSV = () => {
    const headers = ['Time', 'Symbol', 'Side', 'Qty', 'Price', 'Total'];
    const rows = transactions.map((tx) => [
      `"${tx.date}"`,
      tx.symbol,
      tx.side,
      `"${tx.qty}"`,
      tx.price.toFixed(2),
      tx.total.toFixed(2),
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `trade-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-xl p-5 flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-white tracking-wide">
          Transaction Ledger
        </h3>
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono text-slate-400">
            {transactions.length} {transactions.length === 1 ? 'trade' : 'trades'}
          </span>
          {transactions.length > 0 && (
            <button
              onClick={handleExportCSV}
              className="text-xs font-mono px-2.5 py-1 rounded-md border border-slate-600 text-slate-200 hover:bg-slate-800 transition"
            >
              Export CSV
            </button>
          )}
        </div>
      </div>

      {transactions.length === 0 ? (
        <div className="h-40 flex items-center justify-center border border-dashed border-slate-700 rounded-lg text-xs font-mono text-slate-500">
          No trades executed yet. Place a BUY or SELL order to populate the ledger.
        </div>
      ) : (
        <>
          {/* Column Labels */}
          <div className="grid grid-cols-5 text-[11px] font-mono text-slate-400 px-2 pb-1 border-b border-slate-700/70">
            <span>Time</span>
            <span>Asset</span>
            <span>Side</span>
            <span className="text-right">Qty / Price</span>
            <span className="text-right">Total</span>
          </div>

          {/* Scrollable Container */}
          <div
            ref={parentRef}
            className="h-64 overflow-y-auto relative"
          >
            {/* Inner spacer matching total virtual height */}
            <div
              style={{
                height: `${rowVirtualizer.getTotalSize()}px`,
                width: '100%',
                position: 'relative',
              }}
            >
              {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                const tx = transactions[virtualRow.index];
                const isBuy = tx.side === 'BUY';

                return (
                  <div
                    key={tx.id}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: `${virtualRow.size}px`,
                      transform: `translateY(${virtualRow.start}px)`,
                    }}
                    className="grid grid-cols-5 items-center px-2 text-xs font-mono border-b border-slate-800/80 hover:bg-slate-800/40 transition"
                  >
                    <span className="text-slate-400">{tx.date}</span>
                    <span className="font-bold text-white">{tx.symbol}</span>
                    <span
                      className={`font-semibold ${
                        isBuy ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {tx.side}
                    </span>
                    <span className="text-right text-slate-300">
                      {tx.qty} @ ${tx.price.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </span>
                    <span className="text-right font-semibold text-white">
                      ${tx.total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}