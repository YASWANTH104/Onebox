/**
 * Minimal IMAP real-time sync using imapflow.
 * - Connects to two IMAP accounts using env vars
 * - Fetches last 30 days of emails on startup
 * - Listens for 'exists' and 'message' events via IDLE
 */
import { ImapFlow } from 'imapflow';
import dotenv from 'dotenv';
import { indexEmail } from './elasticsearch';
import { classifyEmailHandler } from './classifier';
import { triggerSlack } from './webhook';
dotenv.config();

type AccountConfig = {
  host?: string; port?: number; secure?: boolean; auth: { user:string; pass:string }
};

function makeClientFromEnv(prefix: string) {
  const host = process.env[`${prefix}_HOST`];
  if(!host) return null;
  return new ImapFlow({
    host,
    port: parseInt(process.env[`${prefix}_PORT`] || "993"),
    secure: true,
    auth: {
      user: process.env[`${prefix}_USER`] || "",
      pass: process.env[`${prefix}_PASS`] || ""
    }
  });
}

export async function startImapSync() {
  const clients = [];
  const c1 = makeClientFromEnv('IMAP_ACCOUNT_1');
  const c2 = makeClientFromEnv('IMAP_ACCOUNT_2');
  if(c1) clients.push({client:c1, account: process.env.IMAP_ACCOUNT_1_USER});
  if(c2) clients.push({client:c2, account: process.env.IMAP_ACCOUNT_2_USER});
  if(clients.length===0) {
    console.warn('No IMAP accounts configured. Set IMAP_ACCOUNT_1_* and IMAP_ACCOUNT_2_* in env.');
    return;
  }

  for(const {client, account} of clients) {
    client.on('error', err => console.error('IMAP error', err));
    await client.connect();
    console.log('Connected IMAP', account);

    // list mailboxes and start sync on INBOX
    const mailbox = await client.getMailboxLock('INBOX');
    try {
      // fetch last 30 days
      const now = Date.now();
      const since = new Date(now - 30*24*60*60*1000);
      for await (const message of client.fetch({ since }, { envelope: true, flags: true, source: true, internalDate: true, bodyStructure: true })) {
        const body = message.source?.toString() || '';
        const doc = {
          subject: message.envelope?.subject || '',
          from: (message.envelope?.from || []).map(f=>f.address).join(','),
          to: (message.envelope?.to || []).map(f=>f.address).join(','),
          date: message.internalDate,
          body,
          folder: 'INBOX',
          account
        };
        await indexEmail(doc);
        const label = await classifyEmailHandler(doc);
        if(label === 'Interested') {
          await triggerSlack(process.env.SLACK_WEBHOOK_URL || "", doc);
        }
      }
    } finally {
      mailbox.release();
    }

    // IDLE real-time listening
    client.on('exists', async (seq) => {
      try {
        // fetch newest message
        const seqRange = `${seq}:${seq}`;
        for await (const message of client.fetch({ seq: seq }, { envelope: true, source: true, internalDate: true })) {
          const body = message.source?.toString() || '';
          const doc = {
            subject: message.envelope?.subject || '',
            from: (message.envelope?.from || []).map(f=>f.address).join(','),
            to: (message.envelope?.to || []).map(f=>f.address).join(','),
            date: message.internalDate,
            body,
            folder: 'INBOX',
            account
          };
          await indexEmail(doc);
          const label = await classifyEmailHandler(doc);
          if(label === 'Interested') {
            await triggerSlack(process.env.SLACK_WEBHOOK_URL || "", doc);
          }
        }
      } catch(err) {
        console.error('Error fetching new message', err);
      }
    });

    // keep client alive (imapflow uses IDLE automatically)
  }
}
