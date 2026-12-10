import { Redirect } from 'expo-router';

/** Any unknown URL (e.g. the preview hosted under a sub-path) lands on the app's start screen. */
export default function NotFound() {
  return <Redirect href="/" />;
}
