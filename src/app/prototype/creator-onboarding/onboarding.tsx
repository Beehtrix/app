"use client";

import {
  AnimatePresence,
  motion,
  type Transition,
  useReducedMotion,
} from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useMotionTransition } from "@/components/shared/motion";
import { Button } from "@/components/ui/button";
import {
  enterExitVariants,
  INSTANT_TRANSITION,
  MOTION_DURATION,
} from "@/lib/motion-tokens";
import { CreatorShell } from "./creator-shell";
import { EarningsSummary, WorkTable } from "./dashboard-home";
import { hasChannel, isProfileComplete } from "./fake-data";
import { ChannelFields, ProfileFields } from "./onboarding-fields";
import { SetPasswordCard } from "./set-password-screen";
import { SplitLayout } from "./split-layout";
import { StripeSetupCard } from "./stripe-setup-card";
import type { OnboardingState } from "./use-onboarding-state";
import { WizardFrame } from "./wizard-frame";

const STEPS = [
  {
    title: "Tell us who you are",
    description: "Brands see this on every campaign you join.",
  },
  {
    title: "Where do you publish?",
    description: "Add at least one channel. You can add more later.",
  },
];

const homeItemVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
};

export function CreatorOnboarding({ state }: { state: OnboardingState }) {
  const [step, setStep] = useState(0);
  const [wizardDone, setWizardDone] = useState(state.stage !== "fresh");
  const arrivedFromWizard = useRef(false);
  const prefersReducedMotion = useReducedMotion();
  const exitTransition = useMotionTransition("exit");
  const enterTransition = useMotionTransition("enter");
  const tabSwitchTransition = useMotionTransition("tabSwitch");
  const staggerTransition: Transition = prefersReducedMotion
    ? INSTANT_TRANSITION
    : { staggerChildren: MOTION_DURATION.fast / 2 };

  useEffect(() => {
    arrivedFromWizard.current = false;
    setStep(0);
    setWizardDone(state.stage !== "fresh");
  }, [state.stage]);

  const finishWizard = () => {
    arrivedFromWizard.current = true;
    setWizardDone(true);
  };

  const invited = state.stage === "invited";
  const verified = state.stripe === "verified";
  const firstName = state.profile.yourName.split(" ")[0] || "there";
  const canContinue =
    step === 0 ? isProfileComplete(state.profile) : hasChannel(state.channels);

  return (
    <AnimatePresence mode="wait" initial={false}>
      {invited || !wizardDone ? (
        <motion.div
          key="wizard"
          variants={enterExitVariants}
          initial={false}
          animate="animate"
          exit="exit"
          transition={exitTransition}
          className="bg-background"
        >
          <SplitLayout>
            {invited ? (
              <SetPasswordCard onContinue={state.completeInvite} />
            ) : (
              <WizardFrame
                eyebrow={`Step ${step + 1} of ${STEPS.length}`}
                title={STEPS[step].title}
                description={STEPS[step].description}
                footer={
                  <>
                    {step > 0 ? (
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setStep(0)}
                      >
                        Back
                      </Button>
                    ) : (
                      <span />
                    )}
                    <Button
                      type="button"
                      disabled={!canContinue}
                      onClick={() => (step === 0 ? setStep(1) : finishWizard())}
                    >
                      Continue
                    </Button>
                  </>
                }
              >
                {step === 0 ? (
                  <ProfileFields
                    value={state.profile}
                    onChange={state.setProfile}
                  />
                ) : (
                  <ChannelFields
                    value={state.channels}
                    onChange={state.setChannels}
                  />
                )}
              </WizardFrame>
            )}
          </SplitLayout>
        </motion.div>
      ) : (
        <motion.div
          key="dashboard"
          initial={arrivedFromWizard.current ? { opacity: 0 } : false}
          animate={{ opacity: 1 }}
          transition={tabSwitchTransition}
        >
          <CreatorShell creatorName={state.profile.creatorName}>
            <motion.div
              className="space-y-6"
              initial={arrivedFromWizard.current ? "initial" : false}
              animate="animate"
              transition={staggerTransition}
            >
              <motion.div
                variants={homeItemVariants}
                transition={enterTransition}
                className="pb-2"
              >
                <h1 className="text-2xl font-bold tracking-tight">
                  Welcome, {firstName}
                </h1>
                <p className="text-sm text-muted-foreground">
                  Everything about your campaigns and payouts, in one place.
                </p>
              </motion.div>
              <AnimatePresence initial={false}>
                {verified ? null : (
                  <motion.div
                    key="stripe-cta"
                    layout
                    variants={homeItemVariants}
                    exit={{ opacity: 0, y: -8 }}
                    transition={enterTransition}
                  >
                    <StripeSetupCard state={state} />
                  </motion.div>
                )}
              </AnimatePresence>
              {verified ? (
                <motion.div
                  variants={homeItemVariants}
                  transition={enterTransition}
                >
                  <EarningsSummary hasWork />
                </motion.div>
              ) : null}
              <motion.div
                variants={homeItemVariants}
                transition={enterTransition}
              >
                <WorkTable
                  hasWork={verified}
                  emptyDescription="Campaigns appear here once your Stripe account is verified."
                />
              </motion.div>
            </motion.div>
          </CreatorShell>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
