import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PlaceSearch from './PlaceSearch';

import { I18nProvider } from '@/i18n/i18n';
import { messages } from '@/i18n/messages';

const renderWithI18n = (component: React.ReactNode) =>
  render(<I18nProvider messages={messages}>{component}</I18nProvider>);

describe('PlaceSearch empty option', () => {
  it('shows the option on empty focus and removes it when searching', async () => {
    const user = userEvent.setup();

    renderWithI18n(
      <PlaceSearch
        onLocationSelect={vi.fn()}
        placeholder="Pickup"
        emptyOption={{
          label: 'Use current location',
          description: 'Set your device location as pickup',
          onSelect: vi.fn(),
        }}
      />,
    );

    const input = screen.getByPlaceholderText('Pickup');
    await user.click(input);
    expect(
      screen.getByRole('option', { name: /use current location/i }),
    ).toBeInTheDocument();

    await user.type(input, 'Ki');
    expect(
      screen.queryByRole('option', { name: /use current location/i }),
    ).not.toBeInTheDocument();
  });

  it('runs the selected action and closes the option', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();

    renderWithI18n(
      <PlaceSearch
        onLocationSelect={vi.fn()}
        placeholder="Pickup"
        emptyOption={{ label: 'Use current location', onSelect }}
      />,
    );

    await user.click(screen.getByPlaceholderText('Pickup'));
    await user.click(
      screen.getByRole('option', { name: /use current location/i }),
    );

    expect(onSelect).toHaveBeenCalledOnce();
    expect(
      screen.queryByRole('option', { name: /use current location/i }),
    ).not.toBeInTheDocument();
  });
});

const fetchAutocompleteSuggestions = vi.fn();
class AutocompleteSessionToken {}

describe('PlaceSearch with Google Places', () => {
  beforeEach(() => {
    fetchAutocompleteSuggestions.mockReset();
    vi.stubGlobal('google', {
      maps: {
        importLibrary: vi.fn().mockResolvedValue({
          AutocompleteSuggestion: { fetchAutocompleteSuggestions },
          AutocompleteSessionToken,
        }),
      },
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  it('suggests places and returns the selected place details', async () => {
    const user = userEvent.setup();
    const onLocationSelect = vi.fn();
    const fetchFields = vi.fn().mockResolvedValue(undefined);
    fetchAutocompleteSuggestions.mockResolvedValue({
      suggestions: [{
        placePrediction: {
          placeId: 'poi.123',
          mainText: 'Kigali Convention Centre',
          secondaryText: 'Kigali, Rwanda',
          toPlace: () => ({
            location: { lat: () => -1.9536, lng: () => 30.0937 },
            formattedAddress: 'KG 2 Roundabout, Kigali, Rwanda',
            displayName: 'Kigali Convention Centre',
            fetchFields,
          }),
        },
      }],
    });

    renderWithI18n(
      <PlaceSearch onLocationSelect={onLocationSelect} placeholder="Pickup" country="RW" />,
    );

    await user.type(screen.getByPlaceholderText('Pickup'), 'Kigali conv');
    await user.click(await screen.findByRole('option', { name: /kigali convention centre/i }));

    await waitFor(() =>
      expect(onLocationSelect).toHaveBeenCalledWith({
        coordinates: { latitude: -1.9536, longitude: 30.0937 },
        formattedAddress: 'KG 2 Roundabout, Kigali, Rwanda',
        name: 'Kigali Convention Centre',
        placeId: 'poi.123',
      }),
    );
    expect(fetchAutocompleteSuggestions).toHaveBeenCalledWith(expect.objectContaining({
      includedRegionCodes: ['rw'],
      sessionToken: expect.any(AutocompleteSessionToken),
    }));
    expect(fetchFields).toHaveBeenCalledWith({
      fields: ['location', 'formattedAddress', 'displayName'],
    });
  });

  it('shows skeleton rows while suggestions are loading', async () => {
    const user = userEvent.setup();
    let respond: (response: unknown) => void = () => undefined;
    fetchAutocompleteSuggestions.mockImplementation(
      () => new Promise((resolve) => { respond = resolve; }),
    );

    renderWithI18n(<PlaceSearch onLocationSelect={vi.fn()} placeholder="Pickup" />);

    await user.type(screen.getByPlaceholderText('Pickup'), 'Kim');
    expect(screen.getByRole('status')).toHaveTextContent(messages.en['common.searchingPlaces']);
    expect(screen.getByRole('listbox')).toHaveAttribute('aria-busy', 'true');

    await waitFor(() => expect(fetchAutocompleteSuggestions).toHaveBeenCalled());
    respond({ suggestions: [{ placePrediction: { placeId: 'place.1', mainText: 'Kimihurura' } }] });

    expect(await screen.findByRole('option', { name: /kimihurura/i })).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('shows an error when search is unavailable', async () => {
    const user = userEvent.setup();
    fetchAutocompleteSuggestions.mockRejectedValue(new Error('Google unavailable'));
    renderWithI18n(<PlaceSearch onLocationSelect={vi.fn()} placeholder="Pickup" />);

    await user.type(screen.getByPlaceholderText('Pickup'), 'Kimihurura');
    expect(await screen.findByText(messages.en['common.mapsLoadFailed'])).toBeInTheDocument();
  });
});
