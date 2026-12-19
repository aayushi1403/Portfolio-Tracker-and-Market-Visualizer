import React, { useCallback, useContext, useEffect, useRef, useState } from 'react';
import PortfolioContext from './PortfolioContext';
import { useMarketFeed } from '../hooks/useMarketFeed';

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
  limitOrders: 'pt_limit_orders',
  realizedPnL: 'pt_realized_pnl',
};

function loadFromStorage(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved !== null ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

function createOrderId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function PortfolioProvider({ children }) {
  const {
    marketPrices,
    priceHistory,
    feedMode,
    setFeedMode,
    connectionStatus,
  } = useMarketFeed(InitialPrices);

  const [cash, setCash] = useState(() => loadFromStorage(STORAGE_KEYS.cash, 25000));
  const [holdings, setHolding] = useState(() => {
    const loaded = loadFromStorage(STORAGE_KEYS.holdings, []);
    return Array.isArray(loaded) ? loaded : [];
  });
  const [transactions, setTransactions] = useState(() => {
    const loaded = loadFromStorage(STORAGE_KEYS.transactions, []);
    return Array.isArray(loaded) ? loaded : [];
  });
  const [limitOrders, setLimitOrders] = useState(() => {
    const loaded = loadFromStorage(STORAGE_KEYS.limitOrders, []);
    return Array.isArray(loaded) ? loaded : [];
  });
  const [realizedPnL, setRealizedPnL] = useState(() => {
    const loaded = loadFromStorage(STORAGE_KEYS.realizedPnL, 0);
    return Number.isFinite(loaded) ? loaded : 0;
  });

  // Refs keep synchronous consistency when multiple limit orders fill on the same tick
  const cashRef = useRef(cash);
  const holdingsRef = useRef(holdings);
  const transactionsRef = useRef(transactions);
  const limitOrdersRef = useRef(limitOrders);
  const realizedPnLRef = useRef(realizedPnL);
  const prevMarketPricesRef = useRef(marketPrices);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.cash, JSON.stringify(cash));
  }, [cash]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.holdings, JSON.stringify(holdings));
  }, [holdings]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.limitOrders, JSON.stringify(limitOrders));
  }, [limitOrders]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.realizedPnL, JSON.stringify(realizedPnL));
  }, [realizedPnL]);

  const executeOrder = useCallback((asset, side, quantity) => {
    const qty = Number(quantity);
    if (!qty || qty <= 0) {
      return { success: false, message: 'Enter a valid quantity.' };
    }

    const totalCost = qty * asset.price;
    const currentCash = cashRef.current;
    const currentHoldings = holdingsRef.current;

    if (side === 'BUY') {
      if (currentCash < totalCost) {
        return { success: false, message: 'Insufficient cash balance!' };
      }

      const nextCash = currentCash - totalCost;
      cashRef.current = nextCash;
      setCash(nextCash);

      const existing = currentHoldings.find((h) => h.symbol === asset.symbol);
      const nextHoldings = existing
        ? currentHoldings.map((h) =>
            h.symbol === asset.symbol
              ? {
                  ...h,
                  shares: h.shares + qty,
                  avgCost: (h.shares * h.avgCost + totalCost) / (h.shares + qty),
                }
              : h
          )
        : [
            ...currentHoldings,
            { symbol: asset.symbol, shares: qty, avgCost: asset.price },
          ];

      holdingsRef.current = nextHoldings;
      setHolding(nextHoldings);
    } else if (side === 'SELL') {
      const existing = currentHoldings.find((h) => h.symbol === asset.symbol);
      if (!existing || existing.shares < qty) {
        return { success: false, message: 'Not enough shares to sell!' };
      }

      const nextCash = currentCash + totalCost;
      cashRef.current = nextCash;
      setCash(nextCash);

      const tradeRealizedPnL = (asset.price - existing.avgCost) * qty;
      const nextRealizedPnL = realizedPnLRef.current + tradeRealizedPnL;
      realizedPnLRef.current = nextRealizedPnL;
      setRealizedPnL(nextRealizedPnL);

      const nextHoldings = currentHoldings
        .map((h) =>
          h.symbol === asset.symbol ? { ...h, shares: h.shares - qty } : h
        )
        .filter((h) => h.shares > 1e-8);

      holdingsRef.current = nextHoldings;
      setHolding(nextHoldings);
    } else {
      return { success: false, message: 'Invalid order side.' };
    }

    const newTx = {
      id: createOrderId(),
      date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      symbol: asset.symbol,
      side,
      qty: `${qty} ${asset.symbol}`,
      price: asset.price,
      total: totalCost,
    };
    const nextTransactions = [newTx, ...transactionsRef.current];
    transactionsRef.current = nextTransactions;
    setTransactions(nextTransactions);

    return { success: true, message: `${side} order filled: ${qty} ${asset.symbol}` };
  }, []);

  const placeLimitOrder = useCallback((asset, side, quantity, targetPrice) => {
    const qty = Number(quantity);
    const target = Number(targetPrice);

    if (!asset?.symbol) {
      return { success: false, message: 'Select a valid asset.' };
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Enter a valid quantity.' };
    }
    if (!Number.isFinite(target) || target <= 0) {
      return { success: false, message: 'Enter a valid target price.' };
    }
    if (side !== 'BUY' && side !== 'SELL') {
      return { success: false, message: 'Invalid order side.' };
    }

    const newOrder = {
      id: createOrderId(),
      symbol: asset.symbol,
      side,
      quantity: qty,
      targetPrice: target,
      createdAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
    };

    const nextOrders = [newOrder, ...limitOrdersRef.current];
    limitOrdersRef.current = nextOrders;
    setLimitOrders(nextOrders);

    return {
      success: true,
      message: `${side} limit queued: ${qty} ${asset.symbol} @ $${target.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`,
    };
  }, []);

  const cancelLimitOrder = useCallback((orderId) => {
    const nextOrders = limitOrdersRef.current.filter((order) => order.id !== orderId);
    limitOrdersRef.current = nextOrders;
    setLimitOrders(nextOrders);
  }, []);

  // Auto-trigger pending limit orders whenever marketPrices updates
  useEffect(() => {
    if (prevMarketPricesRef.current === marketPrices) return;
    prevMarketPricesRef.current = marketPrices;

    const pending = limitOrdersRef.current;
    if (pending.length === 0) return;

    const filledIds = new Set();

    // Iterate oldest-first (FIFO) since new orders are prepended
    for (let i = pending.length - 1; i >= 0; i -= 1) {
      const order = pending[i];
      const livePrice = marketPrices[order.symbol];
      if (!Number.isFinite(livePrice) || livePrice <= 0) continue;

      const shouldTrigger =
        (order.side === 'BUY' && livePrice <= order.targetPrice) ||
        (order.side === 'SELL' && livePrice >= order.targetPrice);

      if (!shouldTrigger) continue;

      const result = executeOrder(
        { symbol: order.symbol, price: livePrice },
        order.side,
        order.quantity
      );

      if (result.success) {
        filledIds.add(order.id);
      }
    }

    if (filledIds.size > 0) {
      const remaining = limitOrdersRef.current.filter(
        (order) => !filledIds.has(order.id)
      );
      limitOrdersRef.current = remaining;
      setLimitOrders(remaining);
    }
  }, [marketPrices, executeOrder]);

  const resetPortfolio = useCallback(() => {
    cashRef.current = 25000;
    holdingsRef.current = [];
    transactionsRef.current = [];
    limitOrdersRef.current = [];
    realizedPnLRef.current = 0;

    setCash(25000);
    setHolding([]);
    setTransactions([]);
    setLimitOrders([]);
    setRealizedPnL(0);

    localStorage.removeItem(STORAGE_KEYS.cash);
    localStorage.removeItem(STORAGE_KEYS.holdings);
    localStorage.removeItem(STORAGE_KEYS.transactions);
    localStorage.removeItem(STORAGE_KEYS.limitOrders);
    localStorage.removeItem(STORAGE_KEYS.realizedPnL);
  }, []);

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
        feedMode,
        setFeedMode,
        connectionStatus,
        limitOrders,
        placeLimitOrder,
        cancelLimitOrder,
        realizedPnL,
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio() {
  return useContext(PortfolioContext);
}
