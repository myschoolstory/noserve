export interface TransferProgress {
  fileIndex: number
  fileName: string
  progress: number
  speed: number
  status: 'pending' | 'transferring' | 'completed' | 'error'
}

export interface ReceivedFile {
  name: string
  size: number
  type: string
  data: Uint8Array
  receivedAt: Date
}

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error'

export interface SignalingMessage {
  type: 'offer' | 'answer' | 'ice-candidate' | 'join' | 'leave'
  data?: any
}

export interface FileChunk {
  fileIndex: number
  chunkIndex: number
  totalChunks: number
  data: ArrayBuffer
  fileName: string
  fileSize: number
  fileType: string
}

export interface FileTransferMessage {
  type: 'file-start' | 'file-chunk' | 'file-end' | 'file-error'
  data: any
}