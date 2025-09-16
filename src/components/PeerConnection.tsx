import React from 'react'
import { Wifi, WifiOff, Users, X } from 'lucide-react'
import { ConnectionStatus } from '@/types'

interface PeerConnectionProps {
  status: ConnectionStatus
  peerId: string
  isHost: boolean
  onDisconnect: () => void
}

const PeerConnection: React.FC<PeerConnectionProps> = ({ 
  status, 
  peerId, 
  isHost, 
  onDisconnect 
}) => {
  const getStatusIcon = () => {
    switch (status) {
      case 'connected':
        return <Wifi className="h-5 w-5" />
      case 'connecting':
        return <WifiOff className="h-5 w-5 animate-pulse" />
      case 'disconnected':
        return <WifiOff className="h-5 w-5" />
      default:
        return <WifiOff className="h-5 w-5" />
    }
  }

  const getStatusText = () => {
    switch (status) {
      case 'connected':
        return 'Connected'
      case 'connecting':
        return 'Connecting...'
      case 'disconnected':
        return isHost ? 'Waiting for connection' : 'Disconnected'
      case 'error':
        return 'Connection failed'
      default:
        return 'Unknown status'
    }
  }

  const getStatusClass = () => {
    switch (status) {
      case 'connected':
        return 'status-connected'
      case 'connecting':
        return 'status-connecting'
      case 'disconnected':
        return 'status-disconnected'
      case 'error':
        return 'status-disconnected'
      default:
        return 'status-disconnected'
    }
  }

  const getDescription = () => {
    if (isHost && status === 'disconnected') {
      return `Waiting for peers to connect to session: ${peerId}`
    } else if (status === 'connected') {
      return 'Ready to transfer files'
    } else if (status === 'connecting') {
      return 'Establishing peer-to-peer connection...'
    }
    return ''
  }

  return (
    <div className="border-t pt-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className={`peer-connection-status ${getStatusClass()}`}>
            {getStatusIcon()}
            <span className="ml-2">{getStatusText()}</span>
          </div>
          {isHost && (
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <Users className="h-4 w-4" />
              <span>Hosting</span>
            </div>
          )}
        </div>
        
        {(status === 'connected' || (isHost && status === 'disconnected')) && (
          <button
            onClick={onDisconnect}
            className="flex items-center space-x-2 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <X className="h-4 w-4" />
            <span>Disconnect</span>
          </button>
        )}
      </div>

      {getDescription() && (
        <p className="text-sm text-gray-600 bg-gray-50 rounded-lg p-3">
          {getDescription()}
        </p>
      )}

      {/* WebRTC Information */}
      {status === 'connected' && (
        <div className="mt-4 p-3 bg-green-50 rounded-lg">
          <div className="flex items-center space-x-2 text-sm text-green-800">
            <div className="h-2 w-2 bg-green-600 rounded-full"></div>
            <span className="font-medium">Secure P2P Connection</span>
          </div>
          <p className="text-xs text-green-700 mt-1">
            Files are transferred directly between devices using encrypted WebRTC channels
          </p>
        </div>
      )}
      
      {/* Connection Instructions */}
      {isHost && status === 'disconnected' && (
        <div className="mt-4 p-3 bg-blue-50 rounded-lg">
          <div className="text-sm text-blue-800">
            <p className="font-medium mb-1">Waiting for connections</p>
            <p className="text-xs text-blue-700">
              Share your session ID with someone so they can connect and start file transfers
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

export default PeerConnection