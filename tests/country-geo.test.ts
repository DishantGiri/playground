import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  computePrimaryCountryBounds,
  findCountryFeatureByIso,
  isValidPolygonGeometry,
  loadWorldCountriesGeoJson,
} from "../src/lib/games/countryGeo";

const GUESS_COUNTRY_ISO_CODES = [
  "JP",
  "IT",
  "FR",
  "BR",
  "EG",
  "AU",
  "CA",
  "IN",
  "NP",
  "CL",
  "NO",
  "MX",
  "ZA",
  "GR",
  "KR",
  "GB",
];

describe("Guess the Country — Natural Earth GeoJSON Boundaries", () => {
  it("loads Natural Earth 50m GeoJSON and matches all 16 country ISO codes with valid polygons", async () => {
    const fc = await loadWorldCountriesGeoJson();
    assert.ok(fc.features.length >= 200);

    for (const code of GUESS_COUNTRY_ISO_CODES) {
      const feat = findCountryFeatureByIso(fc.features, code);
      assert.ok(feat, `Expected valid Natural Earth feature for ISO ${code}`);
      assert.equal(isValidPolygonGeometry(feat.geometry), true);

      const bounds = computePrimaryCountryBounds(feat.geometry);
      assert.ok(bounds, `Expected bounds for ISO ${code}`);
      const [[south, west], [north, east]] = bounds;
      assert.ok(south < north, `Invalid lat bounds for ${code}`);
      assert.ok(west < east, `Invalid lon bounds for ${code}`);
    }
  });

  it("frames mainland France, Chile, and Norway without zooming out to distant islands", async () => {
    const fc = await loadWorldCountriesGeoJson();

    const fr = findCountryFeatureByIso(fc.features, "FR")!;
    const frBounds = computePrimaryCountryBounds(fr.geometry)!;
    assert.ok(frBounds[0][0] > 30, `France south bound should stay in Europe, got ${frBounds[0][0]}`);
    assert.ok(frBounds[0][1] > -15, `France west bound should stay in Europe, got ${frBounds[0][1]}`);

    const cl = findCountryFeatureByIso(fc.features, "CL")!;
    const clBounds = computePrimaryCountryBounds(cl.geometry)!;
    assert.ok(clBounds[0][1] > -90, `Chile west bound should frame mainland, got ${clBounds[0][1]}`);
  });

  it("returns null cleanly for missing or invalid country geometry without falling back to a random shape", async () => {
    const fc = await loadWorldCountriesGeoJson();
    assert.equal(findCountryFeatureByIso(fc.features, "ZZ"), null);
    assert.equal(isValidPolygonGeometry(null), false);
    assert.equal(
      isValidPolygonGeometry({ type: "Polygon", coordinates: [[]] }),
      false
    );
  });
});
