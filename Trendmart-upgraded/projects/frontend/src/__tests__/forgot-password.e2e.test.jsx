/* global process */
// Drives the REAL forgot-password page (jsdom) against a running API whose SMTP server is the local dev mail sink.
// Skipped unless MAIL_SINK_FILE is set. How to run it is explained in IMPLEMENTATION_GUIDE.md (section "Automated test").
import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { routes } from '../routes/routes';
import { authService } from '../services/authService';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
window.scrollTo = () => {};
window.matchMedia =
  window.matchMedia ||
  ((q) => ({
    matches: false,
    media: q,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  }));

const OTP_FILE = process.env.MAIL_SINK_FILE;
const stamp = Date.now().toString(36).slice(-6);
const user = {
  username: `f${stamp}`,
  email: `f${stamp}@example.com`,
  password: 'Password1',
};
const mounted = [];

const settle = async (ms = 700) => {
  for (let i = 0; i < ms / 100; i++)
    await act(async () => {
      await new Promise((r) => setTimeout(r, 100));
    });
};
const type = async (el, value) => {
  const setter = Object.getOwnPropertyDescriptor(
    Object.getPrototypeOf(el),
    'value',
  ).set;
  await act(async () => {
    setter.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
};
const click = async (el) => {
  await act(async () => {
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
};
const submit = async (container) => {
  await act(async () => {
    container
      .querySelector('form')
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
  await settle();
};
const button = (container, text) =>
  [...container.querySelectorAll('button')].find((b) =>
    b.textContent.includes(text),
  );

const render = async (path) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted.push({ root, container });
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    );
  });
  await settle(300);
  return { container, router };
};

afterEach(async () => {
  for (const { root, container } of mounted.splice(0)) {
    await act(async () => root.unmount());
    container.remove();
  }
  vi.restoreAllMocks();
});

describe.skipIf(!OTP_FILE)(
  'Forgot password page, end to end (real API + real SMTP delivery to the dev sink)',
  () => {
    beforeAll(async () => {
      await authService.register(user);
      localStorage.removeItem('token');
    });

    it('login page links to it; unknown email shows an error', async () => {
      const login = await render('/login');
      expect(
        login.container.querySelector('a[href="/forgot-password"]')
          ?.textContent,
      ).toMatch(/Forgot password/);
      const { container } = await render('/forgot-password');
      await type(
        container.querySelector('input[type="email"]'),
        'nobody@nowhere.test',
      );
      await submit(container);
      expect(container.textContent).toContain('Forgot password?'); // still on step 1
      expect(container.textContent).not.toContain('Enter the code');
    });

    it('email -> OTP with live countdown -> wrong code -> resend cooldown -> new password -> login', async () => {
      const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
      if (fs.existsSync(OTP_FILE)) fs.unlinkSync(OTP_FILE);
      const { container, router } = await render('/forgot-password');

      // 1. email
      await type(container.querySelector('input[type="email"]'), user.email);
      await submit(container);
      expect(container.textContent).toContain('Enter the code');
      expect(container.textContent).toContain(`${user.email.slice(0, 2)}`); // masked address shown

      // 2. the e-mail really arrived (SMTP) and the timer counts down from the SERVER's 5:00
      await settle(500);
      const otp = fs.readFileSync(OTP_FILE, 'utf8').trim();
      expect(otp).toMatch(/^\d{6}$/);
      const clock = () =>
        container.querySelector('[role="timer"] strong')?.textContent;
      expect(clock()).toMatch(/^0[45]:\d\d$/);
      const first = clock();
      await settle(1300);
      expect(clock()).not.toBe(first); // it really ticks
      expect(button(container, 'Resend code in')).toBeTruthy();
      expect(button(container, 'Resend code in').disabled).toBe(true); // 60 s cooldown

      // 3. wrong code
      await type(
        container.querySelector('.fp-otp-input'),
        otp === '000000' ? '111111' : '000000',
      );
      await submit(container);
      expect(container.textContent).toMatch(/Incorrect code\. 4 attempts left/);

      // 4. right code -> password step
      await type(container.querySelector('.fp-otp-input'), otp);
      await submit(container);
      expect(container.textContent).toContain('Choose a new password');

      // 5. mismatching / weak passwords are blocked client-side, then a valid one is saved
      const [pw, confirm] = container.querySelectorAll(
        'input[type="password"]',
      );
      await type(pw, 'weak');
      await type(confirm, 'weak');
      await submit(container);
      expect(container.textContent).toContain('Choose a new password');
      await type(pw, 'Fresh12345');
      await type(confirm, 'Fresh12345');
      await submit(container);
      expect(container.textContent).toContain('Password changed');

      // 6. back to login, and the NEW password works while the old one does not
      await click(button(container, 'Back to login'));
      await settle(300);
      expect(router.state.location.pathname).toBe('/login');
      await expect(
        authService.login({ credential: user.email, password: 'Password1' }),
      ).rejects.toBeTruthy();
      const ok = await authService.login({
        credential: user.email,
        password: 'Fresh12345',
      });
      expect(ok.token).toBeTruthy();
      expect(errors.mock.calls.map((c) => String(c[0]).slice(0, 160))).toEqual(
        [],
      );
    });

    it('shows the expired state (disabled input + resend) once the countdown reaches zero', async () => {
      const real = Date.now;
      const { container } = await render('/forgot-password');
      // a second account so the cooldown of the previous test does not interfere
      const u2 = {
        username: `g${stamp}`,
        email: `g${stamp}@example.com`,
        password: 'Password1',
      };
      await authService.register(u2);
      localStorage.removeItem('token');
      await type(container.querySelector('input[type="email"]'), u2.email);
      await submit(container);
      expect(container.textContent).toContain('Enter the code');
      vi.spyOn(Date, 'now').mockImplementation(() => real() + 301 * 1000); // five minutes later
      await settle(600);
      expect(container.textContent).toContain('This code has expired.');
      expect(container.querySelector('.fp-otp-input').disabled).toBe(true);
      expect(button(container, 'Verify code').disabled).toBe(true);
      expect(button(container, 'Resend code').disabled).toBe(false); // cooldown (60 s) is over as well
    });
  },
);
