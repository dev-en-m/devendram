import { COLUMNS, LIMITS, createCard, deleteCard, listCards, moveCard, updateCard } from "./board.js";

const isIndex = (value) => Number.isSafeInteger(value) && value >= 0;

function readCard(input, { create }) {
  const body = input ?? {};
  const fields = {};
  if (create || body.title !== undefined) {
    if (typeof body.title !== "string" || !body.title.trim() || body.title.trim().length > LIMITS.title) return null;
    fields.title = body.title.trim();
  }
  if (body.note !== undefined) {
    if (typeof body.note !== "string" || body.note.length > LIMITS.note) return null;
    fields.note = body.note;
  }
  if (body.tags !== undefined) {
    const { tags } = body;
    if (!Array.isArray(tags) || tags.length > LIMITS.tags) return null;
    if (tags.some((tag) => typeof tag !== "string" || !tag.trim() || tag.length > LIMITS.tag)) return null;
    fields.tags = tags.map((tag) => tag.trim());
  }
  if (create) {
    if (!COLUMNS.includes(body.col)) return null;
    fields.col = body.col;
    if (body.index !== undefined) {
      if (!isIndex(body.index)) return null;
      fields.index = body.index;
    }
  }
  return fields;
}

export function boardRoutes(app, requireOwner, error) {
  const withId = (handler) => async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id)) return error(res, 400, "invalid request");
    return handler(id, req, res);
  };
  const found = (res, row) => (row ? res.json(row) : error(res, 404, "not found"));

  app.get("/api/board", requireOwner, async (_req, res) => res.json(await listCards()));

  app.post("/api/board", requireOwner, async (req, res) => {
    const fields = readCard(req.body, { create: true });
    if (!fields) return error(res, 400, "invalid card");
    res.status(201).json(await createCard(fields));
  });

  app.patch(
    "/api/board/:id",
    requireOwner,
    withId(async (id, req, res) => {
      const fields = readCard(req.body, { create: false });
      if (!fields) return error(res, 400, "invalid card");
      found(res, await updateCard(id, fields));
    })
  );

  app.patch(
    "/api/board/:id/move",
    requireOwner,
    withId(async (id, req, res) => {
      const { col, index } = req.body ?? {};
      if (!COLUMNS.includes(col) || !isIndex(index)) return error(res, 400, "invalid move");
      found(res, await moveCard(id, col, index));
    })
  );

  app.delete(
    "/api/board/:id",
    requireOwner,
    withId(async (id, _req, res) => ((await deleteCard(id)) ? res.sendStatus(204) : error(res, 404, "not found")))
  );
}
