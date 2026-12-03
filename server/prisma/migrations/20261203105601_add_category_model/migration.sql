-- Create Category and preserve the categories currently stored on Task.
CREATE TABLE "Category" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Category_userId_name_key"
ON "Category"("userId", "name");

CREATE INDEX "Category_userId_idx"
ON "Category"("userId");

ALTER TABLE "Category"
ADD CONSTRAINT "Category_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

-- Create one Category for each distinct user/category pair.
INSERT INTO "Category" ("id", "name", "userId", "createdAt", "updatedAt")
SELECT
    md5("userId" || ':' || "category"),
    "category",
    "userId",
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "Task"
GROUP BY "userId", "category";

-- Link existing tasks before removing their old category text.
ALTER TABLE "Task" ADD COLUMN "categoryId" TEXT;

UPDATE "Task"
SET "categoryId" = "Category"."id"
FROM "Category"
WHERE "Category"."userId" = "Task"."userId"
  AND "Category"."name" = "Task"."category";

ALTER TABLE "Task" ALTER COLUMN "categoryId" SET NOT NULL;
ALTER TABLE "Task" DROP COLUMN "category";

CREATE INDEX "Task_categoryId_idx"
ON "Task"("categoryId");

ALTER TABLE "Task"
ADD CONSTRAINT "Task_categoryId_fkey"
FOREIGN KEY ("categoryId") REFERENCES "Category"("id")
ON DELETE CASCADE ON UPDATE CASCADE;