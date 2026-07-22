import {
  PrismaClient,
  Role,
  AvailabilityStatus,
} from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const SALT_ROUNDS = 12;

async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

async function main(): Promise<void> {
  console.log("Starting database seed...");

  // ───────────────────────────────────────────────────────────
  // 1. Admin user
  // ───────────────────────────────────────────────────────────
  const adminPasswordHash = await hashPassword("Admin@123");

  const admin = await prisma.user.upsert({
    where: { email: "admin@chefondemand.com" },
    update: {},
    create: {
      name: "Super Admin",
      email: "admin@chefondemand.com",
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
      isVerified: true,
      isSuspended: false,
    },
  });

  console.log(`Admin created: ${admin.email} (id: ${admin.id})`);

  // ───────────────────────────────────────────────────────────
  // 2. Chef users + profiles
  // ───────────────────────────────────────────────────────────
  const chefPassword = await hashPassword("Chef@123");

  interface ChefSeedData {
    user: {
      name: string;
      email: string;
      phone: string;
    };
    profile: {
      experienceYears: number;
      specialties: string[];
      bio: string;
      hourlyRate: number;
      rating: number;
      reviewsCount: number;
    };
  }

  const chefSeeds: ChefSeedData[] = [
    {
      user: {
        name: "Marco Rossi",
        email: "marco.rossi@chefondemand.com",
        phone: "+919876500001",
      },
      profile: {
        experienceYears: 12,
        specialties: [
          "Italian",
          "Pasta",
          "Risotto",
          "Pizza",
          "Tiramisu",
          "Osso Buco",
        ],
        bio:
          "Award-winning Italian chef with over a decade of experience in Milan and Rome. " +
          "Specialises in authentic handmade pasta, traditional risottos, and classic Milanese cuisine.",
        hourlyRate: 3500,
        rating: 4.8,
        reviewsCount: 134,
      },
    },
    {
      user: {
        name: "Priya Sharma",
        email: "priya.sharma@chefondemand.com",
        phone: "+919876500002",
      },
      profile: {
        experienceYears: 8,
        specialties: [
          "Indian",
          "North Indian",
          "Mughlai",
          "Biryani",
          "Tandoor",
          "Vegetarian",
        ],
        bio:
          "Classically trained Indian chef with expertise in Mughlai and North Indian cuisines. " +
          "Known for aromatic biryanis, slow-cooked curries, and traditional tandoor preparations.",
        hourlyRate: 2800,
        rating: 4.9,
        reviewsCount: 218,
      },
    },
    {
      user: {
        name: "Jean-Pierre Dubois",
        email: "jeanpierre.dubois@chefondemand.com",
        phone: "+919876500003",
      },
      profile: {
        experienceYears: 15,
        specialties: [
          "Continental",
          "French",
          "Fine Dining",
          "Sauces",
          "Pastry",
          "Souffles",
        ],
        bio:
          "Cordon Bleu-trained French chef with 15 years of fine-dining experience across Paris, " +
          "London, and Dubai. Brings classical Continental techniques to intimate home dining events.",
        hourlyRate: 4500,
        rating: 4.7,
        reviewsCount: 96,
      },
    },
  ];

  for (const seed of chefSeeds) {
    const chefUser = await prisma.user.upsert({
      where: { email: seed.user.email },
      update: {},
      create: {
        name: seed.user.name,
        email: seed.user.email,
        phone: seed.user.phone,
        passwordHash: chefPassword,
        role: Role.CHEF,
        isVerified: true,
        isSuspended: false,
      },
    });

    const existingProfile = await prisma.chefProfile.findUnique({
      where: { userId: chefUser.id },
    });

    if (!existingProfile) {
      await prisma.chefProfile.create({
        data: {
          userId: chefUser.id,
          experienceYears: seed.profile.experienceYears,
          specialties: seed.profile.specialties,
          documents: [],
          healthCertificate: null,
          availabilityStatus: AvailabilityStatus.AVAILABLE,
          isApproved: true,
          rating: seed.profile.rating,
          reviewsCount: seed.profile.reviewsCount,
          bio: seed.profile.bio,
          hourlyRate: seed.profile.hourlyRate,
        },
      });
    }

    console.log(`Chef created: ${chefUser.email} (id: ${chefUser.id})`);
  }

  // ───────────────────────────────────────────────────────────
  // 3. Regular users
  // ───────────────────────────────────────────────────────────
  const userPassword = await hashPassword("User@123");

  interface RegularUserSeedData {
    name: string;
    email: string;
    phone: string;
    address: {
      address: string;
      city: string;
      state: string;
      country: string;
      latitude: number;
      longitude: number;
    };
  }

  const regularUserSeeds: RegularUserSeedData[] = [
    {
      name: "Ananya Mehta",
      email: "ananya.mehta@example.com",
      phone: "+919876500011",
      address: {
        address: "12, Rose Garden Society, Bandra West",
        city: "Mumbai",
        state: "Maharashtra",
        country: "India",
        latitude: 19.059,
        longitude: 72.835,
      },
    },
    {
      name: "Rahul Kapoor",
      email: "rahul.kapoor@example.com",
      phone: "+919876500012",
      address: {
        address: "47, Green Park Extension",
        city: "New Delhi",
        state: "Delhi",
        country: "India",
        latitude: 28.5594,
        longitude: 77.2071,
      },
    },
    {
      name: "Sneha Iyer",
      email: "sneha.iyer@example.com",
      phone: "+919876500013",
      address: {
        address: "8, Indiranagar 100 Feet Road",
        city: "Bengaluru",
        state: "Karnataka",
        country: "India",
        latitude: 12.9784,
        longitude: 77.6408,
      },
    },
  ];

  for (const seed of regularUserSeeds) {
    const regularUser = await prisma.user.upsert({
      where: { email: seed.email },
      update: {},
      create: {
        name: seed.name,
        email: seed.email,
        phone: seed.phone,
        passwordHash: userPassword,
        role: Role.USER,
        isVerified: true,
        isSuspended: false,
      },
    });

    const existingAddress = await prisma.userAddress.findFirst({
      where: { userId: regularUser.id },
    });

    if (!existingAddress) {
      await prisma.userAddress.create({
        data: {
          userId: regularUser.id,
          address: seed.address.address,
          city: seed.address.city,
          state: seed.address.state,
          country: seed.address.country,
          latitude: seed.address.latitude,
          longitude: seed.address.longitude,
          isDefault: true,
        },
      });
    }

    console.log(`User created: ${regularUser.email} (id: ${regularUser.id})`);
  }

  console.log("\nSeed completed successfully.");
  console.log("─────────────────────────────────────");
  console.log("Credentials summary:");
  console.log("  Admin  : admin@chefondemand.com      / Admin@123");
  console.log("  Chefs  : marco.rossi@chefondemand.com  / Chef@123");
  console.log("           priya.sharma@chefondemand.com / Chef@123");
  console.log("           jeanpierre.dubois@chefondemand.com / Chef@123");
  console.log("  Users  : ananya.mehta@example.com    / User@123");
  console.log("           rahul.kapoor@example.com    / User@123");
  console.log("           sneha.iyer@example.com      / User@123");
}

main()
  .catch((err: unknown) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
