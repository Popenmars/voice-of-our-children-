"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Send } from "lucide-react";
import { submitContactFormAction } from "@/actions/contact";
import {
  contactFormSchema,
  type ContactFormInput,
} from "@/lib/validation/contact";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea, FieldError } from "@/components/ui/form";
import { Alert, Spinner } from "@/components/ui/feedback";

export function ContactForm() {
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormInput>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: { name: "", email: "", subject: "", message: "", website: "" },
  });

  useEffect(() => {
    if (formRef.current) {
      formRef.current.dataset.startedAt = String(Date.now());
    }
  }, []);

  const onSubmit = handleSubmit(async (values, event) => {
    setSuccessMessage(null);
    setFormError(null);

    const form = (event?.target ?? null) as HTMLFormElement | null;
    const rawStartedAt = form?.dataset.startedAt;
    const parsedStartedAt = rawStartedAt ? Number(rawStartedAt) : Number.NaN;

    try {
      const result = await submitContactFormAction({
        ...values,
        startedAt: Number.isFinite(parsedStartedAt) ? parsedStartedAt : undefined,
      });

      if (!result.ok) {
        setFormError(result.message);
        if (result.fieldErrors) {
          for (const [field, messages] of Object.entries(result.fieldErrors)) {
            if (
              field === "name" ||
              field === "email" ||
              field === "subject" ||
              field === "message"
            ) {
              setError(field, { message: messages[0] });
            }
          }
        }
        return;
      }

      setSuccessMessage(
        result.message ?? "Thank you — your message has been sent.",
      );
      reset({ name: "", email: "", subject: "", message: "", website: "" });
    } catch {
      setFormError(
        "Something went wrong while sending your message. Please check your connection and try again.",
      );
    }
  });

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="space-y-5">
      {successMessage ? (
        <Alert variant="success" data-testid="contact-success">
          {successMessage}
        </Alert>
      ) : null}
      {formError ? (
        <Alert variant="error" data-testid="contact-error">
          {formError}
        </Alert>
      ) : null}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-[9999px] top-auto h-px w-px overflow-hidden"
      >
        <label htmlFor="contact-website">Leave this field empty</label>
        <input
          id="contact-website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          {...register("website")}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="contact-name">
            Name <span className="font-normal text-muted">(optional)</span>
          </Label>
          <Input
            id="contact-name"
            autoComplete="name"
            placeholder="Your name"
            aria-invalid={errors.name ? "true" : "false"}
            {...register("name")}
          />
          <FieldError message={errors.name?.message} />
        </div>

        <div>
          <Label htmlFor="contact-email">
            Email <span className="font-normal text-muted">(optional)</span>
          </Label>
          <Input
            id="contact-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={errors.email ? "true" : "false"}
            {...register("email")}
          />
          <FieldError message={errors.email?.message} />
          <p className="mt-1.5 text-xs text-muted">
            Add an email if you would like a reply by email.
          </p>
        </div>
      </div>

      <div>
        <Label htmlFor="contact-subject">Subject</Label>
        <Input
          id="contact-subject"
          placeholder="What is your message about?"
          aria-invalid={errors.subject ? "true" : "false"}
          {...register("subject")}
        />
        <FieldError message={errors.subject?.message} />
      </div>

      <div>
        <Label htmlFor="contact-message">Message</Label>
        <Textarea
          id="contact-message"
          rows={6}
          placeholder="Write your message here…"
          aria-invalid={errors.message ? "true" : "false"}
          {...register("message")}
        />
        <FieldError message={errors.message?.message} />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" size="lg" disabled={isSubmitting} data-testid="contact-submit">
          {isSubmitting ? <Spinner /> : <Send className="h-4 w-4" aria-hidden="true" />}
          {isSubmitting ? "Sending…" : "Send message"}
        </Button>
        <p className="max-w-xs text-xs leading-relaxed text-muted">
          Please do not include urgent safety concerns here — use{" "}
          <span className="font-semibold text-ink">Talk to us</span> or contact emergency services
          if someone is in immediate danger.
        </p>
      </div>
    </form>
  );
}
