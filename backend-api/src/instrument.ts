import "dotenv/config";
import * as Sentry from "@sentry/node";

const dsn = process.env.SENTRY_DSN?.trim();

if (dsn) {
  const isProduction = process.env.NODE_ENV === "production";

  Sentry.init({
    dsn,
    environment:
      process.env.SENTRY_ENVIRONMENT || process.env.NODE_ENV || "development",
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      genAI: { inputs: false, outputs: false },
      databaseQueryData: false,
      queues: false,
      stackFrameVariables: false,
    },
    tracesSampleRate: isProduction ? 0.1 : 1,
    beforeSend(event) {
      if (event.request) {
        delete event.request.data;
        delete event.request.cookies;
        delete event.request.query_string;

        if (event.request.url) {
          event.request.url = event.request.url.split("?")[0].split("#")[0];
        }

        if (event.request.headers) {
          for (const headerName of Object.keys(event.request.headers)) {
            if (
              /authorization|cookie|token|secret|api[-_]key|password/i.test(
                headerName
              )
            ) {
              delete event.request.headers[headerName];
            }
          }
        }
      }

      return event;
    },
  });
}
