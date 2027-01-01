# Neural-Decider

> An AI-assisted reflection experiment built around choice-based scenarios

## 🎯 Overview

**Neural-Decider** presents short scenarios, generates reflections based on the choices you make, and shows visual summaries of your responses. It is an exploratory project, not a validated psychological assessment.

**Live Demo:** [decision-timer.vercel.app](https://decision-timer.vercel.app)

## 💡 Why Neural-Decider?

The experiment combines short scenarios, generated feedback, and charts:

- **Choice-Based Scenarios**: Make a choice in each short scenario
- **AI-Generated Reflections**: Google Generative AI generates feedback based on your choices
- **Visual Feedback**: View summaries of your responses in interactive charts

## 🚀 Features

- **Interactive Decision Making**: Present with engaging scenarios and choices
- **AI-Generated Feedback**: Google Generative AI responds to your choices
- **Visual Summaries**: Recharts displays response summaries
- **Responsive Design**: Works seamlessly on desktop and mobile devices
- **Instant Results**: Get AI-generated insights immediately after your choices

## 🛠️ Tech Stack

- **Frontend Framework**: React 19
- **Build Tool**: Vite 6
- **Language**: TypeScript
- **AI Integration**: Google Generative AI
- **Data Visualization**: Recharts
- **Styling**: HTML/CSS
- **Deployment**: Vercel

## Local development

Use Node.js 24.x and run `npm ci`. Copy `.env.example` to `.env.local` and fill in the required server-only credentials below. Run `vercel dev` with the Vercel CLI from the repository root for the quiz and the API together. Use `npm run dev` for frontend-only development. The chart works in frontend-only mode and the result screen reports that the AI reflection is unavailable.

Run `npm test` for the offline API tests, `npx tsc --noEmit` for type checking, and `npm run build` for the production frontend in `dist/`. Static preview (`npm run preview`) serves only that frontend.

## Vercel configuration

Use the Vite preset, repository root, Node.js 24.x, build command `npm run build`, and output directory `dist`. Vercel serves `api/analyze.ts` as a Node.js Function. Set these variables in Project Settings for Production and each Preview or Development environment where AI analysis is needed.

| Server variable | Value |
| --- | --- |
| `GEMINI_API_KEY` | A Gemini API key with access to `gemini-3-flash-preview` |
| `UPSTASH_REDIS_REST_URL` | The HTTPS REST endpoint of an Upstash Redis database |
| `UPSTASH_REDIS_REST_TOKEN` | The database's write-capable REST token |
| `GEMINI_DAILY_REQUEST_BUDGET` | Optional global limit per UTC calendar day. Defaults to 100. Use a nonnegative safe integer. Zero pauses Gemini requests. |

The [Upstash Redis free plan](https://upstash.com/pricing/redis) supports the shared counters. Environments using the same database share the global budget. Remove old browser-prefixed key settings before building. If a previous build used a browser key, revoke that key and configure a replacement. Old bundles can retain the previous value.

## Analysis endpoint

The browser posts the 25 decisions to `/api/analyze`. The participant's name stays in the browser. The function caps the JSON body at 16 KiB and checks the sequence, category, allowed choices, timeout flag and time against the same question bank the quiz uses. Only validated decision fields are sent to Gemini. The result contains a five-word summary and an AI-assisted reflection.

A single atomic Redis operation reserves one attempt against all three limits before each Gemini call. The minute limits are five per client and 60 across the database. The global daily counter resets at midnight UTC. Failed Gemini calls consume their reservation, and denied requests consume none. Expiring counter keys use a keyed hash of the Vercel-provided IP. Requests missing this header share a bucket. Shared networks can hit the client limit together. The API returns HTTP 429 with the longest wait across exhausted limits. Minute limits use the remaining Redis expiry rounded up to whole seconds (at least one). The daily limit waits until midnight UTC. The results screen counts down while keeping quiz scores visible. Starting another quiz is a manual action. If the budget setting is invalid or the limiter is unavailable, the function returns 503 before calling Gemini.

Request body reads have a five-second deadline, Redis calls three seconds, and Gemini calls 25 seconds. A provider failure, timeout, blocked response or malformed profile produces an error. The result screen still shows the locally calculated chart.

## 🎮 How It Works

1. **Decision Scenarios**: You're presented with thought-provoking decision scenarios
2. **Make Choices**: Select your intuitive response to each scenario
3. **AI Request**: The app asks Google Generative AI for a reflection based on your choices
4. **Read the Reflection**: Review the generated response as a prompt for reflection
5. **View Charts**: Explore a visual summary of your responses

## 🔧 Dependencies

### Main Dependencies
- **react** (^19.2.3): Core React library for building UI
- **react-dom** (^19.2.3): React rendering for the DOM
- **recharts** (^3.6.0): Composable charting library for React

### Dev Dependencies
- **typescript** (~5.8.2): TypeScript compiler
- **vite** (^6.2.0): Next-generation frontend build tool
- **@vitejs/plugin-react** (^5.0.0): React plugin for Vite
- **@types/node** (^22.14.0): TypeScript types for Node.js

## 🌟 Key Features Explained

### Choice-Based Interface
Users make choices in short scenarios that provide context for the generated reflection.

### AI-Powered Interpretation
Google Generative AI uses the submitted choices to generate a brief reflection. It does not establish behavioral traits or preferences.

### Visual Analytics
Recharts shows a visual summary of the responses.

### Real-time Processing
After the choices are submitted, the app displays the generated feedback.

## 📱 Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers

## 🤝 Contributing

Contributions are welcome! To contribute:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is currently unlicensed. Please contact the author for licensing information.

## 👨‍💻 Author

**Niladri** (@techieNiladri)

- GitHub: [techieNiladri](https://github.com/techieNiladri)
- Project: [Neural-Decider](https://github.com/techieNiladri/Neural-Decider)

## 🔗 Links

- **Live Application**: [decision-timer.vercel.app](https://decision-timer.vercel.app)
- **Repository**: [github.com/techieNiladri/Neural-Decider](https://github.com/techieNiladri/Neural-Decider)
- **Google Generative AI**: [ai.google.dev](https://ai.google.dev)

## 💬 Questions or Feedback?

Feel free to open an issue on GitHub or reach out directly. I'd love to hear about your experience with Neural-Decider!

---

**Made with ❤️ by Niladri**