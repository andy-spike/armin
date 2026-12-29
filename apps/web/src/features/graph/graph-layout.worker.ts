import {
  computeGraphLayoutResponse,
  type GraphLayoutWorkerRequest,
} from "@/features/graph/graph-layout-worker";

self.onmessage = (event: MessageEvent<GraphLayoutWorkerRequest>) => {
  self.postMessage(computeGraphLayoutResponse(event.data));
};
