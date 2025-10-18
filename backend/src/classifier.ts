/**
 * Simple AI classifier with optional OpenAI fallback (if OPENAI_API_KEY set).
 * The local rules are keyword-based to keep the project runnable offline for evaluation.
 */
import dotenv from 'dotenv';
import fetch from 'node-fetch';
dotenv.config();

export async function classifyEmailHandler(email: any): Promise<string> {
  const text = (email.subject || '') + '\n' + (email.body || '') + '\n' + (email.from || '');
  const lower = text.toLowerCase();

  // Simple keyword rules
  if(/unsubscribe|viagra|winner|free money|lottery/.test(lower)) return 'Spam';
  if(/out of office|out of the office|vacation|auto(reply| response)/.test(lower)) return 'Out of Office';
  if(/interested|sounds good|i am interested|count me in|keen/.test(lower)) return 'Interested';
  if(/schedule|when will|available|book|interview|call|meeting/.test(lower)) return 'Meeting Booked';
  if(/not interested|no thanks|not keen|unfortunately/.test(lower)) return 'Not Interested';

  // If OPENAI_API_KEY is provided, call OpenAI for better classification
  const key = process.env.OPENAI_API_KEY;
  if(key) {
    try {
      const prompt = `Classify the following email into one of: Interested, Meeting Booked, Not Interested, Spam, Out of Office.\nEmail:\n${text}\nAnswer with only the label.`;
      const resp = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type":"application/json",
          "Authorization":"Bearer " + key
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [{ role: "user", content: prompt }],
          max_tokens: 10
        })
      });
      const j = await resp.json();
      const reply = j?.choices?.[0]?.message?.content || '';
      const label = reply.split(/\s|\n/)[0].trim();
      if(label) return label;
    } catch(err) {
      console.warn("OpenAI classify failed:", err);
    }
  }

  // default
  return 'Not Interested';
}
