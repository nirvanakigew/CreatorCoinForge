import { apiRequest } from "./queryClient";

export interface IPFSUploadResult {
  uri: string;
  gateway: string;
  filename: string;
  contentType: string;
}

export interface MediaFile {
  file: File;
  preview?: string;
  type: 'image' | 'video' | 'audio' | 'other';
}

export class IPFSService {
  async uploadFile(file: File): Promise<IPFSUploadResult> {
    try {
      // In a real implementation, this would upload to IPFS via web3.storage, Pinata, etc.
      const formData = new FormData();
      formData.append('file', file);
      formData.append('filename', file.name);
      formData.append('contentType', file.type);

      const response = await apiRequest('POST', '/api/ipfs/upload', {
        filename: file.name,
        contentType: file.type,
        // In real implementation, you'd include the file data
      });

      return await response.json();
    } catch (error) {
      console.error('Error uploading to IPFS:', error);
      throw error;
    }
  }

  async uploadMultipleFiles(files: File[]): Promise<IPFSUploadResult[]> {
    const uploadPromises = files.map(file => this.uploadFile(file));
    return Promise.all(uploadPromises);
  }

  createMediaFile(file: File): MediaFile {
    const fileType = this.getFileType(file);
    const mediaFile: MediaFile = {
      file,
      type: fileType,
    };

    // Create preview for images
    if (fileType === 'image') {
      mediaFile.preview = URL.createObjectURL(file);
    }

    return mediaFile;
  }

  private getFileType(file: File): 'image' | 'video' | 'audio' | 'other' {
    const type = file.type.split('/')[0];
    switch (type) {
      case 'image':
        return 'image';
      case 'video':
        return 'video';
      case 'audio':
        return 'audio';
      default:
        return 'other';
    }
  }

  getGatewayUrl(ipfsUri: string): string {
    if (ipfsUri.startsWith('ipfs://')) {
      const hash = ipfsUri.replace('ipfs://', '');
      return `https://ipfs.io/ipfs/${hash}`;
    }
    return ipfsUri;
  }

  validateFile(file: File): { valid: boolean; error?: string } {
    // File size limit: 100MB
    const maxSize = 100 * 1024 * 1024;
    if (file.size > maxSize) {
      return { valid: false, error: 'File size must be less than 100MB' };
    }

    // Allowed file types
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
      'image/svg+xml',
      'video/mp4',
      'video/webm',
      'audio/mp3',
      'audio/wav',
      'audio/ogg',
    ];

    if (!allowedTypes.includes(file.type)) {
      return { valid: false, error: 'File type not supported' };
    }

    return { valid: true };
  }

  async generateMetadata(file: MediaFile, description?: string): Promise<object> {
    return {
      name: file.file.name,
      description: description || '',
      image: '', // Will be set after upload
      attributes: [
        {
          trait_type: 'File Type',
          value: file.type,
        },
        {
          trait_type: 'File Size',
          value: `${(file.file.size / 1024 / 1024).toFixed(2)} MB`,
        },
        {
          trait_type: 'Upload Date',
          value: new Date().toISOString(),
        },
      ],
    };
  }
}

export const ipfsService = new IPFSService();
