# 🔥 Firebase Domain Authorization Fix

## Issue
Firebase Error: `auth/unauthorized-domain` - The domain `thuranth.vercel.app` is not authorized for OAuth operations.

## Quick Fix Steps

### 1. Add Authorized Domain to Firebase Console
1. Go to [Firebase Console](https://console.firebase.google.com/project/thuranth-7fd40/authentication/settings)
2. Navigate to **Authentication** → **Settings** → **Authorized domains**
3. Click **Add domain**
4. Add: `thuranth.vercel.app`
5. Click **Save**

### 2. Also Add These Domains (for testing):
- `thuranth.vercel.app`
- `thuranth-*.vercel.app` (for preview deployments)
- `localhost` (should already be there)

### 3. Create Test User in Firebase
1. Go to **Authentication** → **Users**
2. Click **Add user**
3. Email: `test@thuranth.com`
4. Password: `test123456`
5. Click **Add user**

## Alternative: Skip Firebase Auth for Now
If you want to bypass auth temporarily, I can create a demo mode that skips authentication.