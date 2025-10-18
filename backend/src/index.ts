import express from "express";
import bodyParser from "body-parser";
import dotenv from "dotenv";
import { initElastic } from "./elasticsearch";
import { startImapSync } from "./imapSync";
import { classifyEmailHandler } from "./classifier";
import { triggerWebhook } from "./webhook";

dotenv.config();
const app = express();
app.use(bodyParser.json());

const PORT = process.env.PORT || 3000;

async function start() {
  await initElastic();
  // start IMAP sync (non-blocking)
  startImapSync().catch(err=>console.error("IMAP sync error:", err));

  app.post("/classify", async (req, res) => {
    const email = req.body;
    const label = await classifyEmailHandler(email);
    if(label === "Interested") {
      // Slack + webhook
      await triggerWebhook(process.env.INTERESTED_WEBHOOK || "", email);
    }
    res.json({ label });
  });

  // simple search proxy to ES
  app.get("/search", async (req, res) => {
    const q = req.query.q as string || "";
    const folder = req.query.folder as string || undefined;
    const account = req.query.account as string || undefined;
    const es = await import("./elasticsearch");
    const results = await es.searchEmails(q, folder, account);
    res.json(results);
  });

  app.listen(PORT, ()=>console.log(`Server running on http://localhost:${PORT}`));
}

start().catch(err=>console.error(err));
