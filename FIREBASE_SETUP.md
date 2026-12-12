# Firebase setup

1. Create a Firebase project and register a web app. In **Authentication**, enable the **Email/Password** provider. Create a Firestore database.
2. The public Firebase Web app settings provided for this project are configured as client-side defaults. You can override them locally with `.env.local` or in Vercel's environment settings using the names in `.env.example`. These web app settings are public client configuration; never put a Firebase Admin SDK private key in the site.
3. Deploy the Firestore rules from this project with the Firebase CLI:

   ```sh
   firebase deploy --only firestore:rules --project YOUR_FIREBASE_PROJECT_ID
   ```

4. Create the administrator account in Firebase Console under **Authentication → Users**. Copy its UID and create a Firestore document at `admins/UID`; its contents are not used by the app. Only the project owner should create admin accounts and admin documents.
5. Open `/admin` and sign in with that account. The dashboard edits text, images, links, section visibility, and section order on every public page. Published overrides are stored in the `siteContent` collection; public visitors can read them, but only administrators can change them.

The rules must be deployed to Firebase for admin-only editing to take effect. The Vercel rewrite serves the dashboard at `/admin`; Firebase Authentication and Firestore remain hosted by Google.
