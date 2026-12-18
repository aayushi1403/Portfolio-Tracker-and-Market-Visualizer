import React, { useContext, useEffect, useRef, useState } from 'react';
import PortfolioContext from './PortfolioContext';

const InitialPrices = {
  AAPL: 224.50,
  NVDA: 138.20,
  MSFT: 428.10,
  BTC: 68450.00,
  ETH: 2650.00,
  SOL: 172.80,
};

const STORAGE_KEYS = {
      cash: 'pt_cash',
      holdings: 'pt_holdings',
      transactions: 'pt_transactions',
    };

    function loadFromStorage(key, fallback) {
      try {
        const saved = localStorage.getItem(key);
        return saved !== null ? JSON.parse(saved) : fallback;
      } catch {
        return fallback;
      }
    }

    
export function PortfolioProvider({ children }) {
  const [priceHistory, setPriceHistory] = useState(() => {
    const now = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const initial = {};
    //local storage-->
    

    Object.keys(InitialPrices).forEach((symbol) => {
      initial[symbol] = [{ time: now, price: InitialPrices[symbol] }];
    });
    return initial;
  });

  const [cash, setCash] = useState(() => loadFromStorage(STORAGE_KEYS.cash, 25000));
  const [holdings, setHolding] = useState(() => loadFromStorage(STORAGE_KEYS.holdings, []));
  const [transactions, setTransactions] = useState(() => loadFromStorage(STORAGE_KEYS.transactions, []));

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.cash, JSON.stringify(cash));
  }, [cash]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.holdings, JSON.stringify(holdings));
  }, [holdings]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
  }, [transactions]);


  const [marketPrices, setMarketPrices] = useState(InitialPrices);

  const latestPricesRef = useRef(InitialPrices);

  useEffect(() => {
    const intervalId = setInterval(() => {
      const now = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });

      const updated = {};
      Object.keys(latestPricesRef.current).forEach((symbol) => {
        const changeFactor = 1 + (Math.random() - 0.5) * 0.03;
        updated[symbol] = Number(
          (latestPricesRef.current[symbol] * changeFactor).toFixed(2)
        );
      });

      latestPricesRef.current = updated;
      setMarketPrices(updated);

      setPriceHistory((prevHistory) => {
        const nextHistory = {};
        Object.keys(updated).forEach((symbol) => {
          nextHistory[symbol] = [
            ...prevHistory[symbol],
            { time: now, price: updated[symbol] },
          ].slice(-20);
        });
        return nextHistory;
      });
    }, 3000);

    return () => clearInterval(intervalId);
  }, []);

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


  function resetPortfolio() {
  setCash(25000);
  setHolding([]);
  setTransactions([]);
  localStorage.removeItem(STORAGE_KEYS.cash);
  localStorage.removeItem(STORAGE_KEYS.holdings);
  localStorage.removeItem(STORAGE_KEYS.transactions);
}


  // Derived portfolio metrics calculated on every render
  const totalCostBasis = holdings.reduce(
    (sum, h) => sum + h.shares * h.avgCost,
    0
  );

  const holdingsValue = holdings.reduce((sum, h) => {
    const currentMarketPrice = marketPrices[h.symbol] ?? h.avgCost;
    return sum + h.shares * currentMarketPrice;
  }, 0);

  const totalPortfolioValue = cash + holdingsValue;
  const unrealizedPnL = holdingsValue - totalCostBasis;
  const pnlPercent = totalCostBasis > 0 ? (unrealizedPnL / totalCostBasis) * 100 : 0;

  return (
    <PortfolioContext.Provider
      value={{
        cash,
        holdings,
        transactions,
        marketPrices,
        priceHistory,
        executeOrder,
        resetPortfolio,
        totalPortfolioValue,
        unrealizedPnL,
        pnlPercent,
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio() {
  return useContext(PortfolioContext);
}