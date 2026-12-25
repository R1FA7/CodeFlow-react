import { getData, request } from "./client";

export const storeCode = (snippet) => getData("/codeShare", { method: "POST", body: snippet });
export const getSharedCode = (shareId) => getData(`/codeShare/${encodeURIComponent(shareId)}`);
export const getMySharedCodes = () => getData("/codeShare/mine");
export const deleteSharedCode = (shareId) => request(`/codeShare/${encodeURIComponent(shareId)}`, { method: "DELETE" });
