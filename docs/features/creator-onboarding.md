# Creator Onboarding Flow

This document outlines the creator onboarding process on the Eggflame platform.

## Overview

When creators are invited to the platform, they undergo a mandatory onboarding flow. The purpose of this flow is to smoothly transition a newly-invited user into a fully-functional creator account ready to participate in brand campaigns. 

The onboarding flow intentionally breaks the signup process into discrete, manageable steps to reduce drop-off rates and ensure we collect all necessary information:
1. **Account Security**: Upgrading their invite-only access to a secure, password-protected account.
2. **Creator Identity**: Understanding their focus area (niche) to match them with relevant campaigns.
3. **Portfolio**: Connecting their existing social presence, which serves as their portfolio for brands.
4. **Payout Handling**: Setting up Stripe to ensure they can be seamlessly paid for completed campaigns.

The onboarding interface is hosted at `app/(auth)/onboarding/@creator/page.tsx` (parallel route slot) and utilizes a dynamic multi-step component (`CreatorOnboardingStepper`).

## State Management

The onboarding process is designed to be resilient. If a creator drops off mid-way, they shouldn't have to restart from the beginning. 

The server-side component at `app/(auth)/onboarding/@creator/page.tsx` uses `requireAuth()` and calculates the creator's current state in the onboarding funnel using `getCreatorOnboardingState` from `features/creators/db.ts` by checking the following progression:
1. Does the user have a permanent password set?
2. Has the user set their creator identity (saved in `auth.organization.metadata`)?
3. Has the user saved any social channels in the `db.channel` table?
4. Has the user successfully completed their Stripe details?

The initial step calculated from this progression is passed to the `CreatorOnboardingStepper` to start creators exactly where they left off.

## Onboarding Steps

### 1. Basics (Account Security)
- **Goal**: Transition the user from an invite-link to a fully secured account by setting a permanent password so they can log in independently in the future. **Skipped if the user already has a password** (e.g., re-entering onboarding mid-flow).
- **Component**: `AccountSecurityStep`
- **Schema**: Password requirements defined in `accountSecuritySchema` (requires 6 chars, uppercase, number, special character to ensure strong security).
- **Action**: `setAccountSecurityAction`
  - Utilizes `auth.api.setPassword` to securely hash and update the user's password using the Better Auth API.

### 2. Identity
- **Goal**: Collect the creator's primary niche, a short bio, and a personal website. This forms the basis of their profile, which brands will use to discover and evaluate them for campaigns.
- **Component**: `CreatorIdentityStep`
- **Schema**: `creatorIdentitySchema` (restricts niche to a pre-defined enum to standardize categorization, limits bio to 300 chars, validates optional URL).
- **Action**: `updateCreatorIdentityAction`
  - Updates the organization's `metadata` field (using `auth.api.updateOrganization`) with the `niche`, `bio`, and `websiteUrl`. We store this on the organization rather than the user since the creator *is* the organization in this context.

### 3. Portfolio
- **Goal**: Link the creator's external social media and creative profiles (e.g., YouTube, Instagram, GitHub). This is critical for assessing their audience reach and content style.
- **Component**: `ChannelPortfolioStep`
- **Schema**: `channelPortfolioSchema`
- **Action**: `saveChannelPortfolioAction`
  - Deletes any existing channels for the organization first to prevent duplication or stale data if the user re-submits.
  - Creates new entries via `db.channel.createMany` for each valid platform and URL/username provided in the form array.

### 4. Payout (Stripe Setup)
- **Goal**: Guide the creator through connecting their Stripe Connect account. The platform must be able to securely route payments from brands to creators for completed work, making this a mandatory step.
- **Component**: `PayoutSetupStep`
- **Actions**: 
  - `startPayoutSetupAction`: Creates a secure, temporary Stripe account onboarding link and redirects the user to Stripe's hosted UI if their details haven't been submitted yet.
  - `completeOnboardingAction`: Confirms details are completely filled out by querying Stripe via `getStripeAccountStatus`. If successful, it marks `onboardingComplete: true` on the organization in Better Auth, unlocking full platform access.

### 5. Completed
- **Goal**: Provide closure to the onboarding process, congratulate the creator, and transition them to the application.
- **Component**: `CompletedStep`
- A final success state UI that displays a confirmation before automatically redirecting the creator to their `dashboard` to begin exploring campaigns.

## Flow Diagram

```mermaid
sequenceDiagram
    actor Creator
    participant App as Onboarding Page
    participant Server as Server Actions
    participant Auth as Better Auth
    participant DB as MongoDB
    participant Stripe as Stripe API

    Creator->>App: Submits New Password (Basics)
    App->>Server: setAccountSecurityAction
    Server->>Auth: setPassword()
    Server-->>App: Success

    Creator->>App: Submits Bio & Niche (Identity)
    App->>Server: updateCreatorIdentityAction
    Server->>Auth: updateOrganization(metadata)
    Server-->>App: Success

    Creator->>App: Submits Platforms & URLs (Portfolio)
    App->>Server: saveChannelPortfolioAction
    Server->>DB: deleteMany & createMany(channels)
    Server-->>App: Success

    Creator->>App: Clicks Setup Payout (Stripe)
    App->>Server: startPayoutSetupAction
    Server->>Stripe: createAccountLink()
    Server-->>Creator: Redirect to Stripe Onboarding

    Creator->>Stripe: Submits Verification Info
    Stripe-->>App: Redirect back to step 5

    App->>Server: completeOnboardingAction
    Server->>Stripe: verifyAccountStatus()
    Server->>Auth: updateOrganization(onboardingComplete: true)
    Server-->>App: Success
```
