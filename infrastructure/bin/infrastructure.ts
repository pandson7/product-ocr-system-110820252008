#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { ProductOcrStack110820252008 } from '../lib/infrastructure-stack';

const app = new cdk.App();
new ProductOcrStack110820252008(app, 'ProductOcrStack110820252008', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION,
  },
});
