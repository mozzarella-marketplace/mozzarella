import { gsap } from "gsap";
import {
  addConversationScene,
  addDiscoveryScene,
  addSolutionScene,
  introSelectors,
} from "./town-square-intro-timeline";

type IntroAnimationCallbacks = {
  onStepChange: (step: number) => void;
  onComplete: () => void;
};

const logoPrologueDuration = 1.6;

const addLogoPrologue = (
  timeline: gsap.core.Timeline,
  root: HTMLDialogElement,
  logo: HTMLElement,
) => {
  const frame = root.getBoundingClientRect();
  const logoBounds = logo.getBoundingClientRect();
  const openingWidth = Math.min(540, root.clientWidth * 0.76);
  const pullStartsAt = 0.18;
  const recoilStartsAt = 0.68;
  const returnStartsAt = logoPrologueDuration - 0.55;

  timeline
    .set(
      logo,
      {
        x:
          frame.left + frame.width / 2 - logoBounds.left - logoBounds.width / 2,
        y:
          frame.top + frame.height / 2 - logoBounds.top - logoBounds.height / 2,
        scale: openingWidth / logoBounds.width,
        rotation: -4,
        transformOrigin: "50% 50%",
      },
      0,
    )
    .set(
      `${introSelectors.cheese}, ${introSelectors.braces}`,
      { transformOrigin: "50% 50%" },
      0,
    )
    .to(
      introSelectors.cheese,
      { scaleX: 1.45, scaleY: 0.66, duration: 0.38, ease: "power2.out" },
      pullStartsAt,
    )
    .to(
      introSelectors.leftBrace,
      { x: -42, duration: 0.38, ease: "power2.out" },
      pullStartsAt,
    )
    .to(
      introSelectors.rightBrace,
      { x: 42, duration: 0.38, ease: "power2.out" },
      pullStartsAt,
    )
    .to(
      logo,
      { rotation: -7, duration: 0.38, ease: "power2.out" },
      pullStartsAt,
    )
    .to(
      introSelectors.cheese,
      { scaleX: 1, scaleY: 1, duration: 0.57, ease: "elastic.out(1, 0.4)" },
      recoilStartsAt,
    )
    .to(
      introSelectors.braces,
      { x: 0, duration: 0.57, ease: "elastic.out(1, 0.4)" },
      recoilStartsAt,
    )
    .to(
      logo,
      { rotation: 1.5, duration: 0.32, ease: "power2.out" },
      recoilStartsAt,
    )
    .to(
      logo,
      {
        x: 0,
        y: 0,
        scale: 1,
        rotation: 0,
        duration: 0.55,
        ease: "power3.inOut",
      },
      returnStartsAt,
    );
};

const addCallToAction = (
  timeline: gsap.core.Timeline,
  startsAt: number,
  onIdleStart: () => void,
) => {
  timeline.fromTo(
    introSelectors.callToAction,
    { autoAlpha: 0, y: 16, scale: 0.95 },
    { autoAlpha: 1, y: 0, scale: 1, duration: 0.5, ease: "power3.out" },
    startsAt,
  );

  const idleAnimation = gsap.to(introSelectors.callToAction, {
    y: -5,
    duration: 1.6,
    ease: "sine.inOut",
    repeat: -1,
    yoyo: true,
    paused: true,
  });
  timeline.call(onIdleStart, [], startsAt + 0.5);
  return idleAnimation;
};

const addScrimEntrance = (timeline: gsap.core.Timeline) => {
  timeline.fromTo(
    introSelectors.scrim,
    { opacity: 0.6 },
    { opacity: 1, duration: 0.4, ease: "power1.out" },
    0,
  );
};

const createExitTimeline = (onComplete: () => void) =>
  gsap
    .timeline({ onComplete })
    .to(
      introSelectors.callToAction,
      { scale: 0.94, duration: 0.12, ease: "power1.out" },
      0,
    )
    .to(
      introSelectors.scenes,
      {
        autoAlpha: 0,
        y: "-=24",
        scale: 0.97,
        duration: 0.35,
        ease: "power2.in",
      },
      0.08,
    )
    .to(
      introSelectors.scrim,
      { opacity: 0, duration: 0.55, ease: "power1.inOut" },
      0.05,
    )
    .to(
      introSelectors.logo,
      { opacity: 0, duration: 0.35, ease: "power1.in" },
      0.08,
    );

export const createIntroAnimation = (
  root: HTMLDialogElement,
  { onStepChange, onComplete }: IntroAnimationCallbacks,
) => {
  const travel = Math.min(root.clientWidth * 0.28, 220);
  const inlineOffset =
    getComputedStyle(root).direction === "rtl" ? travel : -travel;
  const logo = root.querySelector<HTMLElement>(introSelectors.logo);
  const conversationStart = logo ? logoPrologueDuration : 0;
  const discoveryStart = conversationStart + 5;
  const solutionStart = conversationStart + 10;
  const callToActionStart = conversationStart + 12;
  const timeline = gsap.timeline({ paused: true });
  let idleAnimation: gsap.core.Tween | undefined;
  let idleStarted = false;
  let playbackPaused = true;
  let finishing = false;

  timeline
    .addLabel("conversation", conversationStart)
    .addLabel("discovery", discoveryStart)
    .addLabel("solution", solutionStart)
    .addLabel("call-to-action", callToActionStart)
    .addLabel("hold", conversationStart + 13.5);

  const context = gsap.context(() => {
    if (logo) {
      timeline.addLabel("logo", 0);
      addLogoPrologue(timeline, root, logo);
    }
    addConversationScene(
      timeline,
      conversationStart,
      inlineOffset,
      onStepChange,
    );
    addDiscoveryScene(timeline, discoveryStart, inlineOffset, onStepChange);
    addSolutionScene(timeline, solutionStart, inlineOffset, onStepChange);
    idleAnimation = addCallToAction(timeline, callToActionStart, () => {
      idleStarted = true;
      if (!playbackPaused) idleAnimation?.play();
    });
    addScrimEntrance(timeline);
  }, root);

  return {
    timeline,
    setPaused: (paused: boolean) => {
      if (finishing) return;
      playbackPaused = paused;
      timeline.paused(paused);
      if (idleStarted) idleAnimation?.paused(paused);
    },
    goToStep: (step: number) => {
      if (finishing) return;
      const labels = ["conversation", "discovery", "solution"];
      const label = labels[step];
      if (!label) return;
      timeline.seek(label);
      onStepChange(step);
    },
    finish: () => {
      if (finishing) return;
      finishing = true;
      timeline.kill();
      idleAnimation?.kill();
      context.add(() => {
        createExitTimeline(onComplete);
      });
    },
    revert: () => {
      finishing = true;
      timeline.kill();
      context.revert();
    },
  };
};
