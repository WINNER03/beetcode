// Re-mounts on every navigation, so each page slides in. The animation only fills "backwards",
// which leaves no transform behind once it ends (a lingering transform would break fixed overlays).
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="beet-page">{children}</div>;
}
