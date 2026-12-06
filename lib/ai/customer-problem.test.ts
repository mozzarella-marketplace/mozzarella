import assert from "node:assert/strict";
import { test } from "node:test";
import { ZodError } from "zod";
import { defaultLocale, localeConfig } from "@/consts/locales";
import {
  buildCustomerConversationSystemPrompt,
  chatInstructions,
  codeReviewInstructions,
} from "@/lib/ai/customer-conversation-prompt";
import {
  customerProblemBriefSchema,
  type CustomerProblemBrief,
} from "@/lib/customer-problem";

const customer = {
  name: "יעל",
  role: "מנהלת",
  businessName: "סדנת השכונה",
  city: "חיפה",
  summary: "אני צריכה לדעת אם נשאר מקום לקבוצה שמבקשת להירשם.",
  topic: "בדיקת מקום לקבוצה",
  difficulty: "beginner",
  personality: "אני סקרנית ואופטימית, ושמחה כשמישהו מתעניין בעבודה שלי.",
  speakingStyle: "אני מדברת בקצרה ובסבלנות ומשתמשת במחשב בעיקר לכתיבת הודעות.",
};

const problemBrief: CustomerProblemBrief = {
  inputs: ["מספר המקומות הפנויים ומספר האנשים בקבוצה, שניהם שלמים חיוביים."],
  outputs: ["אישור הרשמה ומספר המקומות שיישארו, או הודעה שאין מספיק מקום."],
  rules: ["מאשרים רק אם כל הקבוצה נכנסת; מספר המקומות לא משתנה כשמסרבים."],
  examples: [
    {
      input: "נותרו 4 מקומות וקבוצה של 4 אנשים מבקשת להירשם.",
      output: "ההרשמה אושרה; נותרו 0 מקומות.",
      explanation: "מותר לאשר קבוצה שממלאת בדיוק את כל המקומות שנותרו.",
    },
  ],
};

const background = {
  currentWorkflow: "אני רושמת את מספר המקומות שנותרו במחברת ליד הקבלה.",
  painPoint: "בזמן ההרשמה אני צריכה לעצור ולחשב אם כל הקבוצה נכנסת.",
};

test("rejects incomplete or malformed persisted problem briefs before building a prompt", () => {
  const invalidBriefs: unknown[] = [
    { inputs: problemBrief.inputs },
    { ...problemBrief, outputs: [] },
    { ...problemBrief, rules: ["   "] },
    {
      ...problemBrief,
      examples: [{ input: "4 מקומות", output: "אושר" }],
    },
    { ...problemBrief, implementation: "hidden solution" },
    {
      ...problemBrief,
      examples: [{ ...problemBrief.examples[0], code: "hidden solution" }],
    },
  ];

  for (const invalidBrief of invalidBriefs) {
    assert.throws(
      () =>
        buildCustomerConversationSystemPrompt(
          { ...customer, problemBrief: invalidBrief },
          defaultLocale,
        ),
      ZodError,
    );
  }
});

test("includes the supplied customer background alongside the unchanged business requirements", () => {
  const briefWithBackground = { ...problemBrief, background };
  const parsed = customerProblemBriefSchema.parse(briefWithBackground);
  const prompt = buildCustomerConversationSystemPrompt(
    { ...customer, problemBrief: briefWithBackground },
    defaultLocale,
  );

  assert.deepEqual(parsed, briefWithBackground);
  for (const fact of Object.values(background)) {
    assert.ok(prompt.includes(fact), `Missing customer background: ${fact}`);
  }
  assert.ok(prompt.includes(problemBrief.rules[0]));
});

test("rejects supplied backgrounds with missing, blank, or unsupported fields", () => {
  const invalidBackgrounds: unknown[] = [
    null,
    {},
    { currentWorkflow: background.currentWorkflow },
    { ...background, painPoint: "  " },
    { ...background, painPoint: 3 },
    { ...background, communicationStyle: customer.speakingStyle },
    { ...background, biography: "unsupported personal details" },
  ];

  for (const invalidBackground of invalidBackgrounds) {
    assert.throws(
      () =>
        buildCustomerConversationSystemPrompt(
          {
            ...customer,
            problemBrief: { ...problemBrief, background: invalidBackground },
          },
          defaultLocale,
        ),
      ZodError,
    );
  }
});

test("includes the customer's personality and speaking style without letting them change requirements", () => {
  const prompt = buildCustomerConversationSystemPrompt(
    { ...customer, problemBrief },
    defaultLocale,
  );

  assert.ok(prompt.includes(`Personality: ${customer.personality}`));
  assert.ok(prompt.includes(`Speaking style: ${customer.speakingStyle}`));
  assert.match(prompt, /keep it the same in every reply of the conversation/);
  assert.match(
    prompt,
    /must not add, remove, or change inputs, outputs, rules, examples, or difficulty/,
  );
  assert.ok(prompt.includes(problemBrief.rules[0]));
});

test("uses a natural voice for existing customers without a personality or speaking style", () => {
  const prompt = buildCustomerConversationSystemPrompt(
    { ...customer, personality: null, speakingStyle: null, problemBrief },
    defaultLocale,
  );

  assert.ok(!prompt.includes("Personality:"));
  assert.ok(!prompt.includes("Speaking style:"));
  assert.match(prompt, /No personality or speaking style is supplied/);
});

test("supports existing structured briefs without inventing a background", () => {
  const parsed = customerProblemBriefSchema.parse(problemBrief);
  const prompt = buildCustomerConversationSystemPrompt(
    { ...customer, problemBrief },
    defaultLocale,
  );

  assert.equal(parsed.background, undefined);
  assert.ok(prompt.includes(problemBrief.rules[0]));
  assert.ok(!prompt.includes(background.currentWorkflow));
});

test("preserves canonical inputs, outputs, rules, and example behavior in the customer prompt", () => {
  const prompt = buildCustomerConversationSystemPrompt(
    { ...customer, problemBrief },
    defaultLocale,
  );
  const facts = [
    ...problemBrief.inputs,
    ...problemBrief.outputs,
    ...problemBrief.rules,
    ...problemBrief.examples.flatMap((example) => Object.values(example)),
  ];

  for (const fact of facts) {
    assert.ok(prompt.includes(fact), `Missing scenario fact: ${fact}`);
  }

  assert.match(prompt, /Do not name or explain programming techniques/);
  assert.match(prompt, /Reveal relevant details gradually/);
  assert.match(
    prompt,
    /Do not add mandatory inputs, outputs, rules, or features/,
  );
});

test("supports existing customer records without a problem brief", () => {
  const prompt = buildCustomerConversationSystemPrompt(
    { ...customer, problemBrief: null },
    defaultLocale,
  );

  assert.ok(prompt.includes(customer.summary));
  assert.match(prompt, /No detailed problem brief is available/);
  assert.match(prompt, /do not invent mandatory requirements/);
});

test("uses the requested locale with the customer problem brief", () => {
  const prompt = buildCustomerConversationSystemPrompt(
    { ...customer, problemBrief },
    localeConfig.en,
  );

  assert.ok(prompt.includes(problemBrief.rules[0]));
  assert.match(prompt, /Reply in natural, conversational English/);
});

test("keeps chat code separate from submitted version reviews", () => {
  const prompt = buildCustomerConversationSystemPrompt(
    { ...customer, problemBrief },
    defaultLocale,
  );

  assert.match(chatInstructions, /ordinary chat message, not a code version/);
  assert.match(chatInstructions, /do not interpret or review it/);
  assert.match(
    chatInstructions,
    /suggest using the "send code version" action/,
  );
  assert.match(chatInstructions, /also asks a business question, answer it/);
  assert.doesNotMatch(prompt + codeReviewInstructions, /# Code in chat/);
  assert.match(codeReviewInstructions, /Analyze the submitted source code/);
  assert.match(codeReviewInstructions, /internally, without executing it/);
  assert.match(
    codeReviewInstructions,
    /Speak only as the customer who tried to use the solution/,
  );
  assert.match(
    codeReviewInstructions,
    /describe a concrete business situation, what you did, and the result/,
  );
  assert.match(
    codeReviewInstructions,
    /Never mention code, source files, lines, variables, programming concepts/,
  );
});

test("normalizes surrounding whitespace in valid scenario text", () => {
  const parsed = customerProblemBriefSchema.parse({
    ...problemBrief,
    background: {
      ...background,
      currentWorkflow: `  ${background.currentWorkflow}  `,
      painPoint: `  ${background.painPoint}  `,
    },
    inputs: ["  אין קלט מהמשתמש.  "],
  });

  assert.deepEqual(parsed.background, background);
  assert.deepEqual(parsed.inputs, ["אין קלט מהמשתמש."]);
});
