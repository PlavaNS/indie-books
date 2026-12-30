// Which books we may show in our own reader (see data/rights.json), and where each cleaned text lives.
import fs from 'node:fs';
const RIGHTS = JSON.parse(fs.readFileSync('data/rights.json', 'utf8'));
export const readable = (id, author, year = new Date().getFullYear()) => year >= (RIGHTS.ids[id] ?? RIGHTS.authors[author] ?? 0);
export const textFile = id => `data/text/${id}.html`;
