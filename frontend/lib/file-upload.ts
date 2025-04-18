import axios from "axios"

export interface FileUploadResponse {
  url: string
  filename: string
  size: number
  type: string
}

export class FileUploadError extends Error {
  constructor(
    message: string,
    public code?: string,
  ) {
    super(message)
    this.name = "FileUploadError"
  }
}

export const uploadFile = async (file: File, onProgress?: (progress: number) => void): Promise<FileUploadResponse> => {
  // Validate file size (10MB limit)
  const maxSize = 10 * 1024 * 1024
  if (file.size > maxSize) {
    throw new FileUploadError("File size exceeds 10MB limit", "FILE_TOO_LARGE")
  }

  // Validate file type
  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/gif",
    "application/pdf",
    "text/plain",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ]

  if (!allowedTypes.includes(file.type)) {
    throw new FileUploadError("File type not supported", "INVALID_FILE_TYPE")
  }

  const formData = new FormData()
  formData.append("file", file)

  try {
    const response = await axios.post("/api/upload", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total)
          onProgress(progress)
        }
      },
    })

    return response.data
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const message = error.response?.data?.message || "Upload failed"
      throw new FileUploadError(message, error.response?.data?.code)
    }
    throw new FileUploadError("Upload failed", "UNKNOWN_ERROR")
  }
}

export const deleteFile = async (url: string): Promise<void> => {
  try {
    await axios.delete("/api/upload", {
      data: { url },
    })
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const message = error.response?.data?.message || "Delete failed"
      throw new FileUploadError(message, error.response?.data?.code)
    }
    throw new FileUploadError("Delete failed", "UNKNOWN_ERROR")
  }
}
