import { useState, useEffect } from 'react';
import { Settings, Phone, Mail, Percent, Gift, QrCode, Link, Smartphone, Download, Save } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useAppSettings, useUpdateAppSettings } from './hooks';
import { LoadingSpinner } from '@/shared/components/feedback';

export default function AppSettingsPage() {
  // App settings form state
  const [appSettingsForm, setAppSettingsForm] = useState({
    title: '',
    phone: '',
    email: '',
    gst: 0,
    platform_fee: 0,
    conversion_rate: 0,
    referral_points: 0,
    scan_points: 0,
    app_store_url: '',
    play_store_url: '',
    referral_link: '',
  });
  const [appSettingsSuccess, setAppSettingsSuccess] = useState(false);

  // Queries and mutations
  const { data: appSettingsResponse, isLoading: isLoadingAppSettings } = useAppSettings();
  const { mutate: updateAppSettings, isPending: isUpdatingAppSettings } = useUpdateAppSettings();

  const appSettingsData = appSettingsResponse?.data;

  // Populate app settings form when data loads
  useEffect(() => {
    if (appSettingsData) {
      setAppSettingsForm({
        title: appSettingsData.title || '',
        phone: appSettingsData.phone || '',
        email: appSettingsData.email || '',
        gst: appSettingsData.gst || 0,
        platform_fee: appSettingsData.platform_fee || 0,
        conversion_rate: appSettingsData.conversion_rate || 0,
        referral_points: appSettingsData.referral_points || 0,
        scan_points: appSettingsData.scan_points || 0,
        app_store_url: appSettingsData.app_store_url || '',
        play_store_url: appSettingsData.play_store_url || '',
        referral_link: appSettingsData.referral_link || '',
      });
    }
  }, [appSettingsData]);

  // Handle app settings input changes
  const handleAppSettingsChange = (field, value) => {
    setAppSettingsForm((prev) => ({ ...prev, [field]: value }));
    setAppSettingsSuccess(false);
  };

  // Handle app settings submit
  const handleAppSettingsSubmit = (e) => {
    e.preventDefault();
    if (!appSettingsData?.id) return;

    updateAppSettings({
      id: appSettingsData.id,
      title: appSettingsForm.title,
      phone: appSettingsForm.phone,
      email: appSettingsForm.email,
      gst: parseFloat(appSettingsForm.gst) || 0,
      platform_fee: parseFloat(appSettingsForm.platform_fee) || 0,
      conversion_rate: parseFloat(appSettingsForm.conversion_rate) || 0,
      referral_points: parseInt(appSettingsForm.referral_points) || 0,
      scan_points: parseInt(appSettingsForm.scan_points) || 0,
      app_store_url: appSettingsForm.app_store_url || null,
      play_store_url: appSettingsForm.play_store_url || null,
      referral_link: appSettingsForm.referral_link,
    }, {
      onSuccess: (response) => {
        if (response.code === 200) {
          setAppSettingsSuccess(true);
          setTimeout(() => setAppSettingsSuccess(false), 3000);
        }
      },
    });
  };

  // Download QR code as PNG
  const handleDownloadQR = () => {
    const svg = document.getElementById('settings-qr-code');
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      const pngFile = canvas.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      downloadLink.download = 'scan-qr-code.png';
      downloadLink.href = pngFile;
      downloadLink.click();
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
  };

  if (isLoadingAppSettings) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">App Settings</h1>
        <p className="text-muted-foreground">
          Configure application-wide settings and preferences
        </p>
      </div>

      {/* QR Code Section - Large at Top */}
      {appSettingsData?.scan_qr_value && (
        <div className="bg-card rounded-2xl border border-border overflow-hidden">
          <div className="p-6 border-b border-border bg-gradient-to-r from-primary/5 to-transparent">
            <div className="flex items-center gap-3">
              <QrCode className="h-5 w-5 text-primary" />
              <div>
                <h2 className="text-lg font-semibold text-foreground">Scan QR Code</h2>
                <p className="text-sm text-muted-foreground">Users can scan this QR code to earn points</p>
              </div>
            </div>
          </div>
          <div className="p-8">
            <div className="flex flex-col items-center gap-6">
              {/* Large QR Code Display */}
              <div className="bg-white p-6 rounded-2xl shadow-lg border border-border">
                <QRCodeSVG
                  id="settings-qr-code"
                  value={appSettingsData.scan_qr_value}
                  size={280}
                  level="H"
                  includeMargin={true}
                />
              </div>
              {/* QR Code Info */}
              <div className="text-center space-y-3 max-w-md">
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <p className="text-xs text-muted-foreground mb-1">QR Code Value</p>
                  <p className="text-sm text-foreground font-mono break-all">{appSettingsData.scan_qr_value}</p>
                </div>
                <p className="text-sm text-muted-foreground">This QR code is auto-generated and can be scanned by users to earn points.</p>
                <button
                  type="button"
                  onClick={handleDownloadQR}
                  className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-primary text-white font-medium hover:bg-primary/90 transition-colors"
                >
                  <Download className="h-4 w-4" />
                  Download QR Code
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* App Settings Form */}
      <div className="bg-card rounded-2xl border border-border overflow-hidden">
        <div className="p-6 border-b border-border bg-gradient-to-r from-primary/5 to-transparent">
          <div className="flex items-center gap-3">
            <Settings className="h-5 w-5 text-primary" />
            <div>
              <h2 className="text-lg font-semibold text-foreground">General Settings</h2>
              <p className="text-sm text-muted-foreground">Update app configuration</p>
            </div>
          </div>
        </div>
        <form onSubmit={handleAppSettingsSubmit} className="p-6 space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                App Title
              </label>
              <input
                type="text"
                value={appSettingsForm.title}
                onChange={(e) => handleAppSettingsChange('title', e.target.value)}
                className="w-full h-11 px-4 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                placeholder="App title"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-2 flex items-center gap-2">
                <Phone className="h-4 w-4 text-muted-foreground" />
                Phone
              </label>
              <input
                type="text"
                value={appSettingsForm.phone}
                onChange={(e) => handleAppSettingsChange('phone', e.target.value)}
                className="w-full h-11 px-4 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                placeholder="Contact phone"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-2 flex items-center gap-2">
                <Mail className="h-4 w-4 text-muted-foreground" />
                Email
              </label>
              <input
                type="email"
                value={appSettingsForm.email}
                onChange={(e) => handleAppSettingsChange('email', e.target.value)}
                className="w-full h-11 px-4 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                placeholder="Contact email"
              />
            </div>
          </div>

          {/* Fees & Rates */}
          <div>
            <h3 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
              <Percent className="h-4 w-4 text-muted-foreground" />
              Fees & Rates
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm text-muted-foreground mb-2">GST (%)</label>
                <input
                  type="number"
                  step="0.01"
                  value={appSettingsForm.gst}
                  onChange={(e) => handleAppSettingsChange('gst', e.target.value)}
                  className="w-full h-11 px-4 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  placeholder="0"
                />
              </div>
              <div>
                <label className="block text-sm text-muted-foreground mb-2">Platform Fee (%)</label>
                <input
                  type="number"
                  step="0.01"
                  value={appSettingsForm.platform_fee}
                  onChange={(e) => handleAppSettingsChange('platform_fee', e.target.value)}
                  className="w-full h-11 px-4 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  placeholder="0"
                />
              </div>
              <div>
                <label className="block text-sm text-muted-foreground mb-2">Conversion Rate</label>
                <input
                  type="number"
                  step="0.01"
                  value={appSettingsForm.conversion_rate}
                  onChange={(e) => handleAppSettingsChange('conversion_rate', e.target.value)}
                  className="w-full h-11 px-4 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  placeholder="0.1"
                />
              </div>
            </div>
          </div>

          {/* Points Settings */}
          <div>
            <h3 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
              <Gift className="h-4 w-4 text-muted-foreground" />
              Points Settings
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-muted-foreground mb-2">Referral Points</label>
                <input
                  type="number"
                  value={appSettingsForm.referral_points}
                  onChange={(e) => handleAppSettingsChange('referral_points', e.target.value)}
                  className="w-full h-11 px-4 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  placeholder="500"
                />
              </div>
              <div>
                <label className="block text-sm text-muted-foreground mb-2">Scan Points</label>
                <input
                  type="number"
                  value={appSettingsForm.scan_points}
                  onChange={(e) => handleAppSettingsChange('scan_points', e.target.value)}
                  className="w-full h-11 px-4 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  placeholder="10"
                />
              </div>
            </div>
          </div>

          {/* App Links */}
          <div>
            <h3 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-muted-foreground" />
              App Store Links
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-muted-foreground mb-2">App Store URL (iOS)</label>
                <input
                  type="url"
                  value={appSettingsForm.app_store_url}
                  onChange={(e) => handleAppSettingsChange('app_store_url', e.target.value)}
                  className="w-full h-11 px-4 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  placeholder="https://apps.apple.com/..."
                />
              </div>
              <div>
                <label className="block text-sm text-muted-foreground mb-2">Play Store URL (Android)</label>
                <input
                  type="url"
                  value={appSettingsForm.play_store_url}
                  onChange={(e) => handleAppSettingsChange('play_store_url', e.target.value)}
                  className="w-full h-11 px-4 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  placeholder="https://play.google.com/..."
                />
              </div>
            </div>
          </div>

          {/* Referral Link */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2 flex items-center gap-2">
              <Link className="h-4 w-4 text-muted-foreground" />
              Referral Link
            </label>
            <input
              type="url"
              value={appSettingsForm.referral_link}
              onChange={(e) => handleAppSettingsChange('referral_link', e.target.value)}
              className="w-full h-11 px-4 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              placeholder="https://..."
            />
          </div>

          {/* Success Message */}
          {appSettingsSuccess && (
            <div className="p-3 rounded-lg bg-green-500/10 text-green-600 text-sm">
              App settings updated successfully!
            </div>
          )}

          <button
            type="submit"
            disabled={isUpdatingAppSettings}
            className="flex items-center gap-2 h-11 px-6 rounded-xl bg-primary text-white font-medium hover:bg-primary/90 transition-colors disabled:opacity-60"
          >
            {isUpdatingAppSettings ? (
              <>
                <LoadingSpinner size="sm" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save App Settings
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
