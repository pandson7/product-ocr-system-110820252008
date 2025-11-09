# Technical Design Document

## Architecture Overview

The AWS Product Image OCR Processing System follows a serverless architecture pattern using AWS managed services. The system consists of a React frontend, S3 for image storage, Lambda for processing logic, Amazon Bedrock with Claude for OCR analysis, and DynamoDB for data persistence.

## System Components

### Frontend Layer
- **React Application**: Single-page application hosted locally
- **Features**: Drag-and-drop image upload, real-time status updates, extracted data visualization
- **API Integration**: REST API calls to Lambda functions via API Gateway

### Storage Layer
- **Amazon S3**: Primary storage for uploaded product images
- **Bucket Configuration**: Public read access for images, versioning disabled
- **Trigger Configuration**: S3 event notifications to Lambda on object creation

### Processing Layer
- **AWS Lambda Functions**:
  - `ImageUploadHandler`: Handles image upload requests from frontend
  - `OCRProcessor`: Triggered by S3 events, processes images using Bedrock
  - `DataRetriever`: Retrieves extracted data from DynamoDB for frontend display
- **Runtime**: Node.js 18.x for all Lambda functions

### AI/ML Layer
- **Amazon Bedrock**: Managed AI service for OCR processing
- **Model**: Claude 3 Sonnet for image analysis and text extraction
- **Processing**: Analyzes product images to extract structured specifications

### Data Layer
- **Amazon DynamoDB**: NoSQL database for storing extracted product specifications
- **Table Structure**:
  - Primary Key: `imageId` (String)
  - Attributes: `timestamp`, `s3Key`, `productName`, `brand`, `category`, `price`, `dimensions`, `weight`, `description`, `additionalDetails`

### API Layer
- **Amazon API Gateway**: REST API endpoints for frontend communication
- **Endpoints**:
  - `POST /upload`: Image upload endpoint
  - `GET /data/{imageId}`: Retrieve extracted data
  - `GET /data`: List all processed images

## Data Flow

### Image Upload Flow
1. User selects image in React frontend
2. Frontend calls API Gateway `/upload` endpoint
3. `ImageUploadHandler` Lambda generates pre-signed S3 URL
4. Frontend uploads image directly to S3 using pre-signed URL
5. S3 triggers `OCRProcessor` Lambda via event notification

### OCR Processing Flow
1. `OCRProcessor` Lambda receives S3 event notification
2. Lambda retrieves image from S3 bucket
3. Lambda invokes Amazon Bedrock with Claude model
4. Claude analyzes image and extracts product specifications
5. Lambda stores structured data in DynamoDB
6. Processing status updated for frontend polling

### Data Retrieval Flow
1. Frontend polls API Gateway `/data/{imageId}` endpoint
2. `DataRetriever` Lambda queries DynamoDB
3. Extracted specifications returned to frontend
4. Frontend renders product details in user interface

## Security Design

### IAM Roles and Policies
- **Lambda Execution Role**:
  - S3: `GetObject` on image bucket
  - DynamoDB: `PutItem`, `GetItem`, `Query` on specifications table
  - Bedrock: `InvokeModel` for Claude access
  - CloudWatch: `CreateLogGroup`, `CreateLogStream`, `PutLogEvents`

- **API Gateway Role**:
  - Lambda: `InvokeFunction` for all handler functions

### Data Security
- S3 bucket with server-side encryption enabled
- DynamoDB encryption at rest using AWS managed keys
- API Gateway with CORS configuration for frontend access

## Infrastructure as Code

### CDK Implementation
- **Stack Components**:
  - S3 Bucket with event notifications
  - DynamoDB table with appropriate indexes
  - Lambda functions with proper IAM roles
  - API Gateway with REST endpoints
  - Bedrock model access configuration

### Deployment Strategy
- Single CDK stack deployment
- No CI/CD pipeline required
- Local development environment setup
- Environment-specific configuration through CDK context

## Performance Considerations

### Scalability
- Lambda functions auto-scale based on demand
- DynamoDB on-demand billing for variable workloads
- S3 handles unlimited image storage

### Latency Optimization
- Lambda functions in same region as other services
- DynamoDB single-table design for fast queries
- Frontend polling with exponential backoff

## Error Handling

### Processing Failures
- Lambda retry logic for transient failures
- Dead letter queues for failed OCR processing
- Error logging to CloudWatch for debugging

### Frontend Error States
- Upload failure notifications
- Processing timeout handling
- Network connectivity error messages

## Testing Strategy

### Unit Testing
- Lambda function unit tests with mocked AWS services
- Frontend component testing with Jest and React Testing Library

### Integration Testing
- End-to-end testing with sample images from ~/ea_sample_docs/ocr
- API Gateway endpoint testing
- DynamoDB data validation

### UI Testing
- Complete user workflow validation
- Drag-and-drop functionality testing
- Real-time status update verification
- Data rendering accuracy testing

## Monitoring and Logging

### CloudWatch Integration
- Lambda function logs and metrics
- API Gateway access logs
- DynamoDB performance metrics
- Custom metrics for OCR processing success rates

### Alerting
- Lambda function error rate alarms
- DynamoDB throttling alerts
- API Gateway 4xx/5xx error monitoring
