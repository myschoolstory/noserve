import { useState, useEffect, useCallback, useRef } from 'react'
import { 
  ConnectionStatus, 
  TransferProgress, 
  ReceivedFile, 
  SignalingMessage,
  FileChunk,
  FileTransferMessage
} from '@/types'

const CHUNK_SIZE = 16384 // 16KB chunks
const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' }
]

export function useWebRTC(peerId: string) {
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected')
  const [transferProgress, setTransferProgress] = useState<TransferProgress[]>([])
  const [receivedFiles, setReceivedFiles] = useState<ReceivedFile[]>([])
  
  const peerConnection = useRef<RTCPeerConnection | null>(null)
  const dataChannel = useRef<RTCDataChannel | null>(null)
  const pollingInterval = useRef<NodeJS.Timeout | null>(null)
  const pendingFiles = useRef<Map<number, { chunks: Map<number, ArrayBuffer>, metadata: any }>>(new Map())

  // Initialize signaling
  const registerPeer = useCallback(async () => {
    if (!peerId) return
    
    try {
      await fetch('/api/signal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'register', peerId })
      })
    } catch (error) {
      console.error('Failed to register peer:', error)
    }
  }, [peerId])

  // Send signaling message
  const sendSignalingMessage = useCallback(async (targetPeerId: string, message: SignalingMessage) => {
    try {
      await fetch('/api/signal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'send',
          peerId,
          targetPeerId,
          message
        })
      })
    } catch (error) {
      console.error('Failed to send signaling message:', error)
    }
  }, [peerId])

  // Poll for signaling messages
  const pollMessages = useCallback(async () => {
    if (!peerId || connectionStatus === 'connected') return

    try {
      const response = await fetch('/api/signal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'poll', peerId })
      })

      if (response.ok) {
        const { messages } = await response.json()
        for (const message of messages) {
          await handleSignalingMessage(message)
        }
      }
    } catch (error) {
      console.error('Failed to poll messages:', error)
    }
  }, [peerId, connectionStatus])

  // Handle incoming signaling messages
  const handleSignalingMessage = useCallback(async (message: SignalingMessage & { from: string }) => {
    if (!peerConnection.current) return

    try {
      switch (message.type) {
        case 'offer':
          await peerConnection.current.setRemoteDescription(new RTCSessionDescription(message.data))
          const answer = await peerConnection.current.createAnswer()
          await peerConnection.current.setLocalDescription(answer)
          await sendSignalingMessage(message.from, { type: 'answer', data: answer })
          break

        case 'answer':
          await peerConnection.current.setRemoteDescription(new RTCSessionDescription(message.data))
          break

        case 'ice-candidate':
          await peerConnection.current.addIceCandidate(new RTCIceCandidate(message.data))
          break
      }
    } catch (error) {
      console.error('Error handling signaling message:', error)
    }
  }, [sendSignalingMessage])

  // Initialize peer connection
  const initializePeerConnection = useCallback(() => {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS })
    
    pc.onicecandidate = async (event) => {
      if (event.candidate) {
        // We'll need the target peer ID for this - store it when connecting
        const targetPeerId = (pc as any).targetPeerId
        if (targetPeerId) {
          await sendSignalingMessage(targetPeerId, {
            type: 'ice-candidate',
            data: event.candidate
          })
        }
      }
    }

    pc.onconnectionstatechange = () => {
      const state = pc.connectionState
      if (state === 'connected') {
        setConnectionStatus('connected')
      } else if (state === 'disconnected' || state === 'failed') {
        setConnectionStatus('disconnected')
      } else if (state === 'connecting') {
        setConnectionStatus('connecting')
      }
    }

    return pc
  }, [sendSignalingMessage])

  // Handle data channel messages
  const handleDataChannelMessage = useCallback((event: MessageEvent) => {
    try {
      const message: FileTransferMessage = JSON.parse(event.data)
      
      switch (message.type) {
        case 'file-start':
          const { fileIndex, fileName, fileSize, fileType, totalChunks } = message.data
          pendingFiles.current.set(fileIndex, {
            chunks: new Map(),
            metadata: { fileName, fileSize, fileType, totalChunks }
          })
          break

        case 'file-chunk':
          const chunk: FileChunk = message.data
          const fileData = pendingFiles.current.get(chunk.fileIndex)
          if (fileData) {
            fileData.chunks.set(chunk.chunkIndex, chunk.data)
            
            // Check if file is complete
            if (fileData.chunks.size === fileData.metadata.totalChunks) {
              // Reconstruct file
              const sortedChunks = Array.from(fileData.chunks.entries())
                .sort(([a], [b]) => a - b)
                .map(([, data]) => data)
              
              const completeData = new Uint8Array(fileData.metadata.fileSize)
              let offset = 0
              for (const chunkData of sortedChunks) {
                completeData.set(new Uint8Array(chunkData), offset)
                offset += chunkData.byteLength
              }

              setReceivedFiles(prev => [...prev, {
                name: fileData.metadata.fileName,
                size: fileData.metadata.fileSize,
                type: fileData.metadata.fileType,
                data: completeData,
                receivedAt: new Date()
              }])

              pendingFiles.current.delete(chunk.fileIndex)
            }
          }
          break
      }
    } catch (error) {
      console.error('Error handling data channel message:', error)
    }
  }, [])

  // Connect to peer
  const connect = useCallback(async (targetPeerId: string) => {
    setConnectionStatus('connecting')
    
    const pc = initializePeerConnection()
    ;(pc as any).targetPeerId = targetPeerId // Store target for ice candidates
    peerConnection.current = pc

    // Create data channel
    const channel = pc.createDataChannel('fileTransfer', { ordered: true })
    dataChannel.current = channel
    
    channel.onopen = () => console.log('Data channel opened')
    channel.onmessage = handleDataChannelMessage

    // Create and send offer
    const offer = await pc.createOffer()
    await pc.setLocalDescription(offer)
    await sendSignalingMessage(targetPeerId, { type: 'offer', data: offer })

    // Start polling for messages
    pollingInterval.current = setInterval(pollMessages, 1000)
  }, [initializePeerConnection, handleDataChannelMessage, sendSignalingMessage, pollMessages])

  // Send files
  const sendFiles = useCallback(async (files: File[]) => {
    if (!dataChannel.current || dataChannel.current.readyState !== 'open') {
      console.error('Data channel not ready')
      return
    }

    const progress: TransferProgress[] = files.map((file, index) => ({
      fileIndex: index,
      fileName: file.name,
      progress: 0,
      speed: 0,
      status: 'pending'
    }))

    setTransferProgress(progress)

    for (let fileIndex = 0; fileIndex < files.length; fileIndex++) {
      const file = files[fileIndex]
      const totalChunks = Math.ceil(file.size / CHUNK_SIZE)

      // Send file start message
      dataChannel.current.send(JSON.stringify({
        type: 'file-start',
        data: {
          fileIndex,
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type,
          totalChunks
        }
      }))

      // Update progress
      setTransferProgress(prev => prev.map(p => 
        p.fileIndex === fileIndex 
          ? { ...p, status: 'transferring' }
          : p
      ))

      // Send file chunks
      for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
        const start = chunkIndex * CHUNK_SIZE
        const end = Math.min(start + CHUNK_SIZE, file.size)
        const chunkData = await file.slice(start, end).arrayBuffer()

        const chunk: FileChunk = {
          fileIndex,
          chunkIndex,
          totalChunks,
          data: chunkData,
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type
        }

        dataChannel.current.send(JSON.stringify({
          type: 'file-chunk',
          data: chunk
        }))

        // Update progress
        const progress = ((chunkIndex + 1) / totalChunks) * 100
        setTransferProgress(prev => prev.map(p => 
          p.fileIndex === fileIndex 
            ? { ...p, progress }
            : p
        ))

        // Small delay to prevent overwhelming the channel
        await new Promise(resolve => setTimeout(resolve, 10))
      }

      // Mark file as completed
      setTransferProgress(prev => prev.map(p => 
        p.fileIndex === fileIndex 
          ? { ...p, status: 'completed', progress: 100 }
          : p
      ))
    }
  }, [])

  // Disconnect
  const disconnect = useCallback(() => {
    if (pollingInterval.current) {
      clearInterval(pollingInterval.current)
      pollingInterval.current = null
    }

    if (dataChannel.current) {
      dataChannel.current.close()
      dataChannel.current = null
    }

    if (peerConnection.current) {
      peerConnection.current.close()
      peerConnection.current = null
    }

    setConnectionStatus('disconnected')
    setTransferProgress([])
    pendingFiles.current.clear()

    // Unregister from signaling server
    if (peerId) {
      fetch('/api/signal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'unregister', peerId })
      }).catch(console.error)
    }
  }, [peerId])

  // Initialize
  useEffect(() => {
    if (peerId) {
      registerPeer()
    }

    return () => {
      disconnect()
    }
  }, [peerId, registerPeer, disconnect])

  // Handle incoming connections (when hosting)
  useEffect(() => {
    if (connectionStatus === 'disconnected' && peerId) {
      const pc = initializePeerConnection()
      peerConnection.current = pc

      // Handle incoming data channels
      pc.ondatachannel = (event) => {
        const channel = event.channel
        dataChannel.current = channel
        channel.onmessage = handleDataChannelMessage
        console.log('Received data channel')
      }

      // Start polling for offers when hosting
      pollingInterval.current = setInterval(pollMessages, 1000)
    }
  }, [connectionStatus, peerId, initializePeerConnection, handleDataChannelMessage, pollMessages])

  return {
    connectionStatus,
    transferProgress,
    receivedFiles,
    connect,
    sendFiles,
    disconnect
  }
}