/**
 * Calls to the API's public, no-account endpoints, for the free /tools pages.
 * Deliberately has no Supabase import, so marketing pages stay light.
 */
import type { Currency, NegotiationScript, SalaryEstimate, Strategy } from "./types";

export const PUBLIC_API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/$/, "");

export type EstimateRequest = {
  role: string;
  location: string;
  experience_years: number;
  currency: Currency;
  current_offer: number | null;
  target_salary: number | null;
  strategy: Strategy;
};

export type EstimateResponse = {
  estimate: SalaryEstimate;
  script: NegotiationScript;
  styles: Record<Strategy, string>;
};

export async function publicSalaryEstimate(body: EstimateRequest): Promise<EstimateResponse> {
  let res: Response;
  try {
    res = await fetch(`${PUBLIC_API_URL}/api/public/salary-estimate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Couldn't reach the calculator. Check your connection and try again.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error((data && data.detail) || `Request failed (${res.status}).`);
  return data as EstimateResponse;
}
