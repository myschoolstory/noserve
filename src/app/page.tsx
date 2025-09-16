'use client'

import { useState, useEffect } from 'react'
import { v4 as uuidv4 } from 'uuid'
import FileUpload from '../components/FileUpload'
import FileTransfer from '../components/FileTransfer'
import PeerConnection from '../components/PeerConnection'
import { useWebRTC } from '../hooks/useWebRTC'

export default function Home() {
  const [peerId, setPeerId] = useState<string>('')
  const [targetPeerId, setTargetPeerId] = useState<string>('')
  const [isHost, setIsHost] = useState<boolean>(false)
  const [files, setFiles] = useState<File[]>([])

  const {
    connectionStatus,
    transferProgress,
    receivedFiles,
    connect,
    sendFiles,
    disconnect
  } = useWebRTC(peerId)

  useEffect(() => {
    // Generate unique peer ID on component mount
    const id = uuidv4().slice(0, 8)
    setPeerId(id)
  }, [])

  const handleHostSession = () => {
    setIsHost(true)
    console.log('Hosting session with ID:', peerId)
  }

  const handleJoinSession = async () => {
    if (targetPeerId.trim()) {
      setIsHost(false)
      await connect(targetPeerId.trim())
    }
  }

  const handleFilesSelected = (selectedFiles: File[]) => {
    setFiles(selectedFiles)
  }

  const handleSendFiles = async () => {
    if (files.length > 0 && connectionStatus === 'connected') {
      await sendFiles(files)
    }
  }

  const handleDisconnect = () => {
    disconnect()
    setFiles([])
    setTargetPeerId('')
    setIsHost(false)
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-primary-50 to-primary-100">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            P2P File Share
          </h1>
          <p className="text-lg text-gray-600">
            Secure, serverless peer-to-peer file sharing
          </p>
        </div>

        {/* Main Content */}
        <div className="max-w-4xl mx-auto">
          {peerId && (
            <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
              <div className="text-center mb-6">
                <h2 className="text-2xl font-semibold text-gray-800 mb-2">
                  Your Session ID
                </h2>
                <div className="bg-gray-100 rounded-lg p-4 font-mono text-lg">
                  {peerId}
                </div>
                <p className="text-sm text-gray-500 mt-2">
                  Share this ID with someone to start transferring files
                </p>
              </div>

              {connectionStatus === 'disconnected' && (
                <div className="grid md:grid-cols-2 gap-6">
                  {/* Host Session */}
                  <div className="text-center">
                    <h3 className="text-lg font-medium text-gray-800 mb-4">
                      Host Session
                    </h3>
                    <button
                      onClick={handleHostSession}
                      className="w-full bg-primary-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-primary-700 transition-colors"
                    >
                      Start Hosting
                    </button>
                    <p className="text-sm text-gray-500 mt-2">
                      Wait for others to connect to you
                    </p>
                  </div>

                  {/* Join Session */}
                  <div className="text-center">
                    <h3 className="text-lg font-medium text-gray-800 mb-4">
                      Join Session
                    </h3>
                    <div className="space-y-3">
                      <input
                        type="text"
                        placeholder="Enter peer ID"
                        value={targetPeerId}
                        onChange={(e) => setTargetPeerId(e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                      <button
                        onClick={handleJoinSession}
                        disabled={!targetPeerId.trim()}
                        className="w-full bg-green-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Connect
                      </button>
                    </div>
                    <p className="text-sm text-gray-500 mt-2">
                      Connect to someone else's session
                    </p>
                  </div>
                </div>
              )}

              {/* Connection Status */}
              <PeerConnection 
                status={connectionStatus}
                peerId={peerId}
                isHost={isHost}
                onDisconnect={handleDisconnect}
              />
            </div>
          )}

          {/* File Transfer Section */}
          {(connectionStatus === 'connected' || isHost) && (
            <div className="grid lg:grid-cols-2 gap-6">
              {/* File Upload */}
              <div className="bg-white rounded-lg shadow-lg p-6">
                <h3 className="text-xl font-semibold text-gray-800 mb-4">
                  Send Files
                </h3>
                <FileUpload
                  onFilesSelected={handleFilesSelected}
                  selectedFiles={files}
                />
                {files.length > 0 && connectionStatus === 'connected' && (
                  <button
                    onClick={handleSendFiles}
                    className="w-full mt-4 bg-primary-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-primary-700 transition-colors"
                  >
                    Send {files.length} File{files.length > 1 ? 's' : ''}
                  </button>
                )}
              </div>

              {/* File Transfer Progress & Received Files */}
              <div className="bg-white rounded-lg shadow-lg p-6">
                <FileTransfer
                  transferProgress={transferProgress}
                  receivedFiles={receivedFiles}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}