# AWS Pricing Analysis: Product Image OCR Processing System

## Executive Summary

This document provides a comprehensive cost analysis for the AWS Product Image OCR Processing System based on the technical design specifications. The system utilizes a serverless architecture with Amazon S3, Lambda, Bedrock (Claude 3 Sonnet), DynamoDB, and API Gateway.

**Estimated Monthly Costs:**
- **Low Usage (100 images/month):** $2.50 - $5.00
- **Medium Usage (1,000 images/month):** $15.00 - $30.00  
- **High Usage (10,000 images/month):** $120.00 - $250.00

## Architecture Overview

The system consists of:
- **Frontend:** React application (hosted locally)
- **Storage:** Amazon S3 for image storage
- **Processing:** AWS Lambda functions (Node.js 18.x)
- **AI/ML:** Amazon Bedrock with Claude 3 Sonnet
- **Database:** Amazon DynamoDB (on-demand)
- **API:** Amazon API Gateway (REST API)

## Detailed Cost Breakdown by Service

### 1. Amazon S3 (Image Storage)

**Pricing Model:** Pay-as-you-go storage and requests

**Storage Costs:**
- First 50 TB/month: $0.023 per GB
- Next 450 TB/month: $0.022 per GB
- Over 500 TB/month: $0.021 per GB

**Request Costs (not included in retrieved pricing):**
- PUT/COPY/POST/LIST: ~$0.0005 per 1,000 requests
- GET/SELECT: ~$0.0004 per 1,000 requests

**Usage Scenarios:**
- **Low (100 images/month):** ~50 MB storage = $0.001/month
- **Medium (1,000 images/month):** ~500 MB storage = $0.01/month
- **High (10,000 images/month):** ~5 GB storage = $0.12/month

### 2. AWS Lambda (Processing Functions)

**Pricing Model:** Pay per request and compute time

**Request Pricing:**
- $0.20 per 1 million requests

**Compute Pricing (x86):**
- Tier 1 (0-6B GB-seconds): $0.0000166667 per GB-second
- Tier 2 (6B-15B GB-seconds): $0.0000150000 per GB-second
- Tier 3 (15B+ GB-seconds): $0.0000133334 per GB-second

**Free Tier:**
- 1 million requests per month
- 400,000 GB-seconds per month

**Estimated Lambda Usage:**
- 3 functions: ImageUploadHandler, OCRProcessor, DataRetriever
- Average memory: 512 MB
- Average execution time: 2-5 seconds per function

**Usage Scenarios:**
- **Low (100 images/month):** ~300 requests, ~600 GB-seconds = FREE (within free tier)
- **Medium (1,000 images/month):** ~3,000 requests, ~6,000 GB-seconds = $0.10/month
- **High (10,000 images/month):** ~30,000 requests, ~60,000 GB-seconds = $1.00/month

### 3. Amazon Bedrock (Claude 3 Sonnet)

**Pricing Model:** Pay per token (input and output)

**Claude 3 Sonnet Pricing (estimated from available data):**
- Input tokens: $3.00 per million tokens
- Output tokens: $15.00 per million tokens

**Token Estimation per Image:**
- Input: ~2,000 tokens (image analysis prompt)
- Output: ~500 tokens (structured product data)

**Usage Scenarios:**
- **Low (100 images/month):** 
  - Input: 200K tokens = $0.60
  - Output: 50K tokens = $0.75
  - **Total: $1.35/month**

- **Medium (1,000 images/month):**
  - Input: 2M tokens = $6.00
  - Output: 500K tokens = $7.50
  - **Total: $13.50/month**

- **High (10,000 images/month):**
  - Input: 20M tokens = $60.00
  - Output: 5M tokens = $75.00
  - **Total: $135.00/month**

### 4. Amazon DynamoDB (Data Storage)

**Pricing Model:** On-demand billing

**Read Request Units:**
- $0.125 per million read request units

**Write Request Units:**
- $0.625 per million write request units

**Storage:**
- First 25 GB: FREE
- Beyond 25 GB: $0.25 per GB-month

**Usage Scenarios:**
- **Low (100 images/month):** 
  - Writes: 100 = $0.00006
  - Reads: 500 = $0.00006
  - Storage: <1 GB = FREE
  - **Total: $0.0001/month**

- **Medium (1,000 images/month):**
  - Writes: 1,000 = $0.0006
  - Reads: 5,000 = $0.0006
  - Storage: ~5 GB = FREE
  - **Total: $0.001/month**

- **High (10,000 images/month):**
  - Writes: 10,000 = $0.006
  - Reads: 50,000 = $0.006
  - Storage: ~25 GB = FREE
  - **Total: $0.012/month**

### 5. Amazon API Gateway (REST API)

**Pricing Model:** Pay per API call

**REST API Pricing:**
- First 333 million requests: $3.50 per million
- Next 667 million requests: $2.80 per million
- Next 19 billion requests: $2.38 per million
- Over 20 billion requests: $1.51 per million

**Usage Scenarios:**
- **Low (100 images/month):** ~500 API calls = $0.002/month
- **Medium (1,000 images/month):** ~5,000 API calls = $0.018/month
- **High (10,000 images/month):** ~50,000 API calls = $0.175/month

## Monthly Cost Summary

### Low Usage (100 images/month)
| Service | Cost |
|---------|------|
| S3 Storage | $0.001 |
| Lambda | $0.00 (Free Tier) |
| Bedrock (Claude) | $1.35 |
| DynamoDB | $0.0001 |
| API Gateway | $0.002 |
| **TOTAL** | **$1.35** |

### Medium Usage (1,000 images/month)
| Service | Cost |
|---------|------|
| S3 Storage | $0.01 |
| Lambda | $0.10 |
| Bedrock (Claude) | $13.50 |
| DynamoDB | $0.001 |
| API Gateway | $0.018 |
| **TOTAL** | **$13.63** |

### High Usage (10,000 images/month)
| Service | Cost |
|---------|------|
| S3 Storage | $0.12 |
| Lambda | $1.00 |
| Bedrock (Claude) | $135.00 |
| DynamoDB | $0.012 |
| API Gateway | $0.175 |
| **TOTAL** | **$136.31** |

## Cost Optimization Recommendations

### Immediate Optimizations
1. **Bedrock Model Selection:** Consider using Claude 3.5 Haiku ($0.25/$1.25 per million tokens) for simpler OCR tasks
2. **Lambda Memory Optimization:** Right-size Lambda memory allocation based on actual usage
3. **S3 Lifecycle Policies:** Implement lifecycle policies to move old images to cheaper storage classes
4. **DynamoDB Optimization:** Use single-table design to minimize read/write operations

### Long-term Optimizations
1. **Reserved Capacity:** Consider DynamoDB reserved capacity for predictable workloads
2. **Batch Processing:** Implement batch processing for multiple images to reduce per-image costs
3. **Caching:** Implement API Gateway caching for frequently accessed data
4. **Compression:** Compress images before storage to reduce S3 costs

## Cost Monitoring and Alerts

### Recommended CloudWatch Alarms
1. **Monthly Bedrock Costs:** Alert when costs exceed $50/month
2. **Lambda Invocation Count:** Monitor for unexpected spikes
3. **DynamoDB Throttling:** Alert on read/write throttling events
4. **S3 Storage Growth:** Monitor storage growth trends

### Cost Allocation Tags
- **Project:** product-ocr-system
- **Environment:** production/development
- **Component:** frontend/backend/storage/ai

## Assumptions and Exclusions

### Assumptions
- Average image size: 500 KB
- Claude 3 Sonnet token usage as estimated
- Standard ON DEMAND pricing model
- US East (N. Virginia) region
- No data transfer costs between services in same region

### Exclusions
- Data transfer costs to/from internet
- CloudWatch logging costs
- Development and testing costs
- Custom domain and SSL certificate costs
- Backup and disaster recovery costs
- Support plan costs

## Free Tier Benefits

### First 12 Months (New AWS Accounts)
- **Lambda:** 1M requests + 400K GB-seconds per month
- **DynamoDB:** 25 GB storage + 25 read/write capacity units
- **API Gateway:** 1M API calls per month
- **S3:** 5 GB standard storage + 20K GET + 2K PUT requests

### Always Free
- **DynamoDB:** 25 GB storage + 25 read/write capacity units per month
- **Lambda:** 1M requests + 400K GB-seconds per month

## Conclusion

The Product Image OCR Processing System is cost-effective for low to medium usage scenarios, with Amazon Bedrock being the primary cost driver. The serverless architecture ensures you only pay for actual usage, making it ideal for variable workloads.

**Key Cost Drivers:**
1. **Amazon Bedrock (Claude):** 85-95% of total costs
2. **AWS Lambda:** 5-10% of total costs
3. **Other services:** <5% of total costs

**Recommendations:**
- Start with Claude 3.5 Haiku for cost optimization
- Monitor Bedrock token usage closely
- Implement batch processing for high-volume scenarios
- Consider reserved capacity for predictable workloads

---

*This analysis is based on current AWS pricing as of November 2025 and actual costs may vary based on usage patterns and AWS pricing changes.*
