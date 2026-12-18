// Loads settings in this order (a value that is already set, e.g. in the Hostinger panel, is never overwritten):
//   1. real environment variables (Hostinger panel > Environment variables)
//   2. server/.env
//   3. .env in the project root
// It works no matter which folder the server is started from.
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
for (const f of [path.resolve(here, '../.env'), path.resolve(here, '../../.env')]) dotenv.config({ path: f });
