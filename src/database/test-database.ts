import { prisma } from "./prisma.js";
import { userRepository } from "./repositories/user.repository.js";
import { tripRepository } from "./repositories/trip.repository.js";
import { waypointRepository } from "./repositories/waypoint.repository.js";
import { routeRepository } from "./repositories/route.repository.js";
import { WaypointType } from "../../generated/prisma/client.js";

async function main() {
  // Create a test user
  const user = await userRepository.findOrCreate(
    "test@example.com"
  );

  // Create another test user
  const user1 = await userRepository.findOrCreate(
    "testuser1@example.com"
  );
  
  console.log("User A UUID:", user.id);
  console.log("User B UUID:", user1.id);

  // Create a trip
  const trip = await tripRepository.create(
    user.id,
    "West Edmonton Mall"
  );

  console.log("Trip created:", trip.id);

  // Add a starting waypoint
  const waypoint = await waypointRepository.create(
    trip.id,
    user.id,
    {
      type: WaypointType.START,
      name: "Starting location",
      latitude: 53.5232,
      longitude: -113.5263,
      sequence: 1
    }
  );

  console.log("Waypoint created:", waypoint.id);

  // Retrieve the trip and its related data
  const tripDetails = await tripRepository.findById(
    trip.id,
    user.id
  );

  console.log("Trip details:", tripDetails);
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });