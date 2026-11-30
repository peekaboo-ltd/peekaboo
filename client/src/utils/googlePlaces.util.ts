import type { Language } from '@/i18n/i18n';
import { loadGoogleMapsLibrary } from './googleMapsApi.util';

export type SearchSuggestion = google.maps.places.PlacePrediction;

export const suggestPlaces = async ({
  query,
  session,
  country = ['rw'],
  language,
}: {
  query: string;
  session: { token?: google.maps.places.AutocompleteSessionToken };
  country?: string[];
  language: Language;
}): Promise<SearchSuggestion[]> => {
  const { AutocompleteSuggestion, AutocompleteSessionToken } =
    await loadGoogleMapsLibrary('places');
  session.token ??= new AutocompleteSessionToken();

  const { suggestions } = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
    input: query,
    sessionToken: session.token,
    includedRegionCodes: country,
    language: language === 'fr' ? 'fr' : 'en',
    locationBias: { center: { lat: -1.9441, lng: 30.0619 }, radius: 50000 },
  });
  return suggestions.flatMap(({ placePrediction }) =>
    placePrediction ? [placePrediction] : [],
  );
};

export const retrievePlace = async (prediction: SearchSuggestion) => {
  const place = prediction.toPlace();
  await place.fetchFields({ fields: ['location', 'formattedAddress', 'displayName'] });
  if (!place.location) throw new Error('Google Places returned no coordinates');

  return {
    placeId: prediction.placeId,
    name: place.displayName || prediction.mainText?.toString() || prediction.text.toString(),
    formattedAddress: place.formattedAddress || prediction.text.toString(),
    latitude: place.location.lat(),
    longitude: place.location.lng(),
  };
};
