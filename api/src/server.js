import { start } from "./app.js";

export const server = await start({ port: Number(process.env.PORT ?? 3000) });
