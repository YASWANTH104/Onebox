/**
 * Minimal RAG placeholder.
 * - Stores product+agenda in memory (or optionally in a file)
 * - If OPENAI_API_KEY is present uses embeddings + chat completions to craft reply.
 * - Otherwise uses templated replies based on keywords.
 */
import dotenv from 'dotenv';
import fetch from 'node-fetch';
dotenv.config();

const KB = [
  { id: 'product', text: 'I am applying for a job position. If the lead is interested, share the meeting booking link: https://cal.com/example' }
];

export async function suggestReply(emailText: string) {
  const key = process.env.OPENAI_API_KEY;
  if(key) {
    try {
      // Simple prompt with KB
      const prompt = `You are an assistant. Use the knowledge base to suggest a concise reply to this email. KB: ${KB.map(k=>k.text).join('\n')}\nEmail: ${emailText}\nReply:`;
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {'Content-Type':'application/json','Authorization':'Bearer ' + key},
        body: JSON.stringify({ model: 'gpt-4o-mini', messages: [{role:'user', content: prompt}], max_tokens:150 })
      });
      const j = await resp.json();
      return j?.choices?.[0]?.message?.content || '';
    } catch(err) {
      console.warn('OpenAI RAG failed', err);
    }
  }
  // fallback templated reply
  if(/shortlist|shortlisted|selected|interview/.test(emailText.toLowerCase())) {
    return "Thank you for shortlisting my profile! I'm available for a technical interview. You can book a slot here: https://cal.com/example";
  }
  return "Thanks for reaching out. I'm interested — please let me know next steps.";
}
