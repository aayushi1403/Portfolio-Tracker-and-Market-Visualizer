import { useCallback, useEffect, useRef, useState } from 'react';

const CRYPTO_SYMBOLS = ['BTC', 'ETH', 'SOL'];
const STOCK_SYMBOLS = ['AAPL', 'NVDA', 'MSFT'];
const CRYPTO_SYMBOL_SET = new Set(CRYPTO_SYMBOLS);
const STOCK_SYMBOL_SET = new Set(STOCK_SYMBOLS);

const BINANCE_WS_URL =
  'wss://stream.binance.com:9443/stream?streams=btcusdt@miniTicker/ethusdt@miniTicker/solusdt@miniTicker';

const BINANCE_SYMBOL_MAP = {
  BTCUSDT: 'BTC',
  ETHUSDT: 'ETH',
  SOLUSDT: 'SOL',
};

const FLUSH_INTERVAL_MS = 1500;
const SIM_INTERVAL_MS = 3000;
const LIVE_STALE_MS = 10000;
const MAX_HISTORY_POINTS = 20;

function formatTime() {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function nextSimulatedPrice(currentPrice) {
  const changeFactor = 1 + (Math.random() - 0.5) * 0.03;
  return Number((currentPrice * changeFactor).toFixed(2));
}

function getFinnhubKey() {
  const rawKey = import.meta.env.VITE_FINNHUB_KEY?.trim();
  if (!rawKey || rawKey === 'your_finnhub_api_key_here') {
    return '';
  }
  return rawKey;
}

export function useMarketFeed(initialPrices) {
  const [feedMode, setFeedModeState] = useState('live');
  const [liveStatus, setLiveStatus] = useState('connecting');
  const feedModeRef = useRef('live');

  const setFeedMode = useCallback((nextModeOrUpdater) => {
    const next =
      typeof nextModeOrUpdater === 'function'
        ? nextModeOrUpdater(feedModeRef.current)
        : nextModeOrUpdater;
    if (next === feedModeRef.current) return;
    feedModeRef.current = next;
    setFeedModeState(next);
    if (next === 'live') {
      setLiveStatus('connecting');
    }
  }, []);

  const connectionStatus = feedMode === 'simulated' ? 'simulated' : liveStatus;
  const [marketPrices, setMarketPrices] = useState(initialPrices);
  const [priceHistory, setPriceHistory] = useState(() => {
    const now = formatTime();
    const initial = {};
    Object.keys(initialPrices).forEach((symbol) => {
      initial[symbol] = [{ time: now, price: initialPrices[symbol] }];
    });
    return initial;
  });

  const latestPricesRef = useRef(initialPrices);
  const bufferedPricesRef = useRef({});
  const lastLiveTickRef = useRef({});
  const binanceOpenRef = useRef(false);
  const finnhubOpenRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    bufferedPricesRef.current = {};
    lastLiveTickRef.current = {};
    binanceOpenRef.current = false;
    finnhubOpenRef.current = false;

    const flushBufferedPrices = () => {
      if (cancelled) return;
      const entries = Object.entries(bufferedPricesRef.current);
      if (entries.length === 0) return;

      bufferedPricesRef.current = {};
      const now = formatTime();
      const nextPrices = { ...latestPricesRef.current };

      entries.forEach(([symbol, price]) => {
        nextPrices[symbol] = price;
      });

      latestPricesRef.current = nextPrices;
      setMarketPrices(nextPrices);
      setPriceHistory((prevHistory) => {
        const nextHistory = { ...prevHistory };
        entries.forEach(([symbol, price]) => {
          const series = prevHistory[symbol] || [];
          nextHistory[symbol] = [...series, { time: now, price }].slice(
            -MAX_HISTORY_POINTS
          );
        });
        return nextHistory;
      });
    };

    if (feedMode === 'simulated') {
      const simIntervalId = setInterval(() => {
        if (cancelled) return;
        const now = formatTime();
        const updated = {};

        Object.keys(latestPricesRef.current).forEach((symbol) => {
          updated[symbol] = nextSimulatedPrice(latestPricesRef.current[symbol]);
        });

        latestPricesRef.current = updated;
        setMarketPrices(updated);
        setPriceHistory((prevHistory) => {
          const nextHistory = { ...prevHistory };
          Object.keys(updated).forEach((symbol) => {
            const series = prevHistory[symbol] || [];
            nextHistory[symbol] = [
              ...series,
              { time: now, price: updated[symbol] },
            ].slice(-MAX_HISTORY_POINTS);
          });
          return nextHistory;
        });
      }, SIM_INTERVAL_MS);

      return () => {
        cancelled = true;
        clearInterval(simIntervalId);
      };
    }

    // Live mode with automatic graceful fallback to simulated ticks
    const finnhubKey = getFinnhubKey();
    let binanceWs = null;
    let finnhubWs = null;
    let abortController = null;
    let binanceAttemptEnded = false;
    let finnhubAttemptEnded = !finnhubKey;

    const syncConnectionStatus = () => {
      if (cancelled) return;
      if (binanceOpenRef.current || finnhubOpenRef.current) {
        setLiveStatus('connected');
      } else if (binanceAttemptEnded && finnhubAttemptEnded) {
        setLiveStatus('simulated');
      } else {
        setLiveStatus('connecting');
      }
    };

    const bufferPrice = (symbol, rawPrice, markLive) => {
      const parsed = Number(rawPrice);
      if (!Number.isFinite(parsed) || parsed <= 0) return;
      bufferedPricesRef.current[symbol] = Number(parsed.toFixed(2));
      if (markLive) {
        lastLiveTickRef.current[symbol] = Date.now();
      }
    };

    // Flush buffered WS/REST/fallback ticks on a clean 1500ms interval
    const flushIntervalId = setInterval(flushBufferedPrices, FLUSH_INTERVAL_MS);

    // Binance Spot combined WebSocket for BTC, ETH, SOL (no API key required)
    try {
      binanceWs = new WebSocket(BINANCE_WS_URL);

      binanceWs.onopen = () => {
        if (cancelled) {
          binanceWs.close();
          return;
        }
        binanceOpenRef.current = true;
        binanceAttemptEnded = true;
        syncConnectionStatus();
      };

      binanceWs.onmessage = (event) => {
        if (cancelled) return;
        try {
          const payload = JSON.parse(event.data);
          const ticker = payload?.data;
          const symbol = ticker?.s ? BINANCE_SYMBOL_MAP[ticker.s] : undefined;
          if (symbol && ticker?.c !== undefined) {
            bufferPrice(symbol, ticker.c, true);
          }
        } catch {
          // Ignore malformed WebSocket payloads
        }
      };

      binanceWs.onerror = () => {
        if (cancelled) return;
        binanceOpenRef.current = false;
        binanceAttemptEnded = true;
        syncConnectionStatus();
      };

      binanceWs.onclose = () => {
        if (cancelled) return;
        binanceOpenRef.current = false;
        binanceAttemptEnded = true;
        syncConnectionStatus();
      };
    } catch {
      binanceOpenRef.current = false;
      binanceAttemptEnded = true;
      queueMicrotask(syncConnectionStatus);
    }

    // Finnhub REST initial quotes + WebSocket for AAPL, NVDA, MSFT (optional key)
    if (finnhubKey) {
      abortController = new AbortController();

      Promise.allSettled(
        STOCK_SYMBOLS.map(async (symbol) => {
          const res = await fetch(
            `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(
              symbol
            )}&token=${encodeURIComponent(finnhubKey)}`,
            { signal: abortController.signal }
          );
          if (!res.ok) return;
          const quote = await res.json();
          if (!cancelled && quote?.c !== undefined) {
            // Seed latest quote without marking WS tick timestamp so closed
            // markets smoothly fall back to simulated drift after LIVE_STALE_MS
            bufferPrice(symbol, quote.c, false);
          }
        })
      );

      try {
        finnhubWs = new WebSocket(
          `wss://ws.finnhub.io?token=${encodeURIComponent(finnhubKey)}`
        );

        finnhubWs.onopen = () => {
          if (cancelled) {
            finnhubWs.close();
            return;
          }
          finnhubOpenRef.current = true;
          finnhubAttemptEnded = true;
          syncConnectionStatus();

          STOCK_SYMBOLS.forEach((symbol) => {
            if (finnhubWs.readyState === WebSocket.OPEN) {
              finnhubWs.send(JSON.stringify({ type: 'subscribe', symbol }));
            }
          });
        };

        finnhubWs.onmessage = (event) => {
          if (cancelled) return;
          try {
            const payload = JSON.parse(event.data);
            if (payload?.type !== 'trade' || !Array.isArray(payload.data)) {
              return;
            }
            payload.data.forEach((trade) => {
              if (trade?.s && STOCK_SYMBOL_SET.has(trade.s)) {
                bufferPrice(trade.s, trade.p, true);
              }
            });
          } catch {
            // Ignore malformed WebSocket payloads
          }
        };

        finnhubWs.onerror = () => {
          if (cancelled) return;
          finnhubOpenRef.current = false;
          finnhubAttemptEnded = true;
          syncConnectionStatus();
        };

        finnhubWs.onclose = () => {
          if (cancelled) return;
          finnhubOpenRef.current = false;
          finnhubAttemptEnded = true;
          syncConnectionStatus();
        };
      } catch {
        finnhubOpenRef.current = false;
        finnhubAttemptEnded = true;
        queueMicrotask(syncConnectionStatus);
      }
    }

    // 3s simulated fallback for any symbol without an active live tick
    const simFallbackIntervalId = setInterval(() => {
      if (cancelled) return;
      const nowMs = Date.now();

      Object.keys(latestPricesRef.current).forEach((symbol) => {
        const lastLive = lastLiveTickRef.current[symbol] || 0;
        const isCrypto = CRYPTO_SYMBOL_SET.has(symbol);
        const isStock = STOCK_SYMBOL_SET.has(symbol);

        const hasActiveLiveTick =
          (isCrypto &&
            binanceOpenRef.current &&
            nowMs - lastLive < LIVE_STALE_MS) ||
          (isStock &&
            Boolean(finnhubKey) &&
            finnhubOpenRef.current &&
            nowMs - lastLive < LIVE_STALE_MS);

        if (
          !hasActiveLiveTick &&
          bufferedPricesRef.current[symbol] === undefined
        ) {
          bufferedPricesRef.current[symbol] = nextSimulatedPrice(
            latestPricesRef.current[symbol]
          );
        }
      });
    }, SIM_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(flushIntervalId);
      clearInterval(simFallbackIntervalId);

      if (abortController) {
        abortController.abort();
      }

      if (binanceWs) {
        binanceWs.onopen = null;
        binanceWs.onmessage = null;
        binanceWs.onerror = null;
        binanceWs.onclose = null;
        if (
          binanceWs.readyState === WebSocket.OPEN ||
          binanceWs.readyState === WebSocket.CONNECTING
        ) {
          binanceWs.close();
        }
      }

      if (finnhubWs) {
        if (finnhubWs.readyState === WebSocket.OPEN) {
          STOCK_SYMBOLS.forEach((symbol) => {
            try {
              finnhubWs.send(JSON.stringify({ type: 'unsubscribe', symbol }));
            } catch {
              // Ignore send failures during teardown
            }
          });
        }
        finnhubWs.onopen = null;
        finnhubWs.onmessage = null;
        finnhubWs.onerror = null;
        finnhubWs.onclose = null;
        if (
          finnhubWs.readyState === WebSocket.OPEN ||
          finnhubWs.readyState === WebSocket.CONNECTING
        ) {
          finnhubWs.close();
        }
      }
    };
  }, [feedMode]);

  return {
    marketPrices,
    priceHistory,
    feedMode,
    setFeedMode,
    connectionStatus,
  };
}
