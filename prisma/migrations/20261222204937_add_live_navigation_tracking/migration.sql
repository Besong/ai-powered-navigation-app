-- AlterTable
ALTER TABLE "LocationHistory" ADD COLUMN     "accuracyMeters" DOUBLE PRECISION,
ADD COLUMN     "distanceFromRoute" DOUBLE PRECISION,
ADD COLUMN     "isOffRoute" BOOLEAN;

-- AlterTable
ALTER TABLE "NavigationSession" ADD COLUMN     "currentAccuracyMeters" DOUBLE PRECISION,
ADD COLUMN     "distanceFromRouteMeters" DOUBLE PRECISION,
ADD COLUMN     "routeProgressMeters" DOUBLE PRECISION NOT NULL DEFAULT 0;
