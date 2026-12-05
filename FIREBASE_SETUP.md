# Firebase setup

1. Create a Firebase project and register a web app. In **Authentication**, enable the **Email/Password** provider. Create a Firestore database.
2. The public Firebase Web app settings provided for this project are configured as client-side defaults. You can override them locally with `.env.local` or in Vercel's environment settings using the names in `.env.example`. These web app settings are public client configuration; never put a Firebase Admin SDK private key in the site.
3. Deploy the Firestore rules from this project with the Firebase CLI:

   ```sh
   firebase deploy --only firestore:rules --project YOUR_FIREBASE_PROJECT_ID
   ```

4. Create your admin account through the normal sign-up form. In Firebase Console, open **Authentication → Users**, copy that account's UID, then create a document at `admins/UID` in Firestore. The document can contain a field such as `createdAt`; its contents are not used by the app. Only the project owner should create admin documents.
5. Sign in at `/admin` using that account's email and password. Firebase Authentication verifies the password; the app never stores it in Firestore. The Firestore rules restrict profile access to each account and grant the admin dashboard access only to UIDs with an `admins/{uid}` document.

The rules must be deployed to Firebase for the admin restriction to protect user data. The Vercel rewrite serves the dashboard at `/admin`; Firebase Authentication and Firestore remain hosted by Google.
