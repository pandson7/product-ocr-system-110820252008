# Product Image OCR Processing System - Architecture Diagrams

This directory contains comprehensive AWS architecture diagrams for the Product Image OCR Processing System, generated based on the technical design specification.

## Diagrams Overview

### 1. product-ocr-architecture.png
**High-Level System Architecture**
- Shows the main components and their relationships
- Illustrates the serverless architecture pattern
- Displays data flow between frontend, API Gateway, Lambda functions, storage, and AI services
- Includes monitoring with CloudWatch

**Key Components:**
- React Frontend (User Interface)
- API Gateway (REST API endpoints)
- Lambda Functions (ImageUploadHandler, OCRProcessor, DataRetriever)
- S3 Bucket (Image storage)
- DynamoDB (Product specifications storage)
- Amazon Bedrock with Claude 3 Sonnet (OCR processing)
- CloudWatch (Monitoring and logging)

### 2. product-ocr-detailed-architecture.png
**Detailed Architecture with Security**
- Comprehensive view including security and IAM components
- Shows encryption at rest and in transit
- Displays IAM roles and permissions
- Includes CORS configuration and monitoring details

**Additional Security Components:**
- IAM Execution Roles for Lambda functions
- Server-side encryption for S3
- Encryption at rest for DynamoDB
- CORS configuration for API Gateway
- CloudWatch Logs for detailed logging

### 3. product-ocr-data-flow.png
**Step-by-Step Data Flow**
- Sequential processing steps from image upload to result display
- Shows the complete user journey
- Illustrates asynchronous processing with S3 events
- Details the polling mechanism for result retrieval

**Processing Steps:**
1. User selects and uploads image through React frontend
2. API Gateway generates pre-signed S3 URL
3. Direct upload to S3 bucket
4. S3 event triggers OCR processing Lambda
5. Bedrock analyzes image and extracts product specifications
6. Results stored in DynamoDB
7. Frontend polls for results and displays extracted data

## Architecture Patterns

### Serverless Architecture
- No server management required
- Auto-scaling based on demand
- Pay-per-use pricing model
- High availability and fault tolerance

### Event-Driven Processing
- S3 events trigger OCR processing
- Asynchronous processing for better user experience
- Decoupled components for better maintainability

### Security Best Practices
- IAM roles with least privilege access
- Encryption at rest and in transit
- CORS configuration for secure frontend access
- CloudWatch monitoring for security events

## Technology Stack

- **Frontend**: React.js (Single Page Application)
- **API**: Amazon API Gateway (REST API)
- **Compute**: AWS Lambda (Node.js 18.x runtime)
- **Storage**: Amazon S3 (Image storage)
- **Database**: Amazon DynamoDB (NoSQL)
- **AI/ML**: Amazon Bedrock with Claude 3 Sonnet
- **Monitoring**: Amazon CloudWatch
- **Security**: AWS IAM, encryption services

## Deployment Considerations

- Single AWS region deployment
- CDK for Infrastructure as Code
- Environment-specific configurations
- No CI/CD pipeline required for initial deployment
- Local development environment setup

## Performance Characteristics

- **Scalability**: Auto-scaling Lambda functions and DynamoDB
- **Latency**: Optimized with same-region deployment
- **Availability**: Multi-AZ deployment with AWS managed services
- **Cost**: On-demand pricing with no idle costs

## Monitoring and Observability

- CloudWatch metrics for all services
- Custom metrics for OCR processing success rates
- Error logging and alerting
- Performance monitoring and optimization
