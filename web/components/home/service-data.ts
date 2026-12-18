import type { Words } from "@/lib/lang";

// The AWS services Basera runs on. Logos are the official AWS Architecture
// Icons. The colour is each service's own, shown only on hover.
export interface Service {
  id: string;
  name: string;
  short: string;
  colour: string;
  role: Words;
}

export const SERVICES: Service[] = [
  {
    id: "step-functions",
    name: "AWS Step Functions",
    short: "Step Functions",
    colour: "#E7157B",
    role: { en: "Runs each night, step by step", hi: "हर रात को कदम दर कदम चलाता है" },
  },
  {
    id: "location",
    name: "Amazon Location",
    short: "Location",
    colour: "#DD344C",
    role: { en: "Finds the nearest free bed", hi: "सबसे पास का खाली बिस्तर ढूँढता है" },
  },
  {
    id: "bedrock",
    name: "Amazon Bedrock",
    short: "Bedrock",
    colour: "#01A88D",
    role: { en: "Writes the crew briefing", hi: "क्रू की ब्रीफ़िंग लिखता है" },
  },
  {
    id: "polly",
    name: "Amazon Polly",
    short: "Polly",
    colour: "#01A88D",
    role: { en: "Reads the briefing aloud", hi: "ब्रीफ़िंग पढ़कर सुनाता है" },
  },
  {
    id: "dynamodb",
    name: "Amazon DynamoDB",
    short: "DynamoDB",
    colour: "#C925D1",
    role: { en: "Holds reports for 48 hours", hi: "सूचनाएँ 48 घंटे रखता है" },
  },
  {
    id: "s3",
    name: "Amazon S3",
    short: "S3",
    colour: "#7AA116",
    role: { en: "Stores shelters and replays", hi: "आश्रय और रीप्ले सहेजता है" },
  },
  {
    id: "cloudwatch",
    name: "Amazon CloudWatch",
    short: "CloudWatch",
    colour: "#E7157B",
    role: { en: "Watches every night run", hi: "हर रात के रन पर नज़र रखता है" },
  },
  {
    id: "sns",
    name: "Amazon SNS",
    short: "SNS",
    colour: "#E7157B",
    role: { en: "Alerts the officer", hi: "अधिकारी को सूचना भेजता है" },
  },
];

export const serviceById = (id: string) => SERVICES.find((s) => s.id === id)!;
