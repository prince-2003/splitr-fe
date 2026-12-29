import { afterEach, describe, expect, it } from "vitest";
import { adoptHashLink, linkParams } from "@/lib/linkParams";

const at = (url: string) => window.history.replaceState(null, "", url);
afterEach(() => at("/"));

describe("invite and sign-in links", () => {
  it.each(["group=g1&secret=s&claim=c", "group=g1&secret=s&link=l", "accountLink=t"])(
    "moves #%s into the query, where the app reads it",
    (params) => {
      at(`/#${params}`);
      adoptHashLink();
      expect(window.location.search).toBe(`?${params}`);
      expect(window.location.hash).toBe("");
    }
  );

  it.each(["/?group=g1&secret=s", "/?view=friends#top", "/#section"])("leaves %s alone", (url) => {
    at(url);
    adoptHashLink();
    expect(window.location.pathname + window.location.search + window.location.hash).toBe(url);
  });

  it("reads new links and the older ?query ones", () => {
    expect(linkParams(new URL("https://x.test/#group=g1&secret=s")).get("secret")).toBe("s");
    expect(linkParams(new URL("https://x.test/?group=g1&secret=s")).get("secret")).toBe("s");
  });
});
