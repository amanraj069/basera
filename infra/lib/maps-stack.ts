import { CfnOutput, Stack, type StackProps } from "aws-cdk-lib";
import { CfnAPIKey } from "aws-cdk-lib/aws-location";
import type { Construct } from "constructs";

export interface MapsStackProps extends StackProps {
  // Sites allowed to load map tiles with this key.
  referers: string[];
}

// Browser key for Amazon Location map tiles. It can only read tiles and
// only from the listed sites, so it is safe to ship in the web app.
export class MapsStack extends Stack {
  constructor(scope: Construct, id: string, props: MapsStackProps) {
    super(scope, id, props);

    const key = new CfnAPIKey(this, "MapKey", {
      keyName: "basera-map-tiles",
      description: "Map tiles for the Basera web app",
      noExpiry: true,
      // Location asks for this before it changes a key that is in use.
      forceUpdate: true,
      restrictions: {
        allowActions: ["geo-maps:GetTile", "geo-maps:GetStaticMap"],
        allowResources: [`arn:aws:geo-maps:${this.region}::provider/default`],
        allowReferers: props.referers,
      },
    });

    new CfnOutput(this, "MapKeyName", { value: key.keyName });
  }
}
