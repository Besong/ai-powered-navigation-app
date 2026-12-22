-- CreateEnum
CREATE TYPE "TravelMode" AS ENUM ('DRIVE', 'WALK', 'BICYCLE', 'TRANSIT', 'TWO_WHEELER');

-- AlterTable
ALTER TABLE "Trip" ADD COLUMN     "travelMode" "TravelMode" NOT NULL DEFAULT 'DRIVE';

-- AlterTable
ALTER TABLE "Waypoint" ADD COLUMN     "estimatedDurationMinutes" INTEGER NOT NULL DEFAULT 0;
