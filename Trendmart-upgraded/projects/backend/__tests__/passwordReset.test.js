import {
  request,
  makeApp,
  makeInbox,
  resetDb,
  closeDb,
  registerUser,
  bearer,
  pool,
  bcrypt,
} from "./helpers.js";

let inbox, app;
const NEW_PASSWORD = "BrandNew123";

const forgot = (email, path = "/users/forgot-password") =>
  request(app).post(path).send({ email });
const verify = (email, otp) =>
  request(app).post("/users/forgot-password/verify").send({ email, otp });
const reset = (email, resetToken, newPassword = NEW_PASSWORD) =>
  request(app)
    .post("/users/reset-password")
    .send({ email, resetToken, newPassword });
const backdate = (column, seconds, email = "maya@example.com") =>
  pool.query(
    `UPDATE password_resets SET ${column} = ${column} - INTERVAL ? SECOND
    WHERE user_id = (SELECT id FROM users WHERE email = ?)`,
    [seconds, email],
  );
const wrongOtp = (otp) => (otp === "000000" ? "111111" : "000000");

beforeEach(async () => {
  await resetDb();
  inbox = makeInbox();
  app = makeApp({ transporter: inbox.transporter });
  await registerUser(app, "maya01", "maya@example.com");
});
afterAll(closeDb);

describe("Step 1 - request the OTP", () => {
  it("e-mails a real random 6-digit code to the registered address and returns the real timings", async () => {
    const res = await forgot("Maya@Example.com");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      expiresInSeconds: 300,
      resendInSeconds: 60,
    });
    expect(inbox.sent).toHaveLength(1);
    const mail = inbox.sent[0];
    expect(mail.to).toBe("maya@example.com");
    expect(mail.from).toMatchObject({
      name: "Tricer",
      address: "store@example.com",
    });
    expect(mail.subject).toMatch(/password reset code/i);
    expect(inbox.lastOtp()).toMatch(/^\d{6}$/);
    expect(mail.html).toContain(inbox.lastOtp());
    expect(mail.text).toMatch(/expires in 5 minutes/);
  });

  it("stores only a hash of the OTP, never the code itself", async () => {
    await forgot("maya@example.com");
    const [[row]] = await pool.query(
      "SELECT otp_hash, TIMESTAMPDIFF(SECOND, NOW(), expires_at) AS left_s FROM password_resets",
    );
    expect(row.otp_hash).toMatch(/^[a-f0-9]{64}$/);
    expect(row.otp_hash).not.toContain(inbox.lastOtp());
    expect(row.left_s).toBeGreaterThan(290);
    expect(row.left_s).toBeLessThanOrEqual(300);
  });

  it("generates different codes (not a fixed or sequential value)", async () => {
    const codes = new Set();
    for (let i = 0; i < 4; i++) {
      await pool.query("DELETE FROM password_resets");
      await forgot("maya@example.com");
      codes.add(inbox.lastOtp());
    }
    expect(codes.size).toBeGreaterThan(1);
  });

  it("validates the email and rejects unknown / disabled accounts", async () => {
    expect((await forgot("not-an-email")).status).toBe(422);
    expect(
      (await request(app).post("/users/forgot-password").send({})).status,
    ).toBe(422);
    const unknown = await forgot("nobody@example.com");
    expect(unknown.status).toBe(404);
    expect(unknown.body.message).toMatch(/No account/);
    await pool.query(
      "UPDATE users SET is_active = 0 WHERE email = 'maya@example.com'",
    );
    expect((await forgot("maya@example.com")).status).toBe(404);
    expect(inbox.sent).toHaveLength(0);
  });

  it("can hide whether an email exists (PASSWORD_RESET_HIDE_UNKNOWN_EMAILS=true)", async () => {
    process.env.PASSWORD_RESET_HIDE_UNKNOWN_EMAILS = "true";
    try {
      const hidden = makeApp({ transporter: inbox.transporter });
      const res = await request(hidden)
        .post("/users/forgot-password")
        .send({ email: "nobody@example.com" });
      expect(res.status).toBe(200);
      expect(res.body.expiresInSeconds).toBe(300);
      expect(inbox.sent).toHaveLength(0);
    } finally {
      delete process.env.PASSWORD_RESET_HIDE_UNKNOWN_EMAILS;
    }
  });

  it("answers 503 when no email account is configured", async () => {
    const saved = {
      u: process.env.EMAIL_USER,
      p: process.env.EMAIL_APP_PASSWORD,
    };
    process.env.EMAIL_USER = "";
    process.env.EMAIL_APP_PASSWORD = "";
    try {
      const res = await request(makeApp())
        .post("/users/forgot-password")
        .send({ email: "maya@example.com" });
      expect(res.status).toBe(503);
      expect(res.body.message).toMatch(/not available|configured/i);
    } finally {
      process.env.EMAIL_USER = saved.u;
      process.env.EMAIL_APP_PASSWORD = saved.p;
    }
  });

  it("reports 502 and leaves NO usable code when the SMTP server rejects the message", async () => {
    const broken = makeInbox({
      failWith: Object.assign(new Error("Invalid login"), {
        code: "EAUTH",
        responseCode: 535,
      }),
    });
    const res = await request(makeApp({ transporter: broken.transporter }))
      .post("/users/forgot-password")
      .send({ email: "maya@example.com" });
    expect(res.status).toBe(502);
    expect(res.body.message).toMatch(/could not send/i);
    expect(res.body.message).not.toMatch(/Invalid login|535/); // no SMTP internals leaked
    const [[row]] = await pool.query(
      "SELECT COUNT(*) AS n FROM password_resets WHERE consumed_at IS NULL",
    );
    expect(row.n).toBe(0);
  });
});

describe("Step 2 - verify the OTP (expiry, wrong codes, brute force)", () => {
  it("accepts the right code and returns a one-time reset token", async () => {
    await forgot("maya@example.com");
    const res = await verify("maya@example.com", inbox.lastOtp());
    expect(res.status).toBe(200);
    expect(res.body.resetToken).toMatch(/^[a-f0-9]{64}$/);
    expect(res.body.expiresInSeconds).toBe(600);
  });

  it("rejects an incorrect code and tells how many attempts are left", async () => {
    await forgot("maya@example.com");
    const res = await verify("maya@example.com", wrongOtp(inbox.lastOtp()));
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ code: "OTP_INCORRECT", attemptsLeft: 4 });
    expect((await verify("maya@example.com", "12345")).status).toBe(422); // not 6 digits
    expect((await verify("maya@example.com", "abcdef")).status).toBe(422);
  });

  it("locks the OTP after 5 wrong attempts, even if the right code is then entered", async () => {
    await forgot("maya@example.com");
    const good = inbox.lastOtp();
    let last;
    for (let i = 0; i < 5; i++)
      last = await verify("maya@example.com", wrongOtp(good));
    expect(last.status).toBe(429);
    expect(last.body.code).toBe("OTP_LOCKED");
    const afterLock = await verify("maya@example.com", good);
    expect(afterLock.status).toBe(400);
    expect(afterLock.body.code).toBe("NO_ACTIVE_OTP");
  });

  it("REJECTS an expired code (server-side clock, not the browser)", async () => {
    await forgot("maya@example.com");
    await backdate("expires_at", 301); // pretend 5 minutes passed
    const res = await verify("maya@example.com", inbox.lastOtp());
    expect(res.status).toBe(410);
    expect(res.body.code).toBe("OTP_EXPIRED");
  });

  it("still accepts the code just before it expires", async () => {
    await forgot("maya@example.com");
    await backdate("expires_at", 250);
    expect((await verify("maya@example.com", inbox.lastOtp())).status).toBe(
      200,
    );
  });

  it("does not let the same OTP be used twice", async () => {
    await forgot("maya@example.com");
    const otp = inbox.lastOtp();
    expect((await verify("maya@example.com", otp)).status).toBe(200);
    expect((await verify("maya@example.com", otp)).status).toBe(400);
  });

  it("does not accept an OTP that belongs to another account", async () => {
    await registerUser(app, "omar01", "omar@example.com");
    await forgot("omar@example.com");
    const omarsCode = inbox.lastOtp();
    await forgot("maya@example.com");
    const res = await verify(
      "maya@example.com",
      omarsCode === inbox.lastOtp() ? wrongOtp(omarsCode) : omarsCode,
    );
    expect(res.status).toBe(400);
  });

  it("is rejected when no code was ever requested", async () => {
    expect((await verify("maya@example.com", "123456")).status).toBe(400);
    expect((await verify("nobody@example.com", "123456")).status).toBe(400);
  });
});

describe("Resend OTP", () => {
  it("enforces the 60 second cooldown, then sends a NEW code and restarts the timer", async () => {
    await forgot("maya@example.com");
    const first = inbox.lastOtp();
    const tooSoon = await forgot(
      "maya@example.com",
      "/users/forgot-password/resend",
    );
    expect(tooSoon.status).toBe(429);
    expect(tooSoon.body).toMatchObject({ code: "RESEND_COOLDOWN" });
    expect(tooSoon.body.retryAfterSeconds).toBeGreaterThan(50);
    expect(inbox.sent).toHaveLength(1);

    await backdate("created_at", 61);
    await backdate("expires_at", 200); // the first code was close to expiry
    const again = await forgot(
      "maya@example.com",
      "/users/forgot-password/resend",
    );
    expect(again.status).toBe(200);
    expect(again.body.expiresInSeconds).toBe(300); // timer reset
    expect(inbox.sent).toHaveLength(2);
    const [[row]] = await pool.query(
      "SELECT TIMESTAMPDIFF(SECOND, NOW(), MAX(expires_at)) AS s FROM password_resets WHERE consumed_at IS NULL",
    );
    expect(row.s).toBeGreaterThan(290);

    // the OLD code no longer works, the new one does
    const second = inbox.lastOtp();
    if (second !== first)
      expect((await verify("maya@example.com", first)).status).toBe(400);
    expect((await verify("maya@example.com", second)).status).toBe(200);
  });

  it("limits how many codes can be requested per hour", async () => {
    for (let i = 0; i < 5; i++) {
      const res = await forgot("maya@example.com");
      expect(res.status).toBe(200);
      await backdate("created_at", 61);
    }
    const sixth = await forgot("maya@example.com");
    expect(sixth.status).toBe(429);
    expect(sixth.body.code).toBe("TOO_MANY_REQUESTS");
    expect(inbox.sent).toHaveLength(5);
  });
});

describe("Step 3 - change the password (cannot be bypassed)", () => {
  const getResetToken = async (email = "maya@example.com") => {
    await forgot(email);
    return (await verify(email, inbox.lastOtp())).body.resetToken;
  };

  it("full flow: new password is bcrypt-hashed in the DB, old password stops working, new one logs in", async () => {
    const oldToken = (
      await request(app)
        .post("/users/login")
        .send({ credential: "maya01", password: "Password1" })
    ).body.token;
    expect(
      (await request(app).get("/carts").set(bearer(oldToken))).status,
    ).toBe(200);
    await new Promise((r) => setTimeout(r, 1100)); // tokens are timestamped in whole seconds

    const token = await getResetToken();
    const res = await reset("maya@example.com", token);
    expect(res.status).toBe(200);

    const [[user]] = await pool.query(
      "SELECT password, password_changed_at FROM users WHERE email = 'maya@example.com'",
    );
    expect(user.password).toMatch(/^\$2[aby]\$/);
    expect(user.password).not.toContain(NEW_PASSWORD);
    expect(await bcrypt.compare(NEW_PASSWORD, user.password)).toBe(true);
    expect(user.password_changed_at).not.toBeNull();

    expect(
      (
        await request(app)
          .post("/users/login")
          .send({ credential: "maya01", password: "Password1" })
      ).status,
    ).toBe(401);
    const login = await request(app)
      .post("/users/login")
      .send({ credential: "maya@example.com", password: NEW_PASSWORD });
    expect(login.status).toBe(200);
    expect(
      (await request(app).get("/carts").set(bearer(login.body.token))).status,
    ).toBe(200);
    // sessions that existed before the reset are logged out
    expect(
      (await request(app).get("/carts").set(bearer(oldToken))).status,
    ).toBe(403);

    // a confirmation e-mail was sent
    expect(inbox.sent.at(-1).subject).toMatch(/password was changed/i);
  });

  it("cannot be called directly without verifying an OTP first", async () => {
    await forgot("maya@example.com"); // OTP issued but NOT verified
    const forged = "a".repeat(64);
    expect((await reset("maya@example.com", forged)).status).toBe(400);
    expect(
      (
        await request(app)
          .post("/users/reset-password")
          .send({ email: "maya@example.com", newPassword: NEW_PASSWORD })
      ).status,
    ).toBe(422);
    expect(
      (
        await request(app).post("/users/reset-password").send({
          email: "maya@example.com",
          resetToken: "x",
          newPassword: NEW_PASSWORD,
        })
      ).status,
    ).toBe(422);
    const [[user]] = await pool.query(
      "SELECT password FROM users WHERE email = 'maya@example.com'",
    );
    expect(await bcrypt.compare("Password1", user.password)).toBe(true); // untouched
  });

  it("the reset token is single-use", async () => {
    const token = await getResetToken();
    expect((await reset("maya@example.com", token)).status).toBe(200);
    const replay = await reset("maya@example.com", token, "Another456");
    expect(replay.status).toBe(400);
    expect(replay.body.code).toBe("RESET_SESSION_INVALID");
  });

  it("a token from one account cannot reset another account's password", async () => {
    await registerUser(app, "omar01", "omar@example.com");
    const mayasToken = await getResetToken("maya@example.com");
    expect((await reset("omar@example.com", mayasToken)).status).toBe(400);
    expect(
      (
        await request(app)
          .post("/users/login")
          .send({ credential: "omar01", password: "Password1" })
      ).status,
    ).toBe(200);
  });

  it("the reset token expires after 10 minutes", async () => {
    const token = await getResetToken();
    await backdate("reset_token_expires_at", 601);
    expect((await reset("maya@example.com", token)).status).toBe(400);
  });

  it("requesting a new code invalidates a reset token that was already issued", async () => {
    const token = await getResetToken();
    await backdate("created_at", 61);
    await forgot("maya@example.com", "/users/forgot-password/resend");
    expect((await reset("maya@example.com", token)).status).toBe(400);
  });

  it("enforces the same password rules as registration", async () => {
    const token = await getResetToken();
    for (const bad of [
      "short1A",
      "alllowercase1",
      "NoNumbersHere",
      "ThisPasswordIsWayTooLong123",
    ]) {
      expect((await reset("maya@example.com", token, bad)).status).toBe(422);
    }
    // the token survives a validation error and still works with a valid password
    expect((await reset("maya@example.com", token, "Valid1234")).status).toBe(
      200,
    );
  });

  it("a Google-only account (no password) can also set one", async () => {
    await pool.query(
      "UPDATE users SET password = NULL WHERE email = 'maya@example.com'",
    );
    const token = await getResetToken();
    expect((await reset("maya@example.com", token)).status).toBe(200);
    expect(
      (
        await request(app)
          .post("/users/login")
          .send({ credential: "maya01", password: NEW_PASSWORD })
      ).status,
    ).toBe(200);
  });
});

describe("Rate limiting by IP", () => {
  it("returns 429 after too many requests from one address (limiter is active outside tests)", async () => {
    process.env.NODE_ENV = "production-like";
    try {
      const limited = makeApp({ transporter: inbox.transporter });
      let status = 0;
      for (let i = 0; i < 12; i++)
        status = (
          await request(limited)
            .post("/users/forgot-password/verify")
            .send({ email: "maya@example.com", otp: "123456" })
        ).status;
      expect(status).not.toBe(429); // verify allows 30
      for (let i = 0; i < 12; i++)
        status = (
          await request(limited)
            .post("/users/forgot-password")
            .send({ email: "nobody@example.com" })
        ).status;
      expect(status).toBe(429);
    } finally {
      process.env.NODE_ENV = "test";
    }
  });
});
