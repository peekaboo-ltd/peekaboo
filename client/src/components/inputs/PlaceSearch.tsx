import {
  useState,
  useEffect,
  useCallback,
  useRef,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { controlClassName } from './control';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import {
  retrievePlace,
  suggestPlaces,
  type SearchSuggestion,
} from '@/utils/googlePlaces.util';
import { useI18n } from '@/i18n/i18n';

export interface PlaceSearchResult {
  coordinates: {
    latitude: number;
    longitude: number;
  };
  formattedAddress: string;
  name: string;
  /** Google place ID. */
  placeId?: string;
}

const SUGGEST_DEBOUNCE_MS = 200;

interface PlaceSearchProps {
  onLocationSelect: (location: PlaceSearchResult) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  value?: string;
  onChange?: (value: string) => void;
  country?: string | string[];
  emptyOption?: {
    label: string;
    description?: string;
    icon?: ReactNode;
    disabled?: boolean;
    onSelect: () => void | Promise<void>;
  };
}

const PlaceSearch = ({
  onLocationSelect,
  placeholder,
  className = '',
  disabled = false,
  value,
  onChange,
  country,
  emptyOption,
}: PlaceSearchProps) => {
  const { t, language } = useI18n();
  const resolvedPlaceholder = placeholder ?? t('common.searchLocation');
  const [inputValue, setInputValue] = useState(value || '');
  const [predictions, setPredictions] = useState<SearchSuggestion[]>([]);
  const [dropdownPosition, setDropdownPosition] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLUListElement>(null);
  const sessionRef = useRef<{ token?: google.maps.places.AutocompleteSessionToken }>({});
  const suggestTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const predictionRequest = useRef(0);
  const [mapsFailed, setMapsFailed] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const normalizedCountry = (typeof country === 'string' ? [country] : country)?.map(
    (countryCode) => countryCode.toLowerCase(),
  );
  const countryKey = normalizedCountry?.join(',');
  const isMapsUnavailable = inputValue.length > 2 && mapsFailed;
  const showEmptyOption = Boolean(
    emptyOption && isFocused && inputValue.trim().length === 0,
  );

  const handlePlaceSelect = useCallback(
    (place: Awaited<ReturnType<typeof retrievePlace>>) => {
      const { formattedAddress } = place;
      const result: PlaceSearchResult = {
        coordinates: {
          latitude: Number(place.latitude.toFixed(8)),
          longitude: Number(place.longitude.toFixed(8)),
        },
        formattedAddress,
        name: place.name || '',
        placeId: place.placeId,
      };

      setInputValue(formattedAddress || place.name || '');
      setPredictions([]);
      onLocationSelect(result);

      if (onChange) {
        onChange(formattedAddress || place.name || '');
      }
    },
    [onLocationSelect, onChange]
  );

  useEffect(
    () => () => {
      if (suggestTimerRef.current) clearTimeout(suggestTimerRef.current);
      predictionRequest.current += 1;
    },
    [],
  );

  useEffect(() => {
    if (value !== undefined) {
      setInputValue(value);
    }
  }, [value]);

  const getViewportMetrics = useCallback(() => {
    const visualViewport = window.visualViewport;
    if (visualViewport) {
      return {
        height: visualViewport.height,
        offsetTop: visualViewport.offsetTop,
        offsetLeft: visualViewport.offsetLeft,
      };
    }
    return {
      height: window.innerHeight,
      offsetTop: 0,
      offsetLeft: 0,
    };
  }, []);

  const updateDropdownPosition = useCallback(() => {
    if (inputRef.current) {
      const rect = inputRef.current.getBoundingClientRect();
      const viewport = getViewportMetrics();
      const maxDropdownHeight = 240;
      const availableBelow = viewport.height - rect.bottom;
      const availableAbove = rect.top;
      const shouldOpenAbove = availableBelow < 140 && availableAbove > availableBelow;
      const height = Math.min(
        maxDropdownHeight,
        Math.max(availableBelow, availableAbove, 120)
      );

      setDropdownPosition({
        top: shouldOpenAbove
          ? Math.max(viewport.offsetTop, rect.top - height - 6)
          : Math.max(viewport.offsetTop, rect.bottom + 6),
        left: rect.left + viewport.offsetLeft,
        width: rect.width,
        maxHeight: height,
      });
    }
  }, [getViewportMetrics]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);

    if (onChange) {
      onChange(newValue);
    }

    const requestId = ++predictionRequest.current;
    if (suggestTimerRef.current) clearTimeout(suggestTimerRef.current);

    if (newValue.length <= 2) {
      sessionRef.current = {};
      setPredictions([]);
      setMapsFailed(false);
      setIsSearching(false);
      return;
    }

    // Show the skeleton straight away, not after the debounce, so typing
    // always gets immediate feedback.
    setIsSearching(true);
    setMapsFailed(false);
    updateDropdownPosition();
    suggestTimerRef.current = setTimeout(() => {
      suggestPlaces({
        query: newValue,
        session: sessionRef.current,
        country: countryKey ? countryKey.split(',') : undefined,
        language,
      })
        .then((suggestions) => {
          if (requestId !== predictionRequest.current) return;
          setPredictions(suggestions);
          setMapsFailed(false);
          setIsSearching(false);
          updateDropdownPosition();
        })
        .catch(() => {
          if (requestId !== predictionRequest.current) return;
          setPredictions([]);
          setMapsFailed(true);
          setIsSearching(false);
        });
    }, SUGGEST_DEBOUNCE_MS);
  };

  const isDropdownOpen = predictions.length > 0 || isSearching;

  useEffect(() => {
    if (isDropdownOpen) {
      updateDropdownPosition();
      const handleResize = () => updateDropdownPosition();
      const handleScroll = () => updateDropdownPosition();
      const visualViewport = window.visualViewport;
      window.addEventListener('resize', handleResize);
      window.addEventListener('scroll', handleScroll, true);
      if (visualViewport) {
        visualViewport.addEventListener('resize', handleResize);
        visualViewport.addEventListener('scroll', handleScroll);
      }
      return () => {
        window.removeEventListener('resize', handleResize);
        window.removeEventListener('scroll', handleScroll, true);
        if (visualViewport) {
          visualViewport.removeEventListener('resize', handleResize);
          visualViewport.removeEventListener('scroll', handleScroll);
        }
      };
    }
  }, [isDropdownOpen, updateDropdownPosition]);

  const handleSuggestionClick = (
    suggestion: SearchSuggestion,
    e: React.MouseEvent
  ) => {
    e.preventDefault();
    e.stopPropagation();
    sessionRef.current = {};
    const requestId = ++predictionRequest.current;

    retrievePlace(suggestion)
      .then((place) => {
        if (requestId !== predictionRequest.current) return;
        handlePlaceSelect(place);
        setPredictions([]);
        setDropdownPosition(null);
      })
      .catch(() => {
        if (requestId === predictionRequest.current) setMapsFailed(true);
      });
  };

  const handleInputBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    // Check if the focus is moving to the dropdown
    const relatedTarget = e.relatedTarget as HTMLElement;
    if (dropdownRef.current && dropdownRef.current.contains(relatedTarget)) {
      return; // Don't close if clicking on dropdown
    }
    // Delay closing to allow click events to fire
    setTimeout(() => {
      setIsFocused(false);
      setIsSearching(false);
      setPredictions([]);
      setDropdownPosition(null);
    }, 200);
  };

  const handleEmptyOptionSelect = () => {
    if (!emptyOption || emptyOption.disabled) return;

    setIsFocused(false);
    setPredictions([]);
    setDropdownPosition(null);
    inputRef.current?.blur();
    void emptyOption.onSelect();
  };

  const dropdownContent =
    (showEmptyOption || isDropdownOpen) && dropdownPosition ? (
    <ul
      ref={dropdownRef}
      data-place-search-dropdown
      className="pointer-events-auto fixed z-[10000] max-h-60 overflow-auto rounded-(--radius-control) border border-(--line) bg-(--paper) py-1 shadow-(--shadow-menu)"
      role="listbox"
      aria-busy={isSearching || undefined}
      style={{
        top: `${dropdownPosition.top}px`,
        left: `${dropdownPosition.left}px`,
        width: `${dropdownPosition.width}px`,
        maxHeight: `${dropdownPosition.maxHeight}px`,
      }}
      onMouseDown={(e) => {
        // Prevent input blur when clicking on dropdown
        e.preventDefault();
      }}
      onBlur={(event) => {
        const nextTarget = event.relatedTarget as Node | null;
        if (nextTarget && dropdownRef.current?.contains(nextTarget)) return;
        setIsFocused(false);
        setIsSearching(false);
        setPredictions([]);
        setDropdownPosition(null);
      }}
    >
      {showEmptyOption && emptyOption ? (
        <li
          className="flex cursor-pointer items-center gap-3 px-4 py-2.5 outline-none transition-[background-color,opacity] duration-200 ease-(--ease-flat) hover:bg-(--surface) focus-visible:bg-(--surface) aria-disabled:pointer-events-none aria-disabled:opacity-50"
          onClick={handleEmptyOptionSelect}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              handleEmptyOptionSelect();
            }
          }}
          role="option"
          aria-selected="false"
          aria-disabled={emptyOption.disabled || undefined}
          tabIndex={emptyOption.disabled ? -1 : 0}
        >
          {emptyOption.icon ? (
            <span
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-(--surface) text-(--ink)"
              aria-hidden="true"
            >
              {emptyOption.icon}
            </span>
          ) : null}
          <span className="min-w-0">
            <strong className="block text-sm font-normal text-(--ink)">
              {emptyOption.label}
            </strong>
            {emptyOption.description ? (
              <span className="mt-0.5 block text-[0.8125rem] text-(--muted)">
                {emptyOption.description}
              </span>
            ) : null}
          </span>
        </li>
      ) : null}

      {isSearching ? (
        <li role="presentation" data-place-search-loading>
          <p
            role="status"
            className="flex items-center gap-2 px-4 pt-2 pb-1 text-[0.8125rem] text-(--muted)"
          >
            <Spinner aria-hidden="true" className="size-3.5" />
            {t('common.searchingPlaces')}
          </p>
          {[0, 1, 2].map((row) => (
            <span key={row} aria-hidden="true" className="block px-4 py-2.5">
              <Skeleton
                className="h-3.5 rounded-sm bg-(--surface)"
                style={{ width: `${[62, 48, 55][row]}%` }}
              />
              <Skeleton
                className="mt-1.5 h-3 rounded-sm bg-(--surface)"
                style={{ width: `${[80, 70, 76][row]}%` }}
              />
            </span>
          ))}
        </li>
      ) : null}

      {!isSearching && predictions.map((prediction) => (
        <li
          key={prediction.placeId}
          className="cursor-pointer px-4 py-2.5 transition-[background-color] duration-200 ease-(--ease-flat) hover:bg-(--surface)"
          onMouseDown={(e) => handleSuggestionClick(prediction, e)}
          role="option"
        >
          <strong className="block text-sm font-normal text-(--ink)">
            {prediction.mainText?.toString() || prediction.text.toString()}
          </strong>
          <address className="mt-0.5 block text-[0.8125rem] not-italic text-(--muted)">
            {prediction.secondaryText?.toString()}
          </address>
        </li>
      ))}
      {!isSearching && predictions.length > 0 && (
        <li role="presentation" className="px-4 py-1 text-right text-xs text-(--muted)" translate="no">
          Google Maps
        </li>
      )}
    </ul>
  ) : null;

  return (
    <>
      <section className={`place-search ${className} relative`}>
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onFocus={() => {
            setIsFocused(true);
            updateDropdownPosition();
          }}
          onBlur={handleInputBlur}
          placeholder={resolvedPlaceholder}
          disabled={disabled}
          autoComplete="off"
          className={controlClassName}
        />
        {isMapsUnavailable && (
          <p className="mt-1 text-xs text-(--danger)">{t('common.mapsLoadFailed')}</p>
        )}
      </section>
      {dropdownContent && createPortal(dropdownContent, document.body)}
    </>
  );
};

export default PlaceSearch;
