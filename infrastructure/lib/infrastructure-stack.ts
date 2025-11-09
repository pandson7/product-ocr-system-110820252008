import * as cdk from 'aws-cdk-lib';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as s3n from 'aws-cdk-lib/aws-s3-notifications';
import { Construct } from 'constructs';

export class ProductOcrStack110820252008 extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const suffix = '110820252008';

    // DynamoDB Table for storing extracted product specifications
    const productTable = new dynamodb.Table(this, `ProductSpecsTable${suffix}`, {
      tableName: `product-specs-${suffix}`,
      partitionKey: { name: 'imageId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PROVISIONED,
      readCapacity: 5,
      writeCapacity: 5,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // Enable auto scaling
    productTable.autoScaleReadCapacity({
      minCapacity: 1,
      maxCapacity: 10,
    });
    productTable.autoScaleWriteCapacity({
      minCapacity: 1,
      maxCapacity: 10,
    });

    // S3 Bucket for image storage
    const imageBucket = new s3.Bucket(this, `ImageBucket${suffix}`, {
      bucketName: `product-images-${suffix}`,
      cors: [{
        allowedMethods: [s3.HttpMethods.GET, s3.HttpMethods.POST, s3.HttpMethods.PUT],
        allowedOrigins: ['*'],
        allowedHeaders: ['*'],
      }],
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    // IAM Role for Lambda functions
    const lambdaRole = new iam.Role(this, `LambdaRole${suffix}`, {
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSLambdaBasicExecutionRole'),
      ],
      inlinePolicies: {
        S3Access: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: ['s3:GetObject', 's3:PutObject'],
              resources: [imageBucket.bucketArn + '/*'],
            }),
          ],
        }),
        DynamoDBAccess: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: ['dynamodb:PutItem', 'dynamodb:GetItem', 'dynamodb:Query', 'dynamodb:Scan'],
              resources: [productTable.tableArn],
            }),
          ],
        }),
        BedrockAccess: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: ['bedrock:InvokeModel'],
              resources: [
                'arn:aws:bedrock:*:*:inference-profile/global.anthropic.claude-sonnet-4-20250514-v1:0',
                'arn:aws:bedrock:*::foundation-model/anthropic.claude-sonnet-4-20250514-v1:0'
              ],
            }),
          ],
        }),
      },
    });

    // Lambda function for handling image uploads
    const uploadHandler = new lambda.Function(this, `UploadHandler${suffix}`, {
      functionName: `upload-handler-${suffix}`,
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      role: lambdaRole,
      code: lambda.Code.fromInline(`
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');

const s3Client = new S3Client({ region: process.env.AWS_REGION });

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'OPTIONS,POST,GET'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    const body = JSON.parse(event.body);
    const { fileName, fileType } = body;
    
    if (!fileName || !fileType) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'fileName and fileType are required' })
      };
    }

    const imageId = Date.now().toString();
    const key = \`images/\${imageId}-\${fileName}\`;
    
    const command = new PutObjectCommand({
      Bucket: process.env.BUCKET_NAME,
      Key: key,
      ContentType: fileType,
    });

    const signedUrl = await getSignedUrl(s3Client, command, { expiresIn: 3600 });

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        uploadUrl: signedUrl,
        imageId,
        key
      })
    };
  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Internal server error' })
    };
  }
};
      `),
      environment: {
        BUCKET_NAME: imageBucket.bucketName,
        TABLE_NAME: productTable.tableName,
      },
    });

    // Lambda function for OCR processing
    const ocrProcessor = new lambda.Function(this, `OCRProcessor${suffix}`, {
      functionName: `ocr-processor-${suffix}`,
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      role: lambdaRole,
      timeout: cdk.Duration.minutes(5),
      code: lambda.Code.fromInline(`
const { S3Client, GetObjectCommand } = require('@aws-sdk/client-s3');
const { DynamoDBClient, PutItemCommand } = require('@aws-sdk/client-dynamodb');
const { BedrockRuntimeClient, InvokeModelCommand } = require('@aws-sdk/client-bedrock-runtime');

const s3Client = new S3Client({ region: process.env.AWS_REGION });
const dynamoClient = new DynamoDBClient({ region: process.env.AWS_REGION });
const bedrockClient = new BedrockRuntimeClient({ region: process.env.AWS_REGION });

exports.handler = async (event) => {
  try {
    for (const record of event.Records) {
      const bucket = record.s3.bucket.name;
      const key = decodeURIComponent(record.s3.object.key.replace(/\\+/g, ' '));
      
      console.log(\`Processing image: \${key}\`);
      
      // Get image from S3
      const getObjectCommand = new GetObjectCommand({ Bucket: bucket, Key: key });
      const s3Response = await s3Client.send(getObjectCommand);
      const imageBytes = await s3Response.Body.transformToByteArray();
      
      // Prepare Bedrock request
      const prompt = \`Analyze this product image and extract the following information in JSON format:
{
  "productName": "name of the product",
  "brand": "brand name",
  "category": "product category",
  "price": "price if visible",
  "dimensions": "dimensions if visible",
  "weight": "weight if visible",
  "description": "detailed description of the product",
  "additionalDetails": "any other visible product details"
}

Please provide only the JSON response without any additional text.\`;

      const bedrockRequest = {
        modelId: 'global.anthropic.claude-sonnet-4-20250514-v1:0',
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify({
          anthropic_version: 'bedrock-2023-05-31',
          max_tokens: 1000,
          messages: [{
            role: 'user',
            content: [{
              type: 'image',
              source: {
                type: 'base64',
                media_type: s3Response.ContentType || 'image/jpeg',
                data: Buffer.from(imageBytes).toString('base64')
              }
            }, {
              type: 'text',
              text: prompt
            }]
          }]
        })
      };

      // Invoke Bedrock
      const bedrockCommand = new InvokeModelCommand(bedrockRequest);
      const bedrockResponse = await bedrockClient.send(bedrockCommand);
      const responseBody = JSON.parse(new TextDecoder().decode(bedrockResponse.body));
      
      let extractedData;
      try {
        const content = responseBody.content[0].text;
        // Remove markdown code blocks if present
        const cleanContent = content.replace(/\`\`\`json\\n?|\`\`\`\\n?/g, '').trim();
        extractedData = JSON.parse(cleanContent);
      } catch (parseError) {
        console.error('Error parsing Bedrock response:', parseError);
        extractedData = {
          productName: 'Unable to extract',
          brand: 'Unable to extract',
          category: 'Unable to extract',
          price: 'Unable to extract',
          dimensions: 'Unable to extract',
          weight: 'Unable to extract',
          description: 'Unable to extract product details',
          additionalDetails: 'Processing error occurred'
        };
      }

      // Extract imageId from key
      const imageId = key.split('/')[1].split('-')[0];
      
      // Store in DynamoDB
      const dynamoCommand = new PutItemCommand({
        TableName: process.env.TABLE_NAME,
        Item: {
          imageId: { S: imageId },
          timestamp: { S: new Date().toISOString() },
          s3Key: { S: key },
          productName: { S: extractedData.productName || 'Unknown' },
          brand: { S: extractedData.brand || 'Unknown' },
          category: { S: extractedData.category || 'Unknown' },
          price: { S: extractedData.price || 'Not specified' },
          dimensions: { S: extractedData.dimensions || 'Not specified' },
          weight: { S: extractedData.weight || 'Not specified' },
          description: { S: extractedData.description || 'No description available' },
          additionalDetails: { S: extractedData.additionalDetails || 'None' }
        }
      });

      await dynamoClient.send(dynamoCommand);
      console.log(\`Successfully processed image \${imageId}\`);
    }
    
    return { statusCode: 200, body: 'Processing complete' };
  } catch (error) {
    console.error('Error processing image:', error);
    throw error;
  }
};
      `),
      environment: {
        BUCKET_NAME: imageBucket.bucketName,
        TABLE_NAME: productTable.tableName,
      },
    });

    // Lambda function for data retrieval
    const dataRetriever = new lambda.Function(this, `DataRetriever${suffix}`, {
      functionName: `data-retriever-${suffix}`,
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      role: lambdaRole,
      code: lambda.Code.fromInline(`
const { DynamoDBClient, GetItemCommand, ScanCommand } = require('@aws-sdk/client-dynamodb');

const dynamoClient = new DynamoDBClient({ region: process.env.AWS_REGION });

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'OPTIONS,POST,GET'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    const imageId = event.pathParameters?.imageId;
    
    if (imageId) {
      // Get specific item
      const command = new GetItemCommand({
        TableName: process.env.TABLE_NAME,
        Key: { imageId: { S: imageId } }
      });
      
      const response = await dynamoClient.send(command);
      
      if (!response.Item) {
        return {
          statusCode: 404,
          headers,
          body: JSON.stringify({ error: 'Item not found' })
        };
      }
      
      const item = {
        imageId: response.Item.imageId.S,
        timestamp: response.Item.timestamp.S,
        s3Key: response.Item.s3Key.S,
        productName: response.Item.productName.S,
        brand: response.Item.brand.S,
        category: response.Item.category.S,
        price: response.Item.price.S,
        dimensions: response.Item.dimensions.S,
        weight: response.Item.weight.S,
        description: response.Item.description.S,
        additionalDetails: response.Item.additionalDetails.S
      };
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify(item)
      };
    } else {
      // Get all items
      const command = new ScanCommand({
        TableName: process.env.TABLE_NAME
      });
      
      const response = await dynamoClient.send(command);
      
      const items = response.Items.map(item => ({
        imageId: item.imageId.S,
        timestamp: item.timestamp.S,
        s3Key: item.s3Key.S,
        productName: item.productName.S,
        brand: item.brand.S,
        category: item.category.S,
        price: item.price.S,
        dimensions: item.dimensions.S,
        weight: item.weight.S,
        description: item.description.S,
        additionalDetails: item.additionalDetails.S
      }));
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify(items)
      };
    }
  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Internal server error' })
    };
  }
};
      `),
      environment: {
        TABLE_NAME: productTable.tableName,
      },
    });

    // Add S3 event notification to trigger OCR processor
    imageBucket.addEventNotification(
      s3.EventType.OBJECT_CREATED,
      new s3n.LambdaDestination(ocrProcessor),
      { prefix: 'images/' }
    );

    // API Gateway
    const api = new apigateway.RestApi(this, `ProductOcrApi${suffix}`, {
      restApiName: `product-ocr-api-${suffix}`,
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ['Content-Type', 'X-Amz-Date', 'Authorization', 'X-Api-Key'],
      },
    });

    // API Gateway integrations
    const uploadIntegration = new apigateway.LambdaIntegration(uploadHandler);
    const dataIntegration = new apigateway.LambdaIntegration(dataRetriever);

    // API endpoints
    api.root.addResource('upload').addMethod('POST', uploadIntegration);
    const dataResource = api.root.addResource('data');
    dataResource.addMethod('GET', dataIntegration);
    dataResource.addResource('{imageId}').addMethod('GET', dataIntegration);

    // Output the API URL
    new cdk.CfnOutput(this, 'ApiUrl', {
      value: api.url,
      description: 'API Gateway URL',
    });

    new cdk.CfnOutput(this, 'BucketName', {
      value: imageBucket.bucketName,
      description: 'S3 Bucket Name',
    });
  }
}
