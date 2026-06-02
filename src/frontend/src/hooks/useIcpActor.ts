import { HttpAgent } from "@icp-sdk/core/agent";
import { AuthClient } from "@dfinity/auth-client";
import { useEffect, useState } from "react";
import { ExternalBlob } from "@/backend";
import type { CreateActorOptions } from "@/backend";

const CANISTER_ID =
  (import.meta as unknown as Record<string, Record<string, string>>).env
    ?.CANISTER_ID_BACKEND ?? "";

const II_URL =
  (import.meta as unknown as Record<string, Record<string, string>>).env
    ?.II_URL ?? "https://identity.internetcomputer.org/";

// Shared auth client singleton
let _authClient: AuthClient | null = null;
async function getAuthClient(): Promise<AuthClient> {
  if (!_authClient) {
    _authClient = await AuthClient.create();
  }
  return _authClient;
}

/**
 * Drop-in replacement for the ICP identity actor hook.
 * Returns `{ actor, isFetching }` where `actor` is created via `createActor`.
 */
export function useActor<T>(
  createActor: (
    canisterId: string,
    uploadFile: (file: ExternalBlob) => Promise<Uint8Array>,
    downloadFile: (file: Uint8Array) => Promise<ExternalBlob>,
    options?: CreateActorOptions,
  ) => T,
): { actor: T | null; isFetching: boolean } {
  const [actor, setActor] = useState<T | null>(null);
  const [isFetching, setIsFetching] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const authClient = await getAuthClient();
        const identity = authClient.getIdentity();
        const agent = await HttpAgent.create({ identity });
        // Fetch root key only in local dev
        if (
          typeof window !== "undefined" &&
          window.location.hostname === "localhost"
        ) {
          await agent.fetchRootKey();
        }
        const noopUpload = async (_file: ExternalBlob): Promise<Uint8Array> =>
          new Uint8Array();
        const noopDownload = async (
          _file: Uint8Array,
        ): Promise<ExternalBlob> => ExternalBlob.fromURL("");
        const a = createActor(CANISTER_ID, noopUpload, noopDownload, { agent });
        if (!cancelled) setActor(a);
      } catch (err) {
        console.error("useActor: failed to create actor", err);
      } finally {
        if (!cancelled) setIsFetching(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [createActor]);

  return { actor, isFetching };
}

export { II_URL, getAuthClient };
