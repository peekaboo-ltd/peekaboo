import { useCallback, useEffect, useState } from 'react';
import { useFetchMyOrganizationQuery } from '@/api/queries/organization.queries';
import Modal from '@/components/Modal';
import Button from '@/components/inputs/Button';
import PlaceSearch, { type PlaceSearchResult } from '@/components/inputs/PlaceSearch';
import { DetailLayout, InternalPage, KeyValueList, PageHeader, Section } from '@/components/layout/InternalPage';
import { InlineSkeleton, KeyValueSkeleton, LoadingRegion } from '@/components/skeletons';
import { useDocumentTitle } from '@/hooks/common/useDocumentTitle';
import { useNearestPlace } from '@/hooks/locations/useNearestPlace';
import { useUpdateMyOrganization } from '@/hooks/organization/organization.hooks';
import { useI18n } from '@/i18n/i18n';
import type { OrderLocation } from '@/types/order.type';

/** The saved pickup point by name, with its coordinates underneath. */
const DefaultPickup = ({ location }: { location: { latitude: number; longitude: number } }) => {
  const { placeName, address, isLoading } = useNearestPlace(location as OrderLocation);
  const coordinates = `${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}`;
  if (isLoading) return <InlineSkeleton className="h-4 w-40" />;
  return (
    <div>
      <p className="text-sm text-(--ink)">{placeName || address || coordinates}</p>
      {placeName && address && address !== placeName ? <p className="text-xs text-(--muted)">{address}</p> : null}
      {placeName || address ? <p className="text-xs text-(--muted) tabular">{coordinates}</p> : null}
    </div>
  );
};

/** The business's own profile and where its orders are picked up by default. */
const OrganizationSettingsPage = () => {
  const { t } = useI18n();
  useDocumentTitle(t('organization.settingsDocTitle'));

  const { data: orgResponse, isLoading, refetch } = useFetchMyOrganizationQuery();
  const { updateMyOrganization, isLoading: isUpdating, isSuccess } = useUpdateMyOrganization();
  const organization = orgResponse?.data;

  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<PlaceSearchResult | null>(null);

  const handleCloseLocationModal = useCallback(() => {
    setSelectedLocation(null);
    setLocationModalOpen(false);
  }, []);

  useEffect(() => {
    if (isSuccess) {
      refetch();
      handleCloseLocationModal();
    }
  }, [isSuccess, refetch, handleCloseLocationModal]);

  const handleSaveLocation = () => {
    if (!selectedLocation) return;
    updateMyOrganization({
      defaultLocation: {
        latitude: selectedLocation.coordinates.latitude,
        longitude: selectedLocation.coordinates.longitude,
      },
    });
  };

  return (
    <InternalPage>
      <PageHeader
        title={organization?.name ?? (isLoading ? <InlineSkeleton className="h-5 w-48" /> : t('organization.myOrganization'))}
        description={t('organization.settingsDescription')}
      />

      <DetailLayout
        main={
          <Section title={t('organization.details')}>
            {isLoading ? (
              <LoadingRegion label={t('organization.loading')}>
                <KeyValueSkeleton rows={4} />
              </LoadingRegion>
            ) : (
              <KeyValueList
                hideEmpty={false}
                items={[
                  { label: t('organization.name'), value: organization?.name },
                  { label: t('organization.emailLabel'), value: organization?.email },
                  { label: t('organization.phone'), value: organization?.phoneNumber },
                  { label: t('organization.address'), value: organization?.address },
                ]}
              />
            )}
          </Section>
        }
        side={
          <Section
            title={t('organization.defaultPickup')}
            description={t('organization.defaultPickupDescription')}
            actions={
              <button
                type="button"
                className="cursor-pointer text-sm underline underline-offset-2"
                onClick={() => setLocationModalOpen(true)}
              >
                {organization?.defaultLocation ? t('organization.updateLocation') : t('organization.setLocation')}
              </button>
            }
          >
            {organization?.defaultLocation ? (
              <DefaultPickup location={organization.defaultLocation} />
            ) : (
              <p className="text-sm text-(--muted)">{t('organization.noDefault')}</p>
            )}
          </Section>
        }
      />

      <Modal
        isOpen={locationModalOpen}
        onClose={handleCloseLocationModal}
        className="top-[42%] translate-y-[-42%] sm:top-[50%] sm:translate-y-[-50%]"
        heading={t('organization.defaultPickup')}
        description={t('organization.setLocationDescription')}
      >
        <article className="space-y-6">
          <section className="space-y-4">
            <p className="text-sm text-(--muted)">{t('organization.searchLocationHelp')}</p>

            <PlaceSearch
              onLocationSelect={setSelectedLocation}
              placeholder={t('organization.searchLocationPlaceholder')}
              className="relative"
              country="rw"
            />
          </section>

          {selectedLocation && (
            <aside className="rounded-(--radius-control) bg-(--surface) p-3">
              <p className="text-xs text-(--muted)">{t('organization.selectedLocation')}</p>
              <address className="mt-1 text-sm not-italic text-(--ink)">
                {selectedLocation.name}
                <span className="block text-xs text-(--muted)">{selectedLocation.formattedAddress}</span>
              </address>
            </aside>
          )}

          <footer className="flex items-center justify-end gap-2 border-t border-(--line) pt-3">
            <Button onClick={handleCloseLocationModal}>
              {t('common.actions.cancel')}
            </Button>
            <Button
              onClick={handleSaveLocation}
              disabled={!selectedLocation || isUpdating}
              isLoading={isUpdating}
              primary
            >
              {t('organization.saveLocation')}
            </Button>
          </footer>
        </article>
      </Modal>
    </InternalPage>
  );
};

export default OrganizationSettingsPage;
