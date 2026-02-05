# Thuranth Platform - Vercel Deployment Guide

## Overview
This guide will help you deploy the Thuranth Platform dispatcher web application to Vercel.

## Prerequisites
1. **Vercel Account**: Sign up at [vercel.com](https://vercel.com)
2. **GitHub Repository**: Your code should be in a GitHub repository
3. **Environment Variables**: Configure the required environment variables

## Deployment Steps

### 1. Install Vercel CLI (Optional)
```bash
npm install -g vercel
```

### 2. Deploy via GitHub Integration (Recommended)

1. **Connect GitHub to Vercel**:
   - Go to [vercel.com/dashboard](https://vercel.com/dashboard)
   - Click "New Project"
   - Import your GitHub repository

2. **Configure Build Settings**:
   - **Framework Preset**: Other
   - **Root Directory**: Leave empty (monorepo root)
   - **Build Command**: `npm run vercel-build`
   - **Output Directory**: `apps/dispatcher-web/dist`
   - **Install Command**: `npm install`

3. **Environment Variables**:
   Add these environment variables in Vercel dashboard:
   ```
   VITE_API_BASE_URL=https://your-api-domain.com/api
   VITE_WS_URL=https://your-api-domain.com
   VITE_GOOGLE_MAPS_API_KEY=AIzaSyC6cVc-f9ZFugq2W3JOgCW6N6SyesQo44I
   VITE_GOOGLE_MAPS_LIBRARIES=places,geometry
   VITE_SUPABASE_URL=https://rrhyprstuvudbwwxzfxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJyaHlwcnN0dXZ1ZGJ3d3h6Znh4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzAyMTUxOTksImV4cCI6MjA4NTc5MTE5OX0.U3o9XTXT1U3ALfKClj33sQh8EgocFLVbYBFEAPb61iQ
   NODE_ENV=production
   ```

4. **Deploy**: Click "Deploy" and wait for the build to complete

### 3. Deploy via CLI (Alternative)

1. **Login to Vercel**:
   ```bash
   vercel login
   ```

2. **Deploy**:
   ```bash
   vercel --prod
   ```

## Important Configuration Files

### vercel.json
```json
{
  "version": 2,
  "buildCommand": "npm run vercel-build",
  "outputDirectory": "apps/dispatcher-web/dist",
  "installCommand": "npm install",
  "framework": null,
  "rewrites": [
    {
      "source": "/((?!api/).*)",
      "destination": "/index.html"
    }
  ],
  "env": {
    "NODE_ENV": "production"
  }
}
```

### package.json Scripts
- `vercel-build`: Builds only the web application for deployment
- `build:web`: Builds the dispatcher web app specifically

## Backend Services

**Important**: Vercel only hosts the frontend application. Your backend services need to be deployed separately:

1. **API Gateway & Services**: Deploy to platforms like:
   - Railway
   - Render
   - DigitalOcean App Platform
   - AWS ECS/Lambda
   - Google Cloud Run

2. **Database**: Already using Supabase (hosted)

3. **Update API URLs**: Once backend is deployed, update `VITE_API_BASE_URL` and `VITE_WS_URL` in Vercel environment variables

## Post-Deployment Checklist

- [ ] Frontend deployed successfully
- [ ] Environment variables configured
- [ ] Backend services deployed separately
- [ ] API URLs updated to point to production backend
- [ ] Google Maps API key configured
- [ ] Supabase connection working
- [ ] Firebase authentication working
- [ ] WebSocket connections working (if backend supports)

## Troubleshooting

### Build Failures
- Check build logs in Vercel dashboard
- Ensure all TypeScript errors are resolved
- Verify environment variables are set

### Runtime Issues
- Check browser console for errors
- Verify API endpoints are accessible
- Check CORS configuration on backend

### Performance
- Enable Vercel Analytics
- Monitor Core Web Vitals
- Consider code splitting for large bundles

## Domain Configuration

1. **Custom Domain**: Add your custom domain in Vercel dashboard
2. **SSL**: Automatically provided by Vercel
3. **DNS**: Update DNS records as instructed by Vercel

## Monitoring

- **Vercel Analytics**: Built-in performance monitoring
- **Error Tracking**: Consider integrating Sentry
- **Uptime Monitoring**: Use services like UptimeRobot

## Security Considerations

- Environment variables are secure in Vercel
- API keys are not exposed in client-side code
- HTTPS is enforced by default
- Consider implementing rate limiting on backend APIs

## Cost Optimization

- **Hobby Plan**: Free for personal projects
- **Pro Plan**: $20/month for commercial use
- **Function Execution**: Monitor usage to avoid overages
- **Bandwidth**: Optimize images and assets

## Support

- **Vercel Documentation**: [vercel.com/docs](https://vercel.com/docs)
- **Community**: [github.com/vercel/vercel/discussions](https://github.com/vercel/vercel/discussions)
- **Support**: Available for Pro and Enterprise plans