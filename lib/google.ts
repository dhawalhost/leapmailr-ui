/** Explains the short codes that the server adds to the address after a visit to Google. */
export const googleProblems: Record<string, string> = {
  exists: 'This address already has an account. Sign in with your password, then link Google under Settings, Password and sign-in. If you did not set that password, use “Forgot password” first.',
  unverified: 'Google has not confirmed that this email address is yours. Verify it with Google, or create an account with a password.',
  taken: 'That Google account is already linked to another LeapMailr account.',
  other: 'That is not the Google account linked to this LeapMailr account. Nothing was deleted.',
  refused: 'Google did not give LeapMailr the access it asked for. Try again and leave the box ticked.',
  cancelled: 'You cancelled on Google’s page. Nothing was changed.',
  expired: 'That took too long or was opened in another browser. Please try again.',
  off: 'This server is not set up to use Google.',
  failed: 'Google could not be reached. Please try again.',
};
