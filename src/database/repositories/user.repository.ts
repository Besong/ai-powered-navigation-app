import { prisma } from "../prisma.js";

export const userRepository = {
  // Create a user
  create: (email: string) => {
    return prisma.user.create({
      data: { email }
    });
  },

  findOrCreate: (email: string) => {
  return prisma.user.upsert({
    where: { email },
    update: {},
    create: { email }
  });
},
  // Find a user by ID
  findById: (id: string) => {
    return prisma.user.findUnique({
      where: { id }
    });
  },

  // Find a user by email
  findByEmail: (email: string) => {
    return prisma.user.findUnique({
      where: { email }
    });
  },

  // Retrieve all users (administrative use only)
  findAll: () => {
    return prisma.user.findMany({
      orderBy: { createdAt: "desc" }
    });
  },

  // Delete a user
  delete: (id: string) => {
    return prisma.user.delete({
      where: { id }
    });
  }
};