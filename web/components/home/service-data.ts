import type { Words } from "@/lib/lang";

// The AWS services Basera runs on. Logos are the official AWS Architecture
// Icons. The colour is each service's own, shown only on hover.
export interface Service {
  id: string;
  name: string;
  short: string;
  colour: string;
  role: Words;
  proof: string;
}

export const SERVICES: Service[] = [
  {
    id: "step-functions",
    name: "AWS Step Functions",
    short: "Step Functions",
    colour: "#E7157B",
    role: {
      en: "One night is one run. Every wait has a timeout.",
      hi: "हर रात एक रन है। हर इंतज़ार की समय सीमा है।",
    },
    proof: "Standard · Map over vans and stops · activities",
  },
  {
    id: "location",
    name: "Amazon Location",
    short: "Location",
    colour: "#DD344C",
    role: { en: "Nearest free bed by drive time.", hi: "गाड़ी के समय से सबसे पास का खाली बिस्तर।" },
    proof: "Route calculator · ap-south-1",
  },
  {
    id: "bedrock",
    name: "Amazon Bedrock",
    short: "Bedrock",
    colour: "#01A88D",
    role: {
      en: "Writes the Hindi briefing. Code checks every number.",
      hi: "हिंदी ब्रीफ़िंग लिखता है। कोड हर संख्या जाँचता है।",
    },
    proof: "Nova Micro · Guardrail on",
  },
  {
    id: "polly",
    name: "Amazon Polly",
    short: "Polly",
    colour: "#01A88D",
    role: { en: "Reads the briefing aloud in Hindi.", hi: "ब्रीफ़िंग हिंदी में पढ़कर सुनाता है।" },
    proof: "Kajal · neural",
  },
  {
    id: "dynamodb",
    name: "Amazon DynamoDB",
    short: "DynamoDB",
    colour: "#C925D1",
    role: {
      en: "Reports delete themselves after 48 hours.",
      hi: "सूचनाएँ 48 घंटे बाद अपने आप मिट जाती हैं।",
    },
    proof: "TTL 48 h",
  },
  {
    id: "s3",
    name: "Amazon S3",
    short: "S3",
    colour: "#7AA116",
    role: {
      en: "Keeps the harvested shelters and every saved night.",
      hi: "हार्वेस्ट किए आश्रय और हर सेव की गई रात रखता है।",
    },
    proof: "Harvest · replays",
  },
  {
    id: "cloudwatch",
    name: "Amazon CloudWatch",
    short: "CloudWatch",
    colour: "#E7157B",
    role: { en: "Alarms when a night run fails.", hi: "रात का रन फ़ेल होने पर अलार्म।" },
    proof: "Dashboard · alarms",
  },
  {
    id: "sns",
    name: "Amazon SNS",
    short: "SNS",
    colour: "#E7157B",
    role: {
      en: "Emails the officer when nobody answers.",
      hi: "कोई जवाब न दे तो अफ़सर को ईमेल करता है।",
    },
    proof: "Escalation email",
  },
];

export const serviceById = (id: string) => SERVICES.find((s) => s.id === id)!;
