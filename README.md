# NoServe

A serverless peer-to-peer file sharing application built with React, TypeScript, and TailwindCSS, using WebRTC for direct file transfers and Vercel Functions for signaling.

## Features

- **Serverless P2P Architecture**: Direct file transfers between peers using WebRTC
- **No File Size Limits**: Files are transferred directly between devices
- **Secure Transfers**: End-to-end encrypted WebRTC data channels
- **Real-time Progress**: Live transfer progress with speed indicators
- **Drag & Drop**: Intuitive file selection interface
- **Multi-file Support**: Send multiple files in a single session
- **Session-based**: Simple session IDs for easy peer discovery

## How It Works

1. **Host a Session**: Generate a unique session ID and wait for connections
2. **Join a Session**: Enter someone's session ID to connect
3. **Transfer Files**: Once connected, drag & drop files to share instantly
4. **Direct Transfer**: Files go directly between devices, never touching servers

## Technology Stack

- **Frontend**: React 18 + TypeScript + TailwindCSS
- **WebRTC**: Direct peer-to-peer data channels
- **Signaling**: Vercel Functions for WebRTC handshake
- **Icons**: Lucide React
- **Framework**: Next.js 14 with App Router

## Getting Started

### Prerequisites

- Node.js 16+ 
- npm or yarn

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd p2p-file-share

# Install dependencies
npm install

# Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

### Building for Production

```bash
# Build the application
npm run build

# Start production server
npm start
```

### Deployment

This app is designed to be deployed on Vercel:

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy to Vercel
vercel
```

## Usage

1. **Start a Session**:
   - Click "Start Hosting" to create a new session
   - Share your session ID with the person you want to share files with

2. **Join a Session**:
   - Enter the session ID provided by the host
   - Click "Connect" to establish the connection

3. **Transfer Files**:
   - Once connected, drag files into the upload area or click to browse
   - Selected files will be listed with an option to remove them
   - Click "Send Files" to start the transfer

4. **Receive Files**:
   - Incoming files will appear in the "Received Files" section
   - Click "Download" to save files to your device

## Architecture

### WebRTC Implementation

- Uses STUN servers for NAT traversal
- Implements reliable data channels for file transfer
- Chunks files into 16KB segments for efficient transfer
- Provides real-time progress feedback

### Signaling Server

The Vercel Function at `/api/signal` handles:
- Peer registration and discovery
- WebRTC offer/answer exchange
- ICE candidate relay
- Connection cleanup

### Security

- All file transfers use encrypted WebRTC data channels
- No files are stored on servers
- Peer connections are direct (P2P)
- Session IDs expire after 30 minutes of inactivity

## File Structure

```
src/
├── app/
│   ├── api/signal/route.ts    # Signaling server
│   ├── globals.css            # Global styles
│   ├── layout.tsx             # Root layout
│   └── page.tsx               # Main application
├── components/
│   ├── FileUpload.tsx         # File selection component
│   ├── FileTransfer.tsx       # Progress & received files
│   └── PeerConnection.tsx     # Connection status
├── hooks/
│   └── useWebRTC.ts           # WebRTC logic
└── types/
    └── index.ts               # TypeScript interfaces
```

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is open source and available under the [MIT License](LICENSE).

## Troubleshooting

### Connection Issues

- Ensure both peers are on networks that allow WebRTC
- Some corporate firewalls may block P2P connections
- Try refreshing if connection fails

### File Transfer Problems

- Large files may take time to transfer
- Connection quality affects transfer speed
- Browser memory limits may affect very large files

### Browser Compatibility

- Modern browsers (Chrome, Firefox, Safari, Edge)
- WebRTC support required
- File API support needed for drag & drop