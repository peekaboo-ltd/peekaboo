import { fetchDrivingRoute } from '@/utils/routing.util';
import React from 'react';
import {
  AdvancedMarker,
  Map,
  Pin,
  useMap,
} from '@vis.gl/react-google-maps';
import type { Order } from '../../types/order.type';
import { ENVIRONMENTS } from '../../constants/environments.constants';
import { useI18n } from '@/i18n/i18n';
import { hasCoordinates } from '@/utils/locations.util';

interface OrderMapProps {
  order: Order;
  riderLocation?: { lat: number; lng: number };
}

const toPosition = (location: Order['locationFrom']) =>
  location && hasCoordinates(location)
    ? { lat: Number(location.latitude), lng: Number(location.longitude) }
    : null;

export const OrderMap: React.FC<OrderMapProps> = ({ order, riderLocation }) => {
  const { t } = useI18n();
  const pickup = toPosition(order.locationFrom);
  const dropoff = toPosition(order.locationTo);
  const mapCenter = pickup ?? dropoff;

  if (!mapCenter) {
    return (
      <div className="flex items-center justify-center h-96 bg-(--surface) rounded-lg">
        <p className="text-muted-foreground">{t('order.map.noCoordinates')}</p>
      </div>
    );
  }

  return (
    <div className="h-96 w-full rounded-lg overflow-hidden">
      <Map
        defaultCenter={mapCenter}
        defaultZoom={12}
        mapId={ENVIRONMENTS.GOOGLE_MAPS_MAP_ID}
      >
        {pickup && (
          <AdvancedMarker position={pickup} title={t('order.map.pickup')}>
            <Pin background="var(--paper)" borderColor="var(--ink)" glyphColor="var(--ink)" />
          </AdvancedMarker>
        )}
        {dropoff && (
          <AdvancedMarker position={dropoff} title={t('order.map.delivery')}>
            <Pin background="var(--ink)" borderColor="var(--ink)" glyphColor="var(--paper)" />
          </AdvancedMarker>
        )}
        {riderLocation && (
          <AdvancedMarker position={riderLocation} title={t('order.map.rider')}>
            <Pin background="var(--chart-3)" borderColor="var(--ink)" glyphColor="var(--paper)" />
          </AdvancedMarker>
        )}
        {pickup && dropoff && <OrderRoute origin={pickup} destination={dropoff} />}
      </Map>
    </div>
  );
};

const OrderRoute: React.FC<{
  origin: google.maps.LatLngLiteral;
  destination: google.maps.LatLngLiteral;
}> = ({ origin, destination }) => {
  const map = useMap();
  const { lat: fromLat, lng: fromLng } = origin;
  const { lat: toLat, lng: toLng } = destination;

  React.useEffect(() => {
    if (!map) return;

    const ink = getComputedStyle(document.documentElement)
      .getPropertyValue('--ink')
      .trim();

    const controller = new AbortController();
    const from = { lat: fromLat, lng: fromLng };
    const to = { lat: toLat, lng: toLng };
    if (fromLat !== toLat || fromLng !== toLng) {
      map.fitBounds(new google.maps.LatLngBounds().extend(from).extend(to), 48);
    }

    const polyline = new google.maps.Polyline({
      map,
      path: [from, to],
      strokeColor: ink,
      strokeWeight: 4,
    });
    const dashedLine = [{
      icon: { path: 'M 0,-1 0,1', strokeColor: ink, strokeOpacity: 0.8, scale: 2 },
      offset: '0',
      repeat: '12px',
    }];
    polyline.setOptions({ strokeOpacity: 0, icons: dashedLine });

    void fetchDrivingRoute(from, to, controller.signal)
      .then(({ path, isRoadRoute }) => {
        if (controller.signal.aborted || !isRoadRoute) return;
        polyline.setOptions({ path, strokeOpacity: 0.8, icons: [] });
      })
      .catch(() => undefined);

    return () => {
      controller.abort();
      polyline.setMap(null);
    };
  }, [map, fromLat, fromLng, toLat, toLng]);

  return null;
};
