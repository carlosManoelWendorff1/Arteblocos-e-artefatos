import type { Instrumentation } from "next";
import { logErro } from "@/lib/log";

/** Todo erro não tratado no servidor (página, Server Action, rota) vai para o log com a rota de onde veio. */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  logErro(`${context.routeType} ${context.routePath} (${request.method} ${request.path})`, err);
};
