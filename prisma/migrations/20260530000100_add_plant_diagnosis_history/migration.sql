CREATE TABLE "PlantDiagnosis" (
  "id" SERIAL NOT NULL,
  "userId" INTEGER NOT NULL,
  "rawLabel" TEXT,
  "label" TEXT NOT NULL,
  "disease" TEXT,
  "plant" TEXT NOT NULL,
  "confidence" DOUBLE PRECISION NOT NULL,
  "status" TEXT NOT NULL,
  "suggestion" TEXT,
  "imageName" TEXT,
  "imageType" TEXT,
  "imageSize" INTEGER,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "PlantDiagnosis_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "PlantDiagnosis_userId_idx" ON "PlantDiagnosis"("userId");
CREATE INDEX "PlantDiagnosis_createdAt_idx" ON "PlantDiagnosis"("createdAt");
CREATE INDEX "PlantDiagnosis_userId_createdAt_idx" ON "PlantDiagnosis"("userId", "createdAt");

ALTER TABLE "PlantDiagnosis"
  ADD CONSTRAINT "PlantDiagnosis_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
