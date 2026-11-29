interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

type PagesFunction<Env = unknown> = (context: {
  request: Request;
  env: Env;
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
  next: () => Promise<Response>;
  params: Record<string, string>;
}) => Response | Promise<Response>;
