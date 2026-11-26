import { useEffect, useId } from 'react';
import { t } from '../../i18n/strings';
import type { City } from '../../lib/cities';
import { useCitySearch } from '../../hooks/useCitySearch';

interface CityComboboxProps {
  acceptLanguage: string;
  onSelect: (city: City) => void;
  /** Externally chosen place label (e.g. from "Load example"); shown when it changes. */
  value?: string;
  error?: string;
}

export function CityCombobox({ acceptLanguage, onSelect, value, error }: CityComboboxProps) {
  const listId = useId();
  const errorId = useId();
  const {
    query,
    setQuery,
    suggestions,
    open,
    setOpen,
    loading,
    activeIndex,
    setActiveIndex,
    onKeyDown,
    selectCity,
  } = useCitySearch({ acceptLanguage, onSelect });

  useEffect(() => {
    if (value !== undefined) setQuery(value);
  }, [value, setQuery]);

  return (
    <div className="relative">
      <label htmlFor="city-combobox" className="mb-1 block text-[length:var(--text-xs)] uppercase tracking-wide text-[var(--text-muted)]">
        {t('place')}
      </label>
      <input
        id="city-combobox"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-describedby={error ? errorId : undefined}
        aria-activedescendant={activeIndex >= 0 ? `${listId}-opt-${activeIndex}` : undefined}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          setActiveIndex(-1);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          window.setTimeout(() => setOpen(false), 150);
        }}
        onKeyDown={onKeyDown}
        placeholder={t('placePlaceholder')}
        autoComplete="off"
        className="w-full rounded-sm border border-[var(--rule)] bg-[var(--surface)] px-3 py-2 text-[length:var(--text-base)] text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
      />
      {error ? (
        <p id={errorId} className="mt-1 text-xs text-[var(--danger)]" role="alert">
          {error}
        </p>
      ) : null}
      {open && (suggestions.length > 0 || loading) ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-sm border border-[var(--rule)] bg-[var(--surface)] shadow-sm"
        >
          {loading ? (
            <li className="px-3 py-2 text-sm text-[var(--text-muted)]">{t('comboboxLoading')}</li>
          ) : null}
          {suggestions.map((city, index) => (
            <li
              key={`${city.lat}-${city.lon}-${city.name}`}
              id={`${listId}-opt-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              className={`cursor-pointer px-3 py-2 text-sm ${index === activeIndex ? 'bg-[var(--accent)] text-white' : 'hover:bg-[var(--bg)]'}`}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => selectCity(city)}
            >
              {city.name}
              {city.admin1 ? `, ${city.admin1}` : ''}, {city.countryCode}
            </li>
          ))}
          {!loading && suggestions.length === 0 ? (
            <li className="px-3 py-2 text-sm text-[var(--text-muted)]">{t('comboboxNoResults')}</li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}