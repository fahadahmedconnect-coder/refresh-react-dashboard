export default function AnalyticsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Analytics</h1>
        <p className="text-muted-foreground">
          Track your business performance and trends.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="font-semibold">Page Views</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Total page views over time
          </p>
          <div className="mt-4 h-[250px] flex items-center justify-center text-muted-foreground">
            Line Chart
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="font-semibold">Traffic Sources</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Where your visitors come from
          </p>
          <div className="mt-4 h-[250px] flex items-center justify-center text-muted-foreground">
            Pie Chart
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="font-semibold">Bounce Rate</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Percentage of single-page sessions
          </p>
          <div className="mt-4 h-[250px] flex items-center justify-center text-muted-foreground">
            Area Chart
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="font-semibold">User Engagement</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Average session duration
          </p>
          <div className="mt-4 h-[250px] flex items-center justify-center text-muted-foreground">
            Bar Chart
          </div>
        </div>
      </div>
    </div>
  );
}
