import "dotenv/config";
import net from "node:net";
import bcrypt from "bcryptjs";
import { SignJWT } from "jose";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";

const BASE_URL = (process.env.SMOKE_BASE_URL ?? process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
const AUTH_SECRET = process.env.AUTH_SECRET ?? "";
const DATABASE_URL = process.env.DATABASE_URL ?? "";

if (!AUTH_SECRET) throw new Error("AUTH_SECRET is required to sign test sessions.");
if (!DATABASE_URL) throw new Error("DATABASE_URL is required.");

net.setDefaultAutoSelectFamilyAttemptTimeout(1500);
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) });

const suffix = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const results: { name: string; ok: boolean; detail?: string }[] = [];

function record(name: string, ok: boolean, detail?: string) {
  results.push({ name, ok, detail });
  const mark = ok ? "PASS" : "FAIL";
  console.log(`${mark}  ${name}${!ok && detail ? ` — ${detail}` : ""}`);
}

function check(name: string, condition: boolean, detail?: string) {
  record(name, condition, detail);
}

async function signSession(user: { id: string; role: "USER" | "ADMIN" | "SUPER_ADMIN"; sessionVersion: number }) {
  return new SignJWT({ role: user.role, sv: user.sessionVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(new TextEncoder().encode(AUTH_SECRET));
}

function readCookie(res: Response, name: string): string | null {
  const list = typeof res.headers.getSetCookie === "function" ? res.headers.getSetCookie() : [];
  const header = list.length > 0 ? list.join(",") : (res.headers.get("set-cookie") ?? "");
  for (const part of header.split(/,(?=\s*[A-Za-z0-9_-]+=)/)) {
    const trimmed = part.trim();
    if (trimmed.startsWith(`${name}=`)) {
      return trimmed.slice(name.length + 1).split(";")[0] ?? null;
    }
  }
  return null;
}

async function getPage(path: string, cookie?: string) {
  const res = await fetch(`${BASE_URL}${path}`, {
    redirect: "manual",
    headers: cookie ? { cookie } : {},
  });
  const text = await res.text();
  return { res, text, status: res.status };
}

async function postForm(path: string, cookie: string, body: string, origin = BASE_URL) {
  const form = new FormData();
  form.set("body", body);
  const res = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers: { origin, cookie },
    body: form,
  });
  const payload = (await res.json().catch(() => null)) as
    | { ok?: boolean; message?: string; data?: { message?: { id: string; from: string; body: string | null } } }
    | null;
  return { res, status: res.status, payload };
}

const createdConversationIds: string[] = [];
let createdUserId: string | null = null;
let createdStoryId: string | null = null;
let createdAnnouncementId: string | null = null;
let createdEnquiryId: string | null = null;

async function main() {
  const admin = await prisma.user.findFirst({
    where: { role: "SUPER_ADMIN", status: "ACTIVE" },
    select: { id: true, role: true, sessionVersion: true, email: true },
  });
  if (!admin) throw new Error("No active super administrator found. Run `npm run db:seed` first.");
  const adminCookie = `voc_session=${await signSession({ ...admin, role: "SUPER_ADMIN" })}`;

  // Public pages
  const publicPages = [
    "/",
    "/about",
    "/stories",
    "/contact",
    "/privacy",
    "/terms",
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
    "/talk",
    "/talk/resume",
  ];
  for (const path of publicPages) {
    const { status, text } = await getPage(path);
    check(`public page ${path} renders`, status === 200 && !text.includes("Internal Server Error"), `status ${status}`);
  }

  const home = await getPage("/");
  check("home page contains organisation name", home.text.includes("Voice of Our Children"));

  const headers = home.res.headers;
  check("security headers present", Boolean(headers.get("x-frame-options") || headers.get("content-security-policy")));

  // Guarded pages redirect to login
  for (const path of ["/messages", "/account", "/admin", "/admin/settings"]) {
    const { status, res } = await getPage(path);
    const location = res.headers.get("location") ?? "";
    check(`guard ${path} redirects to login`, [302, 303, 307, 308].includes(status) && location.includes("/login"), `status ${status} location ${location}`);
  }

  // Unknown story is 404
  const missingStory = await getPage("/stories/does-not-exist-" + suffix);
  check("missing story returns 404", missingStory.status === 404, `status ${missingStory.status}`);

  // Anonymous conversation flow
  const createAnon = await fetch(`${BASE_URL}/api/conversations`, {
    method: "POST",
    headers: { origin: BASE_URL },
  });
  const anonPayload = (await createAnon.json()) as { ok?: boolean; data?: { conversationId?: string } };
  const anonId = anonPayload.data?.conversationId ?? "";
  if (anonId) createdConversationIds.push(anonId);
  check("anonymous conversation created", createAnon.status === 200 && Boolean(anonId));

  const anonCookieRaw = readCookie(createAnon, "voc_anon_access");
  check("anonymous access cookie issued", Boolean(anonCookieRaw));
  const anonCookie = `voc_anon_access=${anonCookieRaw ?? ""}`;

  let anonToken = "";
  if (anonCookieRaw) {
    try {
      const parsed = JSON.parse(decodeURIComponent(anonCookieRaw)) as unknown;
      if (Array.isArray(parsed) && typeof parsed[0] === "string") anonToken = parsed[0];
    } catch {
      anonToken = "";
    }
  }
  check("anonymous access code captured", anonToken.length === 43);

  const anonTalkPage = await getPage(`/talk/${anonId}`, anonCookie);
  check("anonymous conversation page loads with cookie", anonTalkPage.status === 200, `status ${anonTalkPage.status}`);

  const anonTalkNoCookie = await getPage(`/talk/${anonId}`);
  check("anonymous conversation page hidden without cookie", anonTalkNoCookie.status !== 200, `status ${anonTalkNoCookie.status}`);

  const anonSend = await postForm(`/api/conversations/${anonId}/messages`, anonCookie, "Hello, I need someone to talk to.");
  check(
    "anonymous user sends message",
    anonSend.status === 200 && anonSend.payload?.ok === true && anonSend.payload.data?.message?.from === "user",
    `status ${anonSend.status} ${anonSend.payload?.message ?? ""}`,
  );

  const anonMessages = await fetch(`${BASE_URL}/api/conversations/${anonId}/messages`, { headers: { cookie: anonCookie } });
  const anonMessagesBody = (await anonMessages.json()) as { ok?: boolean; data?: { messages?: { body: string | null }[] } };
  check(
    "anonymous user reads own messages",
    anonMessages.status === 200 && Boolean(anonMessagesBody.data?.messages?.some((m) => m.body?.includes("someone to talk to"))),
    `status ${anonMessages.status}`,
  );

  const noCookieRead = await fetch(`${BASE_URL}/api/conversations/${anonId}/messages`);
  check("messages blocked without access", noCookieRead.status === 404, `status ${noCookieRead.status}`);

  const adminReadAnon = await fetch(`${BASE_URL}/api/conversations/${anonId}/messages`, { headers: { cookie: adminCookie } });
  const adminAnonBody = (await adminReadAnon.json()) as { ok?: boolean; data?: { messages?: { body: string | null }[] } };
  check(
    "admin reads anonymous conversation",
    adminReadAnon.status === 200 && Boolean(adminAnonBody.data?.messages?.some((m) => m.body?.includes("someone to talk to"))),
    `status ${adminReadAnon.status}`,
  );

  const adminReply = await postForm(`/api/conversations/${anonId}/messages`, adminCookie, "Hello — we are here and listening.");
  check(
    "admin replies to anonymous conversation",
    adminReply.status === 200 && adminReply.payload?.data?.message?.from === "admin",
    `status ${adminReply.status}`,
  );

  const anonReadReply = await fetch(`${BASE_URL}/api/conversations/${anonId}/messages`, { headers: { cookie: anonCookie } });
  const anonReadReplyBody = (await anonReadReply.json()) as { data?: { messages?: { body: string | null }[] } };
  check(
    "anonymous user sees admin reply",
    anonReadReply.status === 200 && Boolean(anonReadReplyBody.data?.messages?.some((m) => m.body?.includes("listening"))),
  );

  const anonMarkRead = await fetch(`${BASE_URL}/api/conversations/${anonId}/read`, {
    method: "POST",
    headers: { origin: BASE_URL, cookie: anonCookie },
  });
  check("anonymous read receipt accepted", anonMarkRead.status === 200);

  const resume = await fetch(`${BASE_URL}/api/anonymous/resume`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: BASE_URL },
    body: JSON.stringify({ code: anonToken }),
  });
  const resumeBody = (await resume.json()) as { ok?: boolean; data?: { conversationId?: string } };
  check(
    "resume with access code returns conversation",
    resume.status === 200 && resumeBody.data?.conversationId === anonId,
    `status ${resume.status}`,
  );

  const badResume = await fetch(`${BASE_URL}/api/anonymous/resume`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: BASE_URL },
    body: JSON.stringify({ code: "A".repeat(43) }),
  });
  check("resume rejects unknown access code", badResume.status === 404, `status ${badResume.status}`);

  const evilOrigin = await fetch(`${BASE_URL}/api/conversations`, {
    method: "POST",
    headers: { origin: "http://evil.example" },
  });
  check("cross-origin API request rejected", evilOrigin.status === 403, `status ${evilOrigin.status}`);

  // Registered user flow
  const userEmail = `smoke-user-${suffix}@example.com`;
  const user = await prisma.user.create({
    data: {
      email: userEmail,
      name: "Smoke Test User",
      passwordHash: await bcrypt.hash("SmokePass123", 12),
      role: "USER",
      status: "ACTIVE",
    },
    select: { id: true, role: true, sessionVersion: true },
  });
  createdUserId = user.id;
  const userCookie = `voc_session=${await signSession({ ...user, role: "USER" })}`;

  const messagesPage = await getPage("/messages", userCookie);
  check("registered user can open /messages", messagesPage.status === 200, `status ${messagesPage.status}`);

  const accountPage = await getPage("/account", userCookie);
  check("registered user can open /account", accountPage.status === 200 && accountPage.text.includes(userEmail), `status ${accountPage.status}`);

  const adminAsUser = await getPage("/admin", userCookie);
  check("regular user cannot access admin", adminAsUser.status === 404, `status ${adminAsUser.status}`);

  const createReg = await fetch(`${BASE_URL}/api/conversations`, {
    method: "POST",
    headers: { origin: BASE_URL, cookie: userCookie },
  });
  const regPayload = (await createReg.json()) as { ok?: boolean; data?: { conversationId?: string } };
  const regId = regPayload.data?.conversationId ?? "";
  if (regId) createdConversationIds.push(regId);
  check("registered conversation created", createReg.status === 200 && Boolean(regId));

  const userSend = await postForm(`/api/conversations/${regId}/messages`, userCookie, "Registered user message from smoke test.");
  check("registered user sends message", userSend.status === 200 && userSend.payload?.ok === true, `status ${userSend.status}`);

  const regPage = await getPage(`/messages/${regId}`, userCookie);
  check("registered conversation page loads", regPage.status === 200, `status ${regPage.status}`);

  const anonSnoop = await fetch(`${BASE_URL}/api/conversations/${regId}/messages`, { headers: { cookie: anonCookie } });
  check("anonymous visitor cannot read registered conversation", anonSnoop.status === 404, `status ${anonSnoop.status}`);

  const adminConversationPage = await getPage(`/admin/conversations/${regId}`, adminCookie);
  check("admin conversation page loads", adminConversationPage.status === 200, `status ${adminConversationPage.status}`);

  // Stories, announcements, enquiries fixtures
  const category = await prisma.storyCategory.findFirst({ select: { id: true } });
  const storySlug = `smoke-test-story-${suffix}`;
  const story = await prisma.story.create({
    data: {
      title: `Smoke Test Story ${suffix}`,
      slug: storySlug,
      excerpt: "A short excerpt written by the smoke test.",
      content: "<p>Hello <strong>world</strong> from the smoke test.</p><script>alert(1)</script>",
      status: "PUBLISHED",
      publishedAt: new Date(),
      authorId: admin.id,
      categoryId: category?.id ?? null,
    },
    select: { id: true },
  });
  createdStoryId = story.id;

  const publicStory = await getPage(`/stories/${storySlug}`);
  check(
    "published story renders on public site",
    publicStory.status === 200 && publicStory.text.includes(`Smoke Test Story ${suffix}`) && !publicStory.text.includes("alert(1)"),
    `status ${publicStory.status}`,
  );

  const storiesList = await getPage("/stories");
  check("published story listed on /stories", storiesList.status === 200 && storiesList.text.includes(`Smoke Test Story ${suffix}`));

  const previewPage = await getPage(`/admin/stories/${story.id}/preview`, adminCookie);
  check("story preview page loads", previewPage.status === 200, `status ${previewPage.status}`);

  await prisma.announcement.create({
    data: {
      title: `Smoke announcement ${suffix}`,
      body: "Announcement body from the smoke test.",
      status: "PUBLISHED",
      publishedAt: new Date(),
      authorId: admin.id,
    },
  });
  const announcement = await prisma.announcement.findFirst({
    where: { title: `Smoke announcement ${suffix}` },
    select: { id: true },
  });
  createdAnnouncementId = announcement?.id ?? null;

  const enquirySubject = `Smoke enquiry ${suffix}`;
  const enquiry = await prisma.contactEnquiry.create({
    data: {
      name: "Smoke Tester",
      email: "smoke@example.com",
      subject: enquirySubject,
      message: "This enquiry was created by the smoke test.",
      status: "NEW",
    },
    select: { id: true },
  });
  createdEnquiryId = enquiry.id;

  // Admin pages
  const adminPages = [
    "/admin",
    "/admin/conversations",
    `/admin/conversations/${anonId}`,
    "/admin/users",
    `/admin/users/${user.id}`,
    "/admin/enquiries",
    "/admin/enquiries?status=NEW",
    "/admin/settings",
    "/admin/audit-logs",
    "/admin/stories",
    "/admin/stories/new",
    `/admin/stories/${story.id}/edit`,
    "/admin/announcements",
    "/admin/announcements/new",
  ];
  for (const path of adminPages) {
    const { status, text } = await getPage(path, adminCookie);
    check(`admin page ${path} renders`, status === 200 && !text.includes("Internal Server Error"), `status ${status}`);
  }

  const enquiriesPage = await getPage("/admin/enquiries", adminCookie);
  check("enquiry appears in admin enquiries", enquiriesPage.text.includes(enquirySubject));

  const announcementsPage = await getPage("/admin/announcements", adminCookie);
  check("announcement appears in admin announcements", announcementsPage.text.includes(`Smoke announcement ${suffix}`));

  const missingEdit = await getPage(`/admin/stories/does-not-exist-${suffix}/edit`, adminCookie);
  check("missing story edit returns 404", missingEdit.status === 404, `status ${missingEdit.status}`);
}

async function run() {
  try {
    await main();
  } catch (error) {
    record("smoke suite ran to completion", false, (error as Error).message);
  } finally {
    try {
      if (createdEnquiryId) await prisma.contactEnquiry.delete({ where: { id: createdEnquiryId } }).catch(() => undefined);
      if (createdAnnouncementId) await prisma.announcement.delete({ where: { id: createdAnnouncementId } }).catch(() => undefined);
      if (createdStoryId) await prisma.story.delete({ where: { id: createdStoryId } }).catch(() => undefined);
      if (createdConversationIds.length > 0) {
        await prisma.conversation.deleteMany({ where: { id: { in: createdConversationIds } } }).catch(() => undefined);
      }
      if (createdUserId) await prisma.user.delete({ where: { id: createdUserId } }).catch(() => undefined);
    } finally {
      await prisma.$disconnect();
    }
  }

  const failed = results.filter((result) => !result.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
  if (failed.length > 0) {
    console.error("Failed checks:");
    for (const failure of failed) console.error(` - ${failure.name}${failure.detail ? `: ${failure.detail}` : ""}`);
    process.exitCode = 1;
  }
}

void run();
