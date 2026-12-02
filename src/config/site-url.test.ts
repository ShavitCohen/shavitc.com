import { expect, test } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { SITE_URL } from "@/config/site-url";

test("absolute site URLs use the www canonical origin", () => {
  expect(SITE_URL).toBe("https://www.shavitc.com");
  expect(robots().sitemap).toBe(`${SITE_URL}/sitemap.xml`);
  expect(sitemap()[0]?.url).toBe(SITE_URL);
});
