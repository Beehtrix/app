import { Heading, Text } from "@react-email/components";
import { EmailLayout } from "./components/email-layout";

interface PayoutReleasedEmailProps {
  campaignName: string;
  amount: string;
}

export const PayoutReleasedEmail = ({
  campaignName,
  amount,
}: PayoutReleasedEmailProps) => {
  return (
    <EmailLayout previewText={`Payout of ${amount} has been released`}>
      <Heading className="text-[22px] font-semibold text-foreground m-0 mb-4">
        Your payout has been released
      </Heading>
      <Text className="text-[15px] leading-6 text-foreground m-0 mb-2">
        A payout of <strong>{amount}</strong> for the campaign{" "}
        <strong>{campaignName}</strong> has been released to your account.
      </Text>
      <Text className="text-[15px] leading-6 text-foreground m-0 mb-6">
        It may take a few business days to arrive in your bank account.
      </Text>
    </EmailLayout>
  );
};

PayoutReleasedEmail.PreviewProps = {
  campaignName: "Summer Campaign 2026",
  amount: "€500.00",
} satisfies PayoutReleasedEmailProps;

export default PayoutReleasedEmail;
