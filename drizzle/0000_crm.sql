CREATE TABLE staff(email TEXT PRIMARY KEY, uid TEXT UNIQUE, role TEXT NOT NULL CHECK(role IN ('admin','consultant','marketing','disabled')));
--> statement-breakpoint
CREATE TABLE clients(phone TEXT PRIMARY KEY, name TEXT NOT NULL, updated TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE requests(id TEXT PRIMARY KEY, created TEXT NOT NULL, phone TEXT NOT NULL REFERENCES clients(phone), service TEXT NOT NULL, body TEXT NOT NULL, state INTEGER NOT NULL DEFAULT 0, agent TEXT NOT NULL DEFAULT '', version INTEGER NOT NULL DEFAULT 0);
--> statement-breakpoint
CREATE INDEX requests_phone ON requests(phone,created);
--> statement-breakpoint
CREATE TABLE history(id INTEGER PRIMARY KEY, request_id TEXT NOT NULL REFERENCES requests(id), at TEXT NOT NULL, actor TEXT NOT NULL, note TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE campaigns(id TEXT PRIMARY KEY, pt TEXT NOT NULL, eng TEXT NOT NULL, dp TEXT NOT NULL, de TEXT NOT NULL, until TEXT NOT NULL, status TEXT NOT NULL, author TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 0);
