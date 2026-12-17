import { CfnOutput, RemovalPolicy, Stack, type StackProps, Validations } from "aws-cdk-lib";
import {
  Distribution,
  PriceClass,
  ResponseHeadersPolicy,
  ViewerProtocolPolicy,
} from "aws-cdk-lib/aws-cloudfront";
import { S3BucketOrigin } from "aws-cdk-lib/aws-cloudfront-origins";
import { BlockPublicAccess, Bucket, BucketEncryption, ObjectOwnership } from "aws-cdk-lib/aws-s3";
import type { Construct } from "constructs";

// Stand in page until the web app is exported in Stage 4.
// Uploaded by hand with bin/placeholder.ts, because the account cannot run the
// CDK deployment helper Lambda yet.
export const PLACEHOLDER = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>basera</title>
<style>
  :root { color-scheme: light dark; --bg: #F6F6F3; --text: #17171A; --text-2: #55565C; }
  @media (prefers-color-scheme: dark) { :root { --bg: #0F1011; --text: #ECECE8; --text-2: #A6A8AD; } }
  body { margin: 0; background: var(--bg); color: var(--text); font: 16px/24px system-ui, sans-serif; }
  main { max-width: 560px; padding: 80px 24px; }
  h1 { font-size: 28px; line-height: 34px; margin: 0 0 8px; }
  p { margin: 0; color: var(--text-2); }
</style>
</head>
<body>
<main>
  <h1>basera</h1>
  <p>A bed, confirmed. The Tonight page will appear here.</p>
</main>
</body>
</html>
`;

export class WebStack extends Stack {
  readonly distribution: Distribution;
  readonly siteBucket: Bucket;

  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    const logBucket = new Bucket(this, "Logs", {
      blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
      encryption: BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      // CloudFront standard logs still write through ACLs.
      objectOwnership: ObjectOwnership.OBJECT_WRITER,
      removalPolicy: RemovalPolicy.RETAIN_ON_UPDATE_OR_DELETE,
    });
    Validations.of(logBucket).acknowledge({
      id: "AwsSolutions::AwsSolutions-S1",
      reason: "This bucket is the log target itself.",
    });

    this.siteBucket = new Bucket(this, "Site", {
      blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
      encryption: BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      serverAccessLogsBucket: logBucket,
      serverAccessLogsPrefix: "site/",
      removalPolicy: RemovalPolicy.RETAIN_ON_UPDATE_OR_DELETE,
    });

    this.distribution = new Distribution(this, "Cdn", {
      defaultRootObject: "index.html",
      defaultBehavior: {
        origin: S3BucketOrigin.withOriginAccessControl(this.siteBucket),
        viewerProtocolPolicy: ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        responseHeadersPolicy: ResponseHeadersPolicy.SECURITY_HEADERS,
      },
      priceClass: PriceClass.PRICE_CLASS_200,
      enableLogging: true,
      logBucket,
      logFilePrefix: "cdn/",
    });
    Validations.of(this.distribution).acknowledge(
      {
        id: "AwsSolutions::AwsSolutions-CFR1",
        reason: "The public page is open to everyone, so no geo restriction.",
      },
      {
        id: "AwsSolutions::AwsSolutions-CFR2",
        reason: "WAF is a paid service. API Gateway throttling caps abuse instead.",
      },
      {
        id: "AwsSolutions::AwsSolutions-CFR4",
        reason: "No custom domain, so the default CloudFront certificate sets the TLS floor.",
      },
    );

    new CfnOutput(this, "WebUrl", { value: `https://${this.distribution.distributionDomainName}` });
    new CfnOutput(this, "SiteBucketName", { value: this.siteBucket.bucketName });
  }
}
