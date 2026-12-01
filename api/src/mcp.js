import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";
import { isOwner, tokenMatches } from "./auth.js";
import {
  addBookmark,
  createShare,
  listBookmarks,
  parseDate,
  removeBookmark,
  setPublic,
  SOURCES,
  stopShare,
} from "./bookmarks.js";
import { SLUG } from "./essay-routes.js";
import {
  createEssay,
  deleteEssay,
  getEssay,
  listEssays,
  publishEssay,
  unpublishEssay,
  updateEssay,
} from "./essays.js";

const ok = (data = { ok: true }) => ({ content: [{ type: "text", text: JSON.stringify(data) }] });
const fail = (message) => ({ isError: true, content: [{ type: "text", text: message }] });
const found = (row) => (row ? ok(row) : fail("not found"));

const id = z.coerce.number().int().positive();
const title = z.string().trim().min(1).max(200);
const body = z.string().max(200000);
const slug = z.string().max(80).regex(SLUG);

const READ = { readOnlyHint: true };
const WRITE = { readOnlyHint: false, destructiveHint: false };
const DELETE = { readOnlyHint: false, destructiveHint: true };

function buildServer() {
  const server = new McpServer({ name: "devendram", version: "1.0.0" });
  const tool = (name, description, inputSchema, annotations, handler) =>
    server.registerTool(name, { description, inputSchema, annotations }, handler);

  tool("list_essays", "List all essays, drafts included, without the body.", {}, READ, async () => ok(await listEssays()));

  tool("get_essay", "Get one essay with its body.", { id }, READ, async ({ id }) => found(await getEssay(id)));

  tool(
    "create_essay",
    "Create a draft essay. Plain text only. The slug comes from the title if you give none.",
    { title, body: body.optional(), slug: slug.optional() },
    WRITE,
    async (fields) => ok(await createEssay(fields))
  );

  tool(
    "update_essay",
    "Change the title, body, or slug of an essay. Fields you leave out stay the same.",
    { id, title: title.optional(), body: body.optional(), slug: slug.optional() },
    WRITE,
    async ({ id, ...fields }) => {
      try {
        return found(await updateEssay(id, fields));
      } catch {
        return fail("slug taken");
      }
    }
  );

  tool("publish_essay", "Publish an essay. It must have some text.", { id }, WRITE, async ({ id }) => {
    const essay = await getEssay(id);
    if (!essay) return fail("not found");
    if (!essay.body.trim()) return fail("write some text first");
    return ok(await publishEssay(id));
  });

  tool("unpublish_essay", "Turn a published essay back into a draft.", { id }, WRITE, async ({ id }) =>
    found(await unpublishEssay(id))
  );

  tool("delete_essay", "Delete an essay for good.", { id }, DELETE, async ({ id }) =>
    (await deleteEssay(id)) ? ok() : fail("not found")
  );

  tool("list_gems", "List all saved gems (bookmarks), private ones included.", {}, READ, async () =>
    ok(await listBookmarks({ includePrivate: true }))
  );

  tool(
    "add_gem",
    "Save a gem (bookmark). A gem is private until you make it public.",
    {
      url: z.string(),
      title: z.string().optional(),
      source: z.enum(SOURCES).optional(),
      created_at: z.string().optional(),
    },
    WRITE,
    async ({ url, title, source, created_at }) => {
      try {
        return ok(await addBookmark({ url, title, source, createdAt: parseDate(created_at) }));
      } catch {
        return fail("invalid gem");
      }
    }
  );

  tool(
    "set_gem_public",
    "Make a gem public or private.",
    { id, is_public: z.boolean() },
    WRITE,
    async ({ id, is_public }) => found(await setPublic(id, is_public))
  );

  tool("delete_gem", "Delete a gem for good.", { id }, DELETE, async ({ id }) =>
    (await removeBookmark(id)) ? ok() : fail("not found")
  );

  tool("share_gem", "Create a 7 day share link for a gem.", { id }, WRITE, async ({ id }) => {
    const share = await createShare(id);
    if (!share) return fail("not found");
    const site = process.env.SITE_URL ?? "https://devendram.com";
    return ok({ ...share, link: `${site}/gems/${share.share_id}` });
  });

  tool("stop_sharing_gem", "Turn off the share link of a gem.", { id }, WRITE, async ({ id }) =>
    (await stopShare(id)) ? ok() : fail("not found")
  );

  return server;
}

export function mcpRoutes(app) {
  app.all(["/mcp", "/mcp/:key"], async (req, res) => {
    if (!isOwner(req) && !tokenMatches(req.params.key)) return res.status(401).json({ error: "unauthorized" });
    if (req.method !== "POST") return res.status(405).set("allow", "POST").json({ error: "method not allowed" });
    const server = buildServer();
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    res.on("close", () => {
      transport.close();
      server.close();
    });
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  });
}
