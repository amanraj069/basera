import {
  CfnOutput,
  Duration,
  RemovalPolicy,
  Stack,
  type StackProps,
  Validations,
} from "aws-cdk-lib";
import {
  AccountRecovery,
  CfnUserPoolGroup,
  FeaturePlan,
  UserPool,
  type UserPoolClient,
} from "aws-cdk-lib/aws-cognito";
import type { Construct } from "constructs";

export const ROLE_GROUPS = ["officer", "crew", "caretaker", "volunteer"] as const;

// Sign in for the three night roles. Users are seeded, never self registered.
export class AuthStack extends Stack {
  readonly userPool: UserPool;
  readonly webClient: UserPoolClient;

  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    this.userPool = new UserPool(this, "Users", {
      userPoolName: "basera-users",
      selfSignUpEnabled: false,
      signInAliases: { username: true },
      featurePlan: FeaturePlan.ESSENTIALS,
      accountRecovery: AccountRecovery.NONE,
      passwordPolicy: {
        minLength: 12,
        requireDigits: true,
        requireLowercase: true,
        requireUppercase: true,
        requireSymbols: true,
        tempPasswordValidity: Duration.days(3),
      },
      deletionProtection: true,
      removalPolicy: RemovalPolicy.RETAIN,
    });
    Validations.of(this.userPool).acknowledge(
      {
        id: "AwsSolutions::AwsSolutions-COG2",
        reason: "Seeded demo users sign in from the about page, so MFA is off.",
      },
      {
        id: "AwsSolutions::AwsSolutions-COG8",
        reason: "Threat protection needs the paid Plus plan. Self sign up is off.",
      },
    );

    for (const group of ROLE_GROUPS) {
      new CfnUserPoolGroup(this, `Group-${group}`, {
        userPoolId: this.userPool.userPoolId,
        groupName: group,
      });
    }

    this.webClient = this.userPool.addClient("Web", {
      generateSecret: false,
      authFlows: { userSrp: true },
      preventUserExistenceErrors: true,
      accessTokenValidity: Duration.hours(8),
      idTokenValidity: Duration.hours(8),
    });

    // Server side only: the "Try a role" endpoint signs in as a seeded user
    // with the password kept in SSM. Browsers never see these passwords.
    const demoClient = this.userPool.addClient("Demo", {
      generateSecret: false,
      authFlows: { adminUserPassword: true },
      preventUserExistenceErrors: true,
      accessTokenValidity: Duration.hours(2),
      idTokenValidity: Duration.hours(2),
    });

    new CfnOutput(this, "UserPoolId", { value: this.userPool.userPoolId });
    new CfnOutput(this, "DemoClientId", { value: demoClient.userPoolClientId });
    new CfnOutput(this, "WebClientId", { value: this.webClient.userPoolClientId });
  }
}
