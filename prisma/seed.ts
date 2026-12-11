import { z } from "zod";
import { defaultLocale } from "../consts/locales";
import { customers as customerData } from "./customers";
import { customerProblemBriefSchema } from "../lib/customer-problem";
import { heProductTips } from "./product-tips";
import { seedProductTips } from "./seed-product-tips";
import { prisma } from "./prisma";
import { seedCustomerTagSlugs, seedTags } from "./customer-tags";
import {
  curriculumSkills,
  curriculumTopics,
  customerSkills,
} from "./curriculum";
import { CustomerCategory } from "../lib/generated/prisma/enums";
import { logger } from "../lib/logging/logger";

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

  .refine((customer) => Number.isInteger(Math.log2(customer.rewardCoins)), {
    message: "Customer reward must be a power of two",
  });

const customerCatalogSchema = z

  .array(customerSchema)

  .min(1)

  .refine(
    (customers) =>
      new Set(customers.map(({ id }) => id)).size === customers.length,
    {
      message: "Customer IDs must be distinct",
    },
  )

  .refine(
    (customers) =>
      new Set(customers.map(({ businessName }) => businessName)).size ===
      customers.length,
    { message: "Customer businesses must be distinct" },
  )

  .refine(
    (customers) =>
      new Set(customers.map(({ avatar }) => avatar)).size === customers.length,
    { message: "Customer avatars must be distinct" },
  )

  .refine(
    (customers) =>
      new Set(customers.map(({ personality }) => personality)).size ===
        customers.length &&
      new Set(customers.map(({ speakingStyle }) => speakingStyle)).size ===
        customers.length,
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
  const ids = new Set(customers.map(({ id }) => id));
  if (
    Object.keys(customerSkills).length !== ids.size ||
    Object.keys(customerSkills).some((id) => !ids.has(id))
  ) {
    throw new Error(
      "Every seeded customer must have a curriculum classification",
    );
  }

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

    for (const [position, topic] of curriculumTopics.entries()) {
      await transaction.curriculumTopic.upsert({
        where: { id: topic.id },
        create: { ...topic, position },
        update: { label: topic.label, position },
      });
    }
    for (const [position, skill] of curriculumSkills.entries()) {
      await transaction.curriculumSkill.upsert({
        where: { id: skill.id },
        create: { ...skill, position },
        update: { label: skill.label, topicId: skill.topicId, position },
      });
    }
    for (const [customerId, skills] of Object.entries(customerSkills)) {
      if (skills.length === 0 || new Set(skills).size !== skills.length) {
        throw new Error(
          "Customer curriculum skills must be nonempty and distinct",
        );
      }
      await transaction.customerSkill.deleteMany({ where: { customerId } });
      await transaction.customerSkill.createMany({
        data: skills.map((skillId) => ({ customerId, skillId })),
      });
      await transaction.customer.update({
        where: { id: customerId },
        data: { curriculumReviewed: true },
      });
    }
  });

  logger.info(
    "Seeded customer scenarios and curriculum; legacy examples preserved as inactive",
  );
};

const seed = async () => {
  await seedCustomers();
  await seedProductTips(prisma, defaultLocale.code, heProductTips);
};

seed()

  .catch(() => {
    logger.error(
      "Seed failed; check catalog validation and database availability",
    );
    process.exitCode = 1;
  })

  .finally(() => prisma.$disconnect());
