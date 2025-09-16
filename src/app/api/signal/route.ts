import { NextRequest, NextResponse } from 'next/server'

interface SignalingMessage {
  type: 'offer' | 'answer' | 'ice-candidate' | 'join' | 'leave'
  from: string
  to: string
  data?: any
}

// In-memory store for peer connections (in production, use Redis or similar)
const connections = new Map<string, {
  peerId: string
  lastSeen: number
  messages: SignalingMessage[]
}>()

// Cleanup function to remove stale connections
function cleanup() {
  const now = Date.now()
  const TIMEOUT = 30 * 60 * 1000 // 30 minutes

  for (const [peerId, connection] of connections) {
    if (now - connection.lastSeen > TIMEOUT) {
      connections.delete(peerId)
    }
  }
}

export async function POST(request: NextRequest) {
  try {
    cleanup()
    
    const { action, peerId, targetPeerId, message } = await request.json()

    switch (action) {
      case 'register':
        // Register a new peer
        connections.set(peerId, {
          peerId,
          lastSeen: Date.now(),
          messages: []
        })
        return NextResponse.json({ success: true })

      case 'send':
        // Send a message to a target peer
        const targetConnection = connections.get(targetPeerId)
        if (targetConnection) {
          targetConnection.messages.push({
            ...message,
            from: peerId,
            to: targetPeerId
          })
          return NextResponse.json({ success: true })
        }
        return NextResponse.json({ error: 'Target peer not found' }, { status: 404 })

      case 'poll':
        // Poll for messages
        const connection = connections.get(peerId)
        if (connection) {
          connection.lastSeen = Date.now()
          const messages = connection.messages
          connection.messages = [] // Clear messages after retrieval
          return NextResponse.json({ messages })
        }
        return NextResponse.json({ error: 'Peer not found' }, { status: 404 })

      case 'unregister':
        // Unregister a peer
        connections.delete(peerId)
        return NextResponse.json({ success: true })

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }
  } catch (error) {
    console.error('Signaling server error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  // Health check endpoint
  const url = new URL(request.url)
  const peerId = url.searchParams.get('peerId')
  
  if (peerId) {
    return NextResponse.json({ 
      exists: connections.has(peerId),
      activeConnections: connections.size
    })
  }
  
  return NextResponse.json({ 
    status: 'healthy',
    activeConnections: connections.size
  })
}