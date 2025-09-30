# Figma to UI Test

A fullstack boilerplate project with Express.js backend and React frontend using Vite.

## Tech Stack

- **Backend**: Express.js with Node.js
- **Frontend**: React.js with Vite
- **Language**: JavaScript
- **Development**: Concurrently + Nodemon for hot-reloading

## Project Structure

```
figma-to-ui-test/
├── package.json                 # Root package with dev scripts
├── README.md
├── server/                      # Express.js backend
│   ├── package.json
│   ├── index.js                 # Server entry point
│   ├── routes/
│   │   └── health.js            # Health check route
│   └── controllers/
│       └── healthController.js  # Health controller
└── client/                      # React frontend (Vite)
    ├── package.json
    ├── vite.config.js
    ├── index.html
    └── src/
        ├── main.jsx             # React entry point
        ├── App.jsx
        ├── App.css
        ├── index.css
        └── pages/
            └── Home.jsx         # Home page component
```

## Getting Started

### 1. Install Dependencies

```bash
# Install root dependencies
npm install

# Install all dependencies (root + server + client)
npm run install-all
```

### 2. Run Development Servers

```bash
# Start both server and client concurrently
npm run dev
```

This will start:
- **Express server** on `http://localhost:5000`
- **React client** on `http://localhost:3000`

### 3. Test the Setup

1. Open `http://localhost:3000` in your browser
2. Click "Test Backend Connection" button
3. You should see `{"status":"ok"}` response from the backend

## Available Scripts

### Root Level
- `npm run dev` - Start both server and client
- `npm run server` - Start only the backend server
- `npm run client` - Start only the frontend client
- `npm run install-all` - Install dependencies for all projects

### Server (./server)
- `npm start` - Start server in production mode
- `npm run dev` - Start server with nodemon (hot-reload)

### Client (./client)
- `npm run dev` - Start Vite dev server
- `npm run build` - Build for production
- `npm run preview` - Preview production build

## API Endpoints

- `GET /` - Server status message
- `GET /api/health` - Health check endpoint (returns `{"status": "ok"}`)

### POST /api/generate-from-figma

Generates React code from a Figma design URL using our custom parsing engine.

**Request Body:**
```json
{
  "figmaUrl": "https://www.figma.com/file/your-file-id/your-design-name",
  "options": {
    "componentName": "MyComponent",
    "useInlineStyles": true,
    "generateCSS": false,
    "addInteractivity": true
  }
}
```

**Response:**
```json
{
  "success": true,
  "message": "React component generated successfully from Figma design!",
  "data": {
    "code": "// Generated React component code",
    "css": "/* Generated CSS (if requested) */",
    "metadata": {
      "componentName": "MyComponent",
      "nodeCount": 25,
      "hasInteractivity": true,
      "usesInlineStyles": true,
      "fileName": "Design Name",
      "lastModified": "2024-01-15T10:30:00Z",
      "version": "1.0",
      "pages": 1,
      "frames": 3
    }
  }
}
```

## Environment Setup

### Required Environment Variables

Create a `.env` file in the root directory with:

```env
FIGMA_ACCESS_TOKEN=your_figma_access_token_here
PORT=5000
CLIENT_URL=http://localhost:3000
```

**Get your Figma Access Token:**
- Go to [Figma Account Settings](https://www.figma.com/settings)
- Scroll down to "Personal Access Tokens"
- Click "Create a new personal access token"
- Give it a name (e.g., "Figma to Code Generator")
- Copy the generated token
- Replace `your_figma_access_token_here` with your actual token

**Note**: Keep your access token secure and never commit it to version control.

## Features

- ✅ Express.js backend with CORS configured
- ✅ React frontend with Vite for fast development
- ✅ Hot-reloading for both frontend and backend
- ✅ Organized folder structure with routes and controllers
- ✅ Example API endpoint and frontend integration
- ✅ Concurrent development with single command
- ✅ **Custom Figma-to-React Code Generator**: Convert Figma designs directly into React components using Figma's REST API
- ✅ **Advanced Layout Conversion**: Transform Figma auto-layout to CSS Flexbox/Grid with responsive design
- ✅ **Smart Style Mapping**: Convert Figma styles to optimized CSS properties with typography and effects
- ✅ **Component Recognition**: Intelligent identification of UI patterns (buttons, inputs, cards, navigation)
- ✅ **Interactive Demo**: Live preview of generated components with editable code using react-live
- ✅ **Code Display**: Syntax-highlighted code view with copy-to-clipboard functionality
- ✅ **Flexible Output**: Generate components with inline styles or separate CSS files
- ✅ **Error Handling**: Comprehensive error handling for API failures and invalid inputs
- ✅ **Modern UI**: Clean, responsive interface built with React and Vite

## How to Use Figma-to-Code Feature

1. **Prepare Your Figma File**:
   - Ensure your Figma file contains at least one frame
   - Organize your design with proper naming for better component recognition
   - Use Figma's auto-layout features for better CSS generation
   - Make sure the file is accessible with your Figma token

2. **Get a Figma File URL**:
   - Open your Figma design
   - Copy the URL from your browser
   - The URL should look like: `https://www.figma.com/file/ABC123/Your-Design-Name`

3. **Generate Code**:
   - Paste the Figma URL into the input field
   - Click "Generate UI" button
   - Our custom engine will:
     - Parse your Figma design structure
     - Convert layouts to CSS Flexbox/Grid
     - Map Figma styles to CSS properties
     - Generate clean React components
     - Add interactivity for buttons and inputs

4. **View Results**:
   - **Demo Tab**: See a live, editable preview of your generated component
   - **Code Tab**: View and copy the generated React code with syntax highlighting

5. **Customization Options**:
   - Component names are automatically generated from your Figma file
   - Styles are converted to inline React styles by default
   - Interactive elements (buttons, inputs) include basic event handlers
   - Responsive design is automatically generated for different screen sizes

6. **Copy and Use**:
   - Click the "Copy Code" button to copy the generated React component
   - Paste it into your React project
   - The component is ready to use with standard React and CSS
   - No additional dependencies required for basic functionality

## Next Steps

This is a fully functional Figma-to-code generator ready for development. You can now:
- Add more API routes in `server/routes/`
- Create new React components in `client/src/components/`
- Add new pages in `client/src/pages/`
- Enhance the code generation with additional frameworks
- Implement user authentication and code saving features

---

**Ports:**
- Backend: `http://localhost:5000`
- Frontend: `http://localhost:3000`