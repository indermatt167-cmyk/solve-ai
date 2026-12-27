# Solve AI

A mobile-first tech-help guide with local problem triage, a multilingual AI chat, official device-recovery resources, cyber-safety links, and a lightweight security checklist.

## Features

- **Problem solver:** local keyword matching suggests a safe next step without transmitting or storing the question.
- **AI chat:** a Netlify Function securely calls the OpenAI Responses API and supports English, Hindi, and Punjabi. The API key stays on the server.
- **iPhone and Android recovery:** direct links to Apple Support and Google Android Help. Solve AI is independent and is not affiliated with either company.
- **Cyber Safety Center:** resources from the FTC, CISA, and Google.
- **Privacy checklist:** an interactive progress indicator that lasts only for the current page view.
- **Responsive and accessible:** mobile navigation, semantic landmarks, keyboard support, reduced-motion handling, and responsive layouts for modern iPhone Safari and Android browsers.

## Run locally

The local problem solver and other static features work by opening `index.html` or serving this directory with any static HTTP server. To test the AI chat locally, install the Netlify CLI and run `netlify dev` after configuring the environment variables below.

## Deploy to Netlify

Connect the repository to Netlify and use the included `netlify.toml`. The publish directory is the repository root and the function is in `netlify/functions/chat.js`. No build command is required. Set `OPENAI_API_KEY` in the Netlify site's environment variables; optionally set `OPENAI_MODEL` to choose another supported model (defaults to `gpt-4o-mini`). Never put the key in browser code or commit it to the repository. The chat sends messages to OpenAI to generate responses; the API request disables response storage, but do not share sensitive information.

## Privacy and limitations

The local problem solver and privacy checklist run in the browser. AI chat messages are sent through the Netlify Function to OpenAI and are not stored by this app. The assistant provides general information, not a substitute for official support or professional advice. Do not enter passwords, verification codes, or other sensitive information. External support links are provided for convenience; always verify the domain before sharing account details.

## Tests

Run the Netlify Function tests with `node --test test/chat.test.js`. The project has no runtime package dependencies.
