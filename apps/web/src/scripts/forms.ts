/**
 * The wishlist and feedback forms. Each one calls a single validated database function
 * (supabase/migrations/0008_website_forms.sql) with the public publishable key.
 */
const SUPABASE_URL = import.meta.env.PUBLIC_SUPABASE_URL as string | undefined;
const SUPABASE_KEY = import.meta.env.PUBLIC_SUPABASE_KEY as string | undefined;
const TIMEOUT_MS = 12_000;
const FALLBACK_ERROR = 'We couldn’t send this right now. Please try again, or email us using the address below.';

const text = (data: FormData, name: string) => String(data.get(name) ?? '').trim();

function toRequest(kind: string | undefined, data: FormData) {
  if (kind === 'wishlist') {
    return {
      rpc: 'join_waitlist',
      body: { p_email: text(data, 'email'), p_name: text(data, 'name'), p_interests: data.getAll('interests'), p_wish: text(data, 'wish') },
    };
  }
  return {
    rpc: 'submit_feedback',
    body: {
      p_category: text(data, 'category'),
      p_message: text(data, 'message'),
      p_rating: data.get('rating') ? Number(data.get('rating')) : null,
      p_email: text(data, 'email') || null,
    },
  };
}

/** Returns the first problem found, with the field to focus. */
function findProblem(form: HTMLFormElement): { field: HTMLElement; message: string } | null {
  const email = form.querySelector<HTMLInputElement>('input[name="email"]');
  const message = form.querySelector<HTMLTextAreaElement>('textarea[name="message"]');
  if (message && message.value.trim().length < 5) return { field: message, message: 'Write a few words first.' };
  if (email && (email.required || email.value.trim()) && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.value.trim())) {
    return { field: email, message: 'Enter a valid email address.' };
  }
  return null;
}

async function send(rpc: string, body: unknown): Promise<void> {
  if (!SUPABASE_URL || !SUPABASE_KEY) throw new Error(FALLBACK_ERROR);
  let response: Response;
  try {
    response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${rpc}`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new Error('We couldn’t reach CalNet. Check your connection and try again.');
  }
  if (response.ok) return;
  const error = (await response.json().catch(() => null)) as { code?: string; message?: string } | null;
  // Messages raised by our own functions are written for visitors; anything else is technical.
  const isOurs = error?.code === '22023' || error?.code === 'P0001';
  throw new Error(isOurs && error?.message ? error.message : FALLBACK_ERROR);
}

document.querySelectorAll<HTMLFormElement>('[data-site-form]').forEach((form) => {
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  const errorText = form.querySelector<HTMLElement>('[data-form-error]');
  const body = form.querySelector<HTMLElement>('[data-form-body]');
  const done = form.querySelector<HTMLElement>('[data-form-done]');
  const wishes = form.querySelector<HTMLFieldSetElement>('[data-wishes]');
  if (!button || !errorText || !body || !done) return;
  const buttonLabel = button.textContent;
  button.disabled = false;

  const showError = (message: string) => {
    errorText.textContent = message;
    errorText.hidden = message === '';
  };

  // Correcting a field clears its error straight away.
  form.addEventListener('input', (event) => {
    (event.target as HTMLElement).removeAttribute('aria-invalid');
    showError('');
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    showError('');
    form.querySelectorAll('[aria-invalid]').forEach((field) => field.removeAttribute('aria-invalid'));

    const problem = findProblem(form);
    if (problem) {
      problem.field.setAttribute('aria-invalid', 'true');
      problem.field.focus();
      showError(problem.message);
      return;
    }

    const data = new FormData(form);
    button.disabled = true;
    button.textContent = 'Sending…';
    try {
      // Only bots fill the hidden "website" field; they get the same answer, nothing is sent.
      if (!text(data, 'website')) {
        const { rpc, body } = toRequest(form.dataset.siteForm, data);
        await send(rpc, body);
      }
      body.hidden = true;
      // The chosen wishes stay visible, but can't be changed any more.
      if (wishes) wishes.disabled = true;
      done.hidden = false;
      done.focus();
    } catch (error) {
      showError(error instanceof Error ? error.message : FALLBACK_ERROR);
    } finally {
      button.disabled = false;
      button.textContent = buttonLabel;
    }
  });
});

/** On large screens the wishlist email sits under the heading; on smaller ones, after the tiles. */
function initWishlistLayout(): void {
  const slot = document.querySelector<HTMLElement>('[data-email-slot]');
  const block = document.querySelector<HTMLElement>('[data-email-block]');
  const form = block?.closest('form');
  if (!slot || !block || !form) return;
  const isLarge = window.matchMedia('(min-width: 1024px)');
  const place = () => (isLarge.matches ? slot : form).append(block);
  place();
  isLarge.addEventListener('change', place);
}

function initFeedback(): void {
  const dialog = document.querySelector<HTMLDialogElement>('[data-feedback]');
  const opener = document.querySelector<HTMLButtonElement>('[data-feedback-open]');
  const form = dialog?.querySelector('form');
  if (!dialog || !opener || !form) return;
  opener.hidden = false;

  const open = () => {
    if (dialog.open) return;
    const body = form.querySelector<HTMLElement>('[data-form-body]');
    const done = form.querySelector<HTMLElement>('[data-form-done]');
    if (body?.hidden && done) {
      // Sent last time: start a fresh one.
      form.reset();
      body.hidden = false;
      done.hidden = true;
    }
    dialog.showModal();
  };

  opener.addEventListener('click', open);
  dialog.querySelector('[data-feedback-close]')?.addEventListener('click', () => dialog.close());
  // A click on the dialog element itself, outside its box, is a click on the backdrop.
  dialog.addEventListener('mousedown', (event) => {
    const box = dialog.getBoundingClientRect();
    const isInside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
    if (event.target === dialog && !isInside) dialog.close();
  });
  document.querySelectorAll('a[href="#feedback"]').forEach((link) =>
    link.addEventListener('click', (event) => {
      event.preventDefault();
      open();
    }),
  );
  if (window.location.hash === '#feedback') open();
}

initWishlistLayout();
initFeedback();
