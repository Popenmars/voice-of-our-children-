"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useFieldArray, useForm, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Save, Trash2 } from "lucide-react";
import { updateOrgProfileAction } from "@/actions/admin/settings";
import { orgProfileSchema, type OrgProfileInput } from "@/lib/validation/admin";
import { parseLines } from "@/lib/utils";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FieldError, FieldHint, Input, Label, Textarea } from "@/components/ui/form";
import { Alert, Spinner } from "@/components/ui/feedback";

const formSchema = orgProfileSchema.omit({ objectives: true }).extend({
  objectivesText: z
    .string()
    .trim()
    .max(4000, "Please keep objectives under 4000 characters."),
});

type FormValues = z.infer<typeof formSchema>;

export function OrgProfileForm({ defaults }: { defaults: OrgProfileInput }) {
  const router = useRouter();
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const defaultValues: FormValues = {
    organisationName: defaults.organisationName,
    tagline: defaults.tagline,
    heroHeadline: defaults.heroHeadline,
    heroSubheadline: defaults.heroSubheadline,
    aboutIntro: defaults.aboutIntro,
    mission: defaults.mission,
    vision: defaults.vision,
    objectivesText: defaults.objectives.join("\n"),
    services: defaults.services,
    safeguardingProcedure: defaults.safeguardingProcedure,
  };

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues,
  });

  const { fields, append, remove } = useFieldArray({ control, name: "services" });

  const onSubmit = handleSubmit(async (values) => {
    setSuccessMessage(null);
    setFormError(null);

    const payload: OrgProfileInput = {
      organisationName: values.organisationName,
      tagline: values.tagline,
      heroHeadline: values.heroHeadline,
      heroSubheadline: values.heroSubheadline,
      aboutIntro: values.aboutIntro,
      mission: values.mission,
      vision: values.vision,
      objectives: parseLines(values.objectivesText),
      services: values.services.map((service) => ({
        title: service.title,
        description: service.description,
      })),
      safeguardingProcedure: values.safeguardingProcedure,
    };

    try {
      const result = await updateOrgProfileAction(payload);
      if (!result.ok) {
        setFormError(result.message);
        if (result.fieldErrors) {
          for (const [key, messages] of Object.entries(result.fieldErrors)) {
            const message = messages[0];
            if (!message) continue;
            if (key === "objectives" || key.startsWith("objectives.")) {
              setError("objectivesText", { type: "server", message });
            } else if (key.startsWith("services.")) {
              const [, index, field] = key.split(".");
              if (field === "title" || field === "description") {
                setError(`services.${index}.${field}` as FieldPath<FormValues>, {
                  type: "server",
                  message,
                });
              }
            } else if (key in defaultValues) {
              setError(key as FieldPath<FormValues>, { type: "server", message });
            }
          }
        }
        return;
      }
      setSuccessMessage(
        result.message ?? "Organisation content saved. The public website has been updated.",
      );
      router.refresh();
    } catch {
      setFormError("Something went wrong. Please try again.");
    }
  });

  return (
    <Card className="p-5 sm:p-6">
      <CardHeader
        title="Organisation content"
        description="The wording shown on the home and about pages. Changes go live immediately after saving."
      />

      <form onSubmit={onSubmit} noValidate className="mt-5 space-y-5">
        {formError ? <Alert variant="error">{formError}</Alert> : null}
        {successMessage ? <Alert variant="success">{successMessage}</Alert> : null}

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <Label htmlFor="org-name">Organisation name</Label>
            <Input
              id="org-name"
              aria-invalid={Boolean(errors.organisationName)}
              {...register("organisationName")}
            />
            <FieldError message={errors.organisationName?.message} />
          </div>
          <div>
            <Label htmlFor="org-tagline">Tagline</Label>
            <Input
              id="org-tagline"
              aria-invalid={Boolean(errors.tagline)}
              {...register("tagline")}
            />
            <FieldError message={errors.tagline?.message} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="org-hero-headline">Home page headline</Label>
            <Input
              id="org-hero-headline"
              aria-invalid={Boolean(errors.heroHeadline)}
              {...register("heroHeadline")}
            />
            <FieldError message={errors.heroHeadline?.message} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="org-hero-subheadline">Home page subheadline</Label>
            <Textarea
              id="org-hero-subheadline"
              rows={2}
              aria-invalid={Boolean(errors.heroSubheadline)}
              {...register("heroSubheadline")}
            />
            <FieldError message={errors.heroSubheadline?.message} />
          </div>
        </div>

        <div>
          <Label htmlFor="org-about-intro">About introduction</Label>
          <Textarea
            id="org-about-intro"
            rows={4}
            aria-invalid={Boolean(errors.aboutIntro)}
            {...register("aboutIntro")}
          />
          <FieldError message={errors.aboutIntro?.message} />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <Label htmlFor="org-mission">Mission</Label>
            <Textarea
              id="org-mission"
              rows={4}
              aria-invalid={Boolean(errors.mission)}
              {...register("mission")}
            />
            <FieldError message={errors.mission?.message} />
          </div>
          <div>
            <Label htmlFor="org-vision">Vision</Label>
            <Textarea
              id="org-vision"
              rows={4}
              aria-invalid={Boolean(errors.vision)}
              {...register("vision")}
            />
            <FieldError message={errors.vision?.message} />
          </div>
        </div>

        <div>
          <Label htmlFor="org-objectives">Objectives</Label>
          <Textarea
            id="org-objectives"
            rows={5}
            aria-invalid={Boolean(errors.objectivesText)}
            {...register("objectivesText")}
          />
          <FieldError message={errors.objectivesText?.message} />
          <FieldHint>Write one objective per line (up to 12).</FieldHint>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-ink">Services</p>
              <p className="text-xs text-muted">
                Shown on the about page. Add up to 8 services.
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={fields.length >= 8}
              onClick={() => append({ title: "", description: "" })}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add service
            </Button>
          </div>

          {fields.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-line bg-cream/40 px-4 py-3 text-xs text-muted">
              No services listed yet. Add one to introduce the kinds of support you offer.
            </p>
          ) : (
            <ul className="mt-3 space-y-3">
              {fields.map((field, index) => (
                <li key={field.id} className="rounded-xl border border-line bg-cream/30 p-4">
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1 space-y-3">
                      <div>
                        <Label htmlFor={`service-title-${index}`} className="text-xs">
                          Service {index + 1} title
                        </Label>
                        <Input
                          id={`service-title-${index}`}
                          aria-invalid={Boolean(errors.services?.[index]?.title)}
                          {...register(`services.${index}.title`)}
                        />
                        <FieldError message={errors.services?.[index]?.title?.message} />
                      </div>
                      <div>
                        <Label htmlFor={`service-description-${index}`} className="text-xs">
                          Description
                        </Label>
                        <Textarea
                          id={`service-description-${index}`}
                          rows={2}
                          aria-invalid={Boolean(errors.services?.[index]?.description)}
                          {...register(`services.${index}.description`)}
                        />
                        <FieldError message={errors.services?.[index]?.description?.message} />
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove service ${index + 1}`}
                      onClick={() => remove(index)}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <FieldError message={errors.services?.message ?? errors.services?.root?.message} />
        </div>

        <div>
          <Label htmlFor="org-safeguarding">Safeguarding procedure</Label>
          <Textarea
            id="org-safeguarding"
            rows={6}
            aria-invalid={Boolean(errors.safeguardingProcedure)}
            {...register("safeguardingProcedure")}
          />
          <FieldError message={errors.safeguardingProcedure?.message} />
          <FieldHint>
            Shown on the privacy page and used to explain how reports are handled.
          </FieldHint>
        </div>

        <div className="flex items-center gap-3">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? <Spinner /> : <Save className="h-4 w-4" aria-hidden="true" />}
            Save organisation content
          </Button>
        </div>
      </form>
    </Card>
  );
}
