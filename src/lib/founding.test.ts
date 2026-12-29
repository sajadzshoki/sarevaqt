import { describe, expect, it } from "vitest";
import {
  assignFoundingPlace,
  backfillFoundingPlaces,
  foundingSettingsFor,
  isFoundingBusiness,
  type FoundingSettings,
} from "./founding";
import type { BusinessDetail, PlatformPolicy } from "@/types/models";

const CAT = "خدمات زیبایی و آرایشی";
const OTHER = "کافه و رستوران";
const NOW = "2026-12-27T10:00:00+03:30";

function business(partial: Partial<BusinessDetail>): BusinessDetail {
  return { id: "b1", category: CAT, status: "approved", ...partial } as BusinessDetail;
}

const settings = (patch: Partial<FoundingSettings> = {}): FoundingSettings => ({
  enabled: true,
  limitPerCategory: 100,
  ...patch,
});

describe("foundingSettingsFor", () => {
  it("defaults to enabled with a limit of 100 on legacy policies", () => {
    expect(foundingSettingsFor({} as PlatformPolicy)).toEqual({
      enabled: true,
      limitPerCategory: 100,
    });
  });

  it("falls back to 100 for invalid limits", () => {
    for (const bad of [0, -3, 2.5, Number.NaN]) {
      expect(foundingSettingsFor({ foundingLimitPerCategory: bad } as PlatformPolicy).limitPerCategory).toBe(100);
    }
  });
});

describe("assignFoundingPlace", () => {
  it("ranks follow approval time, never input order", () => {
    const late = business({ id: "late", approvedAt: "2026-01-03T10:00:00+03:30" });
    const early = business({ id: "early", approvedAt: "2026-01-01T10:00:00+03:30" });
    const mid = business({ id: "mid", approvedAt: "2026-01-02T10:00:00+03:30" });
    const byApproval = backfillFoundingPlaces([], [late, early, mid], settings(), NOW);
    expect(byApproval.map((r) => [r.businessId, r.rank])).toEqual([
      ["early", 1],
      ["mid", 2],
      ["late", 3],
    ]);
  });

  it("never assigns pending or rejected businesses", () => {
    expect(assignFoundingPlace([], business({ status: "pending" }), settings(), NOW).record).toBeNull();
    expect(assignFoundingPlace([], business({ status: "rejected" }), settings(), NOW).record).toBeNull();
    expect(assignFoundingPlace([], business({ status: "suspended" }), settings(), NOW).record).toBeNull();
  });

  it("stops at the per-category limit and keeps separate category counters", () => {
    let records = assignFoundingPlace([], business({ id: "a" }), settings({ limitPerCategory: 2 }), NOW).records;
    records = assignFoundingPlace(records, business({ id: "b" }), settings({ limitPerCategory: 2 }), NOW).records;
    const third = assignFoundingPlace(records, business({ id: "c" }), settings({ limitPerCategory: 2 }), NOW);
    expect(third.record).toBeNull();
    expect(third.records).toHaveLength(2);
    const otherCategory = assignFoundingPlace(records, business({ id: "d", category: OTHER }), settings({ limitPerCategory: 2 }), NOW);
    expect(otherCategory.record?.rank).toBe(1);
  });

  it("is permanent: a second attempt returns the same record, never a new place", () => {
    const first = assignFoundingPlace([], business({ id: "a" }), settings(), NOW).record;
    const moved = assignFoundingPlace(
      assignFoundingPlace([], business({ id: "a" }), settings(), NOW).records,
      business({ id: "a", category: OTHER }),
      settings(),
      NOW,
    );
    expect(moved.record).toEqual(first);
    expect(moved.records).toHaveLength(1);
    expect(moved.records[0].category).toBe(CAT);
    expect(moved.records[0].rank).toBe(1);
  });

  it("assigns nothing while the program is disabled", () => {
    const result = assignFoundingPlace([], business({ id: "a" }), settings({ enabled: false }), NOW);
    expect(result.record).toBeNull();
    expect(result.records).toHaveLength(0);
  });
});

describe("backfillFoundingPlaces", () => {
  it("backfills existing approved businesses by approval date (createdAt fallback)", () => {
    const records = backfillFoundingPlaces([], [
      business({ id: "second", createdAt: "2026-02-02T10:00:00+03:30" }),
      business({ id: "pending-one", status: "pending", createdAt: "2026-01-01T10:00:00+03:30" }),
      business({ id: "first", approvedAt: "2026-01-15T10:00:00+03:30", createdAt: "2026-02-01T10:00:00+03:30" }),
    ], settings({ limitPerCategory: 1 }), NOW);
    expect(records).toEqual([
      expect.objectContaining({ businessId: "first", rank: 1 }),
    ]);
  });

  it("keeps founders permanently after category change and suspension", () => {
    const first = backfillFoundingPlaces([], [business({ id: "a" })], settings(), NOW);
    const after = backfillFoundingPlaces(first, [
      business({ id: "a", category: OTHER, status: "suspended" }),
      business({ id: "b", createdAt: "2026-03-01T10:00:00+03:30" }),
    ], settings(), NOW);
    expect(after).toHaveLength(2);
    expect(isFoundingBusiness(after, "a")).toEqual(first[0]);
    expect(isFoundingBusiness(after, "a")?.category).toBe(CAT);
    expect(isFoundingBusiness(after, "b")?.rank).toBe(2);
  });

  it("never removes founders when the limit shrinks or the program is disabled", () => {
    const records = backfillFoundingPlaces([], [
      business({ id: "a", approvedAt: "2026-01-01T10:00:00+03:30" }),
      business({ id: "b", approvedAt: "2026-01-02T10:00:00+03:30" }),
    ], settings(), NOW);
    expect(records).toHaveLength(2);
    // Smaller limit: existing founders stay, nobody new is added.
    const shrunk = backfillFoundingPlaces(records, [business({ id: "c" })], settings({ limitPerCategory: 1 }), NOW);
    expect(shrunk).toEqual(records);
    // Disabled: backfill does not run at all.
    const disabled = backfillFoundingPlaces([], [business({ id: "a" })], settings({ enabled: false }), NOW);
    expect(disabled).toHaveLength(0);
  });

  it("raising the limit resumes assignment for later approvals", () => {
    const records = backfillFoundingPlaces([], [
      business({ id: "a", approvedAt: "2026-01-01T10:00:00+03:30" }),
      business({ id: "b", approvedAt: "2026-01-02T10:00:00+03:30" }),
    ], settings({ limitPerCategory: 1 }), NOW);
    expect(records.map((r) => r.businessId)).toEqual(["a"]);
    const raised = backfillFoundingPlaces(records, [
      business({ id: "b", approvedAt: "2026-01-02T10:00:00+03:30" }),
    ], settings({ limitPerCategory: 5 }), NOW);
    expect(isFoundingBusiness(raised, "b")?.rank).toBe(2);
  });
});
