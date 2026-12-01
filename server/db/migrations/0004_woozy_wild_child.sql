CREATE TABLE "auth_events" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"flow" varchar(24) NOT NULL,
	"outcome" varchar(30) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "auth_events_created_idx" ON "auth_events" USING btree ("created_at");