import "server-only";
import { prisma } from "@/lib/db";
import { hashIp } from "@/lib/ip";
import type { Prisma } from "@/lib/generated/prisma/client";

type AuditInput = {
  actor?: { id: string; email: string } | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  ip?: string | null;
};

export async function writeAuditLog(input: AuditInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: input.actor?.id ?? null,
        actorEmail: input.actor?.email ?? null,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        metadata: input.metadata
          ? (JSON.parse(JSON.stringify(input.metadata)) as Prisma.InputJsonValue)
          : undefined,
        ipHash: input.ip ? hashIp(input.ip) : null,
      },
    });
  } catch (error) {
    console.error("[audit] Failed to write audit log entry:", (error as Error).message);
  }
}
