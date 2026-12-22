-- CreateEnum
CREATE TYPE "NavigationSessionStatus" AS ENUM ('ACTIVE', 'PAUSED', 'COMPLETED', 'CANCELLED');

-- CreateTable
CREATE TABLE "NavigationSession" (
    "id" TEXT NOT NULL,
    "status" "NavigationSessionStatus" NOT NULL DEFAULT 'ACTIVE',
    "currentWaypointSequence" INTEGER NOT NULL DEFAULT 1,
    "currentLatitude" DOUBLE PRECISION,
    "currentLongitude" DOUBLE PRECISION,
    "lastLocationAt" TIMESTAMP(3),
    "remainingDistanceMeters" INTEGER,
    "remainingDurationSeconds" INTEGER,
    "offRouteCount" INTEGER NOT NULL DEFAULT 0,
    "recalculationCount" INTEGER NOT NULL DEFAULT 0,
    "lastRecalculationAt" TIMESTAMP(3),
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "pausedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "tripId" TEXT NOT NULL,

    CONSTRAINT "NavigationSession_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "NavigationSession_tripId_key" ON "NavigationSession"("tripId");

-- CreateIndex
CREATE INDEX "NavigationSession_status_idx" ON "NavigationSession"("status");

-- AddForeignKey
ALTER TABLE "NavigationSession" ADD CONSTRAINT "NavigationSession_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;
