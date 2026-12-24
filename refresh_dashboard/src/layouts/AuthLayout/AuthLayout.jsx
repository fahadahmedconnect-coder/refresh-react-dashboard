export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/50 p-4">
      {children}
    </div>
  );
}
