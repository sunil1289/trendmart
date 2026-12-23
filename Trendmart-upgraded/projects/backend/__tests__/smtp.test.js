// Sends the OTP e-mail over a REAL SMTP conversation (TCP, AUTH, DATA) to a local SMTP server.
import { SMTPServer } from "smtp-server";
import { request, makeApp, resetDb, closeDb, registerUser } from "./helpers.js";

let server, port;
const received = [];
let authSeen = null;

beforeAll(async () => {
  server = new SMTPServer({
    authOptional: false,
    allowInsecureAuth: true,
    disabledCommands: ["STARTTLS"],
    onAuth(auth, session, cb) {
      authSeen = { user: auth.username, pass: auth.password };
      if (
        auth.username === "store@example.com" &&
        auth.password === "abcdefghijklmnop"
      )
        return cb(null, { user: auth.username });
      return cb(new Error("Invalid login"));
    },
    onData(stream, session, cb) {
      let raw = "";
      stream.on("data", (c) => {
        raw += c;
      });
      stream.on("end", () => {
        received.push({
          raw,
          from: session.envelope.mailFrom.address,
          to: session.envelope.rcptTo.map((r) => r.address),
        });
        cb();
      });
    },
  });
  await new Promise((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  port = server.server.address().port;
  await resetDb();
});
afterAll(async () => {
  await new Promise((r) => server.close(r));
  await closeDb();
});

const withEnv = async (env, fn) => {
  const saved = {};
  for (const k of Object.keys(env)) {
    saved[k] = process.env[k];
    process.env[k] = env[k];
  }
  try {
    return await fn();
  } finally {
    for (const k of Object.keys(saved)) {
      saved[k] === undefined
        ? delete process.env[k]
        : (process.env[k] = saved[k]);
    }
  }
};

describe("OTP e-mail over real SMTP", () => {
  it("logs in with EMAIL_USER / EMAIL_APP_PASSWORD (spaces removed) and delivers the code", async () => {
    await withEnv(
      {
        SMTP_HOST: "127.0.0.1",
        SMTP_PORT: String(port),
        SMTP_SECURE: "false",
        EMAIL_USER: "store@example.com",
        EMAIL_APP_PASSWORD: "abcd efgh ijkl mnop",
      },
      async () => {
        const app = makeApp(); // real nodemailer transport built from the env vars
        await registerUser(app, "sara01", "sara@example.com");
        const res = await request(app)
          .post("/users/forgot-password")
          .send({ email: "sara@example.com" });
        expect(res.status).toBe(200);
      },
    );
    expect(authSeen).toEqual({
      user: "store@example.com",
      pass: "abcdefghijklmnop",
    });
    expect(received).toHaveLength(1);
    expect(received[0].to).toEqual(["sara@example.com"]);
    expect(received[0].from).toBe("store@example.com");
    expect(received[0].raw).toMatch(/Subject: Your Trendmart password reset code/);
    expect(received[0].raw).toMatch(/code is: \d{6}/);
  });

  it("a wrong app password gives a clean 502 for the customer", async () => {
    await withEnv(
      {
        SMTP_HOST: "127.0.0.1",
        SMTP_PORT: String(port),
        SMTP_SECURE: "false",
        EMAIL_USER: "store@example.com",
        EMAIL_APP_PASSWORD: "wrongwrongwrong1",
      },
      async () => {
        const app = makeApp();
        await registerUser(app, "tina01", "tina@example.com");
        const res = await request(app)
          .post("/users/forgot-password")
          .send({ email: "tina@example.com" });
        expect(res.status).toBe(502);
      },
    );
  });
});
