/* SOTS: connection settings (see docs/SETUP.md).
   Left blank, the app runs as a simulator: everything stays in this browser and nothing is sent anywhere.
   Fill these in only to connect a copy to its own server. */
window.APP_CONFIG = {
  apiUrl: '',    // Apps Script web app address (Deploy → Manage deployments)
  clientId: '',  // Google Cloud OAuth Web client
  domain: '',    // only accounts from this Google Workspace domain can sign in
  movedTo: '',   // only if the app moves to a new address: put the new address here, in the old copy
  programUrl: '' // a connected copy only: where its Windows program is downloaded
};
