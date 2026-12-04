import type { GroupId } from './types.js';

/** One thing Eiko knows how to recognise. `deps` match package.json dependency names
 *  (a trailing `*` matches a scope prefix); `files` match project paths. */
export interface CatalogEntry {
  id: string;
  name: string;
  group: Exclude<GroupId, 'context'>;
  kind: string;
  note: string;
  logo?: string;
  color: string;
  deps?: string[];
  files?: RegExp[];
  /** Words to look for in requirements.txt / pyproject.toml. */
  py?: string[];
  /** A config file (not just a dependency) means the tool is configured, not merely installed. */
  configFiles?: RegExp[];
}

const GRAY = '96,112,120';

export const CATALOG: CatalogEntry[] = [
  // ---- Build: frameworks and UI
  { id: 'nextjs', name: 'Next.js', group: 'build', kind: 'App framework', note: 'React framework with routing, server rendering and API routes.', logo: 'nextdotjs', color: GRAY, deps: ['next'], configFiles: [/^next\.config\.(js|mjs|ts|cjs)$/] },
  { id: 'react', name: 'React', group: 'build', kind: 'UI framework', note: 'Builds the user interface from components.', logo: 'react', color: '20,158,202', deps: ['react'] },
  { id: 'vue', name: 'Vue', group: 'build', kind: 'UI framework', note: 'Builds the user interface from components.', logo: 'vuedotjs', color: '66,184,131', deps: ['vue'] },
  { id: 'nuxt', name: 'Nuxt', group: 'build', kind: 'App framework', note: 'Vue framework with routing and server rendering.', logo: 'nuxtdotjs', color: '0,200,120', deps: ['nuxt'], configFiles: [/^nuxt\.config\.(js|ts|mjs)$/] },
  { id: 'svelte', name: 'Svelte', group: 'build', kind: 'UI framework', note: 'Compiles components into small, fast JavaScript.', logo: 'svelte', color: '255,62,0', deps: ['svelte', '@sveltejs/kit'], configFiles: [/^svelte\.config\.(js|ts|mjs)$/] },
  { id: 'angular', name: 'Angular', group: 'build', kind: 'App framework', note: 'Full application framework from Google.', logo: 'angular', color: '221,0,49', deps: ['@angular/core'], configFiles: [/^angular\.json$/] },
  { id: 'astro', name: 'Astro', group: 'build', kind: 'Site framework', note: 'Content-first site framework.', logo: 'astro', color: '188,82,238', deps: ['astro'], configFiles: [/^astro\.config\.(mjs|ts|js)$/] },
  { id: 'remix', name: 'Remix', group: 'build', kind: 'App framework', note: 'React framework built on web standards.', logo: 'remix', color: GRAY, deps: ['@remix-run/*', '@react-router/*'] },
  { id: 'solid', name: 'Solid', group: 'build', kind: 'UI framework', note: 'Reactive UI library.', logo: 'solid', color: '68,107,158', deps: ['solid-js'] },
  { id: 'expo', name: 'Expo', group: 'build', kind: 'Mobile framework', note: 'Builds React Native apps for iOS and Android.', logo: 'expo', color: GRAY, deps: ['expo'], configFiles: [/^app\.json$/, /^eas\.json$/] },
  { id: 'typescript', name: 'TypeScript', group: 'build', kind: 'Language', note: 'Typed JavaScript; catches mistakes before code runs.', logo: 'typescript', color: '49,120,198', deps: ['typescript'], configFiles: [/^tsconfig(\.[\w-]+)?\.json$/] },
  { id: 'vite', name: 'Vite', group: 'build', kind: 'Build tool', note: 'Runs the dev server and bundles the site.', logo: 'vite', color: '100,108,255', deps: ['vite'], configFiles: [/^vite\.config\.(js|ts|mjs|cjs)$/] },
  { id: 'webpack', name: 'webpack', group: 'build', kind: 'Build tool', note: 'Bundles the code for the browser.', logo: 'webpack', color: '141,214,249', deps: ['webpack'], configFiles: [/^webpack\.config\.(js|ts|cjs)$/] },
  { id: 'tailwind', name: 'Tailwind CSS', group: 'build', kind: 'Styling', note: 'Utility classes for styling.', logo: 'tailwindcss', color: '6,182,212', deps: ['tailwindcss', '@tailwindcss/*'], configFiles: [/^tailwind\.config\.(js|ts|cjs|mjs)$/] },
  { id: 'motion', name: 'Motion', group: 'build', kind: 'Animation', note: 'Animation library for React.', logo: 'motion', color: '214,165,0', deps: ['framer-motion', 'motion'] },
  { id: 'shadcn', name: 'shadcn/ui', group: 'build', kind: 'Components', note: 'Copy-in component collection built on Radix.', logo: 'shadcnui', color: GRAY, files: [/^components\.json$/] },
  { id: 'radix', name: 'Radix UI', group: 'build', kind: 'Components', note: 'Accessible, unstyled UI primitives.', logo: 'radixui', color: GRAY, deps: ['@radix-ui/*'] },
  { id: 'tanstack-query', name: 'TanStack Query', group: 'build', kind: 'Data fetching', note: 'Caches and syncs server data in the UI.', logo: 'reactquery', color: '255,65,84', deps: ['@tanstack/react-query', '@tanstack/vue-query'] },
  { id: 'redux', name: 'Redux', group: 'build', kind: 'State', note: 'Central store for app state.', logo: 'redux', color: '118,74,188', deps: ['redux', '@reduxjs/toolkit'] },
  { id: 'zustand', name: 'Zustand', group: 'build', kind: 'State', note: 'Small state store for React.', color: '140,110,80', deps: ['zustand'] },
  { id: 'zod', name: 'Zod', group: 'build', kind: 'Validation', note: 'Checks the shape of data at runtime.', logo: 'zod', color: '62,103,177', deps: ['zod'] },
  { id: 'trpc', name: 'tRPC', group: 'build', kind: 'API layer', note: 'Type-safe calls between client and server.', logo: 'trpc', color: '57,138,196', deps: ['@trpc/*'] },
  { id: 'express', name: 'Express', group: 'build', kind: 'Server', note: 'Node web server framework.', logo: 'express', color: GRAY, deps: ['express'] },
  { id: 'fastify', name: 'Fastify', group: 'build', kind: 'Server', note: 'Fast Node web server framework.', logo: 'fastify', color: GRAY, deps: ['fastify'] },
  { id: 'hono', name: 'Hono', group: 'build', kind: 'Server', note: 'Small web framework for edge and Node.', logo: 'hono', color: '225,92,43', deps: ['hono'] },
  { id: 'nestjs', name: 'NestJS', group: 'build', kind: 'Server', note: 'Structured Node server framework.', logo: 'nestjs', color: '224,35,78', deps: ['@nestjs/core'] },
  { id: 'prisma', name: 'Prisma', group: 'build', kind: 'Database ORM', note: 'Typed database client and migrations.', logo: 'prisma', color: GRAY, deps: ['prisma', '@prisma/client'], configFiles: [/(^|\/)schema\.prisma$/] },
  { id: 'drizzle', name: 'Drizzle', group: 'build', kind: 'Database ORM', note: 'Typed SQL query builder.', logo: 'drizzle', color: '160,200,40', deps: ['drizzle-orm'], configFiles: [/^drizzle\.config\.(ts|js)$/] },
  { id: 'eslint', name: 'ESLint', group: 'build', kind: 'Linting', note: 'Finds problems in code.', logo: 'eslint', color: '75,50,195', deps: ['eslint'], configFiles: [/^\.?eslint(rc)?(\.config)?\.(js|cjs|mjs|json|ts|yml|yaml)$/] },
  { id: 'prettier', name: 'Prettier', group: 'build', kind: 'Formatting', note: 'Formats code consistently.', logo: 'prettier', color: '220,160,0', deps: ['prettier'], configFiles: [/^\.prettierrc(\.\w+)?$/] },
  { id: 'biome', name: 'Biome', group: 'build', kind: 'Lint + format', note: 'Fast linter and formatter.', logo: 'biome', color: '96,165,250', deps: ['@biomejs/biome'], configFiles: [/^biome\.jsonc?$/] },
  { id: 'vitest', name: 'Vitest', group: 'build', kind: 'Testing', note: 'Unit test runner.', logo: 'vitest', color: '110,159,24', deps: ['vitest'] },
  { id: 'jest', name: 'Jest', group: 'build', kind: 'Testing', note: 'Unit test runner.', logo: 'jest', color: '194,19,22', deps: ['jest'] },
  { id: 'playwright', name: 'Playwright', group: 'build', kind: 'Testing', note: 'Browser tests for real user flows.', color: '45,173,90', deps: ['@playwright/test', 'playwright'], configFiles: [/^playwright\.config\.(ts|js)$/] },
  { id: 'storybook', name: 'Storybook', group: 'build', kind: 'Components', note: 'Workshop for building UI components in isolation.', logo: 'storybook', color: '255,71,133', deps: ['storybook', '@storybook/*'] },
  { id: 'python', name: 'Python', group: 'build', kind: 'Language', note: 'Python code in this project.', logo: 'python', color: '55,118,171', files: [/^(requirements\.txt|pyproject\.toml|setup\.py|Pipfile)$/] },
  { id: 'django', name: 'Django', group: 'build', kind: 'Server', note: 'Python web framework.', logo: 'django', color: '9,46,32', py: ['django'] },
  { id: 'fastapi', name: 'FastAPI', group: 'build', kind: 'Server', note: 'Python API framework.', logo: 'fastapi', color: '0,150,136', py: ['fastapi'] },
  { id: 'flask', name: 'Flask', group: 'build', kind: 'Server', note: 'Small Python web framework.', logo: 'flask', color: GRAY, py: ['flask'] },
  { id: 'go', name: 'Go', group: 'build', kind: 'Language', note: 'Go code in this project.', logo: 'go', color: '0,173,216', files: [/^go\.mod$/] },
  { id: 'rust', name: 'Rust', group: 'build', kind: 'Language', note: 'Rust code in this project.', logo: 'rust', color: GRAY, files: [/^Cargo\.toml$/] },

  // ---- Services: hosting, data, payments, AI
  { id: 'vercel', name: 'Vercel', group: 'services', kind: 'Hosting', note: 'Hosts and deploys the app.', logo: 'vercel', color: GRAY, deps: ['vercel'], files: [/^\.vercel\//], configFiles: [/^vercel\.json$/] },
  { id: 'vercel-analytics', name: 'Vercel Analytics', group: 'services', kind: 'Analytics', note: 'Page views and Core Web Vitals for the live site.', logo: 'chart', color: GRAY, deps: ['@vercel/analytics', '@vercel/speed-insights'] },
  { id: 'netlify', name: 'Netlify', group: 'services', kind: 'Hosting', note: 'Hosts and deploys the site.', logo: 'netlify', color: '0,173,159', configFiles: [/^netlify\.toml$/] },
  { id: 'cloudflare', name: 'Cloudflare', group: 'services', kind: 'Hosting', note: 'Workers, Pages or edge hosting.', logo: 'cloudflare', color: '243,128,32', deps: ['wrangler'], configFiles: [/^wrangler\.(toml|jsonc?)$/] },
  { id: 'flyio', name: 'Fly.io', group: 'services', kind: 'Hosting', note: 'Runs app servers close to users.', logo: 'flydotio', color: '124,58,237', configFiles: [/^fly\.toml$/] },
  { id: 'render', name: 'Render', group: 'services', kind: 'Hosting', note: 'Hosts web services and databases.', logo: 'render', color: GRAY, configFiles: [/^render\.yaml$/] },
  { id: 'railway', name: 'Railway', group: 'services', kind: 'Hosting', note: 'Hosts services and databases.', logo: 'railway', color: GRAY, configFiles: [/^railway\.(json|toml)$/] },
  { id: 'docker', name: 'Docker', group: 'services', kind: 'Containers', note: 'Packages the app into containers.', logo: 'docker', color: '36,150,237', configFiles: [/(^|\/)Dockerfile$/, /^docker-compose\.ya?ml$/, /^compose\.ya?ml$/] },
  { id: 'github-actions', name: 'GitHub Actions', group: 'services', kind: 'CI/CD', note: 'Runs checks and deploys on every push.', logo: 'githubactions', color: '32,136,255', configFiles: [/^\.github\/workflows\/[^/]+\.ya?ml$/] },
  { id: 'supabase', name: 'Supabase', group: 'services', kind: 'Database + auth', note: 'Postgres database, auth and storage.', logo: 'supabase', color: '62,207,142', deps: ['@supabase/supabase-js', '@supabase/ssr', 'supabase'], configFiles: [/^supabase\/config\.toml$/] },
  { id: 'firebase', name: 'Firebase', group: 'services', kind: 'Backend', note: 'Google backend: database, auth and hosting.', logo: 'firebase', color: '255,160,0', deps: ['firebase', 'firebase-admin'], configFiles: [/^firebase\.json$/] },
  { id: 'neon', name: 'Neon', group: 'services', kind: 'Database', note: 'Serverless Postgres.', color: '0,180,140', deps: ['@neondatabase/serverless'] },
  { id: 'postgres', name: 'PostgreSQL', group: 'services', kind: 'Database', note: 'Postgres database client.', logo: 'postgresql', color: '65,105,225', deps: ['pg', 'postgres'] },
  { id: 'mongodb', name: 'MongoDB', group: 'services', kind: 'Database', note: 'Document database.', logo: 'mongodb', color: '71,162,72', deps: ['mongodb', 'mongoose'] },
  { id: 'redis', name: 'Redis', group: 'services', kind: 'Cache', note: 'In-memory data store.', logo: 'redis', color: '220,56,45', deps: ['redis', 'ioredis', '@upstash/redis'] },
  { id: 'stripe', name: 'Stripe', group: 'services', kind: 'Payments', note: 'Takes payments and subscriptions.', logo: 'stripe', color: '99,91,255', deps: ['stripe', '@stripe/*'] },
  { id: 'openai', name: 'OpenAI', group: 'services', kind: 'AI API', note: 'Calls OpenAI models.', logo: 'openai', color: GRAY, deps: ['openai'], py: ['openai'] },
  { id: 'anthropic', name: 'Anthropic API', group: 'services', kind: 'AI API', note: 'Calls Claude models.', logo: 'anthropic', color: GRAY, deps: ['@anthropic-ai/sdk'], py: ['anthropic'] },
  { id: 'ai-sdk', name: 'AI SDK', group: 'services', kind: 'AI toolkit', note: 'Vercel AI SDK for model calls and streaming.', logo: 'vercel', color: GRAY, deps: ['ai', '@ai-sdk/*'] },
  { id: 'langchain', name: 'LangChain', group: 'services', kind: 'AI toolkit', note: 'Chains, agents and retrieval.', logo: 'langchain', color: '28,60,60', deps: ['langchain', '@langchain/*'], py: ['langchain'] },
  { id: 'resend', name: 'Resend', group: 'services', kind: 'Email', note: 'Sends transactional email.', logo: 'resend', color: GRAY, deps: ['resend'] },
  { id: 'sentry', name: 'Sentry', group: 'services', kind: 'Error tracking', note: 'Reports errors from production.', logo: 'sentry', color: '54,45,89', deps: ['@sentry/*'] },
  { id: 'posthog', name: 'PostHog', group: 'services', kind: 'Analytics', note: 'Product analytics and feature flags.', logo: 'posthog', color: '235,157,42', deps: ['posthog-js', 'posthog-node'] },
  { id: 'clerk', name: 'Clerk', group: 'services', kind: 'Auth', note: 'Sign-in and user management.', logo: 'clerk', color: '108,71,255', deps: ['@clerk/*'] },
  { id: 'authjs', name: 'Auth.js', group: 'services', kind: 'Auth', note: 'Sign-in for Next.js and other frameworks.', color: '160,80,220', deps: ['next-auth', '@auth/*'] },

  // ---- Agents: harnesses and agent config
  { id: 'claude-code', name: 'Claude Code', group: 'agents', kind: 'Coding agent', note: 'Anthropic\'s coding agent. Reads CLAUDE.md and .claude/ in this repo.', logo: 'claude', color: '217,119,87', files: [/^CLAUDE\.md$/, /^\.claude\//] },
  { id: 'cursor', name: 'Cursor', group: 'agents', kind: 'AI editor', note: 'AI code editor. Reads .cursor/ rules in this repo.', logo: 'cursor', color: GRAY, files: [/^\.cursor\//, /^\.cursorrules$/] },
  { id: 'codex', name: 'Codex', group: 'agents', kind: 'Coding agent', note: 'OpenAI\'s coding agent. Reads AGENTS.md.', logo: 'openai', color: GRAY, files: [/^\.codex\//] },
  { id: 'copilot', name: 'GitHub Copilot', group: 'agents', kind: 'Coding assistant', note: 'Reads .github/copilot-instructions.md.', logo: 'githubcopilot', color: GRAY, files: [/^\.github\/copilot-instructions\.md$/] },
  { id: 'windsurf', name: 'Windsurf', group: 'agents', kind: 'AI editor', note: 'AI code editor. Reads .windsurfrules.', logo: 'windsurf', color: '0,150,136', files: [/^\.windsurfrules$/, /^\.windsurf\//] },
  { id: 'gemini-cli', name: 'Gemini CLI', group: 'agents', kind: 'Coding agent', note: 'Google\'s coding agent. Reads GEMINI.md.', logo: 'googlegemini', color: '66,133,244', files: [/^GEMINI\.md$/, /^\.gemini\//] },
  { id: 'aider', name: 'Aider', group: 'agents', kind: 'Coding agent', note: 'Terminal pair programmer.', color: '20,140,90', files: [/^\.aider\.conf\.ya?ml$/] },
  { id: 'replit', name: 'Replit Agent', group: 'agents', kind: 'Coding agent', note: 'Replit workspace config.', logo: 'replit', color: '242,98,7', files: [/^\.replit$/, /^replit\.nix$/] },
];

/** Harness names a sync can report, mapped to the agent part they connect. */
export const HARNESS_PARTS: Record<string, string> = {
  'claude-code': 'claude-code', claude: 'claude-code', 'claude code': 'claude-code',
  cursor: 'cursor', codex: 'codex', windsurf: 'windsurf', copilot: 'copilot',
  'gemini-cli': 'gemini-cli', gemini: 'gemini-cli', aider: 'aider',
};

/** Docs agents read, in display order. */
export const CONTEXT_DOCS: { pattern: RegExp; kind: string; note: string }[] = [
  { pattern: /^AGENTS\.md$/, kind: 'Agent instructions', note: 'The shared instructions most coding agents read first.' },
  { pattern: /^CLAUDE\.md$/, kind: 'Claude Code memory', note: 'Loaded into every Claude Code session in this repo.' },
  { pattern: /^README\.md$/i, kind: 'Project readme', note: 'What the project is and how to run it.' },
  { pattern: /^GEMINI\.md$/, kind: 'Gemini instructions', note: 'Loaded by Gemini CLI.' },
  { pattern: /^\.cursorrules$/, kind: 'Cursor rules', note: 'Rules Cursor applies to this repo.' },
  { pattern: /^llms\.txt$/, kind: 'llms.txt', note: 'A map of the project written for language models.' },
  { pattern: /^(ARCHITECTURE|CONTRIBUTING|DESIGN|PRODUCT|VISION)\.md$/i, kind: 'Project doc', note: 'Top-level project document.' },
  { pattern: /^docs\/stack-map\.md$/, kind: 'Stack map', note: 'Eiko\'s map of tools and where each is configured.' },
];

export const STATUS_TEXT: Record<string, string> = {
  'in-source': 'In source · runtime not checked yet',
  configured: 'Configured · runtime not checked yet',
  present: 'In the repository',
  detected: 'Set up in this repo',
  connected: 'Connected through your harness',
};

