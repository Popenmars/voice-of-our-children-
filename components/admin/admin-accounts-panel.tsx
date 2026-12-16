"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ShieldCheck, UserPlus, UserX } from "lucide-react";
import {
  createAdminAction,
  setAdminStatusAction,
} from "@/actions/admin/settings";
import {
  createAdminSchema,
  type CreateAdminInput,
} from "@/lib/validation/admin";
import { formatDate, initials } from "@/lib/utils";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldError, FieldHint, Input, Label } from "@/components/ui/form";
import { Alert, Spinner } from "@/components/ui/feedback";

export type AdminAccountRow = {
  id: string;
  name: string | null;
  email: string;
  role: string;
  status: string;
  createdAt: Date;
  lastLoginAt: Date | null;
};

export function AdminAccountsPanel({
  admins,
  currentAdminId,
  canManage,
}: {
  admins: AdminAccountRow[];
  currentAdminId: string;
  canManage: boolean;
}) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [listFeedback, setListFeedback] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const toggleStatus = async (row: AdminAccountRow) => {
    const suspend = row.status === "ACTIVE";
    setPendingId(row.id);
    setListFeedback(null);
    try {
      const result = await setAdminStatusAction(row.id, suspend);
      if (!result.ok) {
        setListFeedback({ kind: "error", text: result.message });
        return;
      }
      setListFeedback({
        kind: "success",
        text: result.message ?? (suspend ? "Administrator suspended." : "Administrator reactivated."),
      });
      router.refresh();
    } catch {
      setListFeedback({ kind: "error", text: "Something went wrong. Please try again." });
    } finally {
      setPendingId(null);
    }
  };

  return (
    <Card className="p-5 sm:p-6">
      <CardHeader
        title="Administrator accounts"
        description="Administrators can access this dashboard. Super administrators can also create and suspend administrator accounts."
      />

      {!canManage ? (
        <Alert variant="info" className="mt-4">
          Only a super administrator can create or suspend administrator accounts. You can still
          review who has access below.
        </Alert>
      ) : (
        <CreateAdminForm />
      )}

      <div className="mt-6">
        {listFeedback ? (
          <Alert variant={listFeedback.kind} className="mb-4">
            {listFeedback.text}
          </Alert>
        ) : null}

        <ul className="divide-y divide-line rounded-xl border border-line">
          {admins.map((admin) => {
            const isSelf = admin.id === currentAdminId;
            const isSuperAdmin = admin.role === "SUPER_ADMIN";
            const busy = pendingId !== null;
            return (
              <li
                key={admin.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary-deep">
                    {initials(admin.name, admin.email)}
                  </span>
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
                      <span className="truncate">{admin.name || admin.email}</span>
                      {isSelf ? <Badge variant="outline">You</Badge> : null}
                    </p>
                    <p className="truncate text-xs text-muted">{admin.email}</p>
                    <p className="mt-1 text-xs text-muted">
                      Added {formatDate(admin.createdAt)}
                      {admin.lastLoginAt ? ` · Last sign-in ${formatDate(admin.lastLoginAt)}` : ""}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={isSuperAdmin ? "gold" : "purple"}>
                    {isSuperAdmin ? (
                      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                    ) : null}
                    {isSuperAdmin ? "Super administrator" : "Administrator"}
                  </Badge>
                  <StatusBadge status={admin.status} />
                  {canManage && !isSelf ? (
                    admin.status === "ACTIVE" ? (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={busy}
                        onClick={() => void toggleStatus(admin)}
                      >
                        {pendingId === admin.id ? (
                          <Spinner />
                        ) : (
                          <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        Suspend
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        disabled={busy}
                        onClick={() => void toggleStatus(admin)}
                      >
                        {pendingId === admin.id ? <Spinner /> : null}
                        Reactivate
                      </Button>
                    )
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </Card>
  );
}

function CreateAdminForm() {
  const router = useRouter();
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateAdminInput>({
    resolver: zodResolver(createAdminSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setSuccessMessage(null);
    setFormError(null);
    try {
      const result = await createAdminAction(values);
      if (!result.ok) {
        setFormError(result.message);
        if (result.fieldErrors) {
          for (const [field, messages] of Object.entries(result.fieldErrors)) {
            const message = messages[0];
            if (!message) continue;
            if (field === "name" || field === "email" || field === "password") {
              setError(field, { type: "server", message });
            }
          }
        }
        return;
      }
      reset();
      setSuccessMessage(result.message ?? "Administrator account created.");
      router.refresh();
    } catch {
      setFormError("Something went wrong. Please try again.");
    }
  });

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="mt-5 rounded-xl border border-line bg-cream/40 p-4 sm:p-5"
    >
      <p className="text-sm font-semibold text-ink">Add an administrator</p>
      <p className="mt-1 text-xs leading-relaxed text-muted">
        Create a standard administrator account. Share the temporary password securely and ask
        them to change it from their account page after signing in.
      </p>

      <div className="mt-4 space-y-4">
        {formError ? <Alert variant="error">{formError}</Alert> : null}
        {successMessage ? <Alert variant="success">{successMessage}</Alert> : null}

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="new-admin-name">Full name</Label>
            <Input
              id="new-admin-name"
              autoComplete="off"
              aria-invalid={Boolean(errors.name)}
              {...register("name")}
            />
            <FieldError message={errors.name?.message} />
          </div>
          <div>
            <Label htmlFor="new-admin-email">Email address</Label>
            <Input
              id="new-admin-email"
              type="email"
              autoComplete="off"
              aria-invalid={Boolean(errors.email)}
              {...register("email")}
            />
            <FieldError message={errors.email?.message} />
          </div>
          <div>
            <Label htmlFor="new-admin-password">Temporary password</Label>
            <Input
              id="new-admin-password"
              type="text"
              autoComplete="off"
              spellCheck={false}
              aria-invalid={Boolean(errors.password)}
              {...register("password")}
            />
            <FieldError message={errors.password?.message} />
            <FieldHint>At least 8 characters, including a letter and a number.</FieldHint>
          </div>
        </div>

        <Button type="submit" size="sm" disabled={isSubmitting}>
          {isSubmitting ? <Spinner /> : <UserPlus className="h-4 w-4" aria-hidden="true" />}
          Create administrator
        </Button>
      </div>
    </form>
  );
}
