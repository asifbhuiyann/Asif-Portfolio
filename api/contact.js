export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { name, email, subject, message } = req.body;

  if (!name || !email || !subject || !message) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    // Step 1: Authenticate to Salesforce via Client Credentials flow
    const tokenResponse = await fetch(`${process.env.SF_LOGIN_URL}/services/oauth2/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: process.env.SF_CLIENT_ID,
        client_secret: process.env.SF_CLIENT_SECRET,
      }),
    });

    const tokenData = await tokenResponse.json();

    if (!tokenResponse.ok) {
      console.error('Salesforce auth error:', tokenData);
      return res.status(502).json({ error: 'Failed to authenticate with Salesforce' });
    }

    const { access_token, instance_url } = tokenData;

    // Step 2: Create the Inbox__c record
    const sfResponse = await fetch(`${instance_url}/services/data/v60.0/sobjects/Inbox__c/`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        Name__c: name,
        Email__c: email,
        Subject__c: subject,
        Message__c: message,
        RecordTypeId: process.env.SF_INBOX_RECORD_TYPE_ID,
      }),
    });

    const sfData = await sfResponse.json();

    if (!sfResponse.ok) {
      console.error('Salesforce create error:', sfData);
      return res.status(502).json({ error: 'Failed to save message to Salesforce' });
    }

    return res.status(200).json({ success: true, id: sfData.id });
  } catch (err) {
    console.error('Contact form error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}