import nodemailer from "nodemailer";
import { prisma } from "@/lib/prisma";
import { getSmtpConfig } from "@/lib/env";

interface SendNotificationParams {
  event: string;
  recipient: string;
  subject: string;
  bodyHtml: string;
  templateKey?: string;
  variables?: Record<string, string | number>;
  metadata?: Record<string, unknown>;
}

function interpolateTemplate(
  template: string,
  variables: Record<string, string | number>
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) =>
    variables[key] !== undefined ? String(variables[key]) : ""
  );
}

/**
 * Sends transactional email when SMTP is configured and always persists an
 * audit notification record in PostgreSQL. Also designed with a clean hook for
 * WhatsApp Business API delivery when opted-in and configured.
 */
export async function sendNotification(params: SendNotificationParams) {
  let finalSubject = params.subject;
  let finalBody = params.bodyHtml;

  if (params.templateKey) {
    const dbTemplate = await prisma.emailTemplate.findUnique({
      where: { key: params.templateKey },
    });
    if (dbTemplate) {
      finalSubject = interpolateTemplate(dbTemplate.subject, params.variables || {});
      finalBody = interpolateTemplate(dbTemplate.bodyHtml, params.variables || {});
    }
  } else if (params.variables) {
    finalSubject = interpolateTemplate(finalSubject, params.variables);
    finalBody = interpolateTemplate(finalBody, params.variables);
  }

  const smtp = getSmtpConfig();
  let status: "SENT" | "QUEUED" | "FAILED" = "QUEUED";
  let error: string | null = null;
  let sentAt: Date | null = null;

  if (smtp.isConfigured) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.port === 465,
        auth: { user: smtp.user, pass: smtp.pass },
      });
      await transporter.sendMail({
        from: smtp.from,
        to: params.recipient,
        subject: finalSubject,
        html: finalBody,
      });
      status = "SENT";
      sentAt = new Date();
    } catch (err) {
      status = "FAILED";
      error = err instanceof Error ? err.message : "Email dispatch failed";
    }
  } else {
    // Recorded in Notification outbox so admins/developers can inspect emails without SMTP
    status = "QUEUED";
  }

  await prisma.notification.create({
    data: {
      channel: "EMAIL",
      event: params.event,
      recipient: params.recipient,
      subject: finalSubject,
      body: finalBody,
      status,
      error,
      metadata: (params.metadata || {}) as object,
      sentAt,
    },
  });

  // Extensible WhatsApp Business API hook (ready for official Meta Cloud API integration)
  if (
    process.env.WHATSAPP_API_TOKEN &&
    process.env.WHATSAPP_PHONE_NUMBER_ID &&
    params.metadata &&
    typeof params.metadata.phone === "string"
  ) {
    await prisma.notification.create({
      data: {
        channel: "WHATSAPP",
        event: params.event,
        recipient: params.metadata.phone,
        subject: finalSubject,
        body: `WhatsApp template queued for ${params.event}`,
        status: "QUEUED",
        metadata: (params.metadata || {}) as object,
      },
    });
  }
}
