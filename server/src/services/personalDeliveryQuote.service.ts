import axios from "axios";
import { getPersonalDeliveryFee } from "../constants/personalDeliveryPricing.constants";
import { ValidationError } from "../helpers/errors.helper";

export interface QuoteCoordinates {
  latitude: number;
  longitude: number;
}

export interface PersonalDeliveryQuote {
  distanceKm: number;
  durationMinutes: number;
  amount: number;
  currency: "RWF";
}

interface RouteMetrics {
  distanceMetres: number;
  durationSeconds: number;
}

const assertCoordinates = (value: QuoteCoordinates, field: string) => {
  if (
    !value ||
    !Number.isFinite(Number(value.latitude)) ||
    !Number.isFinite(Number(value.longitude)) ||
    Number(value.latitude) < -90 ||
    Number(value.latitude) > 90 ||
    Number(value.longitude) < -180 ||
    Number(value.longitude) > 180
  ) {
    throw new ValidationError(`${field} must contain valid coordinates`);
  }
};

export const toLatLng = (value: QuoteCoordinates): QuoteCoordinates => ({
  latitude: Number(value.latitude),
  longitude: Number(value.longitude),
});

export class PersonalDeliveryQuoteService {
  async quote(params: {
    pickup: QuoteCoordinates;
    dropoff: QuoteCoordinates;
  }): Promise<PersonalDeliveryQuote> {
    assertCoordinates(params.pickup, "pickup");
    assertCoordinates(params.dropoff, "dropoff");

    if (
      params.pickup.latitude === params.dropoff.latitude &&
      params.pickup.longitude === params.dropoff.longitude
    ) {
      throw new ValidationError("Pickup and drop-off must be different places");
    }

    const route = await this.googleRoute(params.pickup, params.dropoff);

    if (
      !Number.isFinite(route.distanceMetres) ||
      route.distanceMetres <= 0 ||
      !Number.isFinite(route.durationSeconds) ||
      route.durationSeconds <= 0
    ) {
      throw new Error("The maps provider did not return a usable driving route");
    }

    const distanceKm = route.distanceMetres / 1000;
    return {
      distanceKm: Number(distanceKm.toFixed(2)),
      durationMinutes: Math.max(1, Math.round((route.durationSeconds / 60) * 0.85)),
      amount: getPersonalDeliveryFee(distanceKm),
      currency: "RWF",
    };
  }

  private async googleRoute(
    pickup: QuoteCoordinates,
    dropoff: QuoteCoordinates,
  ): Promise<RouteMetrics> {
    const key = process.env.GOOGLE_MAPS_API_KEY;
    if (!key) throw new Error("GOOGLE_MAPS_API_KEY is not configured");

    const { data } = await axios.post<{
      routes?: { distanceMeters: number; duration: string }[];
    }>(
      "https://routes.googleapis.com/directions/v2:computeRoutes",
      {
        // Saved locations also carry name/formattedAddress/placeId, which
        // Google rejects inside latLng (HTTP 400). Send only the coordinates.
        origin: { location: { latLng: toLatLng(pickup) } },
        destination: { location: { latLng: toLatLng(dropoff) } },
        travelMode: "DRIVE",
      },
      {
        headers: {
          "X-Goog-Api-Key": key,
          "X-Goog-FieldMask": "routes.distanceMeters,routes.duration",
        },
        timeout: 10000,
      },
    ).catch((error: unknown) => {
      // Axios errors carry the request headers, including the API key.
      const status = axios.isAxiosError(error) ? error.response?.status : undefined;
      throw new Error(`Google could not calculate this route${status ? ` (HTTP ${status})` : ""}`);
    });

    const route = data.routes?.[0];
    if (!route) throw new Error("Google could not calculate this route");

    return {
      distanceMetres: route.distanceMeters,
      durationSeconds: Number(route.duration?.match(/^(\d+(?:\.\d+)?)s$/)?.[1]),
    };
  }
}
