import { useState } from "react";
import {
  type Channel,
  EMPTY_PROFILE,
  FILLED_CHANNELS,
  FILLED_PROFILE,
  newChannel,
  type Profile,
  type Stage,
  type StripeState,
} from "./fake-data";

export function useOnboardingState() {
  const [profile, setProfile] = useState<Profile>(EMPTY_PROFILE);
  const [channels, setChannels] = useState<Channel[]>([newChannel(1)]);
  const [stripe, setStripe] = useState<StripeState>("not_connected");
  const [stage, setStage] = useState<Stage>("invited");

  const jumpTo = (next: Stage) => {
    setStage(next);
    if (next === "invited" || next === "fresh") {
      setProfile(EMPTY_PROFILE);
      setChannels([newChannel(1)]);
      setStripe("not_connected");
      return;
    }
    setProfile(FILLED_PROFILE);
    setChannels(FILLED_CHANNELS);
    setStripe(next === "pending" ? "pending" : "verified");
  };

  const verify = () => {
    setStripe("verified");
    setStage("verified");
  };

  return {
    profile,
    setProfile,
    channels,
    setChannels,
    stripe,
    connectStripe: () => setStripe("pending"),
    verify,
    stage,
    jumpTo,
    completeInvite: () => setStage("fresh"),
  };
}

export type OnboardingState = ReturnType<typeof useOnboardingState>;
