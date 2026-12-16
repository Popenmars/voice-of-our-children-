import type { Metadata } from "next";
import Link from "next/link";
import { getOrganisationProfile } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The terms that apply when you use our website and messaging platform.",
};

export default async function TermsPage() {
  const profile = await getOrganisationProfile();

  return (
    <section className="container-page py-12 sm:py-16">
      <div className="mx-auto max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Legal</p>
        <h1 className="mt-3 font-display text-4xl font-semibold text-primary-deep sm:text-5xl">
          Terms of Service
        </h1>
        <p className="mt-4 text-sm text-muted">
          Please read these terms carefully before using the {profile.organisationName} website
          and messaging platform.
        </p>

        <div className="prose-content mt-8 rounded-2xl border border-line bg-white p-6 shadow-card sm:p-9">
          <h2>About this service</h2>
          <p>
            This website provides information about our organisation, a public Wall of Stories and
            a private messaging channel for children, young people, families and visitors to
            communicate with our team. The service is not an emergency or crisis service.
          </p>

          <h2>Using the platform respectfully</h2>
          <ul>
            <li>Do not use the platform to harm, threaten, harass or abuse anyone.</li>
            <li>Do not send unlawful content or upload files that are not yours to share.</li>
            <li>
              Do not attempt to access another person&apos;s conversation, account or our
              administrative systems.
            </li>
            <li>
              Do not spam the contact form or messaging system, or use automated tools to submit
              content.
            </li>
          </ul>

          <h2>Accounts</h2>
          <p>
            You are responsible for keeping your login details secure and for activity under your
            account. Tell us straight away if you believe someone else has accessed your account.
            We may suspend or close accounts that are misused or that breach these terms.
          </p>

          <h2>Anonymous conversations</h2>
          <p>
            When you start an anonymous conversation, a private access code is created. Anyone
            with access to your device or that code may be able to read the conversation, so store
            it carefully. We may review conversations for safety and safeguarding purposes, and
            may take action where we believe a person is at risk.
          </p>

          <h2>Content and stories</h2>
          <p>
            Stories, articles and announcements on the Wall of Stories are published by our team
            for information and encouragement. They do not replace professional advice. If you
            choose to share content with us, you confirm that you have the right to share it.
          </p>

          <h2>Age policy and consent</h2>
          <p>
            Our organisation sets an age policy and consent requirements for younger users before
            account registration and media uploads are made available to children. If you are
            below the age set in that policy, please only use these features with the permission
            of a parent or guardian.
          </p>

          <h2>Attachments and media</h2>
          <p>
            You may upload images, audio recordings and permitted documents. Files are validated
            and stored privately. Do not upload content that is illegal, harmful or that you do
            not have permission to share.
          </p>

          <h2>Safeguarding</h2>
          <p>
            Keeping children safe is our first priority. Where a message raises a safeguarding
            concern, our safeguarding lead will follow our safeguarding policy, which may include
            contacting the appropriate statutory agencies without delay.
          </p>

          <h2>Changes and availability</h2>
          <p>
            We may update these terms, the website or its features from time to time. We aim to
            keep the service available but cannot guarantee uninterrupted access.
          </p>

          <h2>Contact</h2>
          <p>
            If you have a question about these terms, please{" "}
            <Link href="/contact">get in touch</Link>.
          </p>
        </div>
      </div>
    </section>
  );
}
