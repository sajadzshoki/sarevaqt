-- B1 foundation: btree_gist for later booking exclusion constraints, plus a marker table.
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE "schema_meta" (
    "id" TEXT NOT NULL,
    "applied_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "schema_meta_pkey" PRIMARY KEY ("id")
);

INSERT INTO "schema_meta" ("id") VALUES ('b1-foundation');
