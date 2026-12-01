// The fake server is loaded only when VITE_USE_MOCK=true, so it is never part
// of the code real users download.
export const getMockApi = async () => (await import("./mockServer")).mockApi;
