import React, { createContext, useContext, useState } from 'react';
import PortfolioContext from './PortfolioContext';
const PortfolioContext = createContext();

export function PortfolioProvider({ children }) {
  const [cash, setCash] = useState(25000);
  const [holdings, setHolding] = useState([]);
  const [transactions, setTransactions] = useState([]);

  function executeOrder(asset, side, quantity) {
    const qty = Number(quantity);
    if (!qty || qty <= 0) {
      return { success: false, message: 'Enter a valid quantity.' };
    }

    const totalCost = qty * asset.price;

    if (side === 'BUY') {
      if (cash < totalCost) {
        return { success: false, message: 'Insufficient cash balance!' };
      }

      setCash(cash - totalCost);
      const existing = holdings.find((h) => h.symbol === asset.symbol);

      if (existing) {
        setHolding(
          holdings.map((h) =>
            h.symbol === asset.symbol
              ? {
                  ...h,
                  shares: h.shares + qty,
                  avgCost: (h.shares * h.avgCost + totalCost) / (h.shares + qty),
                }
              : h
          )
        );
      } else {
        setHolding([...holdings, { symbol: asset.symbol, shares: qty, avgCost: asset.price }]);
      }
    }

    if (side === 'SELL') {
      const existing = holdings.find((h) => h.symbol === asset.symbol);
      if (!existing || existing.shares < qty) {
        return { success: false, message: 'Not enough shares to sell!' };
      }

      setCash(cash + totalCost);
      setHolding(
        holdings
          .map((h) =>
            h.symbol === asset.symbol ? { ...h, shares: h.shares - qty } : h
          )
          .filter((h) => h.shares > 0)
      );
    }

    const newTx = {
      id: Date.now().toString(),
      date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      symbol: asset.symbol,
      side,
      qty: `${qty} ${asset.symbol}`,
      price: asset.price,
      total: totalCost,
    };
    setTransactions([newTx, ...transactions]);

    return { success: true, message: `${side} order filled: ${qty} ${asset.symbol}` };
  }

  return (
    <PortfolioContext.Provider value={{ cash, holdings, transactions, executeOrder }}>
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio() {
  return useContext(PortfolioContext);
}