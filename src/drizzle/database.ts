import 'dotenv/config';
import dotenv from "dotenv";
import dotenvExpand from "dotenv-expand";
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from "./schema.js"

const myEnv = dotenv.config();
dotenvExpand.expand(myEnv);

export const db = drizzle({
    connection: {
        connectionString: process.env.DATABASE_URL!,
    },
    schema
});