type RuntimeStoreProvider = "memory" | "redis";
type EventIngestionProvider = "simulator" | "nexla";
type WebActionProvider = "mock" | "tinyfish";
type ApiGatewayProvider = "express" | "wundergraph";

function asRuntimeStoreProvider(value: string | undefined): RuntimeStoreProvider {
  return value === "redis" ? "redis" : "memory";
}

function asEventIngestionProvider(
  value: string | undefined
): EventIngestionProvider {
  return value === "nexla" ? "nexla" : "simulator";
}

function asWebActionProvider(value: string | undefined): WebActionProvider {
  return value === "tinyfish" ? "tinyfish" : "mock";
}

function asApiGatewayProvider(value: string | undefined): ApiGatewayProvider {
  return value === "wundergraph" ? "wundergraph" : "express";
}

export const providerConfig = {
  runtimeStoreProvider: asRuntimeStoreProvider(
    process.env.RUNTIME_STORE_PROVIDER
  ),
  eventIngestionProvider: asEventIngestionProvider(
    process.env.EVENT_INGESTION_PROVIDER
  ),
  webActionProvider: asWebActionProvider(process.env.WEB_ACTION_PROVIDER),
  apiGatewayProvider: asApiGatewayProvider(process.env.API_GATEWAY_PROVIDER)
};
