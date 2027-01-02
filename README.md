# StuckHere

### The AI predicted where readers would get stuck. Was it right?

StuckHere is an AI-powered technical guide testing platform that helps authors discover where real readers struggle with their instructions.

Instead of simply rewriting documentation with AI, StuckHere compares AI-predicted difficulties with actual reader experiences.

**Live Demo:** https://stuckhere.amplify.app

## The Problem

Technical guides often leave out important details:

- Missing prerequisites and software versions.
- Ambiguous commands or instructions.
- Unclear working directories.
- Missing expected outputs.
- Missing troubleshooting guidance.

An instruction may look correct to its author but still confuse someone following it for the first time.

## The Solution

StuckHere brings AI predictions and real reader feedback together.

Authors can analyse a guide, invite readers to test it privately, compare predictions with actual experiences, and make evidence-based improvements.

## Key Features

### 1. AI-Powered Guide Analysis
- Analyse technical instructions using Amazon Bedrock.
- Identify potential missing prerequisites and versions.
- Detect ambiguous actions and missing expected outputs.
- Highlight missing recovery instructions.
- Connect findings to exact text from the original guide.

### 2. Blind Reader Testing
- Generate private reader links.
- Let readers access the original guide without seeing AI predictions.
- Allow readers to mark individual steps as Done or Stuck.
- Collect optional comments about their experiences.

### 3. Evidence-Based Improvement
- Compare AI findings with actual reader comments.
- Identify difficulties the AI predicted correctly.
- Discover difficulties the AI initially missed.
- Separate supporting feedback from contrasting successful experiences.
- Generate improvement suggestions grounded in reader evidence.

### 4. Guide Versioning
- Save improved guide versions.
- Preserve previous versions.
- Compare changes across versions.
- Test updated instructions with new readers.

## How It Works

1. **Create:** The author provides a technical guide.
2. **Predict:** AI analyses the guide and identifies possible difficulties.
3. **Invite:** The author generates a private reader link.
4. **Test:** Readers follow the original guide and submit feedback.
5. **Compare:** StuckHere compares AI predictions with actual reader experiences.
6. **Improve:** AI generates evidence-based suggestions.
7. **Validate:** The author saves a new version and tests it again.

## Technology Stack

| Area | Technology |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript |
| Styling | Tailwind CSS |
| AI | Amazon Bedrock |
| AI Model | Amazon Nova 2 Lite (default configuration) |
| AWS Backend | AWS Amplify Gen 3 |
| Authentication | Amplify Gen 3 Auth |
| AI Integration | AWS SDK for JavaScript |
| Database | Amplify Gen 3 database integration |
| Markdown | React Markdown, remark-gfm |

## Architecture Overview

- Next.js provides the application interface and server-side API routes.
- AWS Amplify Gen 3 provides backend integration and authentication.
- Amazon Bedrock powers guide analysis and reader-feedback improvement.
- Database migrations manage guide persistence, versioning and reader testing.
- Private reader links connect readers to the appropriate guide version.

## Project Structure

```text
stuckhere/
├── migrations/
├── public/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── analyse/
│   │   │   └── feedback-insights/
│   │   ├── editor/
│   │   ├── guides/
│   │   ├── login/
│   │   ├── read/
│   │   └── page.tsx
│   ├── components/
│   │   ├── auth/
│   │   ├── dashboard/
│   │   ├── guide/
│   │   └── layout/
│   │       └── AppShell.tsx
│   ├── hooks/
│   └── lib/
├── amplify.jsonc
├── package.json
├── LICENSE
└── README.md
```

## Local Development

### Prerequisites

- Node.js and npm
- AWS CLI with Amplify Gen 3 support
- An AWS account
- Access to Amazon Bedrock and an enabled model
- Appropriate AWS credentials and permissions

### Installation

Clone the repository:

```bash
git clone https://github.com/AbiVarsanP/stuckhere.git
cd stuckhere
```

Install dependencies:

```bash
npm ci
```

### Environment Configuration

Create a `.env.local` file in the project root:

```env
AWS_REGION=us-east-1
BEDROCK_MODEL_ID=us.amazon.nova-2-lite-v1:0

AMPLIFY_BACKEND_URL=your_amplify_backend_url
AMPLIFY_BACKEND_PUBLISHABLE_KEY=your_amplify_backend_publishable_key
```

The AWS region and Bedrock model ID have application defaults.
The Amplify backend URL and publishable key must be configured.

Never commit `.env.local`, AWS credentials or private keys.

### Start the Local Environment

Start the configured Amplify Gen 3 local environment:

```bash
aws amplifygen3 local run
```

Use the frontend URL printed by the local environment to open the application.

### Quality Checks

```bash
npm run lint
npm run build
```

## Current Project Status

StuckHere has successfully deployed its core application to AWS Amplify.

The following workflows have been implemented and validated:

- AI-powered technical guide analysis using Amazon Bedrock.
- Private blind reader testing.
- Done/Stuck feedback and reader comments.
- Comparison of AI predictions with actual reader experiences.
- Evidence-based improvement suggestions.
- Immutable guide versioning and comparison.
- Reader retesting across guide versions.

Production end-to-end validation and final UI improvements are complete. Final repository checks and hackathon submission preparation remain.

## Vision

Make technical instructions more reliable by testing them against real reader experiences rather than relying only on the author's assumptions or AI predictions.

---

**Built for AWS Amplify Your Ideas Hackathon 2026–2027.**