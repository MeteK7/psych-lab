# Gemini API: data terms that bear on CS3 (checked 2026-12-14)

**Read:**
- `aistudio.google.com/docs/terms` (Gemini API Additional Terms, "Effective March 23, 2026"; `ai.google.dev/gemini-api/terms` redirects there);
- `aistudio.google.com/docs/logs-policy`.

**Read on 2026-12-16:** the abuse-monitoring page (`ai.google.dev/gemini-api/docs/usage-policies`) and the zero-data-retention page (`ai.google.dev/gemini-api/docs/zdr`). What they add is marked below.

**Paid tier** (our account, since 2026-11-30):
- **No training.** Google says it doesn't use paid prompts or responses to improve its products. Processing follows the Data Processing Addendum.
- **Abuse logging, which can't be turned off.** Google logs prompts and responses "for a limited period of time", only to detect policy violations, and for required legal disclosures. The terms give no duration. **Added 2026-12-16:** the abuse-monitoring page says 55 days, for prompts, context and output, and that authorised Google employees may read flagged content.
- **Developer logs.** These are on by default for projects created on or after 2026-10-26. Retention is up to 55 days by default (it can be set to 7, 14, 28 or 55), and logging can be switched off. Before any real text is sent, **logging must be confirmed off for our project.**
- **Where data goes.** It may be stored transiently or cached in any country where Google has facilities.
- **No zero-retention option** is mentioned in the terms. **Added 2026-12-16:** the zero-retention page sends anyone who needs guaranteed zero retention or an enterprise data agreement to Google Cloud (Vertex AI, now Gemini Enterprise Agent Platform).

**Free tier** (not to be used for CS3): content may be used to improve Google's products and may be read by human reviewers. Google says not to send personal information.

**Conditions for developers that matter here:**
- **Age.** API users must be 18 or over, and apps directed at, or likely to be used by, under-18s are not allowed.
- **Purpose.** The APIs are for "professional or business purposes, not for consumer use". This needs checking against how the platform is used.
- **Region.** In the EEA, Switzerland and the UK, only paid services may be offered to users.
- **Medical.** No use in clinical practice, and no medical advice.

**What this means for the note people see:**
- their words go to Google's Gemini to be understood and answered;
- Google doesn't use them to train its models;
- Google keeps them for a limited time to check for misuse;
- we keep nothing.
