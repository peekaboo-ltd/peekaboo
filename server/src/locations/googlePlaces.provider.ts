import axios from "axios";
import logger from "../helpers/logger.helper";
import {
  LocationSearchInput,
  LocationSearchProvider,
  LocationSuggestion,
} from "./locationSearch.types";

const PLACES_URL = "https://places.googleapis.com/v1/places";

interface PlacePrediction {
  placeId: string;
  text: { text: string };
  structuredFormat?: {
    mainText: { text: string };
    secondaryText?: { text: string };
  };
}

interface PlaceDetails {
  displayName?: { text: string };
  formattedAddress?: string;
  location?: { latitude: number; longitude: number };
}

export class GooglePlacesProvider implements LocationSearchProvider {
  constructor(private readonly apiKey: string) {}

  async search(input: LocationSearchInput): Promise<LocationSuggestion[]> {
    try {
      const { data } = await axios.post<{ suggestions?: { placePrediction?: PlacePrediction }[] }>(
        `${PLACES_URL}:autocomplete`,
        {
          input: input.query,
          includedRegionCodes: [(input.country || "RW").toLowerCase()],
          locationBias: {
            circle: { center: { latitude: -1.9441, longitude: 30.0619 }, radius: 50000 },
          },
        },
        {
          headers: {
            "X-Goog-Api-Key": this.apiKey,
            "X-Goog-FieldMask": "suggestions.placePrediction.placeId,suggestions.placePrediction.text,suggestions.placePrediction.structuredFormat",
          },
          timeout: 10000,
        },
      );
      return (data.suggestions ?? [])
        .flatMap(({ placePrediction }) => placePrediction ? [placePrediction] : [])
        .slice(0, input.limit ?? 5)
        .map((prediction) => ({
          id: `google:${prediction.placeId}`,
          title: prediction.structuredFormat?.mainText.text || prediction.text.text,
          description: prediction.structuredFormat?.secondaryText?.text || prediction.text.text,
          provider: "google",
          providerPlaceId: prediction.placeId,
          raw: prediction,
        }));
    } catch (error) {
      logger.warn("Google Places Autocomplete request failed", {
        status: axios.isAxiosError(error) ? error.response?.status : undefined,
      });
      throw new Error("maps_provider_error");
    }
  }

  async resolvePlace(providerPlaceId: string): Promise<LocationSuggestion> {
    try {
      const { data } = await axios.get<PlaceDetails>(
        `${PLACES_URL}/${encodeURIComponent(providerPlaceId)}`,
        {
          headers: {
            "X-Goog-Api-Key": this.apiKey,
            "X-Goog-FieldMask": "location,displayName,formattedAddress",
          },
          timeout: 10000,
        },
      );
      return {
        id: `google:${providerPlaceId}`,
        title: data.displayName?.text || data.formattedAddress || "Selected place",
        description: data.formattedAddress,
        provider: "google",
        providerPlaceId,
        latitude: data.location?.latitude,
        longitude: data.location?.longitude,
        raw: data,
      };
    } catch (error) {
      logger.warn("Google Place Details request failed", {
        status: axios.isAxiosError(error) ? error.response?.status : undefined,
      });
      throw new Error("maps_provider_error");
    }
  }
}
