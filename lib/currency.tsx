import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';

export type TradeCurrency = 'USD' | 'EUR' | 'GBP' | 'JPY';

export interface CurrencyMeta {
  code: TradeCurrency;
  symbol: string;
  label: string;
  decimals: number;
}

export const SUPPORTED_CURRENCIES: CurrencyMeta[] = [
  { code: 'USD', symbol: '$', label: 'US Dollar', decimals: 2 },
  { code: 'EUR', symbol: '€', label: 'Euro (EU)', decimals: 2 },
  { code: 'GBP', symbol: '£', label: 'British Pound', decimals: 2 },
  { code: 'JPY', symbol: '¥', label: 'Japanese Yen', decimals: 0 }
];

export const DEFAULT_FX_RATES: Record<TradeCurrency, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  JPY: 154.5
};

const STORAGE_RATE_KEY = 'redbird_fx_rates_v1';
const STORAGE_PREF_KEY = 'redbird_trade_currency_v1';
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

interface StoredRatesPayload {
  rates: Record<TradeCurrency, number>;
  fetchedAt: number;
  source: string;
}

interface CurrencyContextValue {
  currency: TradeCurrency;
  setCurrency: (next: TradeCurrency) => void;
  rates: Record<TradeCurrency, number>;
  lastUpdated: string;
  sourceLabel: string;
  isRefreshing: boolean;
  refreshRates: () => Promise<void>;
  convertFromUsd: (usdAmount: number, target?: TradeCurrency) => number;
  formatCurrency: (
    usdAmount: number,
    target?: TradeCurrency,
    options?: { showCode?: boolean; maximumFractionDigits?: number }
  ) => string;
  getMeta: (target?: TradeCurrency) => CurrencyMeta;
}

const CurrencyContext = createContext<CurrencyContextValue | undefined>(undefined);

function isValidRateSet(candidate: any): candidate is Record<TradeCurrency, number> {
  return (
    candidate &&
    typeof candidate.EUR === 'number' &&
    candidate.EUR > 0 &&
    typeof candidate.GBP === 'number' &&
    candidate.GBP > 0 &&
    typeof candidate.JPY === 'number' &&
    candidate.JPY > 0
  );
}

export const CurrencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currency, setCurrencyState] = useState<TradeCurrency>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_PREF_KEY);
      if (saved === 'USD' || saved === 'EUR' || saved === 'GBP' || saved === 'JPY') {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'USD';
  });

  const [rates, setRates] = useState<Record<TradeCurrency, number>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_RATE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StoredRatesPayload;
        if (parsed && isValidRateSet(parsed.rates)) {
          return parsed.rates;
        }
      }
    } catch {
      // ignore
    }
    return DEFAULT_FX_RATES;
  });

  const [sourceLabel, setSourceLabel] = useState<string>('Live FX Feed');
  const [lastUpdated, setLastUpdated] = useState<string>('Synced');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const setCurrency = useCallback((next: TradeCurrency) => {
    setCurrencyState(next);
    try {
      localStorage.setItem(STORAGE_PREF_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const refreshRates = useCallback(async (silent = false) => {
    if (!silent) setIsRefreshing(true);
    try {
      let nextRates: Record<TradeCurrency, number> | null = null;
      let nextSource = 'Open ER-API Spot';

      try {
        const res = await fetch('https://open.er-api.com/v6/latest/USD');
        if (res.ok) {
          const data = await res.json();
          if (data?.rates && isValidRateSet(data.rates)) {
            nextRates = {
              USD: 1,
              EUR: Number(data.rates.EUR),
              GBP: Number(data.rates.GBP),
              JPY: Number(data.rates.JPY)
            };
          }
        }
      } catch {
        // fallback below
      }

      if (!nextRates) {
        const res2 = await fetch('https://api.frankfurter.app/latest?from=USD&to=EUR,GBP,JPY');
        if (res2.ok) {
          const data2 = await res2.json();
          if (data2?.rates && isValidRateSet(data2.rates)) {
            nextRates = {
              USD: 1,
              EUR: Number(data2.rates.EUR),
              GBP: Number(data2.rates.GBP),
              JPY: Number(data2.rates.JPY)
            };
            nextSource = 'ECB Frankfurter Spot';
          }
        }
      }

      if (nextRates) {
        setRates(nextRates);
        setSourceLabel(nextSource);
        const now = Date.now();
        setLastUpdated(new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        try {
          const payload: StoredRatesPayload = {
            rates: nextRates,
            fetchedAt: now,
            source: nextSource
          };
          localStorage.setItem(STORAGE_RATE_KEY, JSON.stringify(payload));
        } catch {
          // ignore
        }
      } else {
        setSourceLabel('Baseline Reference');
      }
    } catch {
      setSourceLabel('Baseline Reference');
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let shouldFetch = true;
    try {
      const raw = localStorage.getItem(STORAGE_RATE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StoredRatesPayload;
        if (parsed && isValidRateSet(parsed.rates) && Date.now() - parsed.fetchedAt < CACHE_TTL_MS) {
          setRates(parsed.rates);
          setSourceLabel(parsed.source || 'Cached Live FX');
          setLastUpdated(
            new Date(parsed.fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          );
          shouldFetch = false;
        }
      }
    } catch {
      // ignore
    }

    if (shouldFetch) {
      refreshRates(true);
    }
  }, [refreshRates]);

  const getMeta = useCallback((target?: TradeCurrency): CurrencyMeta => {
    const code = target || currency;
    return SUPPORTED_CURRENCIES.find((c) => c.code === code) || SUPPORTED_CURRENCIES[0];
  }, [currency]);

  const convertFromUsd = useCallback(
    (usdAmount: number, target?: TradeCurrency) => {
      const code = target || currency;
      const rate = rates[code] ?? 1;
      return (Number.isFinite(usdAmount) ? usdAmount : 0) * rate;
    },
    [currency, rates]
  );

  const formatCurrency = useCallback(
    (
      usdAmount: number,
      target?: TradeCurrency,
      options?: { showCode?: boolean; maximumFractionDigits?: number }
    ) => {
      const code = target || currency;
      const meta = SUPPORTED_CURRENCIES.find((c) => c.code === code) || SUPPORTED_CURRENCIES[0];
      const converted = convertFromUsd(usdAmount, code);
      const frac = options?.maximumFractionDigits ?? meta.decimals;
      const formattedNum = converted.toLocaleString('en-US', {
        minimumFractionDigits: frac,
        maximumFractionDigits: frac
      });
      return options?.showCode ? `${meta.symbol}${formattedNum} ${code}` : `${meta.symbol}${formattedNum}`;
    },
    [currency, convertFromUsd]
  );

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        setCurrency,
        rates,
        lastUpdated,
        sourceLabel,
        isRefreshing,
        refreshRates: () => refreshRates(false),
        convertFromUsd,
        formatCurrency,
        getMeta
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
};

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    throw new Error('useCurrency must be used within CurrencyProvider');
  }
  return ctx;
}

interface CurrencyConverterWidgetProps {
  compact?: boolean;
  align?: 'left' | 'right';
}

export const CurrencyConverterWidget: React.FC<CurrencyConverterWidgetProps> = ({
  compact = false,
  align = 'right'
}) => {
  const {
    currency,
    setCurrency,
    rates,
    lastUpdated,
    sourceLabel,
    isRefreshing,
    refreshRates,
    formatCurrency,
    getMeta
  } = useCurrency();

  const [isOpen, setIsOpen] = useState(false);
  const [calcUsdInput, setCalcUsdInput] = useState<string>('10000');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const activeMeta = getMeta(currency);
  const numericInput = Math.max(0, parseFloat(calcUsdInput) || 0);

  return (
    <div ref={containerRef} className="relative inline-flex items-center">
      {/* Compact Trigger + Quick Selector */}
      <div className="flex items-center rounded-xl bg-[#102647]/85 border border-[#12A9C9]/30 p-0.5 shadow-sm">
        <div className="hidden xl:flex items-center gap-0.5 pr-1">
          {SUPPORTED_CURRENCIES.map((item) => {
            const active = item.code === currency;
            return (
              <button
                key={item.code}
                type="button"
                onClick={() => setCurrency(item.code)}
                className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold transition-all ${
                  active
                    ? 'bg-[#12A9C9] text-[#071426] shadow'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
                title={`Switch pricing to ${item.label}`}
              >
                {item.symbol} {item.code}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className={`flex items-center gap-1.5 rounded-lg font-mono font-bold transition-colors ${
            compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-1.5 text-xs'
          } text-white hover:bg-[#142A50]`}
          aria-expanded={isOpen}
          aria-label="Open live trade currency converter"
        >
          <span className="text-[#12A9C9]">{activeMeta.symbol}</span>
          <span>{currency}</span>
          <span className="hidden sm:inline text-[9px] text-slate-400 font-normal">
            {currency === 'USD'
              ? `1 USD`
              : `${(rates[currency] || 1).toFixed(currency === 'JPY' ? 1 : 2)}`}
          </span>
          <svg
            className={`w-3 h-3 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </div>

      {/* Live Trade FX Converter Popover */}
      {isOpen && (
        <div
          className={`absolute top-full mt-2 z-50 w-72 sm:w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl bg-[#0A182E]/98 backdrop-blur-xl border border-[#12A9C9]/35 shadow-2xl p-4 space-y-3.5 text-xs ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#12A9C9]">
                Live Trade FX Desk
              </p>
              <p className="text-[10px] text-slate-400 font-mono">
                {sourceLabel} · {lastUpdated}
              </p>
            </div>
            <button
              type="button"
              onClick={refreshRates}
              disabled={isRefreshing}
              className="px-2.5 py-1 rounded-lg bg-[#142A50] hover:bg-[#12A9C9] text-slate-200 hover:text-[#071426] text-[10px] font-bold border border-white/10 transition-colors"
            >
              {isRefreshing ? 'Syncing...' : '↻ Refresh'}
            </button>
          </div>

          {/* 4 Trade Currencies Selector Grid */}
          <div className="grid grid-cols-4 gap-1.5">
            {SUPPORTED_CURRENCIES.map((item) => {
              const active = item.code === currency;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setCurrency(item.code)}
                  className={`py-2 px-1.5 rounded-xl border text-center transition-all ${
                    active
                      ? 'bg-[#12A9C9] text-[#071426] border-[#12A9C9] font-extrabold shadow-md'
                      : 'bg-[#071426] text-slate-300 border-white/10 hover:border-white/25'
                  }`}
                >
                  <span className="block text-sm leading-none">{item.symbol}</span>
                  <span className="block text-[10px] font-mono mt-1">{item.code}</span>
                </button>
              );
            })}
          </div>

          {/* Interactive Amount Trade Calculator */}
          <div className="p-3 rounded-xl bg-[#071426] border border-white/10 space-y-2.5">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                FOB Order Amount (USD Baseline)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-mono">$</span>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={calcUsdInput}
                  onChange={(e) => setCalcUsdInput(e.target.value)}
                  className="w-full pl-7 pr-3 py-1.5 rounded-lg bg-[#102647] border border-white/10 text-white font-mono text-xs focus:outline-none focus:border-[#12A9C9]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
              {SUPPORTED_CURRENCIES.map((item) => (
                <div
                  key={item.code}
                  onClick={() => setCurrency(item.code)}
                  className={`p-2 rounded-lg border cursor-pointer transition-colors ${
                    item.code === currency
                      ? 'bg-[#142A50] border-[#12A9C9]/60 text-white'
                      : 'bg-[#102647]/50 border-white/5 text-slate-300 hover:border-white/20'
                  }`}
                >
                  <div className="flex justify-between text-[9px] text-slate-400">
                    <span>{item.code}</span>
                    <span>
                      {item.code === 'USD'
                        ? '1.00'
                        : rates[item.code].toFixed(item.code === 'JPY' ? 2 : 4)}
                    </span>
                  </div>
                  <div className="font-bold text-[#12A9C9] truncate mt-0.5">
                    {formatCurrency(numericInput, item.code)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="text-[10px] text-slate-400 leading-relaxed">
            Selecting a currency converts catalog pricing tables, volume calculators, and export invoice KPIs live.
          </p>
        </div>
      )}
    </div>
  );
};
