import { z } from "zod";
import { defaultLocale } from "../consts/locales";
import customerData from "./customers.json";
import { customerProblemBriefSchema } from "../lib/customer-problem";
import { heProductTips } from "./product-tips";
import { seedProductTips } from "./seed-product-tips";
import { prisma } from "./prisma";
import { seedCustomerTagSlugs, seedTags } from "./customer-tags";
import {
  CustomerCategory,
  DifficultyLevel,
} from "../lib/generated/prisma/enums";
import { logger } from "../lib/logging/logger";

const rewardByDifficulty = {
  beginner: 80,
  intermediate: 130,
  advanced: 180,
} as const;

const requiredText = z.string().trim().min(1);
const customerSchema = z

  .strictObject({
    id: z.uuid(),
    name: requiredText,
    role: requiredText,
    businessName: requiredText,
    city: requiredText,
    avatar: requiredText,
    category: z.enum(CustomerCategory),
    domain: requiredText,
    difficulty: z.enum(DifficultyLevel),
    rewardCoins: z.number().int().positive(),
    topic: requiredText,
    summary: requiredText,
    personality: requiredText,
    speakingStyle: requiredText,
    isActive: z.literal(true),
    problemBrief: customerProblemBriefSchema.refine(
      (brief) => brief.background !== undefined,
      { message: "Catalog customers must include a background" },
    ),
  })

  .refine(
    (customer) =>
      customer.rewardCoins === rewardByDifficulty[customer.difficulty],
    { message: "Customer reward must match its difficulty" },
  );

const customerCatalogSchema = z

  .array(customerSchema)

  .length(20)

  .refine((customers) => new Set(customers.map(({ id }) => id)).size === 20, {
    message: "Customer IDs must be distinct",
  })

  .refine(
    (customers) =>
      new Set(customers.map(({ businessName }) => businessName)).size === 20,
    { message: "Customer businesses must be distinct" },
  )

  .refine(
    (customers) =>
      new Set(customers.map(({ personality }) => personality)).size === 20 &&
      new Set(customers.map(({ speakingStyle }) => speakingStyle)).size === 20,
    { message: "Customer voices must be distinct" },
  );

// Retire only the old seed-owned examples; preserve their rows and conversations.
const legacyCustomerIds = Array.from(
  { length: 16 },
  (_, index) =>
    `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
);

const seedCustomers = async () => {
  const customers = customerCatalogSchema.parse(customerData);

  await prisma.$transaction(async (transaction) => {
    await transaction.customer.updateMany({
      where: { id: { in: legacyCustomerIds }, isActive: true },
      data: { isActive: false },
    });

    for (const customer of customers) {
      await transaction.customer.upsert({
        where: { id: customer.id },
        create: customer,
        update: customer,
      });
    }

    for (const tag of seedTags) {
      await transaction.tag.upsert({
        where: { slug: tag.slug },
        create: tag,
        update: { label: tag.label },
      });
    }

    for (const [customerId, slugs] of Object.entries(seedCustomerTagSlugs)) {
      await transaction.customerTag.deleteMany({
        where: {
          customerId,
          tag: { slug: { in: seedTags.map((tag) => tag.slug) } },
        },
      });
      for (const slug of slugs) {
        await transaction.customerTag.create({
          data: {
            customer: { connect: { id: customerId } },
            tag: { connect: { slug } },
          },
        });
      }
    }
  });

  logger.info(
    "Seeded 20 active customer scenarios; legacy examples preserved as inactive",
  );
};

const seed = async () => {
  await seedCustomers();
  await seedProductTips(prisma, defaultLocale.code, heProductTips);
};

seed()

  .catch(() => {
    logger.error(
      "Seed failed; check catalog validation, tip ordering conflicts, and database availability",
    );
    process.exitCode = 1;
  })

  .finally(() => prisma.$disconnect());
