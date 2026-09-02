import { Client } from "@notionhq/client";

const NOTION_API_KEY = process.env.NOTION_API_KEY;

/** Only constructed when a token is present. Callers must go through lib/shop.ts, which guards every call. */
export const notion = NOTION_API_KEY ? new Client({ auth: NOTION_API_KEY }) : null;
