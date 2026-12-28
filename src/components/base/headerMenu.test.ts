import { describe, expect, it } from "vitest";
import { IconHeadset, IconMapPin, IconStar, IconUsers, IconSun } from "@tabler/icons-react";
import { buildHeaderMenuItems, type HeaderMenuItem } from "./headerMenu";

function linkItems(items: HeaderMenuItem[]) {
  return items.filter((item) => item.kind === "link");
}

describe("buildHeaderMenuItems", () => {
  it("signed-in: profile, the four profile destinations, divider, theme", () => {
    const items = buildHeaderMenuItems({ signedIn: true, dark: false, onToggleTheme: () => {} });

    expect(items.map((item) => item.id)).toEqual([
      "profile", "location", "reviews", "invite", "support", "divider", "theme",
    ]);
    // Same routes as the Profile page rows — no duplicate pages.
    expect(linkItems(items).map((item) => (item.kind === "link" ? item.href : ""))).toEqual([
      "/profile", "/profile/location", "/profile/reviews", "/profile/invite", "/profile/support",
    ]);

    const byId = new Map(items.map((item) => [item.id, item]));
    expect(byId.get("location")).toMatchObject({ kind: "link", label: "موقعیت و آدرس من", icon: IconMapPin });
    expect(byId.get("reviews")).toMatchObject({ kind: "link", label: "نظرات من", icon: IconStar });
    expect(byId.get("invite")).toMatchObject({ kind: "link", label: "معرفی به دوستان", icon: IconUsers });
    expect(byId.get("support")).toMatchObject({ kind: "link", label: "پشتیبانی", icon: IconHeadset });
    expect(byId.get("divider")).toMatchObject({ kind: "divider" });
    expect(byId.get("theme")).toMatchObject({ kind: "switch", checked: false, icon: IconSun });
  });

  it("guest: login, divider, theme", () => {
    const items = buildHeaderMenuItems({ signedIn: false, dark: true, onToggleTheme: () => {} });

    expect(items.map((item) => item.id)).toEqual(["login", "divider", "theme"]);
    expect(linkItems(items)).toHaveLength(1);
    expect(items[2]).toMatchObject({ kind: "switch", checked: true });
  });
});
