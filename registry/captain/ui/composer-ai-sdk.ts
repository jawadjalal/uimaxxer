// uimaxxer · Composer adapter for the Vercel AI SDK, MIT. `fromChat(useChat())` wires status, send and stop.
import type { Attachment, ComposerMessage, ComposerOptions } from './composer-types';

/**
 * The part of the Vercel AI SDK's `useChat()` result the composer needs. Typed by shape, so this file has no
 * dependency on `ai` or `@ai-sdk/react`, and any chat hook with the same shape works.
 */
export interface ChatLike {
  status: 'submitted' | 'streaming' | 'ready' | 'error';
  sendMessage: (message: { text: string; files?: FilePart[] }, options?: { body?: object; headers?: Record<string, string> }) => unknown;
  stop: () => unknown;
}

/** The AI SDK's `FileUIPart`. */
export interface FilePart {
  type: 'file';
  mediaType: string;
  filename?: string;
  url: string;
}

const dataUrl = (f: File) => new Promise<string>((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(String(r.result)); r.onerror = () => rej(r.error); r.readAsDataURL(f);
});

/** Files become AI SDK file parts. Uploaded files keep their URL; local files go as data URLs. */
export async function toFileParts(attachments: Attachment[]): Promise<FilePart[]> {
  return Promise.all(attachments.map(async a => ({
    type: 'file' as const,
    mediaType: a.type || 'application/octet-stream',
    filename: a.name,
    url: a.url && !a.url.startsWith('blob:') ? a.url : a.file ? await dataUrl(a.file) : '',
  }))).then(parts => parts.filter(p => p.url));
}

export interface FromChatOptions {
  /** Extra request body per message. The model, the Captain settings and the mentions are always sent. */
  body?: (message: ComposerMessage) => object;
  headers?: Record<string, string>;
}

/**
 * Wire a composer to `useChat()`:
 *
 *   const chat = useChat();
 *   <Composer.Root {...fromChat(chat)} />
 *
 * Status, send and stop come from the chat. Each message goes out as text plus file parts, and the body carries
 * `{ model, captain, mentions }` for your route handler.
 */
export function fromChat(chat: ChatLike, o: FromChatOptions = {}): Pick<ComposerOptions, 'status' | 'onSubmit' | 'onStop'> {
  return {
    status: chat.status,
    onStop: () => { chat.stop(); },
    onSubmit: async (m: ComposerMessage) => {
      const files = m.attachments.length ? await toFileParts(m.attachments) : undefined;
      await chat.sendMessage({ text: m.text, files }, {
        headers: o.headers,
        body: { model: m.model, captain: m.captain, mentions: m.mentions, ...(o.body ? o.body(m) : {}) },
      });
    },
  };
}
