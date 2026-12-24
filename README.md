# React App Deployment Guide - Ubuntu EC2 with Nginx

This guide covers deploying the React dashboard app to an Ubuntu EC2 server.

**Target Directory:** `/var/www/refresh`

---

## Prerequisites

- AWS EC2 instance running Ubuntu (20.04 or 22.04)
- SSH access to the server (`.pem` key file)
- Domain name (optional, can use EC2 public IP)

---

## Step 1: Build the React App (Local Machine)

Open terminal in your project directory and run:

```bash
npm run build
```

This creates a `dist` folder containing production-ready files.

---

## Step 2: Connect to EC2 Server

```bash
ssh -i your-key.pem ubuntu@your-ec2-public-ip
```

---

## Step 3: Install Nginx on EC2

```bash
sudo apt update
sudo apt install nginx -y
```

Verify Nginx is running:

```bash
sudo systemctl status nginx
```

---

## Step 4: Create Project Directory

```bash
sudo mkdir -p /var/www/refresh
sudo chown -R $USER:$USER /var/www/refresh
sudo chmod -R 755 /var/www/refresh
```

---

## Step 5: Transfer Build Files to EC2

### Option A: Using SCP (from local machine)

```bash
scp -i your-key.pem -r dist/* ubuntu@your-ec2-ip:/var/www/refresh/
```

### Option B: Using FileZilla/WinSCP

1. Connect using SFTP protocol
2. Host: your-ec2-public-ip
3. Username: ubuntu
4. Key file: your-key.pem
5. Upload contents of `dist` folder to `/var/www/refresh/`

### Option C: Using rsync (faster for updates)

```bash
rsync -avz -e "ssh -i your-key.pem" dist/* ubuntu@your-ec2-ip:/var/www/refresh/
```

---

## Step 6: Configure Nginx

Create a new Nginx configuration file:

```bash
sudo nano /etc/nginx/sites-available/refresh
```

Paste the following configuration:

```nginx
server {
    listen 80;
    server_name your-domain.com;  # Replace with your domain or EC2 public IP

    root /var/www/refresh;
    index index.html;

    # Handle React Router (SPA routing)
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Cache static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/javascript application/json application/xml+rss;
}
```

Save and exit (Ctrl+X, then Y, then Enter).

---

## Step 7: Enable the Site

```bash
# Create symlink to enable site
sudo ln -s /etc/nginx/sites-available/refresh /etc/nginx/sites-enabled/

# Remove default Nginx site
sudo rm /etc/nginx/sites-enabled/default

# Test Nginx configuration
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx
```

---

## Step 8: Configure EC2 Security Group

In AWS Console:

1. Go to EC2 > Security Groups
2. Select your instance's security group
3. Edit inbound rules
4. Add the following rules:

| Type  | Port | Source    |
|-------|------|-----------|
| HTTP  | 80   | 0.0.0.0/0 |
| HTTPS | 443  | 0.0.0.0/0 |

---

## Step 9: (Optional) Add SSL with Let's Encrypt

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx -y

# Get SSL certificate
sudo certbot --nginx -d your-domain.com

# Auto-renewal is set up automatically. Test it with:
sudo certbot renew --dry-run
```

---

## Useful Commands

| Task | Command |
|------|---------|
| Test Nginx config | `sudo nginx -t` |
| Restart Nginx | `sudo systemctl restart nginx` |
| Reload Nginx (no downtime) | `sudo systemctl reload nginx` |
| Check Nginx status | `sudo systemctl status nginx` |
| View access logs | `sudo tail -f /var/log/nginx/access.log` |
| View error logs | `sudo tail -f /var/log/nginx/error.log` |
| Check disk space | `df -h` |

---

## Deploying Updates

When you make changes to your app:

1. Build locally:
   ```bash
   npm run build
   ```

2. Upload new files:
   ```bash
   scp -i your-key.pem -r dist/* ubuntu@your-ec2-ip:/var/www/refresh/
   ```

3. Clear browser cache or hard refresh (Ctrl+Shift+R)

---

## Troubleshooting

### 502 Bad Gateway
- Check if Nginx is running: `sudo systemctl status nginx`
- Check error logs: `sudo tail -f /var/log/nginx/error.log`

### 403 Forbidden
- Check file permissions: `sudo chmod -R 755 /var/www/refresh`
- Check ownership: `sudo chown -R www-data:www-data /var/www/refresh`

### Page Not Found on Refresh
- Ensure `try_files $uri $uri/ /index.html;` is in your Nginx config
- Restart Nginx: `sudo systemctl restart nginx`

### API Calls Not Working
- Check CORS settings on your API server
- Verify `VITE_API_URL` in `.env.production` is correct
- Check browser console for errors

---

## File Structure on Server

After deployment, `/var/www/refresh/` should contain:

```
/var/www/refresh/
├── index.html
├── assets/
│   ├── index-[hash].js
│   ├── index-[hash].css
│   └── ... (other assets)
├── favicon.ico (if added)
└── vite.svg
```

---

## Environment Variables

For production, create `.env.production` in your project before building:

```env
VITE_API_URL=https://your-production-api.com/api
VITE_APP_NAME=Dashboard
```

Vite automatically uses `.env.production` when running `npm run build`.
"# refresh-react-dashboard" 
"# refresh-react-dashboard" 
"# refresh-react-dashboard" 
