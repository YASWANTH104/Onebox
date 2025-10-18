import fetch from "node-fetch";
export async function triggerSlack(url: string, email: any) {
  if(!url) return;
  try {
    await fetch(url, {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify({ text: `New INTERESTED email from ${email.from}: ${email.subject}` })
    });
  } catch(err) {
    console.error("Slack webhook error", err);
  }
}

export async function triggerWebhook(url: string, email: any) {
  if(!url) return;
  try {
    await fetch(url, {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify({ event: "interested_email", email })
    });
  } catch(err) {
    console.error("trigger webhook error", err);
  }
}

export async function triggerWebhookSync(url: string, email: any) {
  return triggerWebhook(url,email);
}
