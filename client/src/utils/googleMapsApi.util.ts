import { ENVIRONMENTS } from '@/constants/environments.constants';

declare global {
  interface Window {
    __peekabooGoogleMapsCallback__?: () => void;
  }
}

let mapsApiLoadPromise: Promise<void> | null = null;

const ensureGoogleMapsApi = (): Promise<void> => {
  if (typeof window.google?.maps?.importLibrary === 'function') return Promise.resolve();
  if (mapsApiLoadPromise) return mapsApiLoadPromise;

  const apiKey = ENVIRONMENTS.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    return Promise.reject(new Error('Google Maps API key is not configured.'));
  }

  mapsApiLoadPromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[data-peekaboo-google-maps]',
    );

    window.__peekabooGoogleMapsCallback__ = () => {
      delete window.__peekabooGoogleMapsCallback__;
      resolve();
    };

    if (existingScript) {
      existingScript.addEventListener('error', () => reject(new Error('Google Maps failed to load.')), {
        once: true,
      });
      return;
    }

    const parameters = new URLSearchParams({
      key: apiKey,
      loading: 'async',
      callback: '__peekabooGoogleMapsCallback__',
    });
    const script = document.createElement('script');
    script.async = true;
    script.dataset.peekabooGoogleMaps = 'true';
    script.src = `https://maps.googleapis.com/maps/api/js?${parameters.toString()}`;
    script.onerror = () => {
      script.remove();
      mapsApiLoadPromise = null;
      delete window.__peekabooGoogleMapsCallback__;
      reject(new Error('Google Maps failed to load.'));
    };
    document.head.append(script);
  });

  return mapsApiLoadPromise;
};

interface GoogleMapsLibraries {
  places: google.maps.PlacesLibrary;
  geocoding: google.maps.GeocodingLibrary;
  routes: google.maps.RoutesLibrary;
}

export async function loadGoogleMapsLibrary<Name extends keyof GoogleMapsLibraries>(
  name: Name,
): Promise<GoogleMapsLibraries[Name]> {
  await ensureGoogleMapsApi();
  return google.maps.importLibrary(name) as Promise<GoogleMapsLibraries[Name]>;
}
