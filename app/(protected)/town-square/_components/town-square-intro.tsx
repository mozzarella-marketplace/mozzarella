"use client";

import { useEffect, useRef, useState, type FC, type MouseEvent } from "react";
import { ArrowLeft, Pause, Play } from "lucide-react";
import { apiRoutes } from "@/consts/routes";
import { getRequestErrorMessage } from "@/lib/auth/request-error";
import { getMessages } from "@/lib/i18n/messages";
import type { createIntroAnimation } from "./town-square-intro-animation";
import { CheeseLogo } from "@/components/cheese-logo";
import {
  IntroConversationScene,
  IntroDiscoveryScene,
  IntroSolutionScene,
} from "./town-square-intro-scenes";
import styles from "./town-square-intro.module.css";

const introScenes = [
  IntroConversationScene,
  IntroDiscoveryScene,
  IntroSolutionScene,
];

const IntroCaption: FC<{ title: string; description: string }> = ({
  title,
  description,
}) => {
  return (
    <div className={styles.caption}>
      <h3>
        <span className="sr-only">{title}</span>
        <span aria-hidden="true">
          {title.split(" ").map((word, wordIndex) => (
            <span key={wordIndex}>
              <span className={styles.word} data-intro-word>
                {word}
              </span>{" "}
            </span>
          ))}
        </span>
      </h3>
      <p className={styles.description} data-intro-description>
        {description}
      </p>
    </div>
  );
};

export const TownSquareIntro: FC<{
  hasSeenIntro: boolean;
  onClose: (saved: boolean) => void;
}> = ({ hasSeenIntro, onClose }) => {
  const { intro } = getMessages().townSquare;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const animationRef = useRef<ReturnType<typeof createIntroAnimation> | null>(
    null,
  );
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [documentHidden, setDocumentHidden] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const shouldPause = paused || documentHidden;
  const pauseRef = useRef(shouldPause);
  pauseRef.current = shouldPause;

  const finish = async () => {
    if (saving || exiting) return;
    if (!hasSeenIntro) {
      setSaving(true);
      setSaveError(null);
      try {
        const response = await fetch(apiRoutes.student.intro, {
          method: "POST",
        });
        if (!response.ok) {
          setSaveError(
            getRequestErrorMessage(response.status, intro.saveFailed),
          );
          return;
        }
      } catch {
        setSaveError(intro.saveFailed);
        return;
      } finally {
        setSaving(false);
      }
    }

    if (reducedMotion || !animationRef.current) {
      onClose(true);
      return;
    }
    setExiting(true);
    animationRef.current.finish();
  };

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setReducedMotion(preference.matches);
    const updateVisibility = () => setDocumentHidden(document.hidden);
    updateMotion();
    updateVisibility();
    preference.addEventListener("change", updateMotion);
    document.addEventListener("visibilitychange", updateVisibility);
    return () => {
      preference.removeEventListener("change", updateMotion);
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    const focusFrame = requestAnimationFrame(() => {
      if (!dialog.contains(document.activeElement)) {
        dialog
          .querySelector<HTMLButtonElement>("button:not([disabled])")
          ?.focus();
      }
    });
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      cancelAnimationFrame(focusFrame);
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    let cancelled = false;

    // Returning visitors never need to download the animation engine.
    void import("./town-square-intro-animation")
      .then(({ createIntroAnimation }) => {
        if (cancelled) return;
        const animation = createIntroAnimation(dialog, {
          onStepChange: setStep,
          onComplete: () => onClose(true),
        });
        animationRef.current = animation;
        animation.setPaused(pauseRef.current);
      })
      .catch(() => {
        if (!cancelled) setReducedMotion(true);
      });

    return () => {
      cancelled = true;
      animationRef.current?.revert();
      animationRef.current = null;
    };
  }, [reducedMotion, onClose]);

  useEffect(() => {
    animationRef.current?.setPaused(shouldPause);
  }, [shouldPause]);

  useEffect(() => {
    if (reducedMotion && exiting) onClose(true);
  }, [reducedMotion, exiting, onClose]);

  const currentStep = reducedMotion ? intro.steps.length - 1 : step;

  const handleStoryNavigation = (event: MouseEvent<HTMLDialogElement>) => {
    if (exiting) return;
    if (event.target instanceof Element && event.target.closest("button"))
      return;

    const dialogBounds = event.currentTarget.getBoundingClientRect();
    const isLeftSide =
      event.clientX < dialogBounds.left + dialogBounds.width / 2;
    const nextStep = isLeftSide
      ? Math.min(currentStep + 1, intro.steps.length - 1)
      : Math.max(currentStep - 1, 0);

    if (nextStep === currentStep) return;
    if (reducedMotion) {
      setStep(nextStep);
      return;
    }
    animationRef.current?.goToStep(nextStep);
  };

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby="intro-title"
      aria-describedby="intro-description"
      aria-busy={saving}
      data-reduced-motion={reducedMotion}
      onClick={handleStoryNavigation}
      onCancel={(event) => {
        event.preventDefault();
        void finish();
      }}
    >
      <div className={styles.scrim} data-intro-scrim aria-hidden="true" />
      <div className={styles.topbar}>
        <div className={styles.brand}>
          <div className={styles.brandMark} data-intro-logo>
            <CheeseLogo gradientId="intro-logo-gradient" />
          </div>
          <span className={styles.eyebrow}>{intro.label}</span>
          {!reducedMotion && (
            <button
              type="button"
              className={styles.pause}
              aria-label={paused ? intro.resume : intro.pause}
              aria-pressed={paused}
              disabled={exiting || saving}
              onClick={() => setPaused(!paused)}
            >
              {paused ? <Play /> : <Pause />}
            </button>
          )}
        </div>
        <div className={styles.controls}>
          <button
            type="button"
            className={styles.skip}
            onClick={() => void finish()}
            disabled={exiting || saving}
          >
            {intro.skip}
          </button>
        </div>
      </div>
      {saveError && (
        <div className="relative mx-auto mt-control flex max-w-full flex-wrap items-center justify-center gap-control rounded-control border border-accent bg-overlay-surface p-control text-label text-overlay-foreground">
          <p role="alert">{saveError}</p>
          <button
            type="button"
            className="font-bold underline"
            onClick={() => onClose(false)}
          >
            {intro.continueWithoutSaving}
          </button>
        </div>
      )}
      <h2 id="intro-title" className="sr-only">
        {intro.title}
      </h2>
      <p id="intro-description" className="sr-only">
        {intro.description}
      </p>
      <div className={styles.stage}>
        <div className={styles.atmosphere} aria-hidden="true" />
        {introScenes.map((Scene, index) => {
          const scene = intro.steps[index];

          return (
            <section
              className={styles.act}
              data-intro-act={index}
              key={scene.label}
              aria-hidden={index !== currentStep}
            >
              <Scene />
              <IntroCaption
                title={reducedMotion ? intro.title : scene.title}
                description={
                  reducedMotion ? intro.description : scene.description
                }
              />
              {index === intro.steps.length - 1 && (
                <button
                  type="button"
                  className={styles.continue}
                  data-intro-cta
                  onClick={() => void finish()}
                  disabled={exiting || saving}
                >
                  {intro.continue}
                  <ArrowLeft className="ltr:rotate-180" />
                </button>
              )}
            </section>
          );
        })}
      </div>
      <div className={styles.footer}>
        <ol className={styles.steps}>
          {intro.steps.map((scene, index) => (
            <li
              key={scene.label}
              data-active={index === currentStep}
              data-complete={index < currentStep}
              aria-current={index === currentStep ? "step" : undefined}
            >
              <span className={styles.stepTrack} aria-hidden="true">
                <span
                  className={styles.stepProgress}
                  data-intro-progress={index}
                />
              </span>
              <span className={styles.stepLabel}>{scene.label}</span>
            </li>
          ))}
        </ol>
      </div>
    </dialog>
  );
};
