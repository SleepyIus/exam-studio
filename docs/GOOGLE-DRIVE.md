# Google Drive backup setup

The optional integration works on static GitHub Pages. It uses Google Identity Services in the browser and the Drive REST API. No backend, API key, client secret, service account, or refresh token is required.

## Current checkpoint

The public OAuth client ID is configured for GitHub Pages and the local verification origin. Live Google authorization, upload, checksum verification, and restore passed using three synthetic exams with four attached PDFs. Restored question data, PDF bytes, saved responses, and completed reports matched their sources. The 485 automated tests also pass; simulated browser tests cover failures and separate-library transfer.

Google audience is still in **Testing**, limited to configured test accounts. Public rollout and live receiving-device validation are separate from the completed local round trip. File and copy/paste backups remain available independently of Google.

## One-time registration

1. Open [Google Cloud Console](https://console.cloud.google.com/). The owner must accept any first-use terms. Create a dedicated Exam Studio project without adding billing or enrolling in a paid quota tier.
2. Enable **Google Drive API**. Configure Google Auth Platform branding/audience with the owner’s support/contact email. Use External for classmates outside a single Workspace organization. Follow Google’s displayed testing, publication, domain, and branding requirements; do not bypass verification warnings.
3. Register the minimum scope: `https://www.googleapis.com/auth/drive.file`. The app does not request full Drive or email-reading permission. During testing, add only authorized test accounts.
4. Create an OAuth client of type **Web application**. Add the production JavaScript origin `https://sleepyius.github.io`. Add `http://127.0.0.1:4347` only for local verification. Origins do not include `/exam-studio/`; this integration uses Google's popup token model, not a redirect callback.
5. Set the public client ID in `dist/drive-config.mjs`. Never save a client secret, access token, or credentials download in the repository. A client ID is public configuration.
6. Supply the app homepage and the deployed `privacy.html` page wherever Google requests them. Testing status is not a public launch for classmates; finish any applicable production/branding requirements before broad rollout.
7. Verify the actual consent flow, complete synthetic-library upload, checksum confirmation, and restore in a second browser/device. Verify reconnect after reload and Google permission expiry. Keep real exams out of public test artifacts.

## Behavior

- Google sign-in loads only after Connect. Tokens stay in memory and expire; a user gesture is required to reconnect. No unattended backups run with the app closed or the device asleep.
- Automatic backup is off until enabled for the connected account. Saved changes are checked every 30 seconds and uploaded at most once per five minutes. Manual **Back up now** is also available. Only successfully saved local content is backed up.
- Each upload creates a new JSON snapshot with all available PDF bytes. The app checks Drive's file size and SHA-256 against the uploaded bytes, then marks it complete. Interrupted/unverified uploads never replace a good copy and are excluded from the restore list.
- Each browser has its own identifier/name. Retain five completed snapshots per browser; move older owned files to Trash only after a new verified upload. Other browsers’ snapshots remain intact. An interrupted upload can leave an incomplete file in Drive; it may be removed manually.
- Restore downloads and verifies the file before the existing confirmation/import flow. It adds copies and preserves existing exams. This is backup/restore, not automatic conflict resolution or account synchronization.
- API access and sign-in failures do not prevent local practice. Storage quotas, offline state, expired permission, and failed verification have distinct messages. Backup status is in Tools & backup.
- Google Drive storage belongs to each connected user. Standard Workspace API quota is currently available without billing; additional Drive storage is optional. Do not enroll the owner in a paid tier as part of setup.

## References

- [Google browser token model](https://developers.google.com/identity/oauth2/web/guides/use-token-model)
- [Drive scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)
- [Drive upload API](https://developers.google.com/workspace/drive/api/guides/manage-uploads)
- [Workspace API quota tiers](https://developers.google.com/workspace/guides/quota-usage-tiers)

Run `node --test tests/*.test.mjs`. Drive unit tests use a fake API and synthetic PDFs; they are not proof of live OAuth configuration.
