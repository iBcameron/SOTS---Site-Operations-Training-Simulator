/* SOTS: connection settings for the connected copy published at /live/ (see docs/SETUP.md).
   These are public identifiers, not passwords. Never put a client secret in this file. */
window.APP_CONFIG = {
  apiUrl: 'https://script.google.com/macros/s/AKfycbweJ6SNRsE0dSkyuDhzCoORkP_IF0g1FLPQLb34RA-KxjXvu2X_gOnl66VvdmEk0AZP/exec',  // Apps Script web app (Deploy → Manage deployments)
  clientId: '313828948745-qadpn5gucvlfso8k5ul09vf6383bls5q.apps.googleusercontent.com',  // Google Cloud OAuth Web client
  domain: '',    // blank: any Google account listed on the Access tab
  movedTo: '',
  programUrl: 'https://github.com/iBcameron/SOTS---Site-Operations-Training-Simulator/releases/latest/download/HATS-Setup.exe'  // the Windows program's installer (built by .github/workflows/desktop.yml)
};
