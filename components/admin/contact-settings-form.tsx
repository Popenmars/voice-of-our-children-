"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Save } from "lucide-react";
import { updateContactSettingsAction } from "@/actions/admin/settings";
import {
  contactSettingsSchema,
  type ContactSettingsInput,
} from "@/lib/validation/admin";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FieldError, FieldHint, Input, Label, Textarea } from "@/components/ui/form";
import { Alert, Spinner } from "@/components/ui/feedback";

export function ContactSettingsForm({
  defaults,
  fallbackEmail,
}: {
  defaults: ContactSettingsInput;
  fallbackEmail: string | null;
}) {
  const router = useRouter();
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ContactSettingsInput>({
    resolver: zodResolver(contactSettingsSchema),
    defaultValues: defaults,
  });

  const onSubmit = handleSubmit(async (values) => {
    setSuccessMessage(null);
    setFormError(null);
    try {
      const result = await updateContactSettingsAction(values);
      if (!result.ok) {
        setFormError(result.message);
        if (result.fieldErrors) {
          for (const [field, messages] of Object.entries(result.fieldErrors)) {
            const message = messages[0];
            if (!message) continue;
            if (field in defaults) {
              setError(field as keyof ContactSettingsInput, { type: "server", message });
            }
          }
        }
        return;
      }
      setSuccessMessage(
        result.message ?? "Contact details saved. The public website has been updated.",
      );
      router.refresh();
    } catch {
      setFormError("Something went wrong. Please try again.");
    }
  });

  return (
    <Card className="p-5 sm:p-6">
      <CardHeader
        title="Contact details"
        description="These details appear on the public contact page, footer and WhatsApp link across the website."
      />

      <form onSubmit={onSubmit} noValidate className="mt-5 space-y-5">
        {formError ? <Alert variant="error">{formError}</Alert> : null}
        {successMessage ? <Alert variant="success">{successMessage}</Alert> : null}

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <Label htmlFor="contact-email">Contact email</Label>
            <Input
              id="contact-email"
              type="email"
              autoComplete="email"
              placeholder="hello@example.org"
              aria-invalid={Boolean(errors.email)}
              {...register("email")}
            />
            <FieldError message={errors.email?.message} />
            <FieldHint>
              {fallbackEmail
                ? `Leave blank to keep using the system address ${fallbackEmail}.`
                : "Where contact form notifications are sent and shown publicly."}
            </FieldHint>
          </div>
          <div>
            <Label htmlFor="contact-phone">Phone number</Label>
            <Input
              id="contact-phone"
              type="tel"
              autoComplete="tel"
              placeholder="+44 20 7946 0000"
              aria-invalid={Boolean(errors.phone)}
              {...register("phone")}
            />
            <FieldError message={errors.phone?.message} />
          </div>
          <div>
            <Label htmlFor="contact-whatsapp">WhatsApp number or link</Label>
            <Input
              id="contact-whatsapp"
              type="text"
              placeholder="https://wa.me/..."
              aria-invalid={Boolean(errors.whatsappNumber)}
              {...register("whatsappNumber")}
            />
            <FieldError message={errors.whatsappNumber?.message} />
            <FieldHint>
              Enter a number with country code or a full WhatsApp link. Leave blank to hide
              WhatsApp links.
            </FieldHint>
          </div>
          <div>
            <Label htmlFor="contact-whatsapp-message">Default WhatsApp message</Label>
            <Input
              id="contact-whatsapp-message"
              placeholder="Hello, I would like to talk to someone."
              aria-invalid={Boolean(errors.whatsappMessage)}
              {...register("whatsappMessage")}
            />
            <FieldError message={errors.whatsappMessage?.message} />
            <FieldHint>
              Pre-filled in the chat when someone taps a WhatsApp number link.
            </FieldHint>
          </div>
          <div>
            <Label htmlFor="contact-instagram">Instagram profile URL</Label>
            <Input
              id="contact-instagram"
              type="url"
              placeholder="https://www.instagram.com/yourhandle"
              aria-invalid={Boolean(errors.instagramUrl)}
              {...register("instagramUrl")}
            />
            <FieldError message={errors.instagramUrl?.message} />
          </div>
          <div>
            <Label htmlFor="contact-tiktok">TikTok profile URL</Label>
            <Input
              id="contact-tiktok"
              type="url"
              placeholder="https://www.tiktok.com/@yourhandle"
              aria-invalid={Boolean(errors.tiktokUrl)}
              {...register("tiktokUrl")}
            />
            <FieldError message={errors.tiktokUrl?.message} />
          </div>
        </div>

        <div>
          <Label htmlFor="contact-address">Address</Label>
          <Textarea
            id="contact-address"
            rows={3}
            placeholder="Organisation address shown on the contact page"
            aria-invalid={Boolean(errors.address)}
            {...register("address")}
          />
          <FieldError message={errors.address?.message} />
        </div>

        <div className="flex items-center gap-3">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? <Spinner /> : <Save className="h-4 w-4" aria-hidden="true" />}
            Save contact details
          </Button>
        </div>
      </form>
    </Card>
  );
}
