/**
 * Private read/write bridge for .portfolio-cache.json.
 *
 * Setup (script.google.com, signed in as the owner of the Drive file):
 *  1. New project, paste this file.
 *  2. Project Settings > Script properties, add:
 *       FILE_ID  the Drive file's ID
 *       SECRET   a long random value (openssl rand -hex 32)
 *  3. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
 *     Requests without the secret are refused.
 *  4. Put the /exec URL and the same secret in the app's environment as
 *     GDRIVE_SCRIPT_URL and GDRIVE_SECRET.
 *  5. In Drive, set the file's General access to Restricted.
 */
function doPost(e) {
  try {
    var props = PropertiesService.getScriptProperties();
    var secret = props.getProperty('SECRET');
    var req = JSON.parse(e.postData.contents);
    if (!secret || req.secret !== secret) return reply({ ok: false, error: 'Not authorised' });
    var file = DriveApp.getFileById(props.getProperty('FILE_ID'));

    if (req.action === 'load') {
      return reply({ ok: true, data: JSON.parse(file.getBlob().getDataAsString('UTF-8')) });
    }
    if (req.action === 'save') {
      // Refuse a partial cache, so an empty server can't wipe good data.
      if (!req.data || !req.data.rajanish || !req.data.aswini) {
        return reply({ ok: false, error: 'Refused: cache must contain both users' });
      }
      file.setContent(JSON.stringify(req.data, null, 2));
      return reply({ ok: true });
    }
    return reply({ ok: false, error: 'Unknown action' });
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  }
}

function reply(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
