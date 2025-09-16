import React from 'react'
import { Download, File, Clock } from 'lucide-react'
import { TransferProgress, ReceivedFile } from '@/types'

interface FileTransferProps {
  transferProgress: TransferProgress[]
  receivedFiles: ReceivedFile[]
}

const FileTransfer: React.FC<FileTransferProps> = ({ transferProgress, receivedFiles }) => {
  const downloadFile = (file: ReceivedFile) => {
    const blob = new Blob([file.data], { type: file.type || 'application/octet-stream' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = file.name
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  const getStatusColor = (status: TransferProgress['status']) => {
    switch (status) {
      case 'pending':
        return 'text-gray-500'
      case 'transferring':
        return 'text-blue-600'
      case 'completed':
        return 'text-green-600'
      case 'error':
        return 'text-red-600'
      default:
        return 'text-gray-500'
    }
  }

  const getStatusText = (status: TransferProgress['status']) => {
    switch (status) {
      case 'pending':
        return 'Pending'
      case 'transferring':
        return 'Transferring'
      case 'completed':
        return 'Completed'
      case 'error':
        return 'Error'
      default:
        return 'Unknown'
    }
  }

  return (
    <div className="space-y-6">
      {/* Transfer Progress */}
      {transferProgress.length > 0 && (
        <div>
          <h3 className="text-xl font-semibold text-gray-800 mb-4">
            Transfer Progress
          </h3>
          <div className="space-y-3">
            {transferProgress.map((progress) => (
              <div key={progress.fileIndex} className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2 min-w-0 flex-1">
                    <File className="h-4 w-4 text-gray-400 flex-shrink-0" />
                    <span className="text-sm font-medium text-gray-900 truncate">
                      {progress.fileName}
                    </span>
                  </div>
                  <span className={`text-xs font-medium ${getStatusColor(progress.status)}`}>
                    {getStatusText(progress.status)}
                  </span>
                </div>
                
                {progress.status === 'transferring' || progress.status === 'completed' ? (
                  <div className="space-y-1">
                    <div className="progress-bar">
                      <div 
                        className="progress-fill"
                        style={{ width: `${progress.progress}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-gray-500">
                      <span>{Math.round(progress.progress)}%</span>
                      {progress.speed > 0 && (
                        <span>{formatFileSize(progress.speed)}/s</span>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="h-2 bg-gray-200 rounded-full">
                    <div className="h-full w-0 bg-gray-300 rounded-full" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Received Files */}
      {receivedFiles.length > 0 && (
        <div>
          <h3 className="text-xl font-semibold text-gray-800 mb-4">
            Received Files ({receivedFiles.length})
          </h3>
          <div className="space-y-3">
            {receivedFiles.map((file, index) => (
              <div key={index} className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3 min-w-0 flex-1">
                    <File className="h-5 w-5 text-gray-400 flex-shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {file.name}
                      </p>
                      <div className="flex items-center space-x-4 text-xs text-gray-500">
                        <span>{formatFileSize(file.size)}</span>
                        <div className="flex items-center space-x-1">
                          <Clock className="h-3 w-3" />
                          <span>{formatTime(file.receivedAt)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => downloadFile(file)}
                    className="flex items-center space-x-2 px-3 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition-colors flex-shrink-0"
                  >
                    <Download className="h-4 w-4" />
                    <span>Download</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty States */}
      {transferProgress.length === 0 && receivedFiles.length === 0 && (
        <div className="text-center py-12">
          <File className="mx-auto h-12 w-12 text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No transfers yet
          </h3>
          <p className="text-gray-500">
            Files sent and received will appear here
          </p>
        </div>
      )}
    </div>
  )
}

export default FileTransfer