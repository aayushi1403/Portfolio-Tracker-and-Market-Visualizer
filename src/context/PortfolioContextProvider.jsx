import React, { useContext, useEffect, useState } from 'react';
import PortfolioContext from './PortfolioContext';

const InitialPrices = {
  AAPL: 224.50,
  NVDA: 138.20,
  MSFT: 428.10,
  BTC: 68450.00,
  ETH: 2650.00,
  SOL: 172.80,
};

export function PortfolioProvider({ children }) {
  const [cash, setCash] = useState(25000);
  const [holdings, setHolding] = useState([]);
  const [transactions, setTransactions] = useState([]);

   const [marketPrices,setMarketPrices]=useState(InitialPrices)

   useEffect(()=>{
    const intervalId=setInterval(()=>{
      const newObj={}
     setMarketPrices((prevprice)=>{
      const updated={}
      
     Object.keys(prevprice).forEach((symbol) => { 
      const changeFactor = 1 + (Math.random() - 0.5) * 0.03;
      updated[symbol] = Number((prevprice[symbol] * changeFactor).toFixed(2)) });
    return updated;
    })
  },3000)
  return()=>clearInterval(intervalId);
   },[])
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
        executeOrder,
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