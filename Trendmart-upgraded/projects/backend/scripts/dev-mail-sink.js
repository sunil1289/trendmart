// A fake SMTP server for LOCAL TESTING. It prints every e-mail the API sends (including the OTP) in this terminal.
//   1. npm run dev:mail-sink
//   2. in .env:  SMTP_HOST=127.0.0.1  SMTP_PORT=2525  SMTP_SECURE=false  EMAIL_USER=test@trend.local  EMAIL_APP_PASSWORD=anything
// Nothing is delivered to a real inbox. Use real Gmail settings (see .env.example) for real e-mails.
import fs from "node:fs";
import { SMTPServer } from "smtp-server";

const port = Number(process.env.MAIL_SINK_PORT ?? 2525);
const otpFile = process.env.MAIL_SINK_FILE; // optional: also write the last OTP to this file

const server = new SMTPServer({
  authOptional: true,
  allowInsecureAuth: true,
  disabledCommands: ["STARTTLS"],
  onAuth: (auth, session, cb) => cb(null, { user: auth.username }),
  onData(stream, session, cb) {
    let raw = "";
    stream.on("data", (chunk) => {
      raw += chunk;
    });
    stream.on("end", () => {
      const to = session.envelope.rcptTo.map((r) => r.address).join(", ");
      const subject = (raw.match(/^Subject: (.*)$/m) ?? [])[1];
      const otp = (raw.match(/code is: (\d{6})/) ?? [])[1];
      console.log(
        `\n[mail-sink] To: ${to}\n[mail-sink] Subject: ${subject}${otp ? `\n[mail-sink] >>> OTP CODE: ${otp} <<<` : ""}`,
      );
      if (otp && otpFile) fs.writeFileSync(otpFile, otp);
      cb();
    });
  },
});

server.listen(port, "127.0.0.1", () =>
  console.log(
    `[mail-sink] listening on 127.0.0.1:${port} (nothing is really delivered)`,
  ),
);
