import nodemailer from "nodemailer";
import { HttpError } from "../lib/http.js";

const escapeHtml = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );

/**
 * Sends e-mail through SMTP (Gmail by default) using the credentials from .env:
 *   EMAIL_USER, EMAIL_APP_PASSWORD (+ optional SMTP_HOST / SMTP_PORT / SMTP_SECURE).
 * `transporter` can be injected (tests use it); otherwise one is created from the config.
 */
export class Mailer {
  constructor({ config, transporter } = {}) {
    this.config = config;
    this.transporter =
      transporter ??
      (config?.configured
        ? nodemailer.createTransport({
            host: config.host,
            port: config.port,
            secure: config.secure,
            auth: { user: config.user, pass: config.pass },
            // never hang a request because of a wrong host/port or a blocked network
            connectionTimeout: 10000,
            greetingTimeout: 10000,
            socketTimeout: 15000,
          })
        : null);
  }

  isConfigured() {
    return Boolean(this.transporter);
  }

  get from() {
    return {
      name: this.config?.fromName ?? "Trendmart",
      address: this.config?.from ?? this.config?.user,
    };
  }

  async #send(message) {
    if (!this.isConfigured())
      throw new HttpError(
        503,
        "Email sending is not configured on the server (set EMAIL_USER and EMAIL_APP_PASSWORD)",
      );
    try {
      return await this.transporter.sendMail({ from: this.from, ...message });
    } catch (error) {
      // Never leak SMTP details to the client, but make the cause obvious in the server log.
      console.error(
        `[mail] could not send "${message.subject}" to ${message.to}: ${error.code ?? ""} ${error.message}`,
      );
      if (error.code === "EAUTH" || error.responseCode === 535) {
        console.error(
          "[mail] SMTP login was rejected. For Gmail use a 16-character App Password (not your normal password) and enable 2-Step Verification.",
        );
      }
      throw new HttpError(
        502,
        "We could not send the email right now. Please try again in a moment.",
      );
    }
  }

  sendOtp({ to, otp, expiresInMinutes, username }) {
    const minutes = Math.max(1, Math.round(expiresInMinutes));
    const text = [
      `Hello${username ? ` ${username}` : ""},`,
      "",
      `Your Trendmart password reset code is: ${otp}`,
      "",
      `It expires in ${minutes} minute${minutes === 1 ? "" : "s"}. Do not share this code with anyone.`,
      "If you did not request a password reset, you can safely ignore this email.",
    ].join("\n");
    const html = `
      <div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #e5e5e5;border-radius:12px">
        <h2 style="margin-top:0">Reset your password</h2>
        <p>Hello${username ? ` ${escapeHtml(username)}` : ""}, use this code to reset your Trendmart password:</p>
        <p style="font-size:34px;letter-spacing:10px;font-weight:bold;background:#f3f4f8;padding:14px;text-align:center;border-radius:8px">${escapeHtml(otp)}</p>
        <p>The code expires in <strong>${minutes} minute${minutes === 1 ? "" : "s"}</strong>. Never share it with anyone.</p>
        <p style="color:#777;font-size:13px">If you did not request this, you can safely ignore this email.</p>
      </div>`;
    return this.#send({
      to,
      subject: "Your Trendmart password reset code",
      text,
      html,
    });
  }

  sendPasswordChanged({ to, username }) {
    const text = `Hello${username ? ` ${username}` : ""},\n\nThe password of your Trendmart account was just changed. If this was not you, reset your password again right away and contact support.`;
    return this.#send({
      to,
      subject: "Your Trendmart password was changed",
      text,
    });
  }
}
