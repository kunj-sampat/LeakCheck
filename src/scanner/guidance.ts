import type { RuleId } from "./types";

interface RuleGuidance {
  ruleName: string;
  explanation: string;
  fixSteps: string[];
}

export const RULE_GUIDANCE: Record<RuleId, RuleGuidance> = {
  "aws-access-key": {
    ruleName: "AWS Access Key",
    explanation:
      "Anyone who finds an AWS key in your GitHub repository can spin up cloud servers or access your S3 buckets and bill your account.",
    fixSteps: [
      "Move the key into a local .env file (for example, AWS_ACCESS_KEY_ID=...) instead of keeping it in source code.",
      "Add .env to your .gitignore file so Git never stages or commits it.",
      "Read the value in your app using an environment variable such as process.env.AWS_ACCESS_KEY_ID.",
      "If this key was ever pushed to GitHub—even in an older commit—log into AWS IAM, deactivate and delete it, and create a new key.",
    ],
  },
  "github-token": {
    ruleName: "GitHub Personal Access Token",
    explanation:
      "A leaked GitHub token lets someone read private repositories, push code as you, or modify your account settings.",
    fixSteps: [
      "Remove the token from your code and store it in a local .env file or your terminal environment.",
      "Confirm .env is listed in .gitignore before running git add or git commit.",
      "In GitHub Settings → Developer settings → Personal access tokens, revoke this token right away and generate a fresh one if you still need it.",
    ],
  },
  "google-api-key": {
    ruleName: "Google API Key",
    explanation:
      "Unrestricted Google API keys committed to public repositories can be abused by bots for Maps, Gemini, or Firebase quotas on your billing account.",
    fixSteps: [
      "Move the key to a local .env file and make sure .env is listed in .gitignore.",
      "Load it from environment variables (such as process.env.GOOGLE_API_KEY or import.meta.env.VITE_GOOGLE_API_KEY for public client keys).",
      "In Google Cloud Console, delete or regenerate the key if it was pushed, and add HTTP referrer or API restrictions.",
    ],
  },
  "private-key": {
    ruleName: "Private Key (PEM)",
    explanation:
      "Private keys prove your server or SSH identity. Sharing one in a repository gives anyone full access to whatever that key unlocks.",
    fixSteps: [
      "Delete the .pem or key block from your project folder (or move it outside the repository) and add *.pem / *.key to .gitignore.",
      "Store server keys in your hosting provider's secret manager (like Vercel Environment Variables) rather than committing files.",
      "If this key was ever pushed or shared, treat it as compromised: generate a brand-new key pair and remove the old public key from servers.",
    ],
  },
  "database-url": {
    ruleName: "Database URL with Password",
    explanation:
      "This connection string contains a database username and password. Anyone who sees it can read, change, or wipe your database.",
    fixSteps: [
      "Move the full connection URL into your .env file (for example, DATABASE_URL=...) and add .env to .gitignore.",
      "Reference process.env.DATABASE_URL in your backend code, and put a fake placeholder in .env.example for teammates.",
      "If this URL was already pushed to GitHub, change your database password immediately in your database provider dashboard.",
    ],
  },
  "hardcoded-password": {
    ruleName: "Hardcoded Password or Secret",
    explanation:
      "Writing a real password or secret directly in code or config files exposes it to anyone who views your repository or commit history.",
    fixSteps: [
      "Move the password into a local .env file and verify that .env is ignored by .gitignore.",
      "Read it at runtime from environment variables (process.env, import.meta.env, or os.environ).",
      "If this password was already pushed to GitHub—even if you delete it now—change the password on the service or database.",
    ],
  },
};
