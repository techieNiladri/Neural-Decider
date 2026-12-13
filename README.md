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

### Language Composition
- TypeScript: 93.1%
- HTML: 6.9%

## 📋 Project Structure

```
Neural-Decider/
├── src/
│   ├── components/          # React components
│   ├── pages/              # Page components
│   ├── App.tsx             # Main application component
│   └── main.tsx            # Entry point
├── public/                  # Static assets
├── package.json            # Dependencies and scripts
├── vite.config.ts          # Vite configuration
├── tsconfig.json           # TypeScript configuration
└── README.md               # This file
```

## 🚀 Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Google Generative AI API key

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/techieNiladri/Neural-Decider.git
   cd Neural-Decider
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure Environment Variables**
   Create a `.env` file in the root directory:
   ```env
   VITE_GOOGLE_API_KEY=your_google_generative_ai_api_key
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

   The application will be available at `http://localhost:5173`

### Building for Production

```bash
npm run build
```

The optimized build output will be in the `dist/` directory.

### Preview Production Build

```bash
npm run preview
```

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
- **@google/genai** (^1.34.0): Google Generative AI integration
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