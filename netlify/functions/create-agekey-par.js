export async function handler(event) {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  const { redirectUri, state, ageminSessionToken, referenceId } = JSON.parse(event.body || "{}");

  if (!ageminSessionToken) {
    return { statusCode: 400, body: JSON.stringify({ error: "Missing Agemin session token" }) };
  }

  const authorizationDetails = [
    {
      type: "age_verification",
      age: { at_least_years: Number(process.env.AGEMIN_MIN_AGE || 1) },
      method: process.env.AGEKEY_VERIFICATION_METHOD || "facial_age_estimation",
      verification_id: referenceId || crypto.randomUUID(),
      verified_at: new Date().toISOString(),
      provenance: process.env.AGEKEY_PROVENANCE
    }
  ];

  const formData = new URLSearchParams({
    client_id: process.env.AGEKEY_CLIENT_ID,
    client_secret: process.env.AGEKEY_CLIENT_SECRET,
    scope: "openid",
    response_type: "none",
    type: "age_verification",
    redirect_uri: redirectUri,
    state: state,
    authorization_details: JSON.stringify(authorizationDetails)
  });

  const parEndpoint = "https://agekey.org" + "/v1/oidc/create/par";

  const response = await fetch(parEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: formData.toString()
  });

  const data = await response.json();

  return {
    statusCode: response.status,
    body: JSON.stringify(data)
  };
}
