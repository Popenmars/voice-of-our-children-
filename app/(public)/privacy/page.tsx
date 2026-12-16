import type { Metadata } from "next";
import Link from "next/link";
import { getOrganisationProfile } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How we collect, use and protect information shared through our platform.",
};

export default async function PrivacyPage() {
  const profile = await getOrganisationProfile();

  return (
    <section className="container-page py-12 sm:py-16">
      <div className="mx-auto max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Legal</p>
        <h1 className="mt-3 font-display text-4xl font-semibold text-primary-deep sm:text-5xl">
          Privacy Policy
        </h1>
        <p className="mt-4 text-sm text-muted">
          This policy explains how {profile.organisationName} handles information shared through
          this website and its messaging features.
        </p>

        <div className="prose-content mt-8 rounded-2xl border border-line bg-white p-6 shadow-card sm:p-9">
          <h2>Information we collect</h2>
          <ul>
            <li>
              <strong>Registered accounts:</strong> your name, email address and a securely hashed
              password. We do not store your password in readable form.
            </li>
            <li>
              <strong>Messages and attachments:</strong> the text, voice notes and files you choose
              to send through the messaging feature, together with timestamps and read status.
            </li>
            <li>
              <strong>Anonymous conversations:</strong> the content you send and a securely hashed
              access token. We do not ask for your name, email address or phone number.
            </li>
            <li>
              <strong>Contact enquiries:</strong> the details you enter in the contact form.
            </li>
            <li>
              <strong>Technical information:</strong> a one-way hashed form of your IP address is
              used for rate limiting, spam prevention and security auditing. We do not write
              message content to application logs.
            </li>
          </ul>

          <h2>How we use information</h2>
          <p>
            Information is used solely to operate the service, respond to messages, keep the
            platform safe and meet our safeguarding responsibilities. We do not sell personal
            information and we do not use message content for advertising.
          </p>

          <h2>Anonymity and its limits</h2>
          <p>
            You can start a conversation without telling us who you are. However, anonymity is not
            absolute. If a message indicates that a child or another person may be at risk of
            harm, our safeguarding team may need to take action to keep them safe. In some
            situations this may involve sharing relevant information with the appropriate
            statutory agencies. We only do this when necessary and in line with our safeguarding
            policy. Technical data (such as connection information) may also be preserved where
            the law requires it.
          </p>

          <h2>Access to your conversations</h2>
          <p>
            Anonymous conversations can only be opened from the device where the conversation was
            started, or by entering the private access code we show you when the conversation is
            created. Keep that code safe — anyone who has it can read the conversation. Registered
            users can only access conversations linked to their own account. Authorised members of
            our team can review conversations in order to respond and safeguard.
          </p>

          <h2>Retention</h2>
          <p>
            We keep messages and safeguarding records for as long as necessary to provide support
            and to meet our legal and safeguarding obligations. You may contact us to ask about
            the information associated with your account or enquiry.
          </p>

          <h2>Quick Exit</h2>
          <p>
            The Quick Exit button navigates away from this website immediately. It does not clear
            your browser history, cache or saved data, and it cannot hide your visit from someone
            who has access to your device or network.
          </p>

          <h2>Security</h2>
          <p>
            We use encryption in transit, hashed passwords, access-controlled private storage and
            short-lived signed links for sensitive attachments. No system is completely secure, so
            please avoid sharing information that is not necessary for us to help you.
          </p>

          <h2>Not an emergency service</h2>
          <p>
            This platform is not monitored continuously and must not be used for emergencies. If
            you or someone else is in immediate danger, contact your local emergency services.
          </p>

          <h2>Contact</h2>
          <p>
            Questions about privacy can be sent through our{" "}
            <Link href="/contact">contact page</Link>.
          </p>
        </div>
      </div>
    </section>
  );
}
