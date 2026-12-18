import { NextResponse } from "next/server";
import { fetchCountriesDataset, type CountryRecord } from "@/lib/dynamicQuizzes";

export const dynamic = "force-dynamic";

function buildIntlFallbackCountries(): CountryRecord[] {
  const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
  const codes = [
    "JP", "FR", "BR", "CA", "AU", "DE", "IT", "GB", "US", "IN",
    "KR", "ES", "MX", "EG", "NO", "SE", "PT", "AR", "CL", "TH",
    "VN", "PL", "NL", "CH", "GR", "TR", "ZA", "KE", "NP", "ID",
  ];
  return codes.map((code) => ({
    name: regionNames.of(code) ?? code,
    code,
    capital: "",
    region: "",
    subregion: "",
    population: 0,
    borders: [],
    flagUrl: `https://flagcdn.com/${code.toLowerCase()}.svg`,
  }));
}

export async function GET() {
  const live = await fetchCountriesDataset();
  const countries = live.length > 0 ? live : buildIntlFallbackCountries();

  return NextResponse.json(
    {
      countries,
      source: live.length > 0 ? "restcountries" : "intl",
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}
