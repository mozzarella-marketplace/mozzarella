import { gsap } from "gsap";

export const introSelectors = {
  scenes: "[data-intro-act]",
  progress: "[data-intro-progress]",
  callToAction: "[data-intro-cta]",
  logo: "[data-intro-logo]",
  scrim: "[data-intro-scrim]",
  cheese: "[data-intro-cheese]",
  braces: "[data-intro-brace]",
  leftBrace: '[data-intro-brace="left"]',
  rightBrace: '[data-intro-brace="right"]',
};

const getSceneSelector = (step: number) => `[data-intro-act="${step}"]`;
const getArtSelector = (name: string) => `[data-intro-art="${name}"]`;
const getProgressSelector = (step: number) => `[data-intro-progress="${step}"]`;

const addCaptionReveal = (
  timeline: gsap.core.Timeline,
  step: number,
  startsAt: number,
) => {
  const scene = getSceneSelector(step);
  timeline
    .fromTo(
      `${scene} [data-intro-word]`,
      { yPercent: 90, opacity: 0 },
      {
        yPercent: 0,
        opacity: 1,
        duration: 0.55,
        stagger: 0.075,
        ease: "power3.out",
      },
      startsAt,
    )
    .fromTo(
      `${scene} [data-intro-description]`,
      { y: 12, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.45, ease: "power2.out" },
      startsAt + 0.3,
    );
};

const addArtEntrance = (
  timeline: gsap.core.Timeline,
  name: string,
  startsAt: number,
  movement: gsap.TweenVars,
  duration = 0.65,
  ease = "power3.out",
) => {
  const art = getArtSelector(name);
  timeline
    .from(art, { ...movement, duration, ease }, startsAt)
    .fromTo(
      art,
      { opacity: 0 },
      { opacity: 1, duration: 0.22, ease: "power1.out" },
      startsAt,
    );
};

export const addConversationScene = (
  timeline: gsap.core.Timeline,
  startsAt: number,
  inlineOffset: number,
  onStepChange: (step: number) => void,
) => {
  timeline
    .set(introSelectors.scenes, { autoAlpha: 0 }, startsAt)
    .set(introSelectors.progress, { scaleX: 0 }, startsAt)
    .set(introSelectors.callToAction, { autoAlpha: 0 }, startsAt)
    .set(getSceneSelector(0), { autoAlpha: 1 }, startsAt)
    .call(() => onStepChange(0), [], startsAt)
    .to(
      getProgressSelector(0),
      { scaleX: 1, duration: 5.1, ease: "none" },
      startsAt,
    );

  addArtEntrance(timeline, "customer-avatar", startsAt + 0.12, {
    x: inlineOffset * 0.4,
    y: -20,
    rotation: 10,
    scale: 0.8,
  });
  addArtEntrance(
    timeline,
    "customer",
    startsAt + 0.25,
    { x: inlineOffset, y: 20, rotation: 8, scale: 0.9 },
    0.8,
    "back.out(1.15)",
  );
  addArtEntrance(
    timeline,
    "pizza",
    startsAt + 0.35,
    { y: -55, rotation: -35, scale: 0.65 },
    0.85,
    "back.out(1.3)",
  );
  addArtEntrance(timeline, "developer-avatar", startsAt + 0.6, {
    x: -inlineOffset * 0.4,
    y: 20,
    rotation: -10,
    scale: 0.8,
  });
  addArtEntrance(
    timeline,
    "typing",
    startsAt + 0.75,
    { y: 18, scale: 0.65 },
    0.4,
    "back.out(1.2)",
  );
  timeline.to(
    getArtSelector("typing"),
    { opacity: 0, scale: 0.85, duration: 0.18, ease: "power1.in" },
    startsAt + 1.15,
  );
  addArtEntrance(
    timeline,
    "reply",
    startsAt + 1.2,
    { x: -inlineOffset, y: 30, rotation: -6, scale: 0.85 },
    0.7,
    "back.out(1.2)",
  );
  addArtEntrance(
    timeline,
    "code-icon",
    startsAt + 1.35,
    { y: 50, rotation: 25, scale: 0.65 },
    0.75,
    "back.out(1.2)",
  );
  addCaptionReveal(timeline, 0, startsAt + 0.5);

  timeline
    .to(
      getArtSelector("customer"),
      { y: -6, rotation: -0.75, duration: 1.8, ease: "sine.inOut" },
      startsAt + 1.15,
    )
    .to(
      getArtSelector("reply"),
      { y: -5, rotation: 0.75, duration: 1.4, ease: "sine.inOut" },
      startsAt + 1.9,
    )
    .to(
      getArtSelector("pizza"),
      { y: -6, rotation: 2, duration: 1.8, ease: "sine.inOut" },
      startsAt + 1.3,
    )
    .to(
      getArtSelector("code-icon"),
      { y: 6, rotation: -2, duration: 1.2, ease: "sine.inOut" },
      startsAt + 2.1,
    )
    .to(
      getSceneSelector(0),
      { autoAlpha: 0, y: -24, duration: 0.3, ease: "power2.in" },
      startsAt + 4.85,
    );
};

export const addDiscoveryScene = (
  timeline: gsap.core.Timeline,
  startsAt: number,
  inlineOffset: number,
  onStepChange: (step: number) => void,
) => {
  timeline
    .set(getSceneSelector(1), { autoAlpha: 1 }, startsAt)
    .call(() => onStepChange(1), [], startsAt + 0.1)
    .to(
      getProgressSelector(1),
      { scaleX: 1, duration: 5, ease: "none" },
      startsAt + 0.1,
    );

  addArtEntrance(
    timeline,
    "bulb",
    startsAt + 0.05,
    { x: -inlineOffset * 0.8, y: -35, scale: 0.7 },
    0.8,
    "power4.out",
  );
  timeline.from(
    getArtSelector("bulb"),
    { rotation: -24, duration: 0.9, ease: "back.out(1.6)" },
    startsAt + 0.05,
  );
  addArtEntrance(
    timeline,
    "need",
    startsAt + 0.3,
    { x: inlineOffset * 0.3, y: -15, rotation: 8, scale: 0.9 },
    0.6,
  );
  addArtEntrance(
    timeline,
    "spark-one",
    startsAt + 0.65,
    { rotation: -90, scale: 0.2 },
    0.7,
    "back.out(1.4)",
  );
  addArtEntrance(
    timeline,
    "insight",
    startsAt + 0.75,
    { y: 32, rotation: 4, scale: 0.8 },
    0.65,
    "back.out(1.2)",
  );
  addCaptionReveal(timeline, 1, startsAt + 0.55);
  timeline
    .to(
      getArtSelector("bulb"),
      { y: -5, duration: 1.6, ease: "sine.inOut" },
      startsAt + 1,
    )
    .to(
      getSceneSelector(1),
      { autoAlpha: 0, y: -20, duration: 0.3, ease: "power2.in" },
      startsAt + 4.85,
    );
};

export const addSolutionScene = (
  timeline: gsap.core.Timeline,
  startsAt: number,
  inlineOffset: number,
  onStepChange: (step: number) => void,
) => {
  timeline
    .set(getSceneSelector(2), { autoAlpha: 1 }, startsAt)
    .call(() => onStepChange(2), [], startsAt + 0.1)
    .to(
      getProgressSelector(2),
      { scaleX: 1, duration: 3.4, ease: "none" },
      startsAt + 0.1,
    );

  addArtEntrance(
    timeline,
    "code",
    startsAt,
    { y: 55, rotation: -5, scale: 0.92 },
    0.75,
    "power3.out",
  );
  addArtEntrance(
    timeline,
    "success",
    startsAt + 0.55,
    { y: -28, rotation: -18, scale: 0.35 },
    0.65,
    "back.out(1.65)",
  );
  addArtEntrance(
    timeline,
    "receipt",
    startsAt + 0.95,
    { x: inlineOffset * 0.45, y: 25, rotation: 5, scale: 0.85 },
    0.7,
    "back.out(1.2)",
  );
  addArtEntrance(
    timeline,
    "solution-spark",
    startsAt + 1.15,
    { rotation: 80, scale: 0.3 },
    0.7,
    "back.out(1.3)",
  );
  addCaptionReveal(timeline, 2, startsAt + 0.35);
  timeline.to(
    getArtSelector("code"),
    { y: -6, rotation: 1, duration: 1.5, ease: "sine.inOut" },
    startsAt + 1.1,
  );
};
