import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'
import { ALPHABET_SEED } from '../globals/alphabetSeed'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "alphabet_letters" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"letter" varchar NOT NULL,
  	"german" varchar NOT NULL
  );
  
  CREATE TABLE "alphabet" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "alphabet_letters" ADD CONSTRAINT "alphabet_letters_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."alphabet"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "alphabet_letters_order_idx" ON "alphabet_letters" USING btree ("_order");
  CREATE INDEX "alphabet_letters_parent_id_idx" ON "alphabet_letters" USING btree ("_parent_id");`)
  await payload.updateGlobal({ slug: 'alphabet', data: { letters: ALPHABET_SEED }, req })
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "alphabet_letters" CASCADE;
  DROP TABLE "alphabet" CASCADE;`)
}
