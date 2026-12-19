import { REWRITE } from "./web-stack";

// Runs the edge function the way CloudFront does, with a viewer request.
const rewrite = (uri: string): string => {
  const handler = new Function(`${REWRITE}; return handler;`)() as (e: {
    request: { uri: string };
  }) => { uri: string };
  return handler({ request: { uri } }).uri;
};

describe("clean paths on the hosted site", () => {
  it("serves the exported page for a deep link", () => {
    expect(rewrite("/tonight")).toBe("/tonight.html");
    expect(rewrite("/blankets/give")).toBe("/blankets/give.html");
  });

  it("serves the index for a folder", () => {
    expect(rewrite("/")).toBe("/index.html");
    expect(rewrite("/control/")).toBe("/control/index.html");
  });

  it("leaves a file with an ending alone", () => {
    expect(rewrite("/_next/static/chunks/app.js")).toBe("/_next/static/chunks/app.js");
    expect(rewrite("/aws/lambda.png")).toBe("/aws/lambda.png");
    expect(rewrite("/v1.2/tonight")).toBe("/v1.2/tonight.html");
  });
});
