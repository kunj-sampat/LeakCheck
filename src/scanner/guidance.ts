import type { RuleId } from "./types";

interface RuleGuidance {
  ruleName: string;
  category: string;
  explanation: string;
  fixSteps: string[];
  copyFixCommand: string;
}

export const RULE_GUIDANCE: Record<RuleId, RuleGuidance> = {
  "aws-access-key": {
    ruleName: "AWS Access Key",
    category: "Cloud",
    explanation:
      "Anyone who finds an AWS key in your GitHub repository can spin up cloud servers or access S3 buckets and bill your account.",
    fixSteps: [
      "Move the key into a local .env file (AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY) instead of keeping it in source code.",
      "Add .env to your .gitignore file so Git never stages or commits it.",
      "Read it in code via process.env.AWS_ACCESS_KEY_ID (Node) or os.environ (Python).",
      "If this key was ever pushed to GitHub—even in an older commit—deactivate and delete it in AWS IAM and create a new one.",
    ],
    copyFixCommand: 'echo ".env" >> .gitignore && git rm --cached .env 2>/dev/null || true',
  },
  "github-token": {
    ruleName: "GitHub Personal Access Token",
    category: "Developer Tools",
    explanation:
      "A leaked GitHub token lets someone read private repositories, push commits as you, or modify repository settings.",
    fixSteps: [
      "Remove the token from your code and move it into a local .env file or environment variable.",
      "Confirm .env is listed in .gitignore before running git add or git commit.",
      "In GitHub Settings → Developer settings → Personal access tokens, revoke this token immediately and generate a new one if needed.",
    ],
    copyFixCommand: "git rm --cached .env && echo \".env\" >> .gitignore",
  },
  "google-api-key": {
    ruleName: "Google / Gemini API Key",
    category: "Cloud & AI",
    explanation:
      "Unrestricted Google or Gemini API keys committed to public repositories are scraped by bots and abused on your quota or billing account.",
    fixSteps: [
      "Move the key into a local .env file and ensure .env is listed in .gitignore.",
      "Load it via process.env.GOOGLE_API_KEY (server) or restrict referrer domains if used in a frontend app.",
      "In Google Cloud Console or Google AI Studio, delete or regenerate the key if it was already pushed.",
    ],
    copyFixCommand: 'echo "GOOGLE_API_KEY=" >> .env.example && echo ".env" >> .gitignore',
  },
  "stripe-key": {
    ruleName: "Stripe API / Webhook Key",
    category: "Payments",
    explanation:
      "A Stripe secret key (sk_live_/rk_live_) or webhook signing secret (whsec_) lets attackers issue refunds, read customer records, or forge payment webhooks.",
    fixSteps: [
      "Move the secret key or webhook secret to .env on your backend server—never place secret Stripe keys in frontend React/Vite code.",
      "Verify .env is in .gitignore and put only a placeholder in .env.example.",
      "If a live key was ever pushed to GitHub, roll the key immediately in your Stripe Dashboard under Developers → API keys.",
    ],
    copyFixCommand: 'echo "STRIPE_SECRET_KEY=" >> .env.example && echo ".env" >> .gitignore',
  },
  "ai-provider-key": {
    ruleName: "AI Provider API Key (OpenAI / Anthropic / Groq)",
    category: "AI APIs",
    explanation:
      "Leaked OpenAI, Anthropic, or Groq keys are targeted within seconds by automated bots to run free LLM inference on your credit balance.",
    fixSteps: [
      "Remove the key from source code and store it in your backend .env file.",
      "Never expose AI provider keys with VITE_ or NEXT_PUBLIC_ prefixes in browser code—proxy AI requests through a backend route.",
      "If already pushed, revoke the key immediately in the OpenAI, Anthropic, or Groq console and generate a replacement.",
    ],
    copyFixCommand: 'echo "OPENAI_API_KEY=" >> .env.example && echo ".env" >> .gitignore',
  },
  "slack-token": {
    ruleName: "Slack Token or Webhook URL",
    category: "Messaging",
    explanation:
      "A Slack bot/user token or incoming webhook URL allows anyone to post spam into your team workspace or read private channel messages.",
    fixSteps: [
      "Move the Slack token or webhook URL into .env and add .env to .gitignore.",
      "Reference process.env.SLACK_BOT_TOKEN or process.env.SLACK_WEBHOOK_URL from your server.",
      "If already pushed, regenerate the webhook URL or revoke the OAuth token in your Slack App dashboard.",
    ],
    copyFixCommand: 'echo "SLACK_WEBHOOK_URL=" >> .env.example && echo ".env" >> .gitignore',
  },
  "discord-token": {
    ruleName: "Discord Bot Token or Webhook URL",
    category: "Messaging",
    explanation:
      "Anyone with your Discord bot token can take over your bot across every server it has joined, or spam channels via an exposed webhook URL.",
    fixSteps: [
      "Remove the token or webhook URL from code and store it in a local .env file.",
      "Make sure .env is listed in .gitignore before committing.",
      "If already pushed, open the Discord Developer Portal → Bot → Reset Token (or delete and recreate the webhook).",
    ],
    copyFixCommand: 'echo "DISCORD_TOKEN=" >> .env.example && echo ".env" >> .gitignore',
  },
  "twilio-key": {
    ruleName: "Twilio API Key or Auth Token",
    category: "Communications",
    explanation:
      "Exposed Twilio credentials allow attackers to send SMS messages or place voice calls billed directly to your account.",
    fixSteps: [
      "Move TWILIO_ACCOUNT_SID, TWILIO_API_KEY, and TWILIO_AUTH_TOKEN into a local .env file.",
      "Verify .env is ignored by .gitignore.",
      "If pushed to GitHub, rotate your Auth Token or delete the API Key in the Twilio Console right away.",
    ],
    copyFixCommand: 'echo "TWILIO_AUTH_TOKEN=" >> .env.example && echo ".env" >> .gitignore',
  },
  "email-provider-key": {
    ruleName: "Email Provider Key (SendGrid / Mailgun)",
    category: "Email",
    explanation:
      "Attackers use leaked SendGrid or Mailgun keys to send phishing emails from your verified domain and exhaust your sending quota.",
    fixSteps: [
      "Move the API key to your backend .env file and ensure .env is in .gitignore.",
      "Load it from environment variables instead of hardcoding it in mail helpers.",
      "If already pushed, delete the key in SendGrid or Mailgun and issue a new key.",
    ],
    copyFixCommand: 'echo "SENDGRID_API_KEY=" >> .env.example && echo ".env" >> .gitignore',
  },
  "firebase-config": {
    ruleName: "Firebase Service Account / Admin Secret",
    category: "Backend & Auth",
    explanation:
      "Firebase Admin service-account credentials bypass Firestore/Auth security rules and grant full administrative access to your Firebase project.",
    fixSteps: [
      "Never commit serviceAccountKey.json or FIREBASE_PRIVATE_KEY to Git—add *serviceAccount*.json and .env to .gitignore.",
      "Store service-account secrets in your hosting provider's environment variables.",
      "If already pushed, revoke the private key in Google Cloud IAM → Service Accounts → Keys and generate a new JSON key.",
    ],
    copyFixCommand: 'echo "*serviceAccount*.json" >> .gitignore && echo ".env" >> .gitignore',
  },
  "supabase-key": {
    ruleName: "Supabase Service Role / Secret Key",
    category: "Database & Auth",
    explanation:
      "Unlike the public anon key, a Supabase service_role or sb_secret_ key bypasses Row Level Security (RLS) and can read or delete every table.",
    fixSteps: [
      "Keep Supabase service keys strictly on the backend in .env—never put them in frontend code.",
      "Verify .env is in .gitignore before pushing.",
      "If already pushed to GitHub, rotate your Supabase service key immediately in Project Settings → API.",
    ],
    copyFixCommand: 'echo "SUPABASE_SERVICE_ROLE_KEY=" >> .env.example && echo ".env" >> .gitignore',
  },
  "private-key": {
    ruleName: "Private / SSH Key",
    category: "Cryptography",
    explanation:
      "Private keys prove your server, SSH, or signing identity. Anyone who sees this key can impersonate your server or access protected hosts.",
    fixSteps: [
      "Remove the .pem, .key, or PuTTY key file from your repository and add *.pem, *.key, and *.ppk to .gitignore.",
      "Load signing keys from your deployment platform's secret manager instead of committing files.",
      "If already pushed, treat the key as compromised: generate a brand-new key pair and remove the old public key from servers.",
    ],
    copyFixCommand: 'printf "\\n*.pem\\n*.key\\n*.ppk\\n" >> .gitignore',
  },
  "database-url": {
    ruleName: "Database URL with Password",
    category: "Database",
    explanation:
      "This connection string contains a database username and password. Anyone who sees it can read, modify, or wipe your database.",
    fixSteps: [
      "Move the full connection URL into your local .env file (for example, DATABASE_URL=...) and add .env to .gitignore.",
      "Reference process.env.DATABASE_URL in your server code and keep only a fake placeholder in .env.example.",
      "If already pushed to GitHub, reset your database user's password immediately in your provider dashboard.",
    ],
    copyFixCommand: 'echo "DATABASE_URL=" >> .env.example && echo ".env" >> .gitignore',
  },
  "jwt-secret": {
    ruleName: "Hardcoded JWT / Session Secret",
    category: "Auth",
    explanation:
      "If someone knows your JWT or session signing secret, they can forge valid login cookies or admin tokens for any user.",
    fixSteps: [
      "Move the signing secret into .env (for example, JWT_SECRET=...) and add .env to .gitignore.",
      "Generate a long random secret locally and never commit default fallback strings like secret || 'dev-secret' for production.",
      "If already pushed, rotate the secret so forged tokens are rejected (existing users will simply sign in again).",
    ],
    copyFixCommand: 'node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"',
  },
  "hardcoded-password": {
    ruleName: "Hardcoded Password or Secret",
    category: "Credentials",
    explanation:
      "Writing a real password directly in source code or config files exposes it to anyone who views your repository or Git history.",
    fixSteps: [
      "Move the password into a local .env file and verify .env is listed in .gitignore.",
      "Read it at runtime from environment variables (process.env, import.meta.env, or os.environ).",
      "If already pushed to GitHub—even if you delete it now—change the password on that account or database.",
    ],
    copyFixCommand: 'echo ".env" >> .gitignore && git rm --cached .env 2>/dev/null || true',
  },
  "generic-high-entropy": {
    ruleName: "High-Entropy Secret Assignment",
    category: "Heuristic",
    explanation:
      "This looks like a random, high-entropy API key or secret token assigned directly in code rather than loaded from environment variables.",
    fixSteps: [
      "Check whether this string is a real API key, client secret, or signing token (if it's harmless test data, use an obvious placeholder).",
      "If it is real, move it into a local .env file, add .env to .gitignore, and read it via environment variables.",
      "If it was already pushed to GitHub, revoke and regenerate the credential at the service that issued it.",
    ],
    copyFixCommand: 'echo ".env" >> .gitignore',
  },
};
