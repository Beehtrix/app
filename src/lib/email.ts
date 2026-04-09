import { render } from "@react-email/render";
import { Tem } from "@scaleway/sdk";
import { createClient } from "@scaleway/sdk-client";
import type { ReactElement } from "react";
import { logger } from "./logger";

interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
}

interface EmailProvider {
  send(options: SendEmailOptions): Promise<void>;
}

// Logger provider for development
const LoggerProvider: EmailProvider = {
  async send({ to, subject, html, replyTo }) {
    logger.info("----------------------------------------");
    logger.info(`📧 Sending Email to: ${to}`);
    logger.info(`Subject: ${subject}`);
    if (replyTo) logger.info(`Reply-To: ${replyTo}`);
    logger.info("Body follows:");
    logger.info(html);
    logger.info("----------------------------------------");
  },
};

// Scaleway provider for production
let transactionalEmailClient: InstanceType<typeof Tem.v1alpha1.API> | null =
  null;

const getClient = () => {
  if (!transactionalEmailClient) {
    const client = createClient({
      accessKey: process.env.SCW_ACCESS_KEY,
      secretKey: process.env.SCW_SECRET_KEY,
      defaultOrganizationId: process.env.SCW_DEFAULT_ORGANIZATION_ID,
      defaultProjectId: process.env.SCW_DEFAULT_PROJECT_ID,
      defaultRegion: "fr-par",
      defaultZone: "fr-par-1",
    });
    transactionalEmailClient = new Tem.v1alpha1.API(client);
  }
  return transactionalEmailClient;
};

const ScalewayProvider: EmailProvider = {
  async send({ to, subject, html, replyTo }) {
    try {
      const client = getClient();

      await client.createEmail({
        from: {
          email: "noreply@eggflame.com",
          name: "Eggflame",
        },
        to: [{ email: to }],
        subject: subject,
        text: html,
        html: html,
        ...(replyTo && {
          additionalHeaders: [{ key: "Reply-To", value: replyTo }],
        }),
      });
    } catch (error: unknown) {
      logger.error(`Failed to send email: ${error}`);
      throw Error(`Failed to send email to ${to}`);
    }
  },
};

export const email = {
  send: async (options: SendEmailOptions) => {
    // In the future, we can switch providers based on env vars
    const provider =
      process.env.NODE_ENV === "production" ? ScalewayProvider : LoggerProvider;
    await provider.send(options);
  },

  // Helper to render React templates
  render: async (component: ReactElement) => {
    return await render(component);
  },
};
