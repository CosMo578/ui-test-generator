declare module "broken-link-checker" {
  export class HtmlChecker {
    constructor(
      options: Record<string, unknown>,
      handlers: {
        link?: (result: {
          url?: { original?: string };
          broken?: boolean;
          brokenReason?: string;
        }) => void;
        complete?: () => void;
      },
    );
    scan(html: string, baseURL: string | URL): boolean;
  }
}
