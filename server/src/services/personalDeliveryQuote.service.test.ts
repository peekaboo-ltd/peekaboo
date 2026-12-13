import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import axios from "axios";
import { PersonalDeliveryQuoteService } from "./personalDeliveryQuote.service";

const originalPost = axios.post;
const originalGoogleKey = process.env.GOOGLE_MAPS_API_KEY;

afterEach(() => {
  axios.post = originalPost;
  if (originalGoogleKey === undefined) delete process.env.GOOGLE_MAPS_API_KEY;
  else process.env.GOOGLE_MAPS_API_KEY = originalGoogleKey;
});

describe("PersonalDeliveryQuoteService", () => {
  it("prices Google driving metrics with the server fee bands", async () => {
    process.env.GOOGLE_MAPS_API_KEY = "test";
    axios.post = (async () => ({
      data: {
        routes: [{ distanceMeters: 6000, duration: "3600s" }],
      },
    })) as typeof axios.post;

    const quote = await new PersonalDeliveryQuoteService().quote({
      pickup: { latitude: -1.95, longitude: 30.06 },
      dropoff: { latitude: -1.9, longitude: 30.1 },
    });
    assert.deepEqual(quote, {
      distanceKm: 6,
      durationMinutes: 51,
      amount: 1500,
      currency: "RWF",
    });
  });

  it("sends Google only the coordinates of a saved place", async () => {
    process.env.GOOGLE_MAPS_API_KEY = "test";
    let body: any;
    axios.post = (async (_url: string, data: unknown) => {
      body = data;
      return { data: { routes: [{ distanceMeters: 6000, duration: "3600s" }] } };
    }) as typeof axios.post;

    await new PersonalDeliveryQuoteService().quote({
      pickup: {
        latitude: -1.95,
        longitude: 30.06,
        name: "Kigali Heights",
        formattedAddress: "KG 7 Ave, Kigali",
        placeId: "ChIJ123",
      } as any,
      dropoff: { latitude: -1.9, longitude: 30.1 },
    });
    assert.deepEqual(body.origin.location.latLng, { latitude: -1.95, longitude: 30.06 });
    assert.deepEqual(body.destination.location.latLng, { latitude: -1.9, longitude: 30.1 });
  });

  it("does not fall back when the maps provider has no driving route", async () => {
    process.env.GOOGLE_MAPS_API_KEY = "test";
    axios.post = (async () => ({ data: { routes: [] } })) as typeof axios.post;
    await assert.rejects(
      new PersonalDeliveryQuoteService().quote({
        pickup: { latitude: -1.95, longitude: 30.06 },
        dropoff: { latitude: -1.9, longitude: 30.1 },
      }),
      /could not calculate this route/,
    );
  });
});
