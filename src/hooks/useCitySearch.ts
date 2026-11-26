import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { cityLabel, decodeCityRow, searchLocalCities, type City } from '../lib/cities';
import { mergeCitySuggestions, parseNominatimResponse } from '../lib/nominatim';
import { createRateLimiter, debounce } from '../lib/timing';

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const DEBOUNCE_MS = 600;
const MIN_QUERY = 3;
const RATE_MS = 1000;

interface UseCitySearchOptions {
  acceptLanguage: string;
  onSelect: (city: City) => void;
}

/** City combobox state: local + Nominatim suggestions with debounce, rate limit and keyboard handling. */
export function useCitySearch({ acceptLanguage, onSelect }: UseCitySearchOptions) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<City[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [offline, setOffline] = useState(false);
  const citiesRef = useRef<City[] | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const limiter = useRef(createRateLimiter(RATE_MS));
  const retryRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const latestQueryRef = useRef('');
  const runSearchRef = useRef<(q: string) => Promise<void>>(async () => undefined);

  const ensureCities = useCallback(async (): Promise<City[]> => {
    if (citiesRef.current) return citiesRef.current;
    const mod = await import('../data/cities.json');
    const raw = mod.default as unknown;
    const list = Array.isArray(raw) ? raw.map(decodeCityRow).filter((c): c is City => c !== null) : [];
    citiesRef.current = list;
    return list;
  }, []);

  const runSearch = useCallback(
    async (q: string) => {
      const trimmed = q.trim();
      if (trimmed.length < MIN_QUERY) {
        setSuggestions([]);
        setLoading(false);
        return;
      }
      const local = searchLocalCities(await ensureCities(), trimmed);
      if (!navigator.onLine) {
        setOffline(true);
        setSuggestions(local);
        setLoading(false);
        return;
      }
      const wait = limiter.current.msUntilReady();
      if (wait > 0) {
        // Respect Nominatim's 1 req/s policy by deferring, not dropping, the latest query.
        clearTimeout(retryRef.current);
        retryRef.current = setTimeout(() => void runSearchRef.current(q), wait);
        return;
      }
      if (q !== latestQueryRef.current) return; // superseded while waiting
      limiter.current.markRan();
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);
      try {
        const url = `${NOMINATIM_URL}?format=jsonv2&limit=8&addressdetails=1&q=${encodeURIComponent(trimmed)}`;
        const res = await fetch(url, {
          signal: controller.signal,
          headers: { 'accept-language': acceptLanguage },
          referrerPolicy: 'strict-origin-when-cross-origin',
        });
        if (!res.ok) throw new Error('search failed');
        const remote = parseNominatimResponse(await res.json());
        setOffline(false);
        setSuggestions(mergeCitySuggestions(local, remote));
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setOffline(true);
        setSuggestions(local);
      } finally {
        setLoading(false);
      }
    },
    [acceptLanguage, ensureCities],
  );

  runSearchRef.current = runSearch;
  const debouncedSearch = useRef(debounce((q: string) => void runSearchRef.current(q), DEBOUNCE_MS)).current;

  useEffect(() => () => clearTimeout(retryRef.current), []);

  useEffect(() => {
    latestQueryRef.current = query;
    if (!open) return;
    debouncedSearch(query);
  }, [query, open, debouncedSearch]);

  const selectCity = useCallback(
    (city: City) => {
      setQuery(cityLabel(city));
      setOpen(false);
      setActiveIndex(-1);
      onSelect(city);
    },
    [onSelect],
  );

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (!open || suggestions.length === 0) {
        if (event.key === 'ArrowDown' && suggestions.length > 0) {
          setOpen(true);
          setActiveIndex(0);
          event.preventDefault();
        }
        return;
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActiveIndex((i) => (i + 1) % suggestions.length);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveIndex((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
      } else if (event.key === 'Enter') {
        event.preventDefault();
        const pick = suggestions[activeIndex] ?? suggestions[0];
        if (pick) selectCity(pick);
      } else if (event.key === 'Escape') {
        setOpen(false);
        setActiveIndex(-1);
      }
    },
    [activeIndex, open, selectCity, suggestions],
  );

  return {
    query,
    setQuery,
    suggestions,
    open,
    setOpen,
    loading,
    offline,
    activeIndex,
    setActiveIndex,
    onKeyDown,
    selectCity,
  };
}