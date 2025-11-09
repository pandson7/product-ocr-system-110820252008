import React, { useState, useCallback } from 'react';
import './App.css';

const API_BASE_URL = 'https://lpbwlcjoxc.execute-api.us-east-1.amazonaws.com/prod';

interface ProductData {
  imageId: string;
  timestamp: string;
  s3Key: string;
  productName: string;
  brand: string;
  category: string;
  price: string;
  dimensions: string;
  weight: string;
  description: string;
  additionalDetails: string;
}

interface UploadResponse {
  uploadUrl: string;
  imageId: string;
  key: string;
}

function App() {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [productData, setProductData] = useState<ProductData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [currentImageId, setCurrentImageId] = useState<string | null>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileUpload(files[0]);
    }
  }, []);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileUpload(files[0]);
    }
  }, []);

  const handleFileUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file');
      return;
    }

    setError(null);
    setProductData(null);
    setIsUploading(true);

    try {
      // Get pre-signed URL
      const response = await fetch(`${API_BASE_URL}/upload`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fileName: file.name,
          fileType: file.type,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to get upload URL');
      }

      const uploadData: UploadResponse = await response.json();
      setCurrentImageId(uploadData.imageId);

      // Upload file to S3
      const uploadResponse = await fetch(uploadData.uploadUrl, {
        method: 'PUT',
        body: file,
        headers: {
          'Content-Type': file.type,
        },
      });

      if (!uploadResponse.ok) {
        throw new Error('Failed to upload file');
      }

      setIsUploading(false);
      setIsProcessing(true);

      // Poll for processing results
      pollForResults(uploadData.imageId);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
      setIsUploading(false);
    }
  };

  const pollForResults = async (imageId: string) => {
    const maxAttempts = 30; // 30 attempts with 2-second intervals = 1 minute
    let attempts = 0;

    const poll = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/data/${imageId}`);
        
        if (response.ok) {
          const data: ProductData = await response.json();
          setProductData(data);
          setIsProcessing(false);
          return;
        }

        if (response.status === 404 && attempts < maxAttempts) {
          attempts++;
          setTimeout(poll, 2000); // Wait 2 seconds before next attempt
        } else {
          throw new Error('Processing timeout or failed');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to retrieve results');
        setIsProcessing(false);
      }
    };

    poll();
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>Product Image OCR System</h1>
        <p>Upload product images to automatically extract specifications</p>
      </header>

      <main className="main-content">
        <div
          className={`upload-area ${isDragOver ? 'drag-over' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <div className="upload-content">
            <div className="upload-icon">📷</div>
            <h3>Drag & Drop Image Here</h3>
            <p>or</p>
            <label className="file-input-label">
              <input
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="file-input"
              />
              Choose File
            </label>
          </div>
        </div>

        {error && (
          <div className="error-message">
            <strong>Error:</strong> {error}
          </div>
        )}

        {isUploading && (
          <div className="status-message">
            <div className="spinner"></div>
            <p>Uploading image...</p>
          </div>
        )}

        {isProcessing && (
          <div className="status-message">
            <div className="spinner"></div>
            <p>Processing image with AI... This may take a moment.</p>
          </div>
        )}

        {productData && (
          <div className="results-section">
            <h2>Extracted Product Information</h2>
            <div className="product-details">
              <div className="detail-row">
                <strong>Product Name:</strong>
                <span>{productData.productName}</span>
              </div>
              <div className="detail-row">
                <strong>Brand:</strong>
                <span>{productData.brand}</span>
              </div>
              <div className="detail-row">
                <strong>Category:</strong>
                <span>{productData.category}</span>
              </div>
              <div className="detail-row">
                <strong>Price:</strong>
                <span>{productData.price}</span>
              </div>
              <div className="detail-row">
                <strong>Dimensions:</strong>
                <span>{productData.dimensions}</span>
              </div>
              <div className="detail-row">
                <strong>Weight:</strong>
                <span>{productData.weight}</span>
              </div>
              <div className="detail-row">
                <strong>Description:</strong>
                <span>{productData.description}</span>
              </div>
              <div className="detail-row">
                <strong>Additional Details:</strong>
                <span>{productData.additionalDetails}</span>
              </div>
              <div className="detail-row">
                <strong>Processed:</strong>
                <span>{new Date(productData.timestamp).toLocaleString()}</span>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
