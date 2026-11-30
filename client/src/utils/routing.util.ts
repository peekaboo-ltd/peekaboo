import { loadGoogleMapsLibrary } from '@/utils/googleMapsApi.util';
import {
  calculateHaversineDistance,
  estimateTwoWheelerTime,
} from '@/utils/locations.util';

type LatLng = google.maps.LatLngLiteral;

export interface DrivingRoute {
  distanceKm: number;
  /** Two-wheeler estimate in minutes. */
  durationMinutes: number;
  /** Road geometry when a routing service answered; a straight segment otherwise. */
  path: LatLng[];
  /** False when the numbers are a straight-line estimate. */
  isRoadRoute: boolean;
}

const straightLineRoute = (from: LatLng, to: LatLng): DrivingRoute => {
  const distanceKm = calculateHaversineDistance(
    { latitude: from.lat, longitude: from.lng },
    { latitude: to.lat, longitude: to.lng },
  );
  return {
    distanceKm,
    durationMinutes: estimateTwoWheelerTime(distanceKm),
    path: [from, to],
    isRoadRoute: false,
  };
};

export const fetchDrivingRoute = async (
  from: LatLng,
  to: LatLng,
  signal?: AbortSignal,
): Promise<DrivingRoute> => {
  try {
    const { Route } = await loadGoogleMapsLibrary('routes');
    signal?.throwIfAborted();
    const { routes } = await Route.computeRoutes({
      origin: from,
      destination: to,
      travelMode: 'DRIVING',
      fields: ['distanceMeters', 'durationMillis', 'path'],
    });
    signal?.throwIfAborted();
    const route = routes?.[0];
    if (!route?.distanceMeters || !route.durationMillis || !route.path?.length) {
      return straightLineRoute(from, to);
    }
    return {
      distanceKm: route.distanceMeters / 1000,
      durationMinutes: Math.round((route.durationMillis / 60000) * 0.85),
      path: route.path.map(({ lat, lng }) => ({ lat, lng })),
      isRoadRoute: true,
    };
  } catch {
    signal?.throwIfAborted();
    return straightLineRoute(from, to);
  }
};
