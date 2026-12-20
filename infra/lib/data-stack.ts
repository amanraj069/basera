import {
  CfnOutput,
  Duration,
  RemovalPolicy,
  Stack,
  type StackProps,
  Validations,
} from "aws-cdk-lib";
import { AttributeType, Billing, TableEncryptionV2, TableV2 } from "aws-cdk-lib/aws-dynamodb";
import { BlockPublicAccess, Bucket, BucketEncryption, ObjectOwnership } from "aws-cdk-lib/aws-s3";
import type { Construct } from "constructs";

// Raw page archive and the single table.
export class DataStack extends Stack {
  readonly rawBucket: Bucket;
  readonly table: TableV2;
  readonly testTable: TableV2;

  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    const logBucket = new Bucket(this, "AccessLogs", {
      blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
      encryption: BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      objectOwnership: ObjectOwnership.BUCKET_OWNER_PREFERRED,
      // Access logs are only useful for a while. This keeps storage bounded.
      lifecycleRules: [{ expiration: Duration.days(90) }],
      removalPolicy: RemovalPolicy.RETAIN,
    });
    Validations.of(logBucket).acknowledge({
      id: "AwsSolutions::AwsSolutions-S1",
      reason: "This bucket is the access log target itself.",
    });

    // Shelter board pages as saved on harvest day, with contact details removed.
    this.rawBucket = new Bucket(this, "RawPages", {
      blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
      encryption: BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      versioned: true,
      // A page saved again keeps its old copy for 90 days, then lets it go.
      lifecycleRules: [
        { noncurrentVersionExpiration: Duration.days(90) },
        // Report photos go with their reports. The bucket keeps versions, so
        // the old version is removed a day after the photo itself.
        {
          id: "report-photos",
          prefix: "photos/",
          expiration: Duration.days(2),
          noncurrentVersionExpiration: Duration.days(1),
        },
      ],
      serverAccessLogsBucket: logBucket,
      serverAccessLogsPrefix: "raw-pages/",
      removalPolicy: RemovalPolicy.RETAIN,
    });

    // Single table. Reports expire through the ttl attribute.
    this.table = this.singleTable("Table", "basera", RemovalPolicy.RETAIN);
    // Same shape, used only by end to end tests so they never touch real nights.
    this.testTable = this.singleTable("TestTable", "basera-test", RemovalPolicy.DESTROY);

    new CfnOutput(this, "RawBucketName", { value: this.rawBucket.bucketName });
    new CfnOutput(this, "TableName", { value: this.table.tableName });
    new CfnOutput(this, "TestTableName", { value: this.testTable.tableName });
  }

  private singleTable(id: string, tableName: string, removalPolicy: RemovalPolicy): TableV2 {
    return new TableV2(this, id, {
      tableName,
      partitionKey: { name: "PK", type: AttributeType.STRING },
      sortKey: { name: "SK", type: AttributeType.STRING },
      billing: Billing.onDemand(),
      encryption: TableEncryptionV2.awsManagedKey(),
      pointInTimeRecoverySpecification: { pointInTimeRecoveryEnabled: true },
      timeToLiveAttribute: "ttl",
      globalSecondaryIndexes: [
        {
          indexName: "GSI1",
          partitionKey: { name: "GSI1PK", type: AttributeType.STRING },
          sortKey: { name: "GSI1SK", type: AttributeType.STRING },
        },
      ],
      removalPolicy,
    });
  }
}
