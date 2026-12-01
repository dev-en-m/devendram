import { beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { db } from "../src/db.js";
import {
  createEssay,
  deleteEssay,
  ensureEssaySchema,
  getEssay,
  getEssayBySlug,
  getPublishedBySlug,
  listForOwner,
  listEssays,
  listPublished,
  publishEssay,
  unpublishEssay,
  updateEssay,
} from "../src/essays.js";

beforeAll(ensureEssaySchema);
beforeEach(async () => {
  await db()`truncate essays restart identity`;
});

describe("essays", () => {
  test("creates a draft with a slug from the title", async () => {
    const essay = await createEssay({ title: "Hello World", body: "Text" });
    expect(essay).toMatchObject({ slug: "hello-world", title: "Hello World", body: "Text", published_at: null });
  });

  test("uses a given slug, and adds a number when the slug is taken", async () => {
    const a = await createEssay({ title: "Same", body: "" });
    const b = await createEssay({ title: "Same", body: "" });
    const c = await createEssay({ title: "Other", body: "", slug: "same" });
    expect([a.slug, b.slug, c.slug]).toEqual(["same", "same-2", "same-3"]);
  });

  test("updates fields and the update time, and returns null for an unknown id", async () => {
    const essay = await createEssay({ title: "A", body: "x" });
    const updated = await updateEssay(essay.id, { title: "B", body: "y", slug: "b-slug" });
    expect(updated).toMatchObject({ title: "B", body: "y", slug: "b-slug" });
    expect(updated.updated_at.getTime()).toBeGreaterThanOrEqual(essay.updated_at.getTime());
    expect((await updateEssay(essay.id, { title: "C" })).body).toBe("y");
    expect(await updateEssay(9999, { title: "C" })).toBeNull();
  });

  test("an update with no fields changes nothing", async () => {
    const essay = await createEssay({ title: "A", body: "x" });
    expect((await updateEssay(essay.id, {})).title).toBe("A");
  });

  test("a slug that another essay uses is refused", async () => {
    await createEssay({ title: "One", body: "" });
    const two = await createEssay({ title: "Two", body: "" });
    await expect(updateEssay(two.id, { slug: "one" })).rejects.toThrow("slug taken");
  });

  test("publish sets the date once, unpublish clears it", async () => {
    const essay = await createEssay({ title: "A", body: "x" });
    const first = await publishEssay(essay.id);
    expect(first.published_at).toBeInstanceOf(Date);
    const again = await publishEssay(essay.id);
    expect(again.published_at).toEqual(first.published_at);
    expect((await unpublishEssay(essay.id)).published_at).toBeNull();
    expect(await publishEssay(9999)).toBeNull();
    expect(await unpublishEssay(9999)).toBeNull();
  });

  test("lists published essays newest first, and finds one by slug", async () => {
    const a = await createEssay({ title: "A", body: "x" });
    const b = await createEssay({ title: "B", body: "y" });
    await createEssay({ title: "Draft", body: "z" });
    await publishEssay(a.id);
    await new Promise((r) => setTimeout(r, 5));
    await publishEssay(b.id);
    expect((await listPublished()).map((e) => e.slug)).toEqual(["b", "a"]);
    expect((await getPublishedBySlug("a")).title).toBe("A");
    expect(await getPublishedBySlug("draft")).toBeNull();
    expect(await getPublishedBySlug("missing")).toBeNull();
  });

  test("the owner list has no body, newest first, and getEssay returns the body", async () => {
    const a = await createEssay({ title: "A", body: "secret body" });
    await createEssay({ title: "B", body: "y" });
    const rows = await listEssays();
    expect(rows.map((r) => r.slug)).toEqual(["b", "a"]);
    expect("body" in rows[0]).toBe(false);
    expect((await getEssay(a.id)).body).toBe("secret body");
    expect(await getEssay(9999)).toBeNull();
  });

  test("delete removes an essay and reports whether it existed", async () => {
    const essay = await createEssay({ title: "A", body: "x" });
    expect(await deleteEssay(essay.id)).toBe(true);
    expect(await deleteEssay(essay.id)).toBe(false);
  });
});

describe("owner view", () => {
  test("listForOwner has drafts too, ordered by publish date or last change", async () => {
    const a = await createEssay({ title: "A", body: "x" });
    await publishEssay(a.id);
    await new Promise((r) => setTimeout(r, 5));
    await createEssay({ title: "B draft", body: "y" });
    expect((await listForOwner()).map((e) => e.slug)).toEqual(["b-draft", "a"]);
    await new Promise((r) => setTimeout(r, 5));
    await updateEssay(a.id, { body: "x2" });
    expect((await listForOwner()).map((e) => e.slug)).toEqual(["b-draft", "a"]);
  });
  test("getEssayBySlug finds a draft", async () => {
    await createEssay({ title: "Draft", body: "z" });
    expect((await getEssayBySlug("draft")).published_at).toBeNull();
    expect(await getEssayBySlug("missing")).toBeNull();
  });
});
