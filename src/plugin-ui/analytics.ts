// Anonymous usage events for the project's GA4 property, over the Measurement Protocol. The secret only lets its holder
// send events, not read or change the property.
const MEASUREMENT_ID = "G-GDYV2D72G4";
const API_SECRET = "VYCI9ULMRnWzxTDuoWDK5w";
const ENDPOINT = `https://www.google-analytics.com/mp/collect?measurement_id=${MEASUREMENT_ID}&api_secret=${API_SECRET}`;
const openedAt = Date.now();

// code.js sends the client ID once it has read it from Figma's storage, or null when the user turned the count off.
const { promise: clientId, resolve: setClientId } = Promise.withResolvers<string | null>();
export { setClientId };

export async function track(name: string, params: Record<string, string | number>): Promise<void> {
  const id = await clientId;
  if (id === null) return;
  const body = {
    client_id: id,
    events: [
      {
        name,
        params: { session_id: String(openedAt), engagement_time_msec: Math.max(100, Date.now() - openedAt), ...params },
      },
    ],
  };
  try {
    await fetch(ENDPOINT, { method: "POST", body: JSON.stringify(body), keepalive: true });
  } catch (error) {
    console.warn(`Usage event ${name} wasn't sent:`, error); // analytics must never break the plugin
  }
}
